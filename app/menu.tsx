import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Keyboard, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/components/Text';
import { colors, fonts, noOutline } from '@/theme';
import { useHome } from '@/state/HomeContext';
import { type IconName } from '@/components/ui';
import { Avatar } from '@/components/AppIcon';
import { Toast } from '@/components/Toast';
import { useLiveDemo } from '@/services/liveDemo';

type Row = { icon: IconName; title: string; value?: string; onPress: () => void; danger?: boolean };
type Group = { title: string; rows: Row[] };

/** One settings row: plain line icon, title, optional value, chevron. */
function MenuRow({ row, first }: { row: Row; first: boolean }) {
  return (
    <Pressable onPress={row.onPress} style={({ pressed }) => [styles.row, pressed && { backgroundColor: 'rgba(255,255,255,0.04)' }]}>
      <View style={styles.rowIcon}>
        <Ionicons name={row.icon} size={22} color={row.danger ? colors.danger : 'rgba(235,235,245,0.82)'} />
      </View>
      <View style={[styles.rowBody, !first && styles.rowDivider]}>
        <Text style={[styles.rowTitle, row.danger && { color: colors.danger }]} numberOfLines={1}>
          {row.title}
        </Text>
        {row.value ? (
          <Text style={styles.rowValue} numberOfLines={1}>
            {row.value}
          </Text>
        ) : null}
        {!row.danger ? <Ionicons name="chevron-forward" size={17} color="rgba(235,235,245,0.35)" /> : null}
      </View>
    </Pressable>
  );
}

// Menu as a sheet: profile card, place card with a quick action, grouped lists, and a floating search.
export default function Menu() {
  const { system, devices, showToast, signOut, features, site, currency } = useHome();
  const { code: liveCode } = useLiveDemo();
  const [query, setQuery] = useState('');
  const insets = useSafeAreaInsets();
  // Only the search bar follows the keyboard (no whole-screen layout animation), so it moves crisply.
  const lift = useRef(new Animated.Value(0)).current;
  const [keyboard, setKeyboard] = useState(0);
  const moveBar = (to: number, duration: number) =>
    Animated.timing(lift, { toValue: to, duration, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  useEffect(() => {
    const show = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hide = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const a = Keyboard.addListener(show, (e) => {
      const h = e?.endCoordinates?.height ?? 0;
      setKeyboard(h);
      moveBar(-(h - Math.max(insets.bottom, 8) + 8), e?.duration && e.duration > 10 ? e.duration : 220);
    });
    const b = Keyboard.addListener(hide, () => {
      setKeyboard(0);
      moveBar(0, 140);
    });
    return () => {
      a.remove();
      b.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [insets.bottom]);

  const online = devices.filter((d) => d.online).length;
  const owner = features?.members?.find((m) => m.role === 'owner');
  const close = () => (router.canGoBack() ? router.back() : router.navigate('/spaces'));

  const groups: Group[] = useMemo(() => {
    if (!system) return [];
    const attention = features ? features.health.filter((h) => h.status !== 'ok').length : 0;
    return [
      {
        title: 'IriZ services',
        rows: [
          { icon: 'shield-half-outline', title: 'Essentials Shield', onPress: () => router.push('/essentials') },
          site?.kind === 'business'
            ? { icon: 'people-outline', title: 'IriZ for Spaces', onPress: () => router.push('/requests') }
            : { icon: 'heart-outline', title: 'Care mode', value: features?.care?.name, onPress: () => router.push('/care') },
          { icon: 'newspaper-outline', title: 'Weekly digest', onPress: () => router.push('/digest') },
          { icon: 'pulse-outline', title: 'System health', value: attention ? `${attention} to check` : 'All good', onPress: () => router.push('/health') },
          { icon: 'people-circle-outline', title: 'Members & access', onPress: () => router.push('/members') },
        ],
      },
      {
        title: 'Home system',
        rows: [
          {
            icon: 'hardware-chip-outline',
            title: system.controller.name,
            value: `${system.controller.deviceCount} devices`,
            onPress: () => showToast(`${online} devices online`),
          },
          { icon: 'shield-checkmark-outline', title: 'Warranties', value: `${system.warrantiesExpiring} expiring`, onPress: () => showToast('Warranty list coming soon') },
          { icon: 'document-text-outline', title: 'Drawings', value: system.drawings, onPress: () => showToast('Opening drawings needs the cloud API') },
          { icon: 'construct-outline', title: 'Last service', value: system.lastService, onPress: () => showToast('Your uBIQ team has been notified') },
        ],
      },
      {
        title: 'Presentation',
        rows: [
          {
            icon: 'tv-outline',
            title: 'Live demo screen',
            value: liveCode ? 'Connected' : 'Off',
            onPress: () => router.push('/live'),
          },
        ],
      },
      {
        title: 'Support',
        rows: [
          { icon: 'logo-whatsapp', title: 'Contact uBIQ', value: 'WhatsApp', onPress: () => showToast('Opening WhatsApp support') },
          { icon: 'language-outline', title: 'App language', value: 'English', onPress: () => showToast('Tamil, Hindi and Arabic are coming soon') },
          {
            icon: 'log-out-outline',
            title: 'Sign out',
            danger: true,
            onPress: () => {
              signOut();
              router.replace('/sign-in');
            },
          },
        ],
      },
    ];
  }, [system, features, site, currency, online, showToast, signOut]);

  const q = query.trim().toLowerCase();
  const shown = q
    ? groups.map((g) => ({ ...g, rows: g.rows.filter((r) => r.title.toLowerCase().includes(q)) })).filter((g) => g.rows.length)
    : groups;

  if (!system) return <View style={styles.root} />;

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <View style={styles.header}>
          <Pressable onPress={close} hitSlop={10} style={styles.close} accessibilityLabel="Close menu">
            <Ionicons name="close" size={22} color={colors.text} />
          </Pressable>
          <Text style={styles.headerTitle}>Menu</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: 130 }} keyboardShouldPersistTaps="handled">
          {!q && (
            <>
              {/* Profile */}
              <Pressable onPress={() => router.push('/members')} style={styles.profile}>
                <Avatar name={owner?.name ?? 'You'} size={44} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.profileName}>{owner?.name ?? 'You'}</Text>
                  <Text style={styles.profileSub}>Owner · {site?.name ?? system.homeName}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="rgba(235,235,245,0.35)" />
              </Pressable>

              {/* Place card with a quick action */}
              <Text style={styles.groupTitle}>Your place</Text>
              <View style={styles.placeCard}>
                <Ionicons name={site?.kind === 'business' ? 'business-outline' : 'home-outline'} size={22} color={colors.text} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.placeTitle}>{system.homeName}</Text>
                  <Text style={styles.placeSub}>
                    {online} of {devices.length} devices online
                  </Text>
                </View>
                <Pressable onPress={() => router.push('/sites')} style={styles.placeBtn}>
                  <Text style={styles.placeBtnText}>Switch</Text>
                </Pressable>
              </View>
            </>
          )}

          {shown.map((g) => (
            <View key={g.title}>
              <Text style={styles.groupTitle}>{g.title}</Text>
              <View style={styles.group}>
                {g.rows.map((r, i) => (
                  <MenuRow key={r.title} row={r} first={i === 0} />
                ))}
              </View>
            </View>
          ))}

          {q && !shown.length ? <Text style={styles.empty}>No results for "{query}"</Text> : null}
        </ScrollView>

        {/* Floating search */}
        {/* Rides on top of the keyboard while typing, so the search field is always visible. */}
        <Animated.View
          style={[styles.searchWrap, { paddingBottom: Math.max(insets.bottom, 8), transform: [{ translateY: lift }] }]}
          pointerEvents="box-none"
        >
          <View style={styles.searchRow}>
          <View style={styles.search}>
            <Ionicons name="search" size={20} color="rgba(235,235,245,0.55)" />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search menu"
              placeholderTextColor="rgba(235,235,245,0.4)"
              style={[styles.searchInput, noOutline]}
              returnKeyType="search"
            />
          </View>
          {/* Close search: clears the text and hides the keyboard. */}
          {keyboard || query ? (
            <Pressable
              onPress={() => {
                moveBar(0, 140); // drop right away, don't wait for the keyboard
                setKeyboard(0);
                setQuery('');
                Keyboard.dismiss();
              }}
              style={styles.searchClose}
              accessibilityLabel="Close search"
            >
              <Ionicons name="close" size={22} color={colors.text} />
            </Pressable>
          ) : null}
          </View>
        </Animated.View>
      </SafeAreaView>
      <Toast lift={62} />
    </View>
  );
}

