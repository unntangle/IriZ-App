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
const ORDER = ['spaces', 'scenes', 'iriz', 'alerts'] as const;

const TABS: Record<string, { label: string; icon: keyof typeof Ionicons.glyphMap; iconActive: keyof typeof Ionicons.glyphMap }> = {
  spaces: { label: 'Home', icon: 'home-outline', iconActive: 'home' },
  scenes: { label: 'Scenes', icon: 'sparkles-outline', iconActive: 'sparkles' },
  iriz: { label: 'IriZ', icon: 'ellipse', iconActive: 'ellipse' },
  alerts: { label: 'Alerts', icon: 'notifications-outline', iconActive: 'notifications' },
};

const ACTIVE = colors.lavenderMid;
const INACTIVE = '#8E8E93';

export function TabBar(_props: unknown) {
  const pathname = usePathname();
  const { alerts } = useHome();
  const openAlerts = alerts.filter((a) => !a.resolved && a.severity !== 'info').length;

  return (
    <SafeAreaView edges={['bottom']} style={styles.bar}>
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
          <Pressable key={name} onPress={onPress} style={styles.item} accessibilityRole="tab" accessibilityState={{ selected: focused }}>
            <View style={styles.iconWrap}>
              {isIriz ? (
                <View style={{ opacity: focused ? 1 : 0.6 }}>
                  <IrizAvatar size={26} />
                </View>
              ) : (
                <Ionicons name={focused ? tab.iconActive : tab.icon} size={24} color={focused ? ACTIVE : INACTIVE} />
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(18,18,20,0.96)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(84,84,88,0.65)',
    paddingTop: 7,
    paddingBottom: 4,
  },
  item: { flex: 1, alignItems: 'center', gap: 2 },
  iconWrap: { height: 28, minWidth: 30, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.medium, fontSize: 10.5, letterSpacing: 0.1 },
  badge: {
    position: 'absolute',
    top: -3,
    right: -9,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 5,
    backgroundColor: '#FF453A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14, color: '#FFFFFF' },
});
