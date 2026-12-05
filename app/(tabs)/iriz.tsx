import React, { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useKeyboardLift } from '@/hooks/useKeyboardOpen';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { IrizOrb } from '@/components/IrizOrb';
import { Text } from '@/components/Text';
import { colors, fonts, noOutline, radius } from '@/theme';
import { useHome } from '@/state/HomeContext';
import type { ChatMessage } from '@/data/types';
import { useVoice } from '@/services/voice';
import { publishVoice, setPhoneSpeaks } from '@/services/liveDemo';
import { setGlow, type GlowMode } from '@/components/SiriGlow';

const HOME_SUGGESTIONS = ['Good morning', 'Set up movie mode in the living room', 'How much did I spend on electricity?', "How's Amma?", 'Is the main door locked?', 'Goodnight'];
const BUSINESS_SUGGESTIONS = ['Open clinic', 'Close clinic', 'Is the front shutter locked?', 'How much energy did we use today?', 'Set AC to 24 in reception'];

function Bubble({ message }: { message: ChatMessage }) {
  const mine = message.from === 'user';
  return (
    <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
      <Text variant="body" style={{ color: colors.text, fontSize: 15.5, lineHeight: 21 }}>
        {message.text}
      </Text>
    </View>
  );
}

export default function IrizChat() {
  const { messages, askIriz, irizThinking, site } = useHome();
  const SUGGESTIONS = site?.kind === 'business' ? BUSINESS_SUGGESTIONS : HOME_SUGGESTIONS;
  const [draft, setDraft] = useState('');
  const [typing, setTyping] = useState(false);
  const list = useRef<FlatList<ChatMessage>>(null);
  // lift the chat so the message bar sits right on top of the keyboard (the tab bar sits below this screen)
  const keyboard = useKeyboardLift(6);
  const voice = useVoice({ onCommand: askIriz, onSpeaking: setPhoneSpeaks });
  const listening = voice.state === 'listening' || voice.state === 'hearing';
  // Siri-style edge glow: while IriZ hears you, and while it works on a command (voice or typed)
  const glow: GlowMode = listening ? 'listening' : voice.state === 'thinking' || irizThinking ? 'thinking' : 'off';
  useEffect(() => {
    setGlow(glow, voice.level);
    publishVoice(glow === 'off' ? 'idle' : glow);
  }, [glow, voice.level]);
  useEffect(() => () => setGlow('off'), []);
  const voiceLine =
    voice.error ??
    (voice.state === 'hearing'
      ? voice.heard
      : voice.state === 'thinking'
        ? 'Working on it…'
        : voice.state === 'speaking'
          ? 'IriZ is speaking'
          : voice.state === 'listening'
            ? 'Listening. Say “Hey IriZ, good morning”'
            : voice.state === 'armed'
              ? 'Hey IriZ is on. Say “Hey IriZ, good morning”'
              : null);

  useEffect(() => {
    const t = setTimeout(() => list.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(t);
  }, [messages.length, irizThinking]);

  const send = (text: string) => {
    setDraft('');
    askIriz(text);
  };

  // Mic: say one command and IriZ answers out loud (no wake word needed).
  // Without the voice modules in this build, the mic opens the keyboard (use iOS dictation).
  const onMic = () => {
    if (voice.supported) void voice.listenOnce();
    else setTyping(true);
  };

  return (
    <Screen>
      <View ref={keyboard.ref} style={{ flex: 1, paddingBottom: keyboard.lift }}>
        <View style={styles.header}>
          <IrizOrb size={46} glow={false} animated listening={listening} />
          <View style={styles.nameRow}>
            <Text variant="label" style={{ fontSize: 13 }}>
              IriZ
            </Text>
            <View style={styles.online} />
          </View>
          {voice.supported ? (
            <Pressable
              onPress={() => voice.setHandsFree(!voice.handsFree)}
              style={[styles.heyBtn, voice.handsFree && styles.heyBtnOn]}
              hitSlop={8}
              accessibilityLabel={voice.handsFree ? 'Turn off Hey IriZ' : 'Turn on Hey IriZ'}
            >
              <Ionicons name={voice.handsFree ? 'ear' : 'ear-outline'} size={15} color={voice.handsFree ? '#111113' : colors.textSoft} />
              <Text variant="label" style={{ fontSize: 12, color: voice.handsFree ? '#111113' : colors.textSoft }}>
                Hey IriZ
              </Text>
            </Pressable>
          ) : null}
        </View>
        {voiceLine ? (
          <View style={styles.voiceLine}>
            <View style={[styles.voiceDot, listening && styles.voiceDotOn]} />
            <Text variant="small" numberOfLines={2} style={{ flex: 1, color: voice.error ? colors.danger : colors.textSoft }}>
              {voiceLine}
            </Text>
          </View>
        ) : null}

        <FlatList
          ref={list}
          data={messages}
          keyExtractor={(m) => m.id}
          renderItem={({ item }) => <Bubble message={item} />}
          contentContainerStyle={styles.list}
          ListFooterComponent={
            irizThinking ? (
              <View style={[styles.bubble, styles.theirs, { flexDirection: 'row', gap: 8, alignItems: 'center' }]}>
                <IrizOrb size={18} glow={false} listening />
                <Text variant="small">Working on it…</Text>
              </View>
            ) : undefined
          }
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipScroller}
          contentContainerStyle={styles.chips}
          keyboardShouldPersistTaps="handled"
        >
          {SUGGESTIONS.map((s) => (
            <Pressable key={s} onPress={() => send(s)} style={styles.chip}>
              <Text variant="label" style={{ color: colors.textSoft }}>
                {s}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.inputWrap}>
          {typing ? (
            <View style={styles.inputPill}>
              <Pressable onPress={onMic} hitSlop={8} accessibilityLabel="Voice input">
                <Ionicons name={listening ? 'mic' : 'mic-outline'} size={20} color={listening ? colors.lavenderMid : colors.textMuted} />
              </Pressable>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder={listening ? 'Listening…' : 'Ask IriZ anything'}
                placeholderTextColor={colors.textFaint}
                style={[styles.input, noOutline]}
                autoFocus
                returnKeyType="send"
                onSubmitEditing={() => send(draft)}
                onBlur={() => !draft && setTyping(false)}
              />
              <Pressable onPress={() => send(draft)} disabled={!draft.trim()} style={[styles.send, !draft.trim() && { opacity: 0.4 }]}>
                <Ionicons name="arrow-up" size={17} color="#FFFFFF" />
              </Pressable>
            </View>
          ) : (
            <View style={styles.inputPill}>
              <Pressable onPress={() => setTyping(true)} style={{ flex: 1, height: '100%', justifyContent: 'center' }} accessibilityLabel="Type to IriZ">
                <Text variant="body" style={{ color: colors.textFaint, fontSize: 15 }}>
                  Message IriZ
                </Text>
              </Pressable>
              <Pressable onPress={onMic} hitSlop={8} style={[styles.micBtn, listening && styles.micBtnOn]} accessibilityLabel="Talk to IriZ">
                <Ionicons name="mic" size={17} color={listening ? '#111113' : colors.text} />
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 8,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(84,84,88,0.55)',
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 },
  online: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#7FD9A0' },
  micBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.surfaceActive, alignItems: 'center', justifyContent: 'center' },
  micBtnOn: { backgroundColor: '#7FD9A0' },
  heyBtn: {
    position: 'absolute',
    right: 14,
    top: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(84,84,88,0.8)',
  },
  heyBtnOn: { backgroundColor: '#7FD9A0', borderColor: '#7FD9A0' },
  voiceLine: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 18, paddingVertical: 8, backgroundColor: 'rgba(255,255,255,0.03)' },
  voiceDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.textFaint },
  voiceDotOn: { backgroundColor: '#7FD9A0' },
  list: { paddingHorizontal: 14, paddingTop: 14, paddingBottom: 12, gap: 8 },
  // iMessage-like bubbles: brand purple for you, graphite for IriZ.
  bubble: { maxWidth: '78%', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 19 },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.primary, borderBottomRightRadius: 6 },
  theirs: { alignSelf: 'flex-start', backgroundColor: colors.bubbleIriz, borderBottomLeftRadius: 6 },
  chipScroller: { flexGrow: 0, flexShrink: 0 },
  chips: { paddingHorizontal: 16, gap: 8, paddingVertical: 8, alignItems: 'center' },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(84,84,88,0.7)',
  },
  inputWrap: { paddingHorizontal: 16, paddingBottom: 10, paddingTop: 4 },
  inputPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(84,84,88,0.8)',
    paddingLeft: 16,
    paddingRight: 6,
  },
  input: { flex: 1, color: colors.text, fontFamily: fonts.regular, fontSize: 15.5 },
  send: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
});