const CARD = '#1E1E21';

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#111113' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 6, paddingBottom: 10 },
  close: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2A2A2E',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Brand type (ubiqautomation.com): Plus Jakarta Sans, light display weight with tight tracking,
  // regular body, medium for small labels and buttons.
  headerTitle: { fontFamily: fonts.light, fontSize: 20, letterSpacing: -0.5, color: colors.text },

  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 16,
    marginTop: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 22,
    backgroundColor: CARD,
  },
  profileName: { fontFamily: fonts.light, fontSize: 19, letterSpacing: -0.4, color: colors.text },
  profileSub: { fontFamily: fonts.regular, fontSize: 13.5, color: 'rgba(235,235,245,0.55)', marginTop: 1 },

  groupTitle: { fontFamily: fonts.medium, fontSize: 13.5, color: 'rgba(235,235,245,0.55)', marginTop: 26, marginBottom: 10, marginHorizontal: 34 },

  placeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 16,
    paddingVertical: 11,
    paddingLeft: 16,
    paddingRight: 11,
    borderRadius: 22,
    backgroundColor: CARD,
  },
  placeTitle: { fontFamily: fonts.medium, fontSize: 15, color: colors.text },
  placeSub: { fontFamily: fonts.regular, fontSize: 13, color: 'rgba(235,235,245,0.55)', marginTop: 1 },
  placeBtn: { backgroundColor: '#F4F4F6', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
  placeBtnText: { fontFamily: fonts.medium, fontSize: 13, color: '#111113' },

  group: { marginHorizontal: 16, borderRadius: 26, backgroundColor: CARD, overflow: 'hidden' },
  // Same inset, icon column and gap as the Alerts list; single-line rows sit at 52 pt.
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16, gap: 12 },
  rowIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  rowBody: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 52, paddingRight: 16 },
  rowDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.1)' },
  rowTitle: { flex: 1, fontFamily: fonts.regular, fontSize: 15.5, color: colors.text },
  rowValue: { fontFamily: fonts.regular, fontSize: 14, color: 'rgba(235,235,245,0.5)', maxWidth: 150 },

  empty: { textAlign: 'center', marginTop: 40, fontFamily: fonts.regular, fontSize: 14, color: 'rgba(235,235,245,0.5)' },

  searchWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 18, paddingBottom: 8 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  searchClose: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(44,44,48,0.97)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  search: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 52,
    borderRadius: 26,
    paddingHorizontal: 18,
    backgroundColor: 'rgba(44,44,48,0.97)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.14)',
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  searchInput: { flex: 1, fontFamily: fonts.regular, fontSize: 16, color: colors.text },
});
