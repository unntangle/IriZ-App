import React from 'react';
import { StyleSheet, Text as RNText, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

type IconName = keyof typeof Ionicons.glyphMap;

// uBIQ signature palette: soft, slightly desaturated hues that sit calmly on near-black.
// Icons are drawn duotone (tinted glass tile + pastel glyph) rather than as solid tiles.
export const sys = {
  red: '#FF7A70',
  orange: '#F6AE5B',
  yellow: '#F5CF6A',
  green: '#7FD9A0',
  mint: '#7EE0D2',
  teal: '#6FD3D0',
  cyan: '#82D4F2',
  blue: '#86AEFF',
  indigo: '#9C9CFF',
  purple: '#C39BFF',
  pink: '#FF8FB4',
  brown: '#D8B88C',
  gray: '#A9A6B8',
  gray3: '#48484A',
  gray5: '#232229',
  brand: '#B993FF',
} as const;

/** Hex colour with alpha, for tinted fills and rims. */
export function alpha(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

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

/** Prefer the thin outline glyph: line icons in neutral circles read calmer and more premium. */
export function outline(name: string): IconName {
  const base = name.replace(/-outline$/, '');
  const o = `${base}-outline`;
  return (o in Ionicons.glyphMap ? o : base in Ionicons.glyphMap ? base : name) as IconName;
}

/**
 * Plain line icon, as in the menu: a thin outline glyph with no tile or circle behind it.
 * The box keeps `size` for alignment. `color` tints the glyph (used sparingly, e.g. urgent alerts).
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
  return (
    <View style={[{ width: size, height: size }, styles.center, style]}>
      <Ionicons
        name={outline(name)}
        size={Math.round(size * 0.74)}
        color={muted ? 'rgba(235,235,245,0.4)' : (color ?? 'rgba(235,235,245,0.82)')}
      />
    </View>
  );
}

/** Device icon: when on, an inverted light disc with a dark glyph; when off, a quiet neutral circle. */
export function AccessoryIcon({ name, on, size = 40 }: { name: IconName | string; on: boolean; color?: string; size?: number }) {
  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: on ? '#F2F2F5' : 'rgba(255,255,255,0.075)',
        },
        styles.center,
      ]}
    >
      <Ionicons name={outline(name)} size={size * 0.48} color={on ? '#141416' : 'rgba(235,235,245,0.6)'} />
    </View>
  );
}

/** Member avatar: initials on a soft graphite gradient. Guest passes get a clock glyph. */
export function Avatar({ name, size = 38, icon }: { name: string; size?: number; icon?: IconName | string }) {
  const initials = name
    .replace(/\(.*?\)/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
  return (
    <LinearGradient
      colors={['#6E6A7A', '#45424F']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[{ width: size, height: size, borderRadius: size / 2 }, styles.center]}
    >
      {icon ? (
        <Ionicons name={filled(icon)} size={size * 0.48} color="#FFFFFF" />
      ) : (
        <AvatarText size={size}>{initials}</AvatarText>
      )}
    </LinearGradient>
  );
}

function AvatarText({ children, size }: { children: React.ReactNode; size: number }) {
  // Plain RN Text so the app's default text variant does not override the size.
  return <RNText style={{ color: '#FFFFFF', fontFamily: 'PlusJakartaSans_500Medium', fontSize: size * 0.4, letterSpacing: 0.3 }}>{children}</RNText>;
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
});
