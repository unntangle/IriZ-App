import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

// IriZ's “I'm listening” glow, in the spirit of Siri: a band of colour that flows around the
// edges of the screen.
//   listening  slow swirl; the glow swells with your voice (mic level)
//   thinking   faster swirl with a gentle breathing pulse
//   off        fades away
//
// How it's drawn without SVG or blur: one big multi-colour gradient spins around the centre of
// the screen; four thin “windows” along the edges show only its outer rim. A few rims of growing
// width and falling opacity are stacked to give the soft inward glow.

export type GlowMode = 'off' | 'listening' | 'thinking';

/* One glow for the whole app, drawn over every screen (and the tab bar) from the root layout. */
let current: { mode: GlowMode; level?: Animated.Value } = { mode: 'off' };
const listeners = new Set<() => void>();
export function setGlow(mode: GlowMode, level?: Animated.Value) {
  if (current.mode === mode && current.level === level) return;
  current = { mode, level };
  listeners.forEach((l) => l());
}
export function AppSiriGlow() {
  const g = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => current,
  );
  return <SiriGlow mode={g.mode} level={g.level} radius={54} />;
}

const COLORS = ['#7B61FF', '#C455F5', '#FF5DA2', '#FF9F5A', '#3AA0FF', '#00D4C8', '#7B61FF'] as const;
const LAYERS = [
  { w: 4, o: 1 },
  { w: 12, o: 0.5 },
  { w: 26, o: 0.2 },
  { w: 48, o: 0.09 },
];

export function SiriGlow({ mode, level, radius = 52 }: { mode: GlowMode; level?: Animated.Value; radius?: number }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const show = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(mode !== 'off');

  // fade in / out
  useEffect(() => {
    if (mode !== 'off') setMounted(true);
    const a = Animated.timing(show, { toValue: mode === 'off' ? 0 : 1, duration: mode === 'off' ? 450 : 300, easing: Easing.out(Easing.quad), useNativeDriver: true });
    a.start(({ finished }) => finished && mode === 'off' && setMounted(false));
    return () => a.stop();
  }, [mode, show]);

  // swirl: carry on from where it is, faster while thinking
  useEffect(() => {
    if (mode === 'off') return;
    let loop: Animated.CompositeAnimation | undefined;
    spin.stopAnimation((v) => {
      const from = v % 1;
      spin.setValue(from);
      loop = Animated.loop(Animated.timing(spin, { toValue: from + 1, duration: mode === 'thinking' ? 1500 : 4200, easing: Easing.linear, useNativeDriver: true }));
      loop.start();
    });
    return () => loop?.stop();
  }, [mode, spin]);

  // breathing while thinking
  useEffect(() => {
    if (mode !== 'thinking') {
      pulse.setValue(0.35);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 650, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.2, duration: 650, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [mode, pulse]);

  const { w: W, h: H } = size;
  const S = Math.ceil(Math.hypot(W, H) * 1.05);
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const drive = mode === 'listening' && level ? level : pulse;

  const strips = (t: number) => [
    { left: 0, top: 0, width: W, height: t },
    { left: 0, top: H - t, width: W, height: t },
    { left: 0, top: t, width: t, height: H - 2 * t },
    { left: W - t, top: t, width: t, height: H - 2 * t },
  ];

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {mounted && W > 0 ? (
        <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden', opacity: show }]}>
          {LAYERS.map((layer, i) => {
            // inner rims are steady; the outer, softer ones swell with the voice or breathe while thinking
            const opacity = i === 0 ? layer.o : Animated.multiply(drive, layer.o * 1.6);
            return (
              <Animated.View key={i} style={[StyleSheet.absoluteFill, { opacity }]}>
                {strips(layer.w).map((r, k) => (
                  <View key={k} style={{ position: 'absolute', ...r, overflow: 'hidden' }}>
                    <Animated.View
                      style={{
                        position: 'absolute',
                        width: S,
                        height: S,
                        left: W / 2 - S / 2 - r.left,
                        top: H / 2 - S / 2 - r.top,
                        transform: [{ rotate }],
                      }}
                    >
                      <LinearGradient colors={COLORS} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
                    </Animated.View>
                  </View>
                ))}
              </Animated.View>
            );
          })}
        </Animated.View>
      ) : null}
    </View>
  );
}
