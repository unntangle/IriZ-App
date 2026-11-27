import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { colors, radius } from '@/theme';
import { useHome } from '@/state/HomeContext';
import { Text } from './Text';
import { money, type IconName } from './ui';
import { AppIcon } from './AppIcon';

// "Today" cards on the Spaces screen: one tap into each paid feature.
export function TodayStrip() {
  const { features, currency, site } = useHome();
  if (!features) return null;
  const e = features.energy;
  const es = features.essentials;
  const tank = es.water.tanks[0];
  const openRequests = features.requests?.filter((r) => r.status === 'pending').length ?? 0;

  const cards: { icon: IconName; title: string; value: string; note: string; href: Href; tint?: string }[] = [
    {
      icon: 'flash-outline',
      title: 'Bill Guardian',
      value: money(currency, e.todayCost),
      note: `today · saved ${money(currency, e.savedThisMonth)}`,
      href: '/energy',
    },
    {
      icon: 'shield-half-outline',
      title: 'Essentials',
      value: es.power.source === 'grid' ? 'Grid on' : 'On backup',
      note: tank ? `${tank.name} ${tank.pct}%` : `Backup ${es.power.backupPct}%`,
      href: '/essentials',
    },
    site?.kind === 'business'
      ? { icon: 'people-outline', title: 'IriZ for Spaces', value: `${openRequests} open`, note: 'comfort requests', href: '/requests' }
      : features.care
        ? {
            icon: 'heart-outline',
            title: 'Care',
            value: features.care.status === 'ok' ? 'All good' : 'Check in',
            note: `${features.care.name} · ${features.care.lastSeen.time}`,
            href: '/care',
          }
        : { icon: 'heart-outline', title: 'Care', value: 'Set up', note: 'for elders at home', href: '/care' },
    { icon: 'newspaper-outline', title: 'Weekly digest', value: features.digest[0]?.range ?? '', note: 'what IriZ did', href: '/digest' },
  ];

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginBottom: 14 }} contentContainerStyle={styles.row}>
      {cards.map((c) => (
        <Pressable key={c.title} onPress={() => router.push(c.href)} style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }]}>
          <View style={styles.head}>
            <AppIcon name={c.icon} size={22} />
            <Text variant="tiny" style={{ color: colors.textSoft, fontSize: 12 }}>
              {c.title}
            </Text>
          </View>
          <Text variant="h2" numberOfLines={1} style={{ fontSize: 19, marginTop: 6 }}>
            {c.value}
          </Text>
          <Text variant="tiny" numberOfLines={1}>
            {c.note}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 16, gap: 8 },
  card: { width: 156, backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, gap: 2 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
