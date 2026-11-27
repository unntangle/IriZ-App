import React, { useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { IrizAvatar, IrizOrb } from '@/components/IrizOrb';
import { Text } from '@/components/Text';
import { colors, fonts, noOutline, radius } from '@/theme';
import { Logo } from '@/components/Logo';
import { useHome } from '@/state/HomeContext';
import type { ChatMessage } from '@/data/types';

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
  const [listening, setListening] = useState(false);
  const list = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    const t = setTimeout(() => list.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(t);
  }, [messages.length, irizThinking]);

  const send = (text: string) => {
    setDraft('');
    askIriz(text);
  };

  // Voice: start recording here, stream to speech-to-text (Sarvam for Tamil/Hindi, a cloud service for Arabic),
  // then call send(transcript). For now the mic opens the keyboard so the flow can be tested.
  const onMic = () => {
    setListening((v) => !v);
    setTyping(true);
  };

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={8}>
        <View style={styles.header}>
          <Logo height={16} style={{ position: 'absolute', left: 16, top: 22 }} />
          <View style={styles.avatar}>
            <IrizAvatar size={30} />
          </View>
          <View style={styles.nameRow}>
            <Text variant="label" style={{ fontSize: 13 }}>
              IriZ
            </Text>
            <View style={styles.online} />
          </View>
        </View>

        <FlatList
          ref={list}
          data={messages}
          keyExtractor={(m) => m.id}
          renderItem={({ item }) => <Bubble message={item} />}
          contentContainerStyle={styles.list}
          ListFooterComponent={
            irizThinking ? (
              <View style={[styles.bubble, styles.theirs, { flexDirection: 'row', gap: 8, alignItems: 'center' }]}>
                <IrizOrb size={14} glow={false} listening />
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
                placeholder={listening ? 'Listening… (type for now)' : 'Ask IriZ anything'}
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
            <Pressable onPress={() => setTyping(true)} style={styles.inputPill} accessibilityLabel="Talk to IriZ">
              <Text variant="body" style={{ flex: 1, color: colors.textFaint, fontSize: 15 }}>
                Message IriZ
              </Text>
              <View style={styles.micBtn}>
                <Ionicons name="mic" size={17} color={colors.text} />
              </View>
            </Pressable>
          )}
        </View>
      </KeyboardAvoidingView>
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
  online: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#30D158' },
  micBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.surfaceActive, alignItems: 'center', justifyContent: 'center' },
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
