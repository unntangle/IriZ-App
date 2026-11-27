import React from 'react';
import { ScrollView, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { IrizOrb } from '@/components/IrizOrb';
import { Card, ScreenHeader } from '@/components/ui';
import { colors } from '@/theme';
import { useHome } from '@/state/HomeContext';

export default function OwnerDigest() {
  const { features, site } = useHome();
  const week = features?.digest[0];
  if (!week) return <Screen>{null}</Screen>;

  return (
    <Screen>
      <ScreenHeader title="Weekly digest" />
      <ScrollView contentContainerStyle={{ paddingBottom: 48 }}>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <IrizOrb size={22} glow={false} />
            <Text variant="small">
              {site?.name} · {week.range}
            </Text>
          </View>
          <Text variant="title" style={{ fontSize: 20, lineHeight: 27 }}>
            {week.headline}
          </Text>
        </Card>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, gap: 10, marginTop: 12 }}>
          {week.stats.map((s) => (
            <View key={s.label} style={{ width: '48%', flexGrow: 1, backgroundColor: colors.surface, borderRadius: 16, padding: 14 }}>
              <Text variant="small">{s.label}</Text>
              <Text variant="title" style={{ fontSize: 22, marginTop: 4 }}>
                {s.value}
              </Text>
              {s.note ? (
                <Text variant="tiny" style={{ marginTop: 2 }}>
                  {s.note}
                </Text>
              ) : null}
            </View>
          ))}
        </View>

        <Card title="What happened">
          {week.highlights.map((h) => (
            <View key={h} style={{ flexDirection: 'row', gap: 10 }}>
              <Text variant="label" style={{ color: colors.lavender }}>
                •
              </Text>
              <Text variant="bodyRegular" style={{ flex: 1, fontSize: 13 }}>
                {h}
              </Text>
            </View>
          ))}
        </Card>
        <Text variant="tiny" style={{ marginHorizontal: 16, marginTop: 12 }}>
          A new digest arrives every Friday by app notification and WhatsApp.
        </Text>
      </ScrollView>
    </Screen>
  );
}
