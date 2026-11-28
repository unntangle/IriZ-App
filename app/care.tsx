import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { Toast } from '@/components/Toast';
import { Card, IconBox, Pill, ScreenHeader, Switch, type IconName } from '@/components/ui';
import { Avatar } from '@/components/AppIcon';
import { colors } from '@/theme';
import { useHome } from '@/state/HomeContext';
import type { CareProfile } from '@/data/types';

const KIND_ICON: Record<CareProfile['timeline'][number]['kind'], IconName> = {
  wake: 'sunny-outline',
  move: 'walk-outline',
  meal: 'cafe-outline',
  rest: 'bed-outline',
  alert: 'warning-outline',
};

export default function CareMode() {
  const { features, setCareSettings, showToast } = useHome();
  const care = features?.care;

  if (!care) {
    return (
      <Screen>
        <ScreenHeader title="Care mode" />
        <Card>
          <Text variant="body">Care mode is for homes. Switch to a home to set it up.</Text>
        </Card>
      </Screen>
    );
  }

  const tone = care.status === 'ok' ? 'good' : care.status === 'check' ? 'warn' : 'bad';
  const statusText = care.status === 'ok' ? 'All good' : care.status === 'check' ? 'Check in' : 'Needs help';

  return (
    <Screen>
      <ScreenHeader title="Care mode" />
      <ScrollView contentContainerStyle={{ paddingBottom: 48 }}>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View
              style={{
                width: 56,
                height: 56,
                borderRadius: 28,
                backgroundColor: colors.surfaceHigh,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 2,
                borderColor: tone === 'good' ? colors.success : tone === 'warn' ? colors.warning : colors.danger,
              }}
            >
              <Ionicons name="heart-outline" size={24} color={colors.text} />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="title" style={{ fontSize: 20 }}>
                {care.name}
              </Text>
              <Text variant="small">
                Last seen in {care.lastSeen.room} · {care.lastSeen.time}
              </Text>
            </View>
            <Pill text={statusText} tone={tone} />
          </View>
          <Text variant="tiny">No cameras. Presence sensors in: {care.sensorRooms.join(', ')}.</Text>
        </Card>

        <Card title="Today">
          {care.timeline.map((t, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <IconBox name={KIND_ICON[t.kind]} />
              <View style={{ flex: 1 }}>
                <Text variant="body" style={{ fontSize: 13 }}>
                  {t.text}
                </Text>
                <Text variant="tiny">{t.time}</Text>
              </View>
            </View>
          ))}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="shield-checkmark-outline" size={14} color={colors.success} />
            <Text variant="small">No falls detected today · routine looks normal</Text>
          </View>
        </Card>

        <Card title="Alerts">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text variant="body" style={{ fontSize: 15.5 }}>
                Fall detection
              </Text>
              <Text variant="small">Instant alert and call to family</Text>
            </View>
            <Switch value={care.settings.fallAlerts} onChange={(v) => setCareSettings({ fallAlerts: v })} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text variant="body" style={{ fontSize: 15.5 }}>
                Night wandering
              </Text>
              <Text variant="small">Soft path lights on, family told if out for 20 min</Text>
            </View>
            <Switch value={care.settings.nightWander} onChange={(v) => setCareSettings({ nightWander: v })} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text variant="body" style={{ fontSize: 15.5 }}>
                No movement for
              </Text>
              <Text variant="small">During the day, then a gentle check-in</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Pressable onPress={() => setCareSettings({ inactivityHours: Math.max(1, care.settings.inactivityHours - 1) })} hitSlop={8}>
                <Ionicons name="remove-circle-outline" size={22} color={colors.textSoft} />
              </Pressable>
              <Text variant="h2">{care.settings.inactivityHours} h</Text>
              <Pressable onPress={() => setCareSettings({ inactivityHours: Math.min(8, care.settings.inactivityHours + 1) })} hitSlop={8}>
                <Ionicons name="add-circle-outline" size={22} color={colors.textSoft} />
              </Pressable>
            </View>
          </View>
        </Card>

        <Card title="Family who get alerts">
          {care.contacts.map((c) => (
            <View key={c.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Avatar name={c.name} />
              <View style={{ flex: 1 }}>
                <Text variant="body" style={{ fontSize: 15.5 }}>
                  {c.name}
                </Text>
                <Text variant="small">{c.relation}</Text>
              </View>
              <Ionicons name="logo-whatsapp" size={18} color={colors.success} />
            </View>
          ))}
          <Pressable onPress={() => showToast(`Check-in sent to ${care.name} on the living room speaker`)}>
            <Text variant="label" style={{ color: colors.lavender }}>
              Send a voice check-in
            </Text>
          </Pressable>
        </Card>
      </ScrollView>
      <Toast />
    </Screen>
  );
}
