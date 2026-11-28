import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, TextInput, TextInputProps, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, noOutline } from '@/theme';
import { IMG } from '@/data/images';
import { Text } from './Text';
import type { IconName } from './ui';

// Shared pieces for the sign-in / sign-up screens: real photography, glass inputs, quiet controls.

const HAIRLINE = 'rgba(255,255,255,0.14)';
const GLASS = 'rgba(255,255,255,0.06)';

/** Full-bleed photo that dissolves into the black page with no visible edge. */
function PhotoHero({ uri, height, children }: { uri: string; height: number; children?: React.ReactNode }) {
  const { width } = useWindowDimensions();
  return (
    <View style={{ width, height, backgroundColor: colors.bgPhone }}>
      <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      {/* cinematic grade: cool shade at the top for the logo and status bar */}
      <LinearGradient
        colors={['rgba(5,3,12,0.70)', 'rgba(5,3,12,0.15)', 'rgba(5,3,12,0)']}
        locations={[0, 0.22, 0.4]}
        style={StyleSheet.absoluteFill}
      />
      {/* soft side vignette */}
      <LinearGradient
        colors={['rgba(0,0,0,0.35)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.35)']}
        locations={[0, 0.18, 0.82, 1]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFill}
      />
      {/* long, eased fade that ends in pure page black, so there is no seam */}
      <LinearGradient
        colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.18)', 'rgba(0,0,0,0.5)', 'rgba(0,0,0,0.82)', 'rgba(0,0,0,0.96)', colors.bgPhone]}
        locations={[0.42, 0.56, 0.7, 0.84, 0.94, 1]}
        style={StyleSheet.absoluteFill}
      />
      {children}
    </View>
  );
}

/** Small frosted chip that floats on the photo, hinting at the live home. */
export function GlassChip({ icon, label }: { icon: IconName; label: string }) {
  return (
    <View style={styles.chip}>
      <View style={styles.chipDot}>
        <Ionicons name={icon} size={12} color={colors.lavender} />
      </View>
      <Text style={styles.chipText}>{label}</Text>
    </View>
  );
}

/** `compact` shrinks the photo while the keyboard is open, so the form rises without the page scrolling. */
export function SignInHero({ children, compact }: { children?: React.ReactNode; compact?: boolean }) {
  const { height } = useWindowDimensions();
  return (
    <PhotoHero uri={IMG.signInHero} height={compact ? Math.min(height * 0.3, 260) : Math.min(height * 0.56, 500)}>
      {children}
    </PhotoHero>
  );
}

export function SignUpHero({ children }: { children?: React.ReactNode }) {
  const { height } = useWindowDimensions();
  return (
    <PhotoHero uri={IMG.signUpHero} height={Math.min(height * 0.34, 300)}>
      {children}
    </PhotoHero>
  );
}

/** Glass input with a soft lavender focus state. */
export function PillInput({
  prefix,
  onPrefixPress,
  right,
  ...props
}: TextInputProps & { prefix?: string; onPrefixPress?: () => void; right?: React.ReactNode }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.pill, focused && styles.pillFocused]}>
      {prefix ? (
        <Pressable onPress={onPrefixPress} style={styles.prefix} hitSlop={6}>
          <Text style={styles.prefixText}>{prefix}</Text>
          {onPrefixPress ? <Ionicons name="chevron-down" size={12} color={colors.textMuted} /> : null}
        </Pressable>
      ) : null}
      <TextInput
        placeholderTextColor="rgba(255,255,255,0.38)"
        selectionColor={colors.lavenderMid}
        {...props}
        onFocus={(e) => {
          setFocused(true);
          props.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          props.onBlur?.(e);
        }}
        style={[styles.input, noOutline, props.style]}
      />
      {right}
    </View>
  );
}

/** Solid white call to action, as in the website's app mock-up. */
export function PrimaryPill({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [styles.primary, (pressed || disabled) && { opacity: 0.75 }]}>
      <Text style={styles.primaryText}>{label}</Text>
    </Pressable>
  );
}

export function OrDivider({ label = 'or continue with' }: { label?: string }) {
  return (
    <View style={styles.or}>
      <View style={styles.orLine} />
      <Text style={styles.orText}>{label}</Text>
      <View style={styles.orLine} />
    </View>
  );
}

export function CircleButton({
  icon,
  image,
  onPress,
  label,
  size = 54,
}: {
  icon?: IconName;
  image?: number;
  onPress: () => void;
  label: string;
  size?: number;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={label}
      style={({ pressed }) => [styles.circle, { width: size, height: size, borderRadius: size / 2 }, pressed && { opacity: 0.7 }]}
    >
      {image ? (
        <Image source={image} style={{ width: size * 0.36, height: size * 0.36 }} resizeMode="contain" />
      ) : icon ? (
        <Ionicons name={icon} size={size * 0.4} color={colors.text} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    paddingVertical: 7,
    paddingLeft: 7,
    paddingRight: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(20,16,30,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  chipDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(180,124,240,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: { fontFamily: fonts.medium, fontSize: 12.5, color: 'rgba(255,255,255,0.92)' },
  pill: {
    height: 54,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: HAIRLINE,
    backgroundColor: GLASS,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    gap: 10,
  },
  // Focus: a crisp brighter edge, no glow.
  pillFocused: {
    borderColor: 'rgba(255,255,255,0.45)',
    backgroundColor: 'rgba(255,255,255,0.09)',
  },
  prefix: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingRight: 10, borderRightWidth: 1, borderRightColor: HAIRLINE },
  prefixText: { fontFamily: fonts.medium, fontSize: 15, color: colors.text },
  input: { flex: 1, height: '100%', color: colors.text, fontFamily: fonts.medium, fontSize: 15.5 },
  primary: { height: 54, borderRadius: 16, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center' },
  primaryText: { fontFamily: fonts.medium, fontSize: 16, color: colors.textOnLight, letterSpacing: -0.1 },
  or: { flexDirection: 'row', alignItems: 'center', gap: 12, alignSelf: 'stretch' },
  orLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: HAIRLINE },
  orText: { fontFamily: fonts.medium, fontSize: 12, color: colors.textMuted, letterSpacing: 0.3 },
  circle: { backgroundColor: GLASS, borderWidth: 1, borderColor: HAIRLINE, alignItems: 'center', justifyContent: 'center' },
});
