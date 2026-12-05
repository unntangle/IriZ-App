import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, AppState } from 'react-native';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import type * as SpeechRecognition from 'expo-speech-recognition';
import type * as SpeechTTS from 'expo-speech';

// Talk to IriZ like Alexa.
//
// Hands-free: say “Hey IriZ, good morning” and IriZ acts and answers out loud, then keeps listening
// for the next “Hey IriZ”. This works while the app is open: iOS only lets Siri listen with the screen off.
// Push to talk: tap the mic and just say the command, no wake word needed.
//
// Speech recognition is iOS's own (SFSpeechRecognizer, via expo-speech-recognition); the voice is
// iOS text-to-speech (expo-speech). Both are native, so they need an app rebuild, not an over-the-air update.
// The modules load lazily so a build without them simply hides the voice features.

let SR: typeof SpeechRecognition | null = null;
let TTS: typeof SpeechTTS | null = null;
try {
  SR = require('expo-speech-recognition');
} catch {
  SR = null;
}
try {
  TTS = require('expo-speech');
} catch {
  TTS = null;
}

/** True when this build has the voice modules (the mic then explains anything else that's missing). */
export function voiceSupported(): boolean {
  return !!SR && !!TTS;
}

/* ---------- wake word ---------- */
// iOS hears “IriZ” in many ways; accept the common ones.
const NAME = '(?:iri[sz]h?|irises?|iris|ires|irez|eyeris|eye ?ris|i ?rees|aries|ir[ie]ss)';
const WAKE = new RegExp(`\\b(?:hey|hi|hello|ok(?:ay)?|a)[\\s,]+${NAME}\\b[\\s,.!?]*`, 'i');
const LEADING_NAME = new RegExp(`^${NAME}\\b[\\s,.!?]*`, 'i');

/** Finds “Hey IriZ” in what was heard and returns what came after it. */
export function splitWake(heard: string): { woke: boolean; command: string } {
  const m = WAKE.exec(heard) ?? LEADING_NAME.exec(heard.trim());
  if (!m) return { woke: false, command: '' };
  const source = m.input;
  const command = source.slice((m.index ?? 0) + m[0].length).trim();
  return { woke: true, command: command.replace(/^[,.\s]+/, '') };
}

/* ---------- speaking ---------- */
let chosenVoice: string | undefined;
let voicePicked = false;

async function pickVoice() {
  if (voicePicked || !TTS) return;
  voicePicked = true;
  try {
    const voices = await TTS.getAvailableVoicesAsync();
    const english = voices.filter((v) => v.language?.toLowerCase().startsWith('en'));
    const preferred = ['Ava', 'Zoe', 'Samantha', 'Serena', 'Isha', 'Karen', 'Moira'];
    const score = (v: SpeechTTS.Voice) =>
      (String(v.quality).toLowerCase().includes('enhanced') || String(v.quality).toLowerCase().includes('premium') ? 10 : 0) +
      (preferred.some((p) => v.name?.includes(p)) ? 5 : 0) +
      (v.language === 'en-IN' || v.language === 'en-GB' || v.language === 'en-US' ? 1 : 0);
    chosenVoice = english.sort((a, b) => score(b) - score(a))[0]?.identifier;
  } catch {
    chosenVoice = undefined;
  }
}

/** Says the text out loud; resolves when IriZ has finished speaking. */
export async function speak(text: string): Promise<void> {
  if (!TTS) return;
  await pickVoice();
  const clean = text
    .replace(/°C/g, ' degrees')
    .replace(/\s*\n+\s*/g, '. ')
    .replace(/[“”]/g, '')
    .trim();
  if (!clean) return;
  await new Promise<void>((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(guard);
      if (cancelSpeak === finish) cancelSpeak = null;
      resolve();
    };
    // iOS sometimes never reports the end of speech; don't let that freeze the mic
    const guard = setTimeout(finish, 2500 + clean.split(/\s+/).length * 500);
    cancelSpeak = finish;
    TTS!.speak(clean, {
      voice: chosenVoice,
      language: chosenVoice ? undefined : 'en-IN',
      rate: 1.0,
      pitch: 1.05,
      onDone: finish,
      onStopped: finish,
      onError: finish,
    });
  });
}

