import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, View } from 'react-native';

// The official IriZ mascot (exported from ubiqautomation.com), with a soft breathing glow.
const BUDDY = require('../../assets/brand/iriz-buddy.png');
const RATIO = 145 / 132;

export function IrizOrb({
  size = 64,
  glow = true,
  listening = false,
}: {
  size?: number;
  glow?: boolean;
  listening?: boolean;
}) {
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!glow && !listening) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: listening ? 650 : 2200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: listening ? 650 : 2200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [glow, listening, pulse]);

  const h = size * RATIO;
  const glowScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1.05, listening ? 1.45 : 1.25] });
  const glowOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.25, listening ? 0.55 : 0.4] });
  const bodyScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, listening ? 1.06 : 1.02] });

  return (
    <View style={{ width: size, height: h, alignItems: 'center', justifyContent: 'flex-end' }}>
      {glow || listening ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            bottom: 0,
            width: size * 0.9,
            height: size * 0.9,
            borderRadius: size,
            backgroundColor: '#B47CF0',
            opacity: glowOpacity,
            transform: [{ scale: glowScale }],
          }}
        />
      ) : null}
      <Animated.Image
        source={BUDDY}
        style={{ width: size, height: h, transform: [{ scale: bodyScale }] }}
        resizeMode="contain"
        accessibilityLabel="IriZ"
      />
    </View>
  );
}

// Static version for very small spots (tab bar, avatar) where animation is not needed.
export function IrizAvatar({ size = 20 }: { size?: number }) {
  return <Image source={BUDDY} style={{ width: size, height: size * RATIO }} resizeMode="contain" />;
}
