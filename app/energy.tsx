import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { IrizOrb } from '@/components/IrizOrb';
import { Toast } from '@/components/Toast';
import { Bar, Card, IconBox, money, Pill, ScreenHeader, Stat, Switch, type IconName } from '@/components/ui';
import { colors } from '@/theme';
import { useHome } from '@/state/HomeContext';
import type { TariffBand } from '@/data/types';

const BAND_COLOR: Record<TariffBand['label'], string> = {
  Solar: 'rgba(74,222,128,0.55)',
  Normal: 'rgba(255,255,255,0.18)',
  Peak: 'rgba(248,113,113,0.6)',
};

function TariffStrip({ bands, currency }: { bands: TariffBand[]; currency: string }) {
  const hour = new Date().getHours() + new Date().getMinutes() / 60;
  const now = bands.find((b) => hour >= b.from && hour < b.to);
  const labels = Array.from(new Set(bands.map((b) => b.label)));
  return (
    <View style={{ gap: 8 }}>
      <View style={styles.strip}>
        {bands.map((b, i) => (
          <View key={i} style={{ flex: b.to - b.from, backgroundColor: BAND_COLOR[b.label] }} />
        ))}
        <View style={[styles.nowMarker, { left: `${(hour / 24) * 100}%` }]} />
      </View>
      <View style={styles.hours}>
        {['12 AM', '6 AM', '12 PM', '6 PM', '12 AM'].map((h, i) => (
          <Text key={i} variant="tiny">
            {h}
          </Text>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>
        {labels.map((l) => (
          <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: BAND_COLOR[l] }} />
            <Text variant="tiny">
              {l} · {money(currency, bands.find((b) => b.label === l)!.rate)}/kWh
            </Text>
          </View>
        ))}
      </View>
      {now ? (
        <Text variant="small">
          Now: <Text variant="label">{now.label}</Text> rate until {now.to === 24 ? 'midnight' : `${now.to % 12 || 12} ${now.to < 12 ? 'AM' : 'PM'}`}
        </Text>
      ) : null}
    </View>
  );
}

export default function BillGuardian() {
  const { features, currency, toggleShift, showToast, site } = useHome();
  const e = features?.energy;
  if (!e) return <Screen>{null}</Screen>;

  const maxDay = Math.max(...e.week.map((d) => d.kwh));
  const maxLoad = Math.max(...e.topLoads.map((l) => l.kwh));
  const autoSaving = e.shiftables.filter((s) => s.auto).reduce((sum, s) => sum + s.savingPerMonth, 0);

  return (
    <Screen>
      <ScreenHeader title="Bill Guardian" />
      <ScrollView contentContainerStyle={{ paddingBottom: 48 }}>
        <Card>
          <Text variant="small">Saved this month</Text>
          <Text variant="title" style={{ fontSize: 34, color: colors.lavender }}>
            {money(currency, e.savedThisMonth)}
          </Text>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 4 }}>
            <Stat label="Today" value={money(currency, e.todayCost)} note={`${e.todayKwh} kWh`} />
            <Stat label="This month" value={money(currency, e.monthCost)} note="so far" />
            <Stat label="Forecast" value={money(currency, e.monthForecast)} note="full month" />
          </View>
        </Card>

        <Card title="Last 7 days" action={<Text variant="tiny">kWh</Text>}>
          <View style={styles.chart}>
            {e.week.map((d, i) => (
              <View key={d.day} style={styles.chartCol}>
                <Text variant="tiny" style={{ fontSize: 10 }}>
                  {Math.round(d.kwh)}
                </Text>
                <View style={styles.barArea}>
                  <View
                    style={[
                      styles.chartBar,
                      { height: `${(d.kwh / maxDay) * 100}%`, backgroundColor: i === e.week.length - 1 ? colors.lavenderMid : colors.surfaceActive },
                    ]}
                  />
                </View>
                <Text variant="tiny">{d.day}</Text>
              </View>
            ))}
          </View>
        </Card>

        {e.tariff.length > 1 ? (
          <Card title="Today's tariff" action={<Pill text="Time-of-Day" tone="accent" />}>
            <TariffStrip bands={e.tariff} currency={currency} />
          </Card>
        ) : null}

        <Card
          title={site?.kind === 'business' ? 'Automatic savings' : 'Auto-shift to cheaper hours'}
          action={<Pill text={`${money(currency, autoSaving)}/mo on`} tone="good" />}
        >
          {e.shiftables.map((s) => (
            <View key={s.id} style={styles.shiftRow}>
              <IconBox name={s.icon as IconName} active={s.auto} />
              <View style={{ flex: 1 }}>
                <Text variant="body" style={{ fontSize: 13.5 }}>
                  {s.name}
                </Text>
                <Text variant="small">{s.window}</Text>
                <Text variant="tiny" style={{ color: colors.success, marginTop: 2 }}>
                  Saves ~{money(currency, s.savingPerMonth)}/month
                </Text>
              </View>
              <Switch
                value={s.auto}
                onChange={() => {
                  toggleShift(s.id);
                  showToast(`${s.name}: ${s.auto ? 'IriZ will stop shifting it' : 'IriZ will run it at the cheapest time'}`);
                }}
              />
            </View>
          ))}
        </Card>

        <Card title="Where the energy goes today">
          {e.topLoads.map((l) => (
            <View key={l.name} style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text variant="body" style={{ fontSize: 13 }}>
                  {l.name}
                </Text>
                <Text variant="small">{l.kwh} kWh</Text>
              </View>
              <Bar pct={(l.kwh / maxLoad) * 100} />
            </View>
          ))}
        </Card>

        <Card style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
          <IrizOrb size={26} glow={false} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text variant="label">IriZ tip</Text>
            <Text variant="bodyRegular" style={{ fontSize: 13 }}>
              {e.tip}
            </Text>
          </View>
          <Ionicons name="sparkles-outline" size={16} color={colors.lavender} />
        </Card>
        <Text variant="tiny" style={{ marginHorizontal: 16, marginTop: 12 }}>
          Demo figures. Live numbers come from your energy meter once it is connected.
        </Text>
      </ScrollView>
      <Toast />
    </Screen>
  );
}

const styles = StyleSheet.create({
  strip: { height: 16, borderRadius: 6, overflow: 'hidden', flexDirection: 'row' },
  nowMarker: { position: 'absolute', top: -3, bottom: -3, width: 2, backgroundColor: colors.text, borderRadius: 1 },
  hours: { flexDirection: 'row', justifyContent: 'space-between' },
  chart: { height: 130, flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  chartCol: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
  barArea: { flex: 1, width: '100%', alignItems: 'center', justifyContent: 'flex-end' },
  chartBar: { width: '70%', borderRadius: 6, minHeight: 4 },
  shiftRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
});