let cancelSpeak: (() => void) | null = null;

export function stopSpeaking() {
  TTS?.stop().catch(() => {});
  cancelSpeak?.();
}

/* ---------- listening ---------- */
/** armed: hands-free, waiting for “Hey IriZ” (no glow yet) */
export type VoiceState = 'off' | 'armed' | 'listening' | 'hearing' | 'thinking' | 'speaking';

const SILENCE_MS = 1100; // a pause this long ends what the person said
const FOLLOW_UP_MS = 6000; // after a bare “Hey IriZ”, how long to wait for the command

interface Options {
  /** Run the command; return IriZ's reply so it can be spoken. */
  onCommand: (command: string) => Promise<string | undefined>;
  /** Called when the phone is about to speak (the live screen stays quiet then). */
  onSpeaking?: (speaking: boolean) => void;
}

export function useVoice({ onCommand, onSpeaking }: Options) {
  const supported = voiceSupported();
  const [handsFree, setHandsFreeState] = useState(false);
  const [state, setState] = useState<VoiceState>('off');
  const [heard, setHeard] = useState('');
  const [error, setError] = useState<string | null>(null);
  /** mic loudness 0–1, for the listening glow */
  const level = useRef(new Animated.Value(0.25)).current;

  const r = useRef({
    handsFree: false,
    mode: 'off' as 'off' | 'wake' | 'command', // what the current listening session is for
    transcript: '',
    silence: undefined as ReturnType<typeof setTimeout> | undefined,
    followUp: undefined as ReturnType<typeof setTimeout> | undefined,
    busy: false,
    afterWake: false, // this command session follows a bare “Hey IriZ” → “Yes?”
    restart: undefined as ReturnType<typeof setTimeout> | undefined,
    running: false, // a recognition session is open
    stopping: false, // we asked it to stop and are waiting for 'end'
    pending: undefined as 'wake' | 'command' | undefined, // start this once the old session has ended
    stopGuard: undefined as ReturnType<typeof setTimeout> | undefined,
  });
  const onCommandRef = useRef(onCommand);
  const onSpeakingRef = useRef(onSpeaking);
  useEffect(() => {
    onCommandRef.current = onCommand;
    onSpeakingRef.current = onSpeaking;
  }, [onCommand, onSpeaking]);

  const clearTimers = () => {
    const s = r.current;
    if (s.silence) clearTimeout(s.silence);
    if (s.followUp) clearTimeout(s.followUp);
    if (s.restart) clearTimeout(s.restart);
    s.silence = s.followUp = s.restart = undefined;
  };

  const startRecognition = useCallback((mode: 'wake' | 'command') => {
    if (!SR) return;
    const s = r.current;
    s.mode = mode;
    s.transcript = '';
    setHeard('');
    setState(mode === 'wake' ? 'armed' : 'listening');
    if (s.running || s.stopping) {
      // iOS can't open a new session until the old one has fully ended
      s.pending = mode;
      if (!s.stopping) stopRecognitionRef.current();
      return;
    }
    s.running = true;
    try {
      SR.ExpoSpeechRecognitionModule.start({
        lang: 'en-IN',
        interimResults: true,
        continuous: true,
        addsPunctuation: false,
        volumeChangeEventOptions: { enabled: true, intervalMillis: 90 },
        contextualStrings: ['IriZ', 'Hey IriZ', 'Good morning', 'Goodnight', 'movie mode', 'curtains', 'AC'],
        iosCategory: { category: 'playAndRecord', categoryOptions: ['defaultToSpeaker', 'allowBluetooth'], mode: 'default' },
      });
    } catch {
      s.running = false;
      setError('Could not start the microphone');
      s.mode = 'off';
      setState('off');
    }
  }, []);

  const startRef = useRef(startRecognition);
  startRef.current = startRecognition;

  /** The old session has ended: start the one that was waiting, if any. */
  const sessionEnded = () => {
    const s = r.current;
    s.running = false;
    s.stopping = false;
    if (s.stopGuard) clearTimeout(s.stopGuard);
    s.stopGuard = undefined;
    const next = s.pending;
    s.pending = undefined;
    if (next) startRef.current(next);
  };

  const stopRecognition = () => {
    const s = r.current;
    if (!s.running) return;
    s.stopping = true;
    try {
      SR?.ExpoSpeechRecognitionModule.abort();
    } catch {
      /* already stopped */
    }
    // if iOS never sends 'end', carry on anyway
    if (s.stopGuard) clearTimeout(s.stopGuard);
    s.stopGuard = setTimeout(sessionEnded, 900);
  };
  const stopRecognitionRef = useRef(stopRecognition);
  stopRecognitionRef.current = stopRecognition;

  /** Listen again for “Hey IriZ” (hands-free) or switch off. */
  const idle = useCallback(() => {
    const s = r.current;
    s.transcript = '';
    s.afterWake = false;
    if (s.restart) clearTimeout(s.restart);
    if (s.handsFree) {
      s.restart = setTimeout(() => {
        s.restart = undefined;
        startRecognition('wake');
      }, 250);
    } else {
      s.mode = 'off';
      setState('off');
      setHeard('');
    }
  }, [startRecognition]);

  const run = useCallback(
    async (command: string) => {
      const s = r.current;
      s.busy = true;
      clearTimers();
      stopRecognition();
      setState('thinking');
      try {
        onSpeakingRef.current?.(true);
        const reply = await Promise.race([
          onCommandRef.current(command),
          new Promise<string>((res) => setTimeout(() => res("Sorry, that took too long. Please try again."), 15000)),
        ]);
        if (reply) {
          setState('speaking');
          await speak(reply);
        }
      } finally {
        onSpeakingRef.current?.(false);
        s.busy = false;
        idle();
      }
    },
    [idle],
  );

  /** What was said is complete: act on it. */
  const finish = useCallback(() => {
    const s = r.current;
    const text = s.transcript.trim();
    if (!text) return;
    if (s.mode === 'command' && s.afterWake) {
      // the answer to IriZ's “Yes?”
      s.afterWake = false;
      void run(text);
      return;
    }
    // every command must start with “Hey IriZ” or “IriZ”, whether hands-free or from the mic button
    const { woke, command } = splitWake(text);
    if (!woke) {
      stopRecognition();
      if (s.mode === 'command' && !s.handsFree) setError('Start with “Hey IriZ”, e.g. “Hey IriZ, good morning”');
      idle();
      return;
    }
    if (command) {
      void run(command);
      return;
    }
    // just “Hey IriZ”: answer, then take the next sentence as the command
    s.busy = true;
    stopRecognition();
    setState('speaking');
    speak('Yes?').finally(() => {
      s.busy = false;
      startRecognition('command');
      s.afterWake = true;
      s.followUp = setTimeout(() => {
        if (r.current.mode === 'command' && !r.current.transcript) {
          stopRecognition();
          idle();
        }
      }, FOLLOW_UP_MS);
    });
  }, [run, idle, startRecognition]);

  /* recognizer events */
  useEffect(() => {
    if (!SR) return;
    const mod = SR.ExpoSpeechRecognitionModule;
    const subs = [
      mod.addListener('volumechange', (e: { value: number }) => {
        // iOS reports about -2 (silence) to 10 (loud)
        const v = Math.max(0, Math.min(1, (e.value + 2) / 10));
        Animated.timing(level, { toValue: 0.25 + v * 0.75, duration: 90, useNativeDriver: true }).start();
      }),
      mod.addListener('end', () => {
        Animated.timing(level, { toValue: 0.25, duration: 200, useNativeDriver: true }).start();
      }),
      mod.addListener('start', () => {
        r.current.running = true;
      }),
      mod.addListener('result', (e: SpeechRecognition.ExpoSpeechRecognitionResultEvent) => {
        const s = r.current;
        if (s.busy || s.mode === 'off') return;
        const text = e.results?.[0]?.transcript ?? '';
        s.transcript = text;
        // in hands-free mode, only light up once “Hey IriZ” has been heard
        if (s.mode === 'command' || splitWake(text).woke) {
          setHeard(text);
          if (text) setState('hearing');
        }
        if (s.silence) clearTimeout(s.silence);
        if (e.isFinal) finish();
        else s.silence = setTimeout(finish, SILENCE_MS);
      }),
      mod.addListener('end', () => {
        const s = r.current;
        if (s.stopping || s.pending) {
          // the end of a session we stopped ourselves
          sessionEnded();
          return;
        }
        s.running = false;
        // iOS ends long sessions on its own; keep listening in hands-free mode
        if (!s.busy && !s.restart && s.mode !== 'off') {
          if (s.transcript) finish();
          else idle();
        }
      }),
      mod.addListener('error', (e: SpeechRecognition.ExpoSpeechRecognitionErrorEvent) => {
        const s = r.current;
        if (e.error === 'aborted' || s.stopping || s.busy || s.restart) return;
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
          setError('Allow Microphone and Speech Recognition for IriZ in Settings');
          s.handsFree = false;
          setHandsFreeState(false);
          s.mode = 'off';
          setState('off');
          return;
        }
        if (e.error === 'network') setError('IriZ needs the internet to understand speech. Check Wi-Fi or mobile data.');
        else if (e.error === 'audio-capture' || e.error === 'busy') setError('The microphone is busy. Close other apps using it and try again.');
        else if (e.error === 'language-not-supported') setError('English (India) speech is not available on this iPhone');
        // no-speech and other blips: carry on
        idle();
      }),
    ];
    return () => subs.forEach((x) => x.remove());
  }, [finish, idle]);

  /* stop listening when the app goes to the background */
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      // 'inactive' also happens while iOS shows the microphone pop-up: keep going then
      if (st === 'background') {
        clearTimers();
        stopRecognition();
        stopSpeaking();
        r.current.mode = 'off';
        setState('off');
      } else if (st === 'active' && r.current.handsFree && r.current.mode === 'off' && !r.current.busy) {
        startRecognition('wake');
      }
    });
    return () => sub.remove();
  }, [startRecognition]);

  /* tidy up */
  useEffect(
    () => () => {
      clearTimers();
      stopRecognition();
    },
    [],
  );

  const ensurePermission = async () => {
    if (!SR) {
      setError('Voice is not in this version of the app. Reinstall IriZ to turn it on.');
      return false;
    }
    try {
      const res = await SR.ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!res.granted) {
        setError('Allow Microphone and Speech Recognition for IriZ in Settings › IriZ');
        return false;
      }
      if (!SR.ExpoSpeechRecognitionModule.isRecognitionAvailable()) {
        setError('Turn on Dictation in Settings › General › Keyboard, then try again');
        return false;
      }
      setError(null);
      return true;
    } catch {
      setError('Could not start the microphone');
      return false;
    }
  };

  /** Turn “Hey IriZ” listening on or off. */
  const setHandsFree = async (on: boolean) => {
    const s = r.current;
    if (on) {
      if (!(await ensurePermission())) return;
      s.handsFree = true;
      setHandsFreeState(true);
      // the microphone stops when the screen locks, so keep it on while IriZ is listening
      activateKeepAwakeAsync('iriz-voice').catch(() => {});
      if (!s.busy) startRecognition('wake');
    } else {
      s.handsFree = false;
      setHandsFreeState(false);
      deactivateKeepAwake('iriz-voice').catch(() => {});
      clearTimers();
      stopRecognition();
      stopSpeaking();
      s.mode = 'off';
      setState('off');
      setHeard('');
    }
  };

  /** Tap the mic: say one command, no wake word needed. */
  const listenOnce = async () => {
    const s = r.current;
    if (s.busy) {
      // tap while IriZ is talking: stop talking (run() then frees the mic)
      stopSpeaking();
      return;
    }
    if (s.mode === 'command') {
      // tapped again while listening: stop
      clearTimers();
      stopRecognition();
      idle();
      return;
    }
    setHeard('');
    setState('listening'); // show “Listening…” straight away
    s.mode = 'command';
    s.afterWake = false;
    if (!(await ensurePermission())) {
      s.mode = 'off';
      setState('off');
      return;
    }
    clearTimers();
    startRecognition('command');
  };

  return { supported, handsFree, setHandsFree, listenOnce, state, heard, error, level };
}
