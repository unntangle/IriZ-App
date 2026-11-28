import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import type { Device, DeviceAction } from '@/data/types';
import { colors, radius } from '@/theme';
import { Text } from './Text';
import { AccessoryIcon, sys } from './AppIcon';

const TINT: Record<Device['kind'], string> = {
  light: sys.yellow,
  dimmer: sys.yellow,
  curtain: sys.purple,
  ac: sys.cyan,
  lock: sys.green,
  valve: sys.blue,
};

const ICONS: Record<Device['kind'], keyof typeof Ionicons.glyphMap> = {
  light: 'bulb-outline',
  dimmer: 'sunny-outline',
  curtain: 'browsers-outline',
  ac: 'snow-outline',
  lock: 'lock-closed-outline',
  valve: 'water-outline',
};

function Toggle({ value, onChange, disabled }: { value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <Pressable
      disabled={disabled}
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      style={[styles.toggle, value && styles.toggleOn, disabled && { opacity: 0.4 }]}
    >
      <View style={[styles.knob, value && styles.knobOn]} />
    </Pressable>
  );
}

function Stepper({ value, unit, onMinus, onPlus }: { value: string; unit?: string; onMinus: () => void; onPlus: () => void }) {
  return (
    <View style={styles.stepper}>
      <Pressable onPress={onMinus} style={styles.stepBtn} hitSlop={6} accessibilityLabel="Decrease">
        <Ionicons name="remove" size={16} color={colors.text} />
      </Pressable>
      <Text variant="h2" style={{ minWidth: 56, textAlign: 'center' }}>
        {value}
        {unit ? <Text variant="small">{unit}</Text> : null}
      </Text>
      <Pressable onPress={onPlus} style={styles.stepBtn} hitSlop={6} accessibilityLabel="Increase">
        <Ionicons name="add" size={16} color={colors.text} />
      </Pressable>
    </View>
  );
}

function Segments({ options, onSelect }: { options: { label: string; active: boolean; onPress: () => void }[]; onSelect?: () => void }) {
  return (
    <View style={styles.segments}>
      {options.map((o) => (
        <Pressable
          key={o.label}
          onPress={() => {
            onSelect?.();
            o.onPress();
          }}
          style={[styles.segment, o.active && styles.segmentActive]}
        >
          <Text variant="label" style={{ color: o.active ? colors.textOnLight : colors.textSoft }}>
            {o.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

function statusText(d: Device): string {
  if (!d.online) return 'Offline';
  switch (d.kind) {
    case 'light':
      return d.on ? 'On' : 'Off';
    case 'dimmer':
      return d.on ? `On · ${d.level ?? 100}%` : 'Off';
    case 'curtain':
      return d.level === 0 ? 'Closed' : d.level === 100 ? 'Open' : `${d.level}% open`;
    case 'ac':
      return d.on ? `Cooling to ${d.setpoint}°C` : 'Off';
    case 'lock':
      return d.secured ? 'Locked' : 'Unlocked';
    case 'valve':
      return d.secured ? 'Closed' : 'Open';
  }
}

export function DeviceCard({ device, onAction }: { device: Device; onAction: (a: DeviceAction) => void }) {
  const d = device;
  const tap = (a: DeviceAction) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onAction(a);
  };
  const active = d.kind === 'lock' || d.kind === 'valve' ? !!d.secured : d.kind === 'curtain' ? (d.level ?? 0) > 0 : !!d.on;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <AccessoryIcon name={ICONS[d.kind]} on={active} color={TINT[d.kind]} size={40} />
        <View style={{ flex: 1 }}>
          <Text variant="body" style={{ fontSize: 15.5, fontFamily: 'PlusJakartaSans_500Medium' }}>
            {d.name}
          </Text>
          <Text variant="small">{statusText(d)}</Text>
        </View>
        {d.protected ? (
          <View style={styles.protectedPill}>
            <Ionicons name="shield-checkmark-outline" size={12} color={colors.lavender} />
            <Text variant="tiny" style={{ color: colors.lavender }}>
              Installer
            </Text>
          </View>
        ) : (d.kind === 'light' || d.kind === 'dimmer' || d.kind === 'ac') && (
          <Toggle value={!!d.on} disabled={!d.online} onChange={(on) => tap({ type: 'power', deviceId: d.id, on })} />
        )}
      </View>

      {d.kind === 'dimmer' && d.on && (
        <View style={styles.body}>
          <View style={styles.levelTrack}>
            <View style={[styles.levelFill, { width: `${d.level ?? 0}%` }]} />
          </View>
          <Stepper
            value={`${d.level ?? 0}`}
            unit="%"
            onMinus={() => tap({ type: 'level', deviceId: d.id, level: Math.max(10, (d.level ?? 0) - 10) })}
            onPlus={() => tap({ type: 'level', deviceId: d.id, level: Math.min(100, (d.level ?? 0) + 10) })}
          />
        </View>
      )}

      {d.kind === 'ac' && d.on && (
        <View style={styles.body}>
          <Text variant="small" style={{ flex: 1 }}>
            Mode · {d.acMode ?? 'cool'}
          </Text>
          <Stepper
            value={`${d.setpoint ?? 24}`}
            unit="°C"
            onMinus={() => tap({ type: 'setpoint', deviceId: d.id, setpoint: (d.setpoint ?? 24) - 1 })}
            onPlus={() => tap({ type: 'setpoint', deviceId: d.id, setpoint: (d.setpoint ?? 24) + 1 })}
          />
        </View>
      )}

      {d.kind === 'curtain' && (
        <Segments
          options={[
            { label: 'Open', active: d.level === 100, onPress: () => tap({ type: 'level', deviceId: d.id, level: 100 }) },
            { label: 'Half', active: d.level === 50, onPress: () => tap({ type: 'level', deviceId: d.id, level: 50 }) },
            { label: 'Close', active: d.level === 0, onPress: () => tap({ type: 'level', deviceId: d.id, level: 0 }) },
          ]}
        />
      )}

      {d.kind === 'lock' && (
        <Segments
          options={[
            { label: 'Lock', active: !!d.secured, onPress: () => tap({ type: 'secure', deviceId: d.id, secured: true }) },
            { label: 'Unlock', active: !d.secured, onPress: () => tap({ type: 'secure', deviceId: d.id, secured: false }) },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 26,
    padding: 16,
    gap: 12,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  // Compact switch: 42 x 25 track, 21 pt knob.
  toggle: {
    width: 42,
    height: 25,
    borderRadius: 13,
    backgroundColor: 'rgba(120,120,128,0.32)',
    padding: 2,
    justifyContent: 'center',
  },
  toggleOn: { backgroundColor: '#2EAF6A' },
  knob: {
    width: 21,
    height: 21,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 2.5,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  knobOn: { alignSelf: 'flex-end' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surfaceActive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelTrack: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.surfaceActive, overflow: 'hidden' },
  levelFill: { height: 6, backgroundColor: sys.yellow },
  segments: { flexDirection: 'row', backgroundColor: colors.surfaceLow, borderRadius: radius.pill, padding: 3 },
  segment: { flex: 1, paddingVertical: 8, borderRadius: radius.pill, alignItems: 'center' },
  segmentActive: { backgroundColor: colors.text },
  protectedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(123,44,191,0.2)',
  },
});
