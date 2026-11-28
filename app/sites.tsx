import React from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { Card, IconBox, Pill, ScreenHeader } from '@/components/ui';
import { colors } from '@/theme';
import { useHome } from '@/state/HomeContext';

// One IriZ for home and business: switch between places.
export default function Sites() {
  const { sites, siteId, switchSite, showToast } = useHome();

  return (
    <Screen>
      <ScreenHeader title="Your places" />
      <Card>
        {sites.map((s) => {
          const current = s.id === siteId;
          return (
            <Pressable
              key={s.id}
              onPress={async () => {
                if (!current) {
                  await switchSite(s.id);
                  showToast(`Switched to ${s.name}`);
                }
                router.back();
              }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 }}
            >
              <IconBox name={s.kind === 'home' ? 'home-outline' : 'business-outline'} active={current} />
              <View style={{ flex: 1 }}>
                <Text variant="body" style={{ fontSize: 15.5 }}>
                  {s.name}
                </Text>
                <Text variant="small">
                  {s.kind === 'home' ? 'Home' : 'Business'} · {s.city}
                </Text>
              </View>
              {current ? <Pill text="Current" tone="accent" /> : <Ionicons name="chevron-forward" size={14} color={colors.textMuted} />}
            </Pressable>
          );
        })}
      </Card>
      <Pressable onPress={() => showToast('New places are added by your uBIQ installer')} style={{ marginHorizontal: 16, marginTop: 14 }}>
        <Text variant="label" style={{ color: colors.lavender }}>
          + Add a place
        </Text>
      </Pressable>
    </Screen>
  );
}
