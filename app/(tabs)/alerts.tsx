import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Screen } from '@/components/Screen';
import { HomeHeader } from '@/components/HomeHeader';
import { Text } from '@/components/Text';
import { colors, radius } from '@/theme';
import { useHome } from '@/state/HomeContext';
import type { AlertKind, HomeAlert } from '@/data/types';
import { AppIcon, sys } from '@/components/AppIcon';

const ICON: Record<AlertKind, keyof typeof Ionicons.glyphMap> = {
  leak: 'water-outline',
  power: 'flash-outline',
  door: 'enter-outline',
  weather: 'rainy-outline',
  system: 'shield-checkmark-outline',
  energy: 'speedometer-outline',
};

const TINT: Record<HomeAlert['severity'], string | undefined> = {
  critical: sys.red,
  warning: sys.orange,
  info: undefined,
};

function AlertRow({ alert, onFix }: { alert: HomeAlert; onFix: () => void }) {
  const resolved = alert.resolved;
  return (
    <Pressable
      onPress={alert.fix && !resolved ? onFix : undefined}
      style={({ pressed }) => [styles.row, pressed && alert.fix ? { opacity: 0.8 } : null]}
      accessibilityRole={alert.fix ? 'button' : undefined}
    >
      <AppIcon
        name={resolved ? 'checkmark-circle' : ICON[alert.kind]}
        color={resolved ? sys.green : TINT[alert.severity]}
        size={36}
      />
      <View style={{ flex: 1 }}>
        <View style={styles.titleRow}>
          <Text variant="body" style={{ fontSize: 16, fontFamily: 'PlusJakartaSans_400Regular', flex: 1 }} numberOfLines={1}>
            {alert.title}
          </Text>
          <Text variant="tiny">{alert.time}</Text>
        </View>
        <Text variant="small" numberOfLines={2} style={{ marginTop: 2, fontSize: 14, lineHeight: 19, color: 'rgba(235,235,245,0.5)' }}>
          {resolved && alert.fix ? 'Done · locked by you' : alert.detail}
        </Text>
      </View>
      {alert.fix && !resolved ? (
        <View style={styles.fix}>
          <Text variant="label" style={{ color: colors.textOnLight, fontSize: 11 }}>
            {alert.fix.label}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export default function Alerts() {
  const { alerts, fixAlert } = useHome();

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <HomeHeader />
        <Text variant="small" style={styles.section}>
          Today
        </Text>
        <View style={styles.group}>
          {alerts.map((a, i) => (
            <View key={a.id}>
              <AlertRow alert={a} onFix={() => fixAlert(a)} />
              {i < alerts.length - 1 && <View style={styles.sep} />}
            </View>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { marginHorizontal: 22, marginBottom: 8, fontSize: 13.5, fontFamily: 'PlusJakartaSans_500Medium', color: 'rgba(235,235,245,0.55)' },
  group: { marginHorizontal: 16, backgroundColor: colors.surface, borderRadius: 26, paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sep: { height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.08)', marginLeft: 48 },
  fix: { backgroundColor: colors.text, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 6 },
});
