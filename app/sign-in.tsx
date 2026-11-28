import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '@/components/Text';
import { Toast } from '@/components/Toast';
import { Logo } from '@/components/Logo';
import { CircleButton, OrDivider, PillInput, PrimaryPill, SignInHero } from '@/components/auth';
import { colors, fonts } from '@/theme';
import { countryCodes, CountryCode, requestOtp, verifyOtp } from '@/services/auth';
import { useHome } from '@/state/HomeContext';
import { useKeyboardOpen } from '@/hooks/useKeyboardOpen';

type Mode = 'phone' | 'email' | 'otp';

export default function SignIn() {
  const { signIn } = useHome();
  const [mode, setMode] = useState<Mode>('phone');
  const [cc, setCc] = useState<CountryCode>('+91');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const keyboardOpen = useKeyboardOpen();

  const enterApp = () => {
    signIn();
    router.replace('/spaces');
  };

  const submit = async () => {
    setError(undefined);
    setBusy(true);
    try {
      if (mode === 'phone') {
        const res = await requestOtp(cc, phone);
        if (res.ok) setMode('otp');
        else setError(res.error);
      } else if (mode === 'email') {
        if (!/^\S+@\S+\.\S+$/.test(email)) setError('Enter a valid email ID');
        else setMode('otp');
      } else {
        const res = await verifyOtp(otp);
        if (res.ok) enterApp();
        else setError(res.error);
      }
    } finally {
      setBusy(false);
    }
  };

  const usingEmail = !!email && !phone;
  const sentTo = usingEmail ? email : `${cc} ${phone}`;

  return (
    <View style={styles.root}>
      {/* No keyboard-avoiding scroll: the photo shrinks instead, so the logo and title never slide under the status bar. */}
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        bounces={false}
        scrollEnabled={!keyboardOpen}
        automaticallyAdjustKeyboardInsets={false}
      >
          <SignInHero compact={keyboardOpen} />

          <SafeAreaView edges={['bottom']} style={styles.body}>
            <View style={styles.logoWrap}>
              <Logo height={34} />
            </View>
            <Text style={styles.title}>
              Welcome to <Text style={styles.titleBrand}>IriZ</Text>
            </Text>
            {mode === 'otp' ? (
              <Text style={styles.subtitle}>Enter the 6-digit code sent to {sentTo}</Text>
            ) : (
              <Text style={[styles.eyebrow, { marginTop: 10 }]}>YOUR AI HOME ASSISTANT</Text>
            )}

            <View style={{ gap: 12, marginTop: 24 }}>
              {mode === 'phone' && (
                <PillInput
                  prefix={cc}
                  onPrefixPress={() => {
                    const next: CountryCode = cc === '+91' ? '+971' : '+91';
                    setCc(next);
                    setPhone((v) => v.slice(0, countryCodes.find((c) => c.code === next)!.digits));
                  }}
                  value={phone}
                  // Digits only, capped at the country's length: 10 for India (+91), 9 for UAE (+971).
                  onChangeText={(t) => setPhone(t.replace(/\D/g, '').slice(0, countryCodes.find((c) => c.code === cc)!.digits))}
                  placeholder="Mobile number"
                  keyboardType="phone-pad"
                  returnKeyType="done"
                  onSubmitEditing={submit}
                />
              )}
              {mode === 'email' && (
                <PillInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Email address"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  onSubmitEditing={submit}
                />
              )}
              {mode === 'otp' && (
                <PillInput
                  value={otp}
                  onChangeText={(t) => setOtp(t.replace(/\D/g, ''))}
                  placeholder="••••••"
                  keyboardType="number-pad"
                  maxLength={6}
                  autoFocus
                  style={{ letterSpacing: 10, textAlign: 'center', fontSize: 20 }}
                  onSubmitEditing={submit}
                />
              )}

              {error ? <Text style={styles.error}>{error}</Text> : null}

              {busy ? (
                <View style={styles.busy}>
                  <ActivityIndicator color={colors.text} />
                </View>
              ) : (
                <PrimaryPill label={mode === 'otp' ? 'Verify & continue' : 'Get OTP'} onPress={submit} />
              )}
            </View>

            {mode === 'otp' ? (
              <Pressable onPress={() => setMode(usingEmail ? 'email' : 'phone')} style={{ alignSelf: 'center', marginTop: 18 }}>
                <Text style={styles.link}>Change {usingEmail ? 'email' : 'number'}</Text>
              </Pressable>
            ) : (
              <>
                <View style={{ marginTop: 26 }}>
                  <OrDivider />
                </View>
                <View style={styles.socialRow}>
                  <CircleButton
                    image={require('../assets/brand/google-g.png')}
                    label="Continue with Google"
                    onPress={enterApp}
                    size={58}
                  />
                  <CircleButton icon="logo-apple" label="Continue with Apple" onPress={enterApp} size={58} />
                </View>
              </>
            )}

            <View style={{ flex: 1, minHeight: 24 }} />
            <View style={styles.footer}>
              <Text style={styles.footerText}>
                New to IriZ?{' '}
                <Text style={styles.footerLink} onPress={() => router.push('/sign-up')}>
                  Sign Up
                </Text>
              </Text>
            </View>
          </SafeAreaView>
      </ScrollView>
      <Toast />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bgPhone },
  titleBrand: { fontFamily: fonts.semibold, fontSize: 32, lineHeight: 38, color: colors.lavenderMid, letterSpacing: -0.8 },
  logoWrap: { alignItems: 'center', marginBottom: 18 },
  body: { flex: 1, paddingHorizontal: 24, marginTop: -110, paddingBottom: 8 },
  eyebrow: { fontFamily: fonts.medium, fontSize: 11, letterSpacing: 2.4, color: colors.lavenderMid, textAlign: 'center' },
  title: {
    fontFamily: fonts.light,
    fontSize: 32,
    lineHeight: 38,
    paddingTop: 2,
    letterSpacing: -1.2,
    color: colors.text,
    textAlign: 'center',
    marginTop: 8,
  },
  subtitle: { fontFamily: fonts.regular, fontSize: 14.5, lineHeight: 21, color: colors.textMuted, textAlign: 'center', marginTop: 6 },
  error: { fontFamily: fonts.medium, fontSize: 12.5, color: colors.danger, marginLeft: 4 },
  busy: { height: 54, alignItems: 'center', justifyContent: 'center' },
  link: { fontFamily: fonts.medium, fontSize: 14, color: colors.lavender },
  socialRow: { flexDirection: 'row', justifyContent: 'center', gap: 18, marginTop: 18 },
  footer: { alignItems: 'center', paddingTop: 8 },
  footerText: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.textMuted, textAlign: 'center' },
  footerLink: { fontFamily: fonts.medium, color: colors.text },
});
