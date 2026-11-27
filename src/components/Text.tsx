import React from 'react';
import { Text as RNText, TextProps, StyleSheet } from 'react-native';
import { colors, fonts } from '@/theme';

type Variant = 'title' | 'screenTitle' | 'h2' | 'body' | 'bodyRegular' | 'small' | 'tiny' | 'label';

const styles = StyleSheet.create({
  // Typography follows ubiqautomation.com: Plus Jakarta Sans, light display weights with
  // tight tracking for headings, regular body copy, medium only for small UI labels.
  title: { fontFamily: fonts.light, fontSize: 26, color: colors.text, letterSpacing: -0.9 },
  screenTitle: { fontFamily: fonts.light, fontSize: 20, color: colors.text, letterSpacing: -0.5 },
  h2: { fontFamily: fonts.regular, fontSize: 17, color: colors.text, letterSpacing: -0.35 },
  body: { fontFamily: fonts.regular, fontSize: 14, color: colors.text, lineHeight: 21 },
  bodyRegular: { fontFamily: fonts.regular, fontSize: 14, color: colors.textSoft, lineHeight: 21 },
  small: { fontFamily: fonts.regular, fontSize: 12.5, color: colors.textMuted },
  tiny: { fontFamily: fonts.medium, fontSize: 11, color: colors.textFaint, letterSpacing: 0.1 },
  label: { fontFamily: fonts.medium, fontSize: 12.5, color: colors.text },
});

export function Text({ variant = 'body', style, ...rest }: TextProps & { variant?: Variant }) {
  return <RNText {...rest} style={[styles[variant], style]} />;
}
