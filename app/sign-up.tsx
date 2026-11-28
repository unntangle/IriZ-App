import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '@/components/Text';
import { PillInput, PrimaryPill, SignUpHero } from '@/components/auth';
import { Logo } from '@/components/Logo';
import { colors, fonts } from '@/theme';
import { countryCodes, CountryCode, requestOtp, verifyOtp } from '@/services/auth';
import { useHome } from '@/state/HomeContext';

export default function SignUp() {
  const { signIn } = useHome();
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [email, setEmail] = useState('');
  const [cc, setCc] = useState<CountryCode>('+91');
  const [phone, setPhone] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const submit = async () => {
    setError(undefined);
    if (step === 'form') {
      if (!first.trim()) return setError('Enter your first name');
      if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Enter a valid email ID');
      if (!agreed) return setError("Please agree to uBIQ's Terms of Service");
      setBusy(true);
      const res = await requestOtp(cc, phone);
      setBusy(false);
      if (res.ok) setStep('otp');
      else setError(res.error);
      return;
    }
    setBusy(true);
    const res = await verifyOtp(otp);
    setBusy(false);
    if (res.ok) {
      signIn();
      router.replace('/spaces');
    } else setError(res.error);
  };

  return (
    <View style={styles.root}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" bounces={false}>
          <SignUpHero>
            <SafeAreaView edges={['top']} style={styles.heroBar}>
              <Pressable onPress={() => router.back()} style={styles.back} hitSlop={10} accessibilityLabel="Back">
                <Ionicons name="chevron-back" size={20} color={colors.text} />
              </Pressable>
              <Logo height={24} />
              <View style={{ width: 36 }} />
            </SafeAreaView>
          </SignUpHero>

          <SafeAreaView edges={['bottom']} style={styles.body}>
            <Text style={styles.title}>{step === 'form' ? 'Create your account' : 'Verify your number'}</Text>
            <Text style={styles.subtitle}>
              {step === 'form' ? 'One app for your home and your business' : `Enter the code sent to ${cc} ${phone}`}
            </Text>

            <View style={{ gap: 16, marginTop: 26 }}>
              {step === 'form' ? (
                <>
                  <PillInput value={first} onChangeText={setFirst} placeholder="First name" autoCapitalize="words" textContentType="givenName" />
                  <PillInput value={last} onChangeText={setLast} placeholder="Last name" autoCapitalize="words" textContentType="familyName" />
                  <PillInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="Email ID"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    textContentType="emailAddress"
                  />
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
                  />
                  <Pressable onPress={() => setAgreed((v) => !v)} style={styles.agree} accessibilityRole="checkbox" accessibilityState={{ checked: agreed }}>
                    <View style={[styles.box, agreed && { backgroundColor: colors.text, borderColor: colors.text }]}>
                      {agreed ? <Ionicons name="checkmark" size={16} color={colors.textOnLight} /> : null}
                    </View>
                    <Text style={styles.agreeText}>
                      I agree to uBIQ's <Text style={styles.agreeLink}>Terms of Service</Text> and{' '}
                      <Text style={styles.agreeLink}>Privacy Policy</Text>
                    </Text>
                  </Pressable>
                </>
              ) : (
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

              {error ? (
                <Text variant="small" style={{ color: colors.danger, marginLeft: 24 }}>
                  {error}
                </Text>
              ) : null}

              {busy ? (
                <ActivityIndicator color={colors.lavender} style={{ height: 54 }} />
              ) : (
                <View style={{ marginTop: 4 }}>
                  <PrimaryPill label={step === 'form' ? 'Create account' : 'Verify & continue'} onPress={submit} />
                </View>
              )}
            </View>

            <View style={{ flex: 1, minHeight: 20 }} />
            <Text style={styles.footerText}>
              Already have an account?{' '}
              <Text style={styles.footerLink} onPress={() => router.back()}>
                Sign in
              </Text>
            </Text>
          </SafeAreaView>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bgPhone },
  heroBar: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 8 },
  back: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, paddingHorizontal: 24, marginTop: -28, paddingBottom: 8 },
  title: { fontFamily: fonts.light, fontSize: 30, lineHeight: 36, paddingTop: 2, color: colors.text, textAlign: 'center', letterSpacing: -1.1 },
  subtitle: { fontFamily: fonts.regular, fontSize: 14.5, lineHeight: 21, color: colors.textMuted, textAlign: 'center', marginTop: 6 },
  agree: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4, paddingHorizontal: 2 },
  agreeText: { flex: 1, fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: colors.textMuted },
  agreeLink: { fontFamily: fonts.medium, color: colors.text },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerText: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.textMuted, textAlign: 'center' },
  footerLink: { fontFamily: fonts.medium, color: colors.text },
});
