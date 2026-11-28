import React, { useMemo, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Screen } from '@/components/Screen';
import { HomeHeader } from '@/components/HomeHeader';
import { Tile } from '@/components/Tile';
import { Fab } from '@/components/Fab';
import { TodayStrip } from '@/components/TodayStrip';
import { Text } from '@/components/Text';
import { useTileWidth } from '@/components/useGrid';
import { useHome } from '@/state/HomeContext';
import { colors, fonts, noOutline } from '@/theme';
import type { Device } from '@/data/types';

const KIND_ICON: Record<Device['kind'], keyof typeof Ionicons.glyphMap> = {
  light: 'bulb-outline',
  dimmer: 'sunny-outline',
  curtain: 'browsers-outline',
  ac: 'snow-outline',
  lock: 'lock-closed-outline',
  valve: 'water-outline',
};

function deviceStatus(d: Device) {
  if (d.kind === 'lock' || d.kind === 'valve') return d.secured ? 'Secured' : 'Open';
  if (d.kind === 'curtain') return (d.level ?? 0) > 0 ? 'Open' : 'Closed';
  if (d.kind === 'ac') return d.on ? `On · ${d.setpoint ?? 24}°C` : 'Off';
  return d.on ? (d.kind === 'dimmer' ? `On · ${d.level ?? 0}%` : 'On') : 'Off';
}

export default function Spaces() {
  const { spaces, devices, devicesIn, showToast } = useHome();
  const tileWidth = useTileWidth();
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  const roomName = (id: string) => spaces.find((s) => s.id === id)?.name ?? '';

  // Rooms match by their own name or by a device inside them; devices match by name or room.
  const { rooms, matchedDevices } = useMemo(() => {
    if (!q) return { rooms: spaces, matchedDevices: [] as Device[] };
    const devs = devices.filter((d) => d.name.toLowerCase().includes(q) || roomName(d.spaceId).toLowerCase().includes(q));
    const roomIds = new Set(devs.map((d) => d.spaceId));
    return {
      rooms: spaces.filter((s) => s.name.toLowerCase().includes(q) || roomIds.has(s.id)),
      matchedDevices: devs.slice(0, 8),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, spaces, devices]);

  const openSearch = () => {
    setSearching(true); // the field auto-focuses when it appears
  };
  const closeSearch = () => {
    setQuery('');
    setSearching(false);
    Keyboard.dismiss();
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: 96 }} keyboardShouldPersistTaps="handled">
        <HomeHeader onSearch={searching ? closeSearch : openSearch} />

        {searching ? (
          <View style={styles.searchRow}>
            <View style={styles.search}>
              <Ionicons name="search" size={18} color="rgba(235,235,245,0.55)" />
              <TextInput
                autoFocus
                value={query}
                onChangeText={setQuery}
                placeholder="Search rooms and devices"
                placeholderTextColor="rgba(235,235,245,0.4)"
                style={[styles.searchInput, noOutline]}
                returnKeyType="search"
                autoCorrect={false}
              />
            </View>
            <Pressable onPress={closeSearch} style={styles.searchClose} accessibilityLabel="Close search">
              <Ionicons name="close" size={20} color={colors.text} />
            </Pressable>
          </View>
        ) : (
          <TodayStrip />
        )}

        {q && matchedDevices.length > 0 ? (
          <>
            <Text style={styles.groupTitle}>Devices</Text>
            <View style={styles.group}>
              {matchedDevices.map((d, i) => (
                <Pressable
                  key={d.id}
                  onPress={() => router.push({ pathname: '/space/[id]', params: { id: d.spaceId } })}
                  style={({ pressed }) => [styles.row, pressed && { backgroundColor: 'rgba(255,255,255,0.04)' }]}
                >
                  <View style={styles.rowIcon}>
                    <Ionicons name={KIND_ICON[d.kind]} size={22} color="rgba(235,235,245,0.82)" />
                  </View>
                  <View style={[styles.rowBody, i > 0 && styles.rowDivider]}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rowTitle} numberOfLines={1}>
                        {d.name}
                      </Text>
                      <Text style={styles.rowSub} numberOfLines={1}>
                        {roomName(d.spaceId)}
                      </Text>
                    </View>
                    <Text style={styles.rowValue}>{deviceStatus(d)}</Text>
                    <Ionicons name="chevron-forward" size={17} color="rgba(235,235,245,0.35)" />
                  </View>
                </Pressable>
              ))}
            </View>
            <Text style={styles.groupTitle}>Rooms</Text>
          </>
        ) : null}

        {rooms.length ? (
          <View style={styles.grid}>
            {rooms.map((space) => {
              const list = devicesIn(space.id);
              const onCount = list.filter((d) => d.on || (d.kind === 'curtain' && (d.level ?? 0) > 0)).length;
              return (
                <Tile
                  key={space.id}
                  label={space.name}
                  icon={space.icon}
                  gradient={space.gradient}
                  image={space.image}
                  badge={onCount ? `${onCount} on` : undefined}
                  width={tileWidth}
                  onPress={() => router.push({ pathname: '/space/[id]', params: { id: space.id } })}
                />
              );
            })}
          </View>
        ) : (
          <Text style={styles.empty}>No rooms or devices match “{query}”</Text>
        )}
      </ScrollView>
      {!searching ? <Fab label="Add a space" onPress={() => showToast('Adding spaces is done by your uBIQ installer for now')} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16 },

  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, marginBottom: 14 },
  search: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 46,
    borderRadius: 23,
    paddingHorizontal: 16,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  searchInput: { flex: 1, fontFamily: fonts.regular, fontSize: 15.5, color: colors.text },
  searchClose: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Same list style as the menu and Alerts.
  groupTitle: { fontFamily: fonts.medium, fontSize: 13.5, color: 'rgba(235,235,245,0.55)', marginBottom: 10, marginHorizontal: 34 },
  group: { marginHorizontal: 16, borderRadius: 26, backgroundColor: colors.surface, overflow: 'hidden', marginBottom: 22 },
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16, gap: 12 },
  rowIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  rowBody: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 60, paddingRight: 16, paddingVertical: 8 },
  rowDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.1)' },
  rowTitle: { fontFamily: fonts.regular, fontSize: 15.5, color: colors.text },
  rowSub: { fontFamily: fonts.regular, fontSize: 13, color: 'rgba(235,235,245,0.5)', marginTop: 1 },
  rowValue: { fontFamily: fonts.regular, fontSize: 14, color: 'rgba(235,235,245,0.5)' },

  empty: { textAlign: 'center', marginTop: 30, fontFamily: fonts.regular, fontSize: 14, color: 'rgba(235,235,245,0.5)' },
});
