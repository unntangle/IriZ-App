import React, { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { Toast } from '@/components/Toast';
import { Card, IconBox, Pill, ScreenHeader, type IconName } from '@/components/ui';
import { Avatar } from '@/components/AppIcon';
import { colors, fonts, noOutline, radius } from '@/theme';
import { useHome } from '@/state/HomeContext';
import type { Role } from '@/data/types';

const ROLE: Record<Role, { label: string; icon: IconName; can: string }> = {
  owner: { label: 'Owner', icon: 'key-outline', can: 'Everything, including members and billing' },
  family: { label: 'Family', icon: 'home-outline', can: 'All rooms and scenes, no settings' },
  staff: { label: 'Staff', icon: 'briefcase-outline', can: 'Only their rooms, only in their hours' },
  guest: { label: 'Guest', icon: 'time-outline', can: 'Chosen rooms until a set date' },
};

export default function Members() {
  const { features, spaces, addMember, removeMember, showToast } = useHome();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState<Role>('family');
  const [rooms, setRooms] = useState<string[]>([]);
  const members = features?.members ?? [];

  const save = () => {
    if (!name.trim()) return;
    addMember({
      name: name.trim(),
      role,
      rooms: role === 'family' || rooms.length === 0 ? 'all' : rooms,
      schedule: role === 'staff' ? 'Mon–Sat, 9 AM–6 PM' : role === 'guest' ? 'For 3 days' : undefined,
    });
    showToast(`Invite sent to ${name.trim()}`);
    setName('');
    setRooms([]);
    setAdding(false);
  };

  return (
    <Screen>
      <ScreenHeader
        title="Members & access"
        right={
          <Pressable onPress={() => setAdding((v) => !v)} hitSlop={10} accessibilityLabel="Add member">
            <Ionicons name={adding ? 'close' : 'person-add-outline'} size={19} color={colors.lavender} />
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        {adding ? (
          <Card title="Invite someone">
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Name or mobile number"
              placeholderTextColor={colors.textFaint}
              selectionColor={colors.lavenderMid}
              style={{
                ...noOutline,
                height: 46,
                borderRadius: radius.md,
                backgroundColor: colors.surfaceLow,
                color: colors.text,
                fontFamily: fonts.medium,
                paddingHorizontal: 12,
              }}
            />
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {(['family', 'staff', 'guest'] as Role[]).map((r) => (
                <Pressable
                  key={r}
                  onPress={() => setRole(r)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: radius.pill,
                    backgroundColor: role === r ? colors.text : colors.surfaceActive,
                  }}
                >
                  <Text variant="label" style={{ color: role === r ? colors.textOnLight : colors.text }}>
                    {ROLE[r].label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text variant="small">{ROLE[role].can}</Text>
            {role !== 'family' ? (
              <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                {spaces.map((s) => {
                  const on = rooms.includes(s.name);
                  return (
                    <Pressable
                      key={s.id}
                      onPress={() => setRooms((r) => (on ? r.filter((x) => x !== s.name) : [...r, s.name]))}
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: radius.pill,
                        borderWidth: 1,
                        borderColor: on ? colors.lavenderMid : colors.border,
                      }}
                    >
                      <Text variant="tiny" style={{ color: on ? colors.lavender : colors.textSoft }}>
                        {s.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
            <Pressable
              onPress={save}
              style={{ height: 44, borderRadius: radius.md, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text variant="label" style={{ color: colors.textOnLight }}>
                Send invite
              </Text>
            </Pressable>
          </Card>
        ) : null}

        <Card>
          {members.map((m) => (
            <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 }}>
              <Avatar name={m.name} icon={m.role === 'guest' ? 'time' : undefined} />
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text variant="body" style={{ fontSize: 15.5 }}>
                    {m.name}
                  </Text>
                  {m.you ? <Pill text="You" tone="accent" /> : null}
                </View>
                <Text variant="small" numberOfLines={1}>
                  {ROLE[m.role].label} · {m.rooms === 'all' ? 'All rooms' : m.rooms.join(', ')}
                </Text>
                {m.schedule ? <Text variant="tiny">{m.schedule}</Text> : null}
              </View>
              {!m.you ? (
                <Pressable
                  onPress={() => {
                    removeMember(m.id);
                    showToast(`${m.name} removed`);
                  }}
                  hitSlop={8}
                  accessibilityLabel={`Remove ${m.name}`}
                >
                  <Ionicons name="remove-circle-outline" size={20} color={colors.textMuted} />
                </Pressable>
              ) : null}
            </View>
          ))}
        </Card>
        <Text variant="tiny" style={{ marginHorizontal: 16, marginTop: 12 }}>
          Access rules are enforced on your uBIQ controller, so they apply even without internet.
        </Text>
      </ScrollView>
      <Toast />
    </Screen>
  );
}
