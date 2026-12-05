import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Logo } from './IrizOrb';
import { fonts } from '@/theme';

// App-opening animation (about 2.3 s), shown over the app on every cold start.
//
//   0.00 s  the IriZ head springs up out of the dark, a violet halo blooms behind it
//   0.45 s  IriZ wakes: eyes open (light haptic tap), two soft rings ripple outward
//   0.65 s  “IriZ” rises in, then “uBIQ SMART AUTOMATION”
//   0.80 s  a quick glance left and right, then a blink
//   1.85 s  everything lifts and fades away, revealing the app
//
// The background matches the native launch screen (#050507), so there is no flash between the two.
// With Reduce Motion on, it is a short, still fade.

const BG = '#050507';
const SIZE = 128;
const VIOLET = '#7B46D6';

export function LaunchIntro({ onDone }: { onDone: () => void }) {
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  const v = useRef({
    head: new Animated.Value(0),
    eyes: new Animated.Value(0.08),
    look: new Animated.Value(0),
    halo: new Animated.Value(0),
    ring1: new Animated.Value(0),
    ring2: new Animated.Value(0),
    word: new Animated.Value(0),
    tag: new Animated.Value(0),
    out: new Animated.Value(0),
  }).current;

  useEffect(() => {
    let anim: Animated.CompositeAnimation | undefined;
    let hap: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;

    const ease = Easing.bezier(0.22, 1, 0.36, 1);
    const t = (val: Animated.Value, to: number, duration: number, easing = ease) =>
      Animated.timing(val, { toValue: to, duration, easing, useNativeDriver: true });
    const at = (ms: number, a: Animated.CompositeAnimation) => Animated.sequence([Animated.delay(ms), a]);

    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (cancelled) return;
        if (reduce) {
          v.head.setValue(1);
          v.eyes.setValue(1);
          v.word.setValue(1);
          v.tag.setValue(1);
          anim = Animated.sequence([Animated.delay(700), t(v.out, 1, 300, Easing.linear)]);
        } else {
          anim = Animated.parallel([
            Animated.spring(v.head, { toValue: 1, friction: 6, tension: 55, useNativeDriver: true }),
            t(v.halo, 1, 700),
            // wake up
            at(450, t(v.eyes, 1, 200, Easing.out(Easing.back(2)))),
            at(450, t(v.ring1, 1, 950, Easing.out(Easing.cubic))),
            at(620, t(v.ring2, 1, 950, Easing.out(Easing.cubic))),
            // wordmark
            at(650, t(v.word, 1, 480)),
            at(850, t(v.tag, 1, 480)),
            // a curious glance, then a blink
            at(
              800,
              Animated.sequence([
                t(v.look, -0.55, 180),
                Animated.delay(90),
                t(v.look, 0.5, 220),
                Animated.delay(70),
                t(v.look, 0, 170),
                Animated.delay(60),
                t(v.eyes, 0.1, 80, Easing.out(Easing.quad)),
                t(v.eyes, 1, 120, Easing.out(Easing.quad)),
              ]),
            ),
            // reveal the app
            at(1850, t(v.out, 1, 420, Easing.in(Easing.cubic))),
          ]);
          hap = setTimeout(() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          }, 470);
        }
        anim.start(() => doneRef.current());
      });

    return () => {
      cancelled = true;
      if (hap) clearTimeout(hap);
      anim?.stop();
    };
  }, [v]);

  const headScale = Animated.add(
    v.head.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }),
    v.out.interpolate({ inputRange: [0, 1], outputRange: [0, 0.35] }),
  );
  const headOpacity = v.head.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] });
  const lift = v.out.interpolate({ inputRange: [0, 1], outputRange: [0, -18] });

  const ring = (val: Animated.Value) => ({
    opacity: val.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.55, 0] }),
    transform: [{ scale: val.interpolate({ inputRange: [0, 1], outputRange: [0.7, 2.6] }) }],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.root, { opacity: v.out.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }]}
    >
      <Animated.View style={{ alignItems: 'center', transform: [{ translateY: lift }] }}>
        <View style={styles.headWrap}>
          {/* soft violet glow: many faint discs stacked, brightest at the centre */}
          <Animated.View
            style={[
              styles.glow,
              {
                opacity: v.halo,
                transform: [{ scale: v.halo.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }],
              },
            ]}
          >
            {GLOW.map((d) => (
              <View key={d} style={[styles.glowDisc, { width: d, height: d, borderRadius: d / 2 }]} />
            ))}
          </Animated.View>
          {/* ripples */}
          <Animated.View style={[styles.ring, ring(v.ring1)]} />
          <Animated.View style={[styles.ring, ring(v.ring2)]} />
          {/* IriZ */}
          <Animated.View style={{ opacity: headOpacity, transform: [{ scale: headScale }] }}>
            <Logo size={SIZE} eyes={v.eyes} look={v.look} glow />
          </Animated.View>
        </View>

        <Animated.Text
          style={[
            styles.word,
            {
              opacity: v.word,
              transform: [{ translateY: v.word.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
            },
          ]}
        >
          IriZ
        </Animated.Text>
        <Animated.Text
          style={[
            styles.tag,
            {
              opacity: v.tag.interpolate({ inputRange: [0, 1], outputRange: [0, 0.6] }),
              transform: [{ translateY: v.tag.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
            },
          ]}
        >
          uBIQ SMART AUTOMATION
        </Animated.Text>
      </Animated.View>
    </Animated.View>
  );
}

const RING = SIZE * 1.05;
const GLOW = Array.from({ length: 14 }, (_, i) => Math.round(SIZE * (2.9 - i * 0.13)));

const styles = StyleSheet.create({
  root: { backgroundColor: BG, alignItems: 'center', justifyContent: 'center', zIndex: 100, elevation: 100 },
  headWrap: { width: SIZE * 2.6, height: SIZE * 2.2, alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', width: SIZE * 2.9, height: SIZE * 2.9, alignItems: 'center', justifyContent: 'center' },
  glowDisc: { position: 'absolute', backgroundColor: VIOLET, opacity: 0.035 },
  ring: { position: 'absolute', width: RING, height: RING, borderRadius: RING / 2, borderWidth: 1.5, borderColor: '#A57CF2' },
  word: { marginTop: 18, fontFamily: fonts.light, fontSize: 40, letterSpacing: -1.2, color: '#FFFFFF' },
  tag: { marginTop: 8, fontFamily: fonts.medium, fontSize: 11, letterSpacing: 2.4, color: '#FFFFFF' },
});
