import React, { useCallback, useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { Card, ScreenHeader } from '@/components/ui';
import { IrizOrb } from '@/components/IrizOrb';
import { colors, fonts, noOutline } from '@/theme';
import { connectLive, disconnectLive, useLiveDemo } from '@/services/liveDemo';
import { useHome } from '@/state/HomeContext';

// Links the app to the IriZ Live demo screen (iriz.ubiqautomation.com) with its 6-digit code.
// Also opens from a link: iriz://live?code=123456
export default function LiveDemoScreen() {
  const { code: linked, status } = useLiveDemo();
  const { showToast } = useHome();
  const params = useLocalSearchParams<{ code?: string }>();
  const [value, setValue] = useState(linked ?? '');

  const checking = status === 'checking';

  const link = useCallback(
    async (input: string, goToIriz: boolean) => {
      const result = await connectLive(input);
      if (result === 'invalid') showToast('Enter the 6-digit code shown on the screen');
      else if (result === 'notfound') showToast('No screen is showing that code');
      else if (result === 'error') showToast('Could not reach the screen. Check the internet connection.');
      else {
        showToast('Connected. Talk to IriZ and the screen follows');
        if (goToIriz) router.navigate('/iriz');
      }
    },
    [showToast],
  );

  useEffect(() => {
    if (params.code) {
      setValue(params.code.replace(/\D/g, '').slice(0, 6));
      void link(params.code, false);
    }
  }, [params.code, link]);

  const connect = () => {
    Keyboard.dismiss();
    if (checking) return;
    void link(value, true);
  };

  const fmt = (c: string) => `${c.slice(0, 3)} ${c.slice(3)}`;
  const statusText =
    status === 'checking' && linked
      ? `Looking for screen ${fmt(linked)}…`
      : status === 'notfound'
        ? 'No screen is showing that code. Check the number on the big screen.'
        : status === 'error'
          ? 'Could not reach the screen. Check the internet connection.'
          : status === 'connected' && linked
            ? `Live on screen ${fmt(linked)}`
            : 'Not connected';
  const dotColor =
    status === 'connected' ? colors.success : status === 'checking' ? colors.warning : status === 'off' ? '#6B6873' : colors.danger;

  return (
    <Screen>
      <ScreenHeader title="Live demo screen" />
      <View style={styles.hero}>
        <IrizOrb size={64} glow={false} />
        <Text variant="body" style={styles.lead}>
          Show IriZ on a TV or projector. Open <Text style={styles.strong}>iriz.ubiqautomation.com</Text> on the big screen and enter the code it shows.
        </Text>
      </View>

      <Card title="Screen code">
        <TextInput
          value={value}
          onChangeText={(t) => setValue(t.replace(/\D/g, '').slice(0, 6))}
          keyboardType="number-pad"
          placeholder="000000"
          placeholderTextColor="rgba(235,235,245,0.2)"
          style={[styles.input, noOutline]}
          maxLength={6}
          returnKeyType="done"
          onSubmitEditing={connect}
        />
        <Pressable onPress={connect} style={({ pressed }) => [styles.button, pressed && { opacity: 0.85 }]}>
          <Text style={styles.buttonText}>{checking ? 'Connecting…' : linked && linked === value && status === 'connected' ? 'Reconnect' : 'Connect'}</Text>
        </Pressable>
        <View style={styles.statusRow}>
          <View style={[styles.dot, { backgroundColor: dotColor }]} />
          <Text variant="small" style={{ flex: 1 }}>
            {statusText}
          </Text>
        </View>
        {linked ? (
          <Pressable
            onPress={() => {
              disconnectLive();
              showToast('Disconnected from the demo screen');
            }}
            hitSlop={8}
          >
            <Text variant="label" style={{ color: colors.danger }}>
              Disconnect
            </Text>
          </Pressable>
        ) : null}
      </Card>

      <Card title="How to present">
        <Text variant="small" style={styles.tip}>
          1. Go to the IriZ tab and say or type “Hey IriZ, turn off the lights”.
        </Text>
        <Text variant="small" style={styles.tip}>
          2. Try “Good morning”, “Movie mode”, “Set AC to 22 in the bedroom” or “Goodnight”.
        </Text>
        <Text variant="small" style={styles.tip}>
          3. Tapping a scene or a device in the app shows on the screen too.
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: 14, paddingHorizontal: 28, paddingTop: 8, paddingBottom: 18 },
  lead: { textAlign: 'center', fontSize: 15, lineHeight: 22, color: 'rgba(235,235,245,0.75)' },
  strong: { fontFamily: fonts.medium, color: colors.text },
  input: {
    fontFamily: fonts.light,
    fontSize: 40,
    letterSpacing: 14,
    textAlign: 'center',
    color: colors.text,
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  button: { marginTop: 12, height: 50, borderRadius: 25, backgroundColor: '#F2EEFB', alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontFamily: fonts.medium, fontSize: 16, color: '#111113' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  tip: { lineHeight: 20, marginBottom: 6 },
});
