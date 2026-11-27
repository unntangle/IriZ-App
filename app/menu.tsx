import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { colors, radius } from '@/theme';
import { useHome } from '@/state/HomeContext';
import { Card, NavRow, money } from '@/components/ui';
import { Logo } from '@/components/Logo';
import { IMG } from '@/data/images';
import { Toast } from '@/components/Toast';

/** Apple Settings-style group: small caps header above an inset rounded list. */
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: 22 }}>
      <Text variant="small" style={styles.sectionTitle}>
        {title.toUpperCase()}
      </Text>
      <Card style={{ marginTop: 0, paddingVertical: 6, gap: 11 }}>{children}</Card>
    </View>
  );
}

export default function Menu() {
  const { system, devices, showToast, signOut, features, site, currency } = useHome();
  if (!system) return <Screen>{null}</Screen>;

  const online = devices.filter((d) => d.online).length;
  const protocols = Array.from(new Set(devices.map((d) => d.protocol.toUpperCase()))).join(' · ');

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles.topBar}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.navigate('/spaces'))}
            hitSlop={10}
            style={styles.close}
            accessibilityLabel="Close menu"
          >
            <Ionicons name="close" size={20} color={colors.text} />
          </Pressable>
          <Logo height={18} />
        </View>

        <Pressable onPress={() => router.push('/sites')} style={styles.hero} accessibilityLabel="Switch place">
          <Image
            source={{ uri: site?.kind === 'business' ? IMG.clinicExterior : IMG.homeExterior }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
          <LinearGradient
            colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.25)', 'rgba(0,0,0,0.85)']}
            locations={[0.3, 0.55, 1]}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.heroText}>
            <View style={{ flex: 1 }}>
              <Text variant="title">{system.homeName}</Text>
              <Text variant="small" style={{ color: colors.textSoft, marginTop: 2 }}>
                {online} of {devices.length} devices online
              </Text>
            </View>
            <View style={styles.switchPill}>
              <Ionicons name="swap-horizontal" size={13} color={colors.text} />
              <Text variant="label">Switch</Text>
            </View>
          </View>
        </Pressable>

        <Section title="IriZ services">
          <NavRow
            icon="flash-outline"
            title="Bill Guardian"
            subtitle="Energy, tariffs and automatic savings"
            value={features ? `${money(currency, features.energy.savedThisMonth)} saved` : undefined}
            onPress={() => router.push('/energy')}
          />
          <NavRow icon="shield-half-outline" title="Essentials Shield" subtitle="Power cuts, voltage, water and pump" onPress={() => router.push('/essentials')} />
          {site?.kind === 'business' ? (
            <NavRow icon="people-outline" title="IriZ for Spaces" subtitle="Staff comfort requests by zone" onPress={() => router.push('/requests')} />
          ) : (
            <NavRow icon="heart-outline" title="Care mode" subtitle={features?.care ? `${features.care.name} · no-camera safety` : 'For elders at home'} onPress={() => router.push('/care')} />
          )}
          <NavRow icon="newspaper-outline" title="Weekly digest" subtitle="What IriZ did this week" onPress={() => router.push('/digest')} />
          <NavRow
            icon="pulse-outline"
            title="System health"
            subtitle="Self-healing checks and service tickets"
            value={features ? `${features.health.filter((h) => h.status !== 'ok').length} to check` : undefined}
            onPress={() => router.push('/health')}
          />
          <NavRow icon="people-circle-outline" title="Members & access" subtitle="Family, staff and guests" onPress={() => router.push('/members')} />
          <NavRow icon="swap-horizontal-outline" title="Switch place" subtitle={site?.name} onPress={() => router.push('/sites')} />
        </Section>

        <Section title="Controller">
          <NavRow
            icon="hardware-chip-outline"
            title={system.controller.name}
            subtitle={`${system.controller.deviceCount} devices · ${system.controller.online === system.controller.deviceCount ? 'all online' : `${system.controller.online} online`}`}
            onPress={() => showToast(`${online} devices online · ${protocols}`)}
          />
        </Section>

        <Section title="Handover">
          <NavRow icon="shield-checkmark-outline" title="Warranties" value={`${system.warrantiesExpiring} expiring`} onPress={() => showToast('Warranty list coming soon')} />
          <NavRow icon="document-text-outline" title="Drawings" value={system.drawings} onPress={() => showToast('Opening drawings needs the cloud API')} />
          <NavRow icon="construct-outline" title="Last service" value={system.lastService} onPress={() => showToast('Your uBIQ team has been notified')} />
        </Section>

        <Section title="Support">
          <NavRow icon="logo-whatsapp" title="Contact uBIQ" value="WhatsApp" onPress={() => showToast('Opening WhatsApp support')} />
        </Section>

        <Pressable
          onPress={() => {
            signOut();
            router.replace('/sign-in');
          }}
          style={({ pressed }) => [styles.signOut, pressed && { opacity: 0.6 }]}
        >
          <Text variant="body" style={{ color: colors.danger, fontSize: 15.5, fontFamily: 'PlusJakartaSans_500Medium' }}>
            Sign Out
          </Text>
        </Pressable>
      </ScrollView>
      <Toast />
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  close: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: { height: 180, marginHorizontal: 16, marginTop: 6, marginBottom: 4, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: colors.surface },
  heroText: { position: 'absolute', left: 16, right: 14, bottom: 14, flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  switchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  card: { marginHorizontal: 16, marginTop: 12, backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, gap: 4 },
  sectionTitle: { marginHorizontal: 32, marginBottom: 7, fontSize: 12.5, letterSpacing: 0.4 },
  signOut: { marginHorizontal: 16, marginTop: 28, backgroundColor: colors.surface, borderRadius: radius.lg, minHeight: 50, alignItems: 'center', justifyContent: 'center' },
  controller: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  chip: { width: 38, height: 38, borderRadius: 10, backgroundColor: colors.surfaceHigh, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9 },
});
