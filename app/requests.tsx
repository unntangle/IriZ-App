import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { Toast } from '@/components/Toast';
import { Card, IconBox, Pill, ScreenHeader } from '@/components/ui';
import { colors, radius } from '@/theme';
import { useHome } from '@/state/HomeContext';

// IriZ for Spaces: staff ask for comfort changes in their own zone; IriZ adjusts only that zone.
const QUICK = ['Too cold', 'Too warm', 'Too bright', 'Lights on', 'Blinds down'];

export default function SpacesRequests() {
  const { features, spaces, devices, run, resolveRequest, showToast } = useHome();
  const [zone, setZone] = useState(spaces[0]?.id);
  const requests = features?.requests ?? [];

  const apply = async (ask: string) => {
    const z = spaces.find((s) => s.id === zone);
    if (!z) return;
    const inZone = devices.filter((d) => d.spaceId === z.id);
    const ac = inZone.find((d) => d.kind === 'ac');
    const lights = inZone.filter((d) => d.kind === 'dimmer' || d.kind === 'light');
    const blind = inZone.find((d) => d.kind === 'curtain');
    let actions: Parameters<typeof run>[0] = [];
    let msg = '';
    if (ask === 'Too cold' && ac) {
      actions = [{ type: 'setpoint', deviceId: ac.id, setpoint: (ac.setpoint ?? 23) + 1 }];
      msg = `${z.name} AC raised to ${(ac.setpoint ?? 23) + 1}°C`;
    } else if (ask === 'Too warm' && ac) {
      actions = [
        { type: 'power', deviceId: ac.id, on: true },
        { type: 'setpoint', deviceId: ac.id, setpoint: (ac.setpoint ?? 23) - 1 },
      ];
      msg = `${z.name} AC lowered to ${(ac.setpoint ?? 23) - 1}°C`;
    } else if (ask === 'Too bright') {
      actions = lights.filter((l) => l.kind === 'dimmer').map((l) => ({ type: 'level' as const, deviceId: l.id, level: 50 }));
      msg = `${z.name} lights dimmed to 50%`;
    } else if (ask === 'Lights on') {
      actions = lights.map((l) => ({ type: 'power' as const, deviceId: l.id, on: true }));
      msg = `${z.name} lights on`;
    } else if (ask === 'Blinds down' && blind) {
      actions = [{ type: 'level', deviceId: blind.id, level: 0 }];
      msg = `${z.name} blinds down`;
    }
    if (!actions.length) {
      showToast(`Nothing to change for “${ask}” in ${z.name}`);
      return;
    }
    await run(actions, { toast: msg });
  };

  return (
    <Screen>
      <ScreenHeader title="IriZ for Spaces" />
      <ScrollView contentContainerStyle={{ paddingBottom: 48 }}>
        <Card title="Quick comfort">
          <Text variant="small">Pick a zone. IriZ changes only that zone, within the limits you set.</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 6 }}>
            {spaces.map((s) => (
              <Pressable
                key={s.id}
                onPress={() => setZone(s.id)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: radius.pill,
                  backgroundColor: zone === s.id ? colors.text : colors.surfaceActive,
                }}
              >
                <Text variant="label" style={{ color: zone === s.id ? colors.textOnLight : colors.text }}>
                  {s.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {QUICK.map((q) => (
              <Pressable
                key={q}
                onPress={() => apply(q)}
                style={{ paddingHorizontal: 12, paddingVertical: 9, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderStrong }}
              >
                <Text variant="label">{q}</Text>
              </Pressable>
            ))}
          </View>
        </Card>

        <Card title="Today's requests" action={<Pill text={`${requests.filter((r) => r.status === 'pending').length} open`} tone="warn" />}>
          {requests.map((r) => (
            <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 }}>
              <IconBox name={r.status === 'done' ? 'checkmark-done-outline' : 'chatbubble-ellipses-outline'} active={r.status === 'pending'} />
              <View style={{ flex: 1 }}>
                <Text variant="body" style={{ fontSize: 13.5 }}>
                  “{r.text}”
                </Text>
                <Text variant="small">
                  {r.zone} · {r.from} · {r.time}
                </Text>
              </View>
              {r.status === 'pending' ? (
                <Pressable
                  onPress={() => {
                    resolveRequest(r.id);
                    showToast(`${r.zone}: handled`);
                  }}
                >
                  <Text variant="label" style={{ color: colors.lavender }}>
                    Resolve
                  </Text>
                </Pressable>
              ) : (
                <Pill text="Done" tone="good" />
              )}
            </View>
          ))}
        </Card>
        <Text variant="tiny" style={{ marginHorizontal: 16, marginTop: 12 }}>
          Staff can also message IriZ from their phone or a QR code in each room. No app install needed.
        </Text>
      </ScrollView>
      <Toast />
    </Screen>
  );
}
