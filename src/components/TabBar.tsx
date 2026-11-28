import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { router, usePathname } from 'expo-router';
import { colors, fonts } from '@/theme';
import { useHome } from '@/state/HomeContext';
import { Text } from './Text';
import { IrizAvatar } from './IrizOrb';

// Navigation uses expo-router directly, so the bar works whatever props the Tabs navigator passes.
const ORDER = ['spaces', 'scenes', 'iriz', 'energy', 'alerts'] as const;

const TABS: Record<string, { label: string; icon: keyof typeof Ionicons.glyphMap; iconActive: keyof typeof Ionicons.glyphMap }> = {
  spaces: { label: 'Home', icon: 'home-outline', iconActive: 'home' },
  scenes: { label: 'Scenes', icon: 'color-palette-outline', iconActive: 'color-palette' },
  iriz: { label: 'IriZ', icon: 'ellipse', iconActive: 'ellipse' },
  energy: { label: 'Energy', icon: 'flash-outline', iconActive: 'flash' },
  alerts: { label: 'Alerts', icon: 'notifications-outline', iconActive: 'notifications' },
};

const ACTIVE = '#FFFFFF';
const INACTIVE = 'rgba(235,235,245,0.45)';

export function TabBar(_props: unknown) {
  const pathname = usePathname();
  const { alerts } = useHome();
  const openAlerts = alerts.filter((a) => !a.resolved && a.severity !== 'info').length;

  return (
    <SafeAreaView edges={['bottom']} style={styles.wrap}>
      <View style={styles.bar}>
      {ORDER.map((name) => {
        const tab = TABS[name];
        const focused = pathname === `/${name}` || pathname.startsWith(`/${name}/`);
        const isIriz = name === 'iriz';

        const onPress = () => {
          if (focused) return;
          Haptics.selectionAsync().catch(() => {});
          router.navigate(`/${name}`);
        };

        return (
          <Pressable key={name} onPress={onPress} style={[styles.item, focused && styles.itemOn]} accessibilityRole="tab" accessibilityState={{ selected: focused }}>
            <View style={styles.iconWrap}>
              {isIriz ? (
                <View style={{ opacity: focused ? 1 : 0.6 }}>
                  <IrizAvatar size={34} animated={focused} />
                </View>
              ) : (
                <Ionicons name={focused ? tab.iconActive : tab.icon} size={21} color={focused ? ACTIVE : INACTIVE} />
              )}
              {name === 'alerts' && openAlerts > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{openAlerts}</Text>
                </View>
              )}
            </View>
            <Text style={[styles.label, { color: focused ? ACTIVE : INACTIVE }]}>{tab.label}</Text>
          </Pressable>
        );
      })}
      </View>
    </SafeAreaView>
  );
}

// Floating dock: a rounded graphite capsule above the home indicator; the active tab sits on a soft neutral pill.
const styles = StyleSheet.create({
  wrap: { backgroundColor: colors.bgPhone, paddingHorizontal: 12, paddingTop: 6 },
  bar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(28,28,31,0.97)',
    borderRadius: 26,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    paddingVertical: 6,
    paddingHorizontal: 6,
    marginBottom: 4,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  item: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 6, borderRadius: 20 },
  // Active tab: a soft capsule around icon and label together.
  itemOn: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  iconWrap: { height: 30, minWidth: 30, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.medium, fontSize: 10, letterSpacing: 0.1 },
  badge: {
    position: 'absolute',
    top: -2,
    right: 2,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: '#FF7A70',
    borderWidth: 2,
    borderColor: 'rgba(28,28,31,1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontFamily: fonts.medium, fontSize: 10, lineHeight: 12, color: '#FFFFFF' },
});
