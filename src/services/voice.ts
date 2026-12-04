import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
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
    TTS!.speak(clean, {
      voice: chosenVoice,
      language: chosenVoice ? undefined : 'en-IN',
      rate: 1.0,
      pitch: 1.05,
      onDone: () => resolve(),
      onStopped: () => resolve(),
      onError: () => resolve(),
    });
  });
}

export function stopSpeaking() {
  TTS?.stop().catch(() => {});
}

/* ---------- listening ---------- */
export type VoiceState = 'off' | 'listening' | 'hearing' | 'thinking' | 'speaking';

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

  const r = useRef({
    handsFree: false,
    mode: 'off' as 'off' | 'wake' | 'command', // what the current listening session is for
    transcript: '',
    silence: undefined as ReturnType<typeof setTimeout> | undefined,
    followUp: undefined as ReturnType<typeof setTimeout> | undefined,
    busy: false,
    restart: undefined as ReturnType<typeof setTimeout> | undefined,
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
    setState('listening');
    try {
      SR.ExpoSpeechRecognitionModule.start({
        lang: 'en-IN',
        interimResults: true,
        continuous: true,
        addsPunctuation: false,
        contextualStrings: ['IriZ', 'Hey IriZ', 'Good morning', 'Goodnight', 'movie mode', 'curtains', 'AC'],
        iosCategory: { category: 'playAndRecord', categoryOptions: ['defaultToSpeaker', 'allowBluetooth'], mode: 'default' },
      });
    } catch {
      setError('Could not start the microphone');
      s.mode = 'off';
      setState('off');
    }
  }, []);

  const stopRecognition = () => {
    try {
      SR?.ExpoSpeechRecognitionModule.abort();
    } catch {
      /* already stopped */
    }
  };

  /** Listen again for “Hey IriZ” (hands-free) or switch off. */
  const idle = useCallback(() => {
    const s = r.current;
    s.transcript = '';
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
        const reply = await onCommandRef.current(command);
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
    if (s.mode === 'command') {
      void run(text);
      return;
    }
    const { woke, command } = splitWake(text);
    if (!woke) {
      // not for IriZ: start afresh so old words don't pile up
      stopRecognition();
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
      mod.addListener('result', (e: SpeechRecognition.ExpoSpeechRecognitionResultEvent) => {
        const s = r.current;
        if (s.busy || s.mode === 'off') return;
        const text = e.results?.[0]?.transcript ?? '';
        s.transcript = text;
        setHeard(text);
        if (text) setState('hearing');
        if (s.silence) clearTimeout(s.silence);
        if (e.isFinal) finish();
        else s.silence = setTimeout(finish, SILENCE_MS);
      }),
      mod.addListener('end', () => {
        const s = r.current;
        // iOS ends long sessions on its own; keep listening in hands-free mode
        if (!s.busy && !s.restart && s.mode !== 'off') {
          if (s.transcript) finish();
          else idle();
        }
      }),
      mod.addListener('error', (e: SpeechRecognition.ExpoSpeechRecognitionErrorEvent) => {
        const s = r.current;
        if (e.error === 'aborted' || s.busy || s.restart) return;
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
    if (!(await ensurePermission())) {
      s.mode = 'off';
      setState('off');
      return;
    }
    clearTimers();
    stopRecognition();
    s.restart = setTimeout(() => {
      s.restart = undefined;
      startRecognition('command');
    }, 150);
  };

  return { supported, handsFree, setHandsFree, listenOnce, state, heard, error };
}
