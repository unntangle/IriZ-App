import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

type IconName = keyof typeof Ionicons.glyphMap;

// Apple system colours (dark appearance).
export const sys = {
  red: '#FF453A',
  orange: '#FF9F0A',
  yellow: '#FFD60A',
  green: '#30D158',
  mint: '#63E6E2',
  teal: '#40C8E0',
  cyan: '#64D2FF',
  blue: '#0A84FF',
  indigo: '#5E5CE6',
  purple: '#BF5AF2',
  pink: '#FF375F',
  brown: '#AC8E68',
  gray: '#8E8E93',
  gray3: '#48484A',
  gray5: '#2C2C2E',
  brand: '#8E4BD9',
} as const;

// One colour per meaning, so the same idea always looks the same across the app.
const RULES: [RegExp, string][] = [
  [/flash|speedometer|battery|power/, sys.orange],
  [/shield/, sys.blue],
  [/heart/, sys.pink],
  [/newspaper|reader|document|book/, sys.indigo],
  [/pulse|fitness|medkit|alert|warning/, sys.red],
  [/people|person/, sys.teal],
  [/water|rainy|wifi|globe/, sys.blue],
  [/snow|thermometer/, sys.cyan],
  [/bulb|sunny|sparkles|star/, sys.yellow],
  [/home|business|storefront/, sys.orange],
  [/lock|key|enter|log-in/, sys.green],
  [/chatbubble|logo-whatsapp|call/, sys.green],
  [/checkmark/, sys.green],
  [/moon|bed/, sys.indigo],
  [/cafe|restaurant|fast-food/, sys.brown],
  [/walk|bicycle/, sys.green],
  [/browsers|albums|grid/, sys.purple],
  [/calendar|time|alarm/, sys.red],
  [/film|tv|musical|play/, sys.pink],
  [/swap|repeat|refresh|sync/, sys.gray],
  [/hardware-chip|construct|hammer|settings|cog|options/, sys.gray],
  [/log-out|exit/, sys.gray],
];

export function iconColor(name: string): string {
  for (const [re, c] of RULES) if (re.test(name)) return c;
  return sys.brand;
}

/** Prefer the filled glyph: filled symbols on solid tiles are how iOS draws app and settings icons. */
export function filled(name: string): IconName {
  const base = name.replace(/-outline$/, '');
  return (base in Ionicons.glyphMap ? base : name) as IconName;
}

/**
 * Settings-style icon: a continuous-corner tile in a system colour with a white filled glyph
 * and a faint top light. `muted` draws the "off" state used for devices and paused automations.
 */
export function AppIcon({
  name,
  size = 30,
  color,
  muted,
  style,
}: {
  name: IconName | string;
  size?: number;
  color?: string;
  muted?: boolean;
  style?: ViewStyle;
}) {
  const bg = muted ? sys.gray5 : (color ?? iconColor(name));
  return (
    <View style={[{ width: size, height: size, borderRadius: size * 0.235, backgroundColor: bg, overflow: 'hidden' }, styles.center, style]}>
      {!muted ? (
        <LinearGradient
          colors={['rgba(255,255,255,0.22)', 'rgba(255,255,255,0)']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <Ionicons name={filled(name)} size={size * 0.58} color={muted ? 'rgba(235,235,245,0.6)' : '#FFFFFF'} />
    </View>
  );
}

/** Round variant (Apple Home accessory style): solid colour when on, dark when off. */
export function AccessoryIcon({ name, on, color, size = 40 }: { name: IconName | string; on: boolean; color?: string; size?: number }) {
  const c = color ?? iconColor(name);
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: on ? c : sys.gray5 }, styles.center]}>
      <Ionicons name={filled(name)} size={size * 0.5} color={on ? '#FFFFFF' : 'rgba(235,235,245,0.6)'} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
});
