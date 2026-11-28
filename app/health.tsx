import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { Toast } from '@/components/Toast';
import { Card, IconBox, Pill, ScreenHeader } from '@/components/ui';
import { colors } from '@/theme';
import { useHome } from '@/state/HomeContext';

export default function DeviceHealth() {
  const { features, showToast } = useHome();
  const list = features?.health ?? [];
  const issues = list.filter((h) => h.status !== 'ok');

  return (
    <Screen>
      <ScreenHeader title="System health" />
      <ScrollView contentContainerStyle={{ paddingBottom: 48 }}>
        <Card>
          <Text variant="title" style={{ fontSize: 20 }}>
            {issues.length === 0 ? 'Everything is healthy' : `${issues.length} item${issues.length > 1 ? 's' : ''} need attention`}
          </Text>
          <Text variant="small">
            IriZ checks every device daily and opens a uBIQ service ticket by itself when something needs a technician.
          </Text>
        </Card>

        <Card>
          {list.map((h) => (
            <View key={h.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 }}>
              <IconBox
                name={h.status === 'ok' ? 'checkmark-circle-outline' : h.status === 'warning' ? 'alert-circle-outline' : 'close-circle-outline'}
                tint={h.status === 'ok' ? colors.success : h.status === 'warning' ? colors.warning : colors.danger}
              />
              <View style={{ flex: 1 }}>
                <Text variant="body" style={{ fontSize: 15.5 }}>
                  {h.name}
                </Text>
                <Text variant="small">{h.note}</Text>
              </View>
              {h.ticket ? (
                <Pill text={h.ticket} tone="accent" />
              ) : h.status !== 'ok' ? (
                <Pressable onPress={() => showToast('Service request sent to uBIQ')}>
                  <Text variant="label" style={{ color: colors.lavender }}>
                    Fix
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ))}
        </Card>

        <Card title="Service">
          <Text variant="small">Open tickets are handled by your uBIQ team. You'll get a WhatsApp update when a visit is booked.</Text>
          <Pressable onPress={() => showToast('Your uBIQ team will call you shortly')}>
            <Text variant="label" style={{ color: colors.lavender }}>
              Request a visit
            </Text>
          </Pressable>
        </Card>
      </ScrollView>
      <Toast />
    </Screen>
  );
}
