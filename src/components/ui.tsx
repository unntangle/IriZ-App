import React from 'react';
import { Pressable, StyleSheet, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { colors, fonts, radius } from '@/theme';
import { Text } from './Text';
import { IrizAvatar } from './IrizOrb';
import { AppIcon, alpha, sys } from './AppIcon';

export type IconName = keyof typeof Ionicons.glyphMap;

/** Back arrow + centred title, as on the website's "My System" screen. */
export function ScreenHeader({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <View style={styles.header}>
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.navigate('/menu'))}
        hitSlop={10}
        style={styles.backBtn}
        accessibilityLabel="Back"
      >
        <Ionicons name="chevron-back" size={21} color={colors.text} />
      </Pressable>
      <Text variant="screenTitle">{title}</Text>
      <View style={{ minWidth: 20, alignItems: 'flex-end' }}>{right ?? <IrizAvatar size={28} />}</View>
    </View>
  );
}

export function Card({ children, style, title, action }: { children: React.ReactNode; style?: ViewStyle; title?: string; action?: React.ReactNode }) {
  // Consecutive NavRows get iOS-style inset hairlines between them.
  let seenRow = false;
  const kids = React.Children.map(children, (child) => {
    if (React.isValidElement(child) && child.type === NavRow) {
      const el = seenRow ? React.cloneElement(child as React.ReactElement<NavRowProps>, { divider: true }) : child;
      seenRow = true;
      return el;
    }
    return child;
  });
  // Settings-style group: the title sits above the card, the card is a large rounded panel.
  if (title) {
    return (
      <View style={{ marginTop: 22 }}>
        <View style={styles.groupHead}>
          <Text style={styles.groupTitle}>{title}</Text>
          {action}
        </View>
        <View style={[styles.card, style, { marginTop: 0 }]}>{kids}</View>
      </View>
    );
  }
  return <View style={[styles.card, style]}>{kids}</View>;
}

export function Stat({ label, value, note, accent }: { label: string; value: string; note?: string; accent?: boolean }) {
  return (
    <View style={styles.stat}>
      <Text variant="small">{label}</Text>
      <Text variant="title" style={{ fontSize: 20, color: accent ? colors.lavender : colors.text, marginTop: 2 }}>
        {value}
      </Text>
      {note ? (
        <Text variant="tiny" style={{ marginTop: 2 }}>
          {note}
        </Text>
      ) : null}
    </View>
  );
}

export function Bar({ pct, color = colors.lavenderMid, height = 6 }: { pct: number; color?: string; height?: number }) {
  return (
    <View style={{ height, borderRadius: height, backgroundColor: colors.surfaceActive, overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height, backgroundColor: color, borderRadius: height }} />
    </View>
  );
}

export function Pill({ text, tone = 'neutral' }: { text: string; tone?: 'neutral' | 'good' | 'warn' | 'bad' | 'accent' }) {
  const map = {
    neutral: [colors.surfaceActive, colors.textSoft],
    good: [alpha(sys.green, 0.14), sys.green],
    warn: [alpha(sys.orange, 0.14), sys.orange],
    bad: [alpha(sys.red, 0.14), sys.red],
    accent: ['rgba(123,44,191,0.25)', colors.lavender],
  } as const;
  const [bg, fg] = map[tone];
  return (
    <View style={{ backgroundColor: bg, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 3 }}>
      <Text variant="tiny" style={{ color: fg }}>
        {text}
      </Text>
    </View>
  );
}

export function Switch({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      style={[styles.switch, value && { backgroundColor: '#2EAF6A' }]}
    >
      <View style={[styles.knob, value && { alignSelf: 'flex-end' }]} />
    </Pressable>
  );
}

/** Settings-style icon tile. Pass active={false} for the grey "off" state. */
export function IconBox({ name, active, tint }: { name: IconName; active?: boolean; tint?: string }) {
  // Same 36 pt icon column and 22 pt line glyph as the menu and Alerts rows.
  return <AppIcon name={name} size={30} color={tint} muted={active === false} style={{ width: 36 }} />;
}

/** Tappable list row used on the System hub and feature screens. */
type NavRowProps = {
  icon: IconName;
  title: string;
  subtitle?: string;
  value?: string;
  onPress?: () => void;
  divider?: boolean;
};

export function NavRow({ icon, title, subtitle, value, onPress, divider }: NavRowProps) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.navRow, pressed && { opacity: 0.6 }]}>
      {divider ? <View style={styles.divider} /> : null}
      <AppIcon name={icon} size={30} />
      <View style={{ flex: 1 }}>
        <Text variant="body" style={{ fontSize: 15 }}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="small" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? <Text variant="small">{value}</Text> : null}
      <Ionicons name="chevron-forward" size={15} color="rgba(235,235,245,0.3)" />
    </Pressable>
  );
}

export const money = (currency: string, n: number) => `${currency === 'AED' ? 'AED ' : currency}${n.toLocaleString()}`;

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 6, paddingBottom: 6 },
  // Card: graphite with a hairline edge.
  // Settings-style card: large radius, flat charcoal panel.
  card: {
    marginHorizontal: 16,
    marginTop: 12,
    backgroundColor: colors.surface,
    borderRadius: 26,
    padding: 16,
    gap: 10,
  },
  groupHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: 34, marginBottom: 10 },
  groupTitle: { fontFamily: fonts.medium, fontSize: 13.5, color: 'rgba(235,235,245,0.55)' },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceHigh,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stat: { flex: 1 },
  // Compact switch: 42 x 25 track, 21 pt knob with a soft shadow.
  switch: { width: 42, height: 25, borderRadius: 13, backgroundColor: 'rgba(120,120,128,0.32)', padding: 2, justifyContent: 'center' },
  knob: {
    width: 21,
    height: 21,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 2.5,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  navRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 7, minHeight: 44 },
  divider: { position: 'absolute', top: -5.5, left: 42, right: 0, height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.08)' },
});
