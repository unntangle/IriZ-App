import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { colors, space } from '@/theme';
import { useHome } from '@/state/HomeContext';
import { Logo } from './Logo';
import { Text } from './Text';

const weatherIcon = { sunny: 'sunny-outline', cloudy: 'partly-sunny-outline', rain: 'rainy-outline' } as const;

// "My Home · 31°C" header shared by Spaces, Scenes and Alerts.
export function HomeHeader({ onSearch }: { onSearch?: () => void }) {
  const { system } = useHome();
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Pressable onPress={() => router.push('/menu')} style={styles.menuBtn} hitSlop={8} accessibilityLabel="Open menu">
          <View style={[styles.bar, { width: 18 }]} />
          <View style={[styles.bar, { width: 12 }]} />
        </Pressable>
        <Logo height={24} />
        <Pressable onPress={onSearch} hitSlop={12} accessibilityLabel="Search">
          <Ionicons name="search" size={20} color={colors.text} />
        </Pressable>
      </View>
      <Pressable onPress={() => router.push('/sites')} style={styles.titleRow} accessibilityLabel="Switch place">
        <Text variant="title" numberOfLines={1} style={{ flexShrink: 1 }}>
          {system?.homeName ?? 'My Home'}
        </Text>
        <Ionicons name="chevron-down" size={16} color={colors.textMuted} />
      </Pressable>
      <View style={styles.weather}>
        <Ionicons name={weatherIcon[system?.weather.condition ?? 'cloudy']} size={14} color={colors.textMuted} />
        <Text variant="small">{system ? `${system.weather.tempC}°C` : '--'}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: space(4), paddingTop: space(2), paddingBottom: space(4) },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  menuBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    alignItems: 'flex-start',
    justifyContent: 'center',
    paddingLeft: 9,
    gap: 5,
  },
  bar: { height: 1.6, borderRadius: 1, backgroundColor: colors.text },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: space(3) },
  weather: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
});
