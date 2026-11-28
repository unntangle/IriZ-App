import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { DeviceCard } from '@/components/DeviceCard';
import { Toast } from '@/components/Toast';
import { IrizAvatar } from '@/components/IrizOrb';
import { colors, radius } from '@/theme';
import { useHome } from '@/state/HomeContext';

export default function SpaceDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { spaces, devicesIn, run } = useHome();
  const space = spaces.find((s) => s.id === id);
  const list = devicesIn(id ?? '');

  if (!space) {
    return (
      <Screen>
        <Text variant="body" style={{ padding: 16 }}>
          Space not found
        </Text>
      </Screen>
    );
  }

  const lights = list.filter((d) => d.kind === 'light' || d.kind === 'dimmer');
  const anyOn = lights.some((d) => d.on);

  return (
    <Screen edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        <View style={styles.hero}>
          {space.image ? (
            <Image source={{ uri: space.image }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          ) : (
            <LinearGradient colors={space.gradient} style={StyleSheet.absoluteFill} />
          )}
          <LinearGradient
            colors={['rgba(0,0,0,0.45)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.85)']}
            locations={[0, 0.35, 1]}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.heroBar}>
            <Pressable onPress={() => router.back()} style={styles.back} hitSlop={10} accessibilityLabel="Back">
              <Ionicons name="chevron-back" size={20} color={colors.text} />
            </Pressable>
            <IrizAvatar size={30} />
          </View>
          <View style={styles.heroText}>
            <Text variant="title" style={{ fontSize: 28 }}>
              {space.name}
            </Text>
            <Text variant="small" style={{ color: colors.textSoft, marginTop: 2 }}>
              {list.length} devices · {lights.filter((d) => d.on).length} lights on
            </Text>
          </View>
        </View>

        {lights.length > 0 && (
          <View style={styles.quickRow}>
            <Pressable
              style={[styles.quick, anyOn && styles.quickActive]}
              onPress={() => run(lights.map((d) => ({ type: 'power', deviceId: d.id, on: !anyOn })), { toast: anyOn ? 'Lights off' : 'Lights on' })}
            >
              <Ionicons name="bulb-outline" size={16} color={anyOn ? colors.textOnLight : colors.text} />
              <Text variant="label" style={{ color: anyOn ? colors.textOnLight : colors.text }}>
                {anyOn ? 'All lights off' : 'All lights on'}
              </Text>
            </Pressable>
            <Pressable style={styles.quick} onPress={() => router.navigate('/iriz')}>
              <Ionicons name="sparkles-outline" size={16} color={colors.lavender} />
              <Text variant="label">Ask IriZ</Text>
            </Pressable>
          </View>
        )}

        <View style={styles.list}>
          {list.map((device) => (
            <DeviceCard key={device.id} device={device} onAction={(a) => run([a], { toast: undefined })} />
          ))}
          {list.length === 0 && <Text variant="small">No devices in this space yet.</Text>}
        </View>
      </ScrollView>
      <Toast />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { height: 240, marginHorizontal: 12, marginTop: 4, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: colors.surface },
  heroBar: { position: 'absolute', top: 12, left: 12, right: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroText: { position: 'absolute', left: 18, right: 18, bottom: 16 },
  back: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginTop: 14 },
  quick: {
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  quickActive: { backgroundColor: colors.text },
  list: { paddingHorizontal: 16, marginTop: 14, gap: 10 },
});
