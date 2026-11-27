import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, radius } from '@/theme';
import { Text } from './Text';

// Photo tile for Spaces and Scenes: full-bleed image, soft dark fade, label on the photo.
export function Tile({
  label,
  icon,
  gradient,
  image,
  active,
  badge,
  onPress,
  width,
}: {
  label: string;
  icon: string;
  gradient: [string, string];
  image?: string;
  active?: boolean;
  badge?: string;
  onPress?: () => void;
  width: number;
}) {
  const height = Math.round(width * 1.12);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.card, { width, height, transform: [{ scale: pressed ? 0.97 : 1 }] }, active && styles.active]}
    >
      {image ? (
        <Image source={{ uri: image }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : (
        <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill}>
          <View style={styles.iconCenter}>
            <Ionicons name={icon as keyof typeof Ionicons.glyphMap} size={22} color="rgba(255,255,255,0.7)" />
          </View>
        </LinearGradient>
      )}
      <LinearGradient
        colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.25)', 'rgba(0,0,0,0.82)']}
        locations={[0.35, 0.6, 1]}
        style={StyleSheet.absoluteFill}
      />
      {badge ? (
        <View style={styles.badge}>
          <View style={styles.dot} />
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      ) : null}
      {active ? (
        <View style={styles.activeTag}>
          <Ionicons name="checkmark" size={11} color={colors.textOnLight} />
        </View>
      ) : null}
      <View style={styles.labelRow}>
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
        <Ionicons name="chevron-forward" size={12} color="rgba(255,255,255,0.7)" />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.10)',
  },
  active: { borderWidth: 1.5, borderColor: colors.lavender },
  iconCenter: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  labelRow: { position: 'absolute', left: 10, right: 8, bottom: 9, flexDirection: 'row', alignItems: 'center', gap: 4 },
  label: { flex: 1, fontFamily: fonts.medium, fontSize: 13, color: colors.text, letterSpacing: -0.1 },
  badge: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderRadius: radius.pill,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#FCD34D' },
  badgeText: { fontFamily: fonts.medium, fontSize: 10, color: colors.text },
  activeTag: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
