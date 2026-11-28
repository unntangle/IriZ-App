import React from 'react';
import { ScrollView, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { Toast } from '@/components/Toast';
import { Bar, Card, IconBox, Pill, ScreenHeader, Stat, Switch } from '@/components/ui';
import { colors } from '@/theme';
import { useHome } from '@/state/HomeContext';

export default function EssentialsShield() {
  const { features, togglePump, showToast, devices, run } = useHome();
  const es = features?.essentials;
  if (!es) return <Screen>{null}</Screen>;

  const p = es.power;
  const sourceLabel = { grid: 'Grid power', inverter: 'Inverter backup', generator: 'Generator' }[p.source];
  const voltageTone = p.voltageStatus === 'normal' ? 'good' : 'warn';
  const valve = devices.find((d) => d.kind === 'valve');

  return (
    <Screen>
      <ScreenHeader title="Essentials Shield" />
      <ScrollView contentContainerStyle={{ paddingBottom: 48 }}>
        <Card title="Power" action={<Pill text={sourceLabel} tone={p.source === 'grid' ? 'good' : 'warn'} />}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Stat label="Backup" value={`${p.backupPct}%`} note={`~${p.backupHours} h of essentials`} />
            <Stat label="Voltage" value={`${p.voltage} V`} note={p.voltageStatus} />
            <Stat label="Cuts this week" value={`${p.outagesThisWeek}`} note="handled" />
          </View>
          <Bar pct={p.backupPct} color={colors.success} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Pill text={`Voltage ${p.voltageStatus}`} tone={voltageTone} />
            <Text variant="small" style={{ flex: 1 }}>
              ACs are protected: IriZ switches them off on low or high voltage and restarts them in turns.
            </Text>
          </View>
        </Card>

        <Card title="During a power cut, IriZ">
          {[
            'Switches to essentials only: lights, fans, Wi-Fi, fridge',
            'Holds ACs and the water heater until power is back',
            'Restarts big loads one by one to protect the inverter',
            'Sends you a WhatsApp update if the cut lasts over 30 minutes',
          ].map((t) => (
            <View key={t} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
              <Text variant="label" style={{ color: colors.lavender }}>
                •
              </Text>
              <Text variant="bodyRegular" style={{ flex: 1, fontSize: 13 }}>
                {t}
              </Text>
            </View>
          ))}
        </Card>

        <Card title="Water">
          {es.water.tanks.map((t) => (
            <View key={t.name} style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text variant="body" style={{ fontSize: 13 }}>
                  {t.name}
                </Text>
                <Text variant="small">{t.pct}%</Text>
              </View>
              <Bar pct={t.pct} color={t.pct < 25 ? colors.danger : '#60A5FA'} height={8} />
            </View>
          ))}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 }}>
            <IconBox name="repeat-outline" active={es.water.pumpOn} />
            <View style={{ flex: 1 }}>
              <Text variant="body" style={{ fontSize: 15.5 }}>
                Pump {es.water.pumpOn ? 'running' : 'off'}
              </Text>
              <Text variant="small">
                {es.water.pumpAuto ? 'Auto: fills before it runs low, stops when full' : 'Manual'} · Last run {es.water.lastRun}
              </Text>
            </View>
            <Switch
              value={es.water.pumpOn}
              onChange={() => {
                togglePump();
                showToast(es.water.pumpOn ? 'Pump stopped' : 'Pump started · stops automatically when full');
              }}
            />
          </View>
          {valve ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <IconBox name="water-outline" tint={valve.secured ? colors.warning : colors.textSoft} />
              <View style={{ flex: 1 }}>
                <Text variant="body" style={{ fontSize: 15.5 }}>
                  {valve.name}: {valve.secured ? 'closed' : 'open'}
                </Text>
                <Text variant="small">Closes by itself if a leak sensor trips</Text>
              </View>
              <Text
                variant="label"
                style={{ color: colors.lavender }}
                onPress={() => run([{ type: 'secure', deviceId: valve.id, secured: !valve.secured }], { toast: 'Valve' })}
              >
                {valve.secured ? 'Open' : 'Close'}
              </Text>
            </View>
          ) : null}
        </Card>

        {es.solar ? (
          <Card title="Solar">
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Stat label="Now" value={`${es.solar.nowKw} kW`} accent />
              <Stat label="Today" value={`${es.solar.todayKwh} kWh`} note="used first by Bill Guardian" />
            </View>
          </Card>
        ) : null}
      </ScrollView>
      <Toast />
    </Screen>
  );
}
