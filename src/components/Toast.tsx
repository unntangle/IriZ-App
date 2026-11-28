import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts } from '@/theme';
import { useHome } from '@/state/HomeContext';
import { IrizOrb } from './IrizOrb';
import { Text } from './Text';

/** "Water heater: IriZ will stop shifting it" → title "Water heater", body "IriZ will stop shifting it". */
function split(text: string): { title: string; body: string } {
  const i = text.indexOf(':');
  if (i > 0 && i < 40) {
    const body = text.slice(i + 1).trim();
    return { title: text.slice(0, i).trim(), body: body.charAt(0).toUpperCase() + body.slice(1) };
  }
  return { title: 'IriZ', body: text };
}

// In-app IriZ confirmation: a compact graphite card that rises from the bottom, just above the
// tab dock (or near the bottom edge on pages without one), so it never covers the header or the
// control you just used. Auto-dismisses.
export function Toast({ aboveTabBar = false, lift = 0 }: { aboveTabBar?: boolean; lift?: number }) {
  const { toast } = useHome();
  const insets = useSafeAreaInsets();
  const anim = useRef(new Animated.Value(0)).current;
  const last = useRef<string>('');
  if (toast?.text) last.current = toast.text;

  useEffect(() => {
    if (toast) {
      Animated.spring(anim, { toValue: 1, damping: 18, stiffness: 220, mass: 0.9, useNativeDriver: true }).start();
    } else {
      Animated.timing(anim, { toValue: 0, duration: 200, easing: Easing.in(Easing.quad), useNativeDriver: true }).start();
    }
  }, [toast, anim]);

  const { title, body } = split(last.current);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.wrap,
        {
          bottom: insets.bottom + (aboveTabBar ? 92 : 18) + lift,
          // On tab screens, stay clear of the round + button on the right.
          right: aboveTabBar ? 84 : 14,
          opacity: anim,
          transform: [
            { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) },
            { scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1] }) },
          ],
        },
      ]}
    >
      <View style={styles.card}>
        <IrizOrb size={28} glow={false} />
        <View style={{ flex: 1 }}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.body} numberOfLines={2}>
            {body}
          </Text>
        </View>
        <View style={styles.done}>
          <Ionicons name="checkmark" size={17} color="#5BD18F" />
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 14, right: 14, alignItems: 'center', zIndex: 50 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    alignSelf: 'stretch',
    backgroundColor: '#1C1C1F',
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.09)',
    paddingVertical: 10,
    paddingLeft: 10,
    paddingRight: 12,
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  // Confirmation text in green, on the neutral card.
  title: { fontFamily: fonts.medium, fontSize: 13.5, lineHeight: 17, color: '#5BD18F' },
  body: { fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 16, color: 'rgba(91,209,143,0.78)', marginTop: 1 },
  done: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
