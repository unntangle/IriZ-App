import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { colors, space } from '@/theme';
import { useHome } from '@/state/HomeContext';
import { IrizAvatar } from './IrizOrb';
import { Text } from './Text';

const weatherIcon = { sunny: 'sunny-outline', cloudy: 'partly-sunny-outline', rain: 'rainy-outline' } as const;

// "My Home · 31°C" header shared by Home, Scenes and Alerts. The search icon shows only when a page passes onSearch.
// A page can pass its own title (e.g. Energy); otherwise it shows the place switcher and weather.
export function HomeHeader({ onSearch, title, subtitle }: { onSearch?: () => void; title?: string; subtitle?: string }) {
  const { system } = useHome();
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Pressable onPress={() => router.push('/menu')} style={styles.menuBtn} hitSlop={8} accessibilityLabel="Open menu">
          <View style={[styles.bar, { width: 18 }]} />
          <View style={[styles.bar, { width: 12 }]} />
        </Pressable>
        <IrizAvatar size={32} />
        {onSearch ? (
          <Pressable onPress={onSearch} hitSlop={12} style={styles.searchBtn} accessibilityLabel="Search rooms and devices">
            <Ionicons name="search" size={20} color={colors.text} />
          </Pressable>
        ) : (
          <View style={styles.searchBtn} />
        )}
      </View>
      {title ? (
        <>
          <View style={styles.titleRow}>
            <Text variant="title" numberOfLines={1}>
              {title}
            </Text>
          </View>
          {subtitle ? (
            <View style={styles.weather}>
              <Text variant="small">{subtitle}</Text>
            </View>
          ) : null}
        </>
      ) : (
      <>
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
      </>
      )}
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
  searchBtn: { width: 36, height: 36, alignItems: 'flex-end', justifyContent: 'center' },
  bar: { height: 1.6, borderRadius: 1, backgroundColor: colors.text },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: space(3) },
  weather: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
});
