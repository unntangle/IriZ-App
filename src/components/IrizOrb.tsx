import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

// IriZ logo: a dark rounded "squircle" head whose violet rim glows inward and fades into a
// near-black face, with two violet rounded-rectangle eyes. Drawn in code so it stays crisp at
// every size and can blink.
const RIM_STEPS = ['#9C6BF0', '#7B46D6', '#5A2FA6', '#3A1D6E', '#1E1038', '#0E0819'] as const;
const FACE = '#07060B';
const EYE = '#A57CF2';

export function Logo({ size, eyes, look, glow }: { size: number; eyes?: Animated.Value; look?: Animated.Value; glow?: boolean }) {
  const h = size * 0.85;
  const r = h * 0.42;
  const step = size * 0.018; // each ring of the inner glow
  const eyeW = size * 0.12;
  const eyeH = size * 0.29;
  const eyeScale = eyes ?? new Animated.Value(1);
  const lookV = look ?? new Animated.Value(0);

  // 3D turn: the face content slides toward the turn side, the near eye grows and the far eye
  // shrinks (foreshortening), and the receding half of the face falls into shadow.
  const eyeX = lookV.interpolate({ inputRange: [-1, 1], outputRange: [-size * 0.13, size * 0.13] });
  const eyeDepth = [
    lookV.interpolate({ inputRange: [-1, 0, 1], outputRange: [1.12, 1, 0.78] }),
    lookV.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.78, 1, 1.12] }),
  ];
  // Eyes draw together when turned (perspective); done with transforms so it runs on the native driver.
  const squeeze = lookV.interpolate({ inputRange: [-1, 0, 1], outputRange: [size * 0.02, 0, size * 0.02] });
  const squeezeNeg = Animated.multiply(squeeze, -1);
  const shadeLeft = lookV.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 0, 0.5] });
  const shadeRight = lookV.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.5, 0, 0] });

  // Nested rings, brightest at the edge, darkening inward: a soft inner glow without blur support.
  const rings = (i: number): React.ReactNode =>
    i < RIM_STEPS.length ? (
      <View style={{ flex: 1, borderRadius: r, backgroundColor: RIM_STEPS[i], padding: step }}>{rings(i + 1)}</View>
    ) : (
      <View style={{ flex: 1, borderRadius: r, backgroundColor: FACE, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <Animated.View style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.15, transform: [{ translateX: eyeX }] }}>
          {[0, 1].map((k) => (
            <Animated.View
              key={k}
              style={{
                width: eyeW,
                height: eyeH,
                borderRadius: eyeW * 0.38,
                backgroundColor: EYE,
                transform: [{ translateX: k === 0 ? squeeze : squeezeNeg }, { scale: eyeDepth[k] }, { scaleY: eyeScale }],
              }}
            />
          ))}
        </Animated.View>
      </View>
    );

  const turn = lookV.interpolate({ inputRange: [-1, 1], outputRange: ['-38deg', '38deg'] });
  const tilt = lookV.interpolate({ inputRange: [-1, 1], outputRange: ['-2deg', '2deg'] });
  const shift = lookV.interpolate({ inputRange: [-1, 1], outputRange: [-size * 0.04, size * 0.04] });

  return (
    <Animated.View
      style={{
        width: size,
        height: h,
        borderRadius: r,
        shadowColor: '#7B46D6',
        shadowOpacity: glow ? 0.45 : 0.25,
        shadowRadius: size * 0.12,
        shadowOffset: { width: 0, height: 0 },
        transform: [{ perspective: size * 3.2 }, { translateX: shift }, { rotateY: turn }, { rotate: tilt }],
      }}
    >
      {rings(0)}
      {/* side shading: the half turning away darkens */}
      <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: r, overflow: 'hidden', opacity: shadeLeft }}>
        <LinearGradient colors={['rgba(0,0,0,0.8)', 'rgba(0,0,0,0)']} start={{ x: 0, y: 0.5 }} end={{ x: 0.65, y: 0.5 }} style={{ flex: 1 }} />
      </Animated.View>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: r, overflow: 'hidden', opacity: shadeRight }}>
        <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.8)']} start={{ x: 0.35, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ flex: 1 }} />
      </Animated.View>
    </Animated.View>
  );
}

/**
 * IriZ's idle life: blinks every few seconds, glances left and right, and floats gently.
 * Each instance starts at a random offset so several logos on screen never move in sync.
 */
function useIrizLife(listening = false, enabled = true) {
  const eyes = useRef(new Animated.Value(1)).current;
  const look = useRef(new Animated.Value(0)).current;
  const float = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!enabled) {
      eyes.setValue(1);
      look.setValue(0);
      float.setValue(0.5);
      return;
    }
    const t = (v: Animated.Value, to: number, duration: number) =>
      Animated.timing(v, { toValue: to, duration, easing: Easing.inOut(Easing.quad), useNativeDriver: true });
    const offset = Math.round(Math.random() * 1500);

    const blink = Animated.loop(
      Animated.sequence([
        Animated.delay(listening ? 900 : 2800),
        Animated.timing(eyes, { toValue: 0.12, duration: 90, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(eyes, { toValue: 1, duration: 140, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.delay(listening ? 400 : 1600),
        // occasional double blink
        Animated.timing(eyes, { toValue: 0.12, duration: 80, useNativeDriver: true }),
        Animated.timing(eyes, { toValue: 1, duration: 120, useNativeDriver: true }),
      ]),
    );
    const glance = Animated.loop(
      Animated.sequence([
        Animated.delay(1800),
        t(look, 1, 260),
        Animated.delay(900),
        t(look, -1, 380),
        Animated.delay(800),
        t(look, 0, 260),
        Animated.delay(2600),
      ]),
    );
    const bob = Animated.loop(Animated.sequence([t(float, 1, 1700), t(float, 0, 1700)]));

    const start = setTimeout(() => {
      blink.start();
      glance.start();
      bob.start();
    }, offset);
    return () => {
      clearTimeout(start);
      blink.stop();
      glance.stop();
      bob.stop();
    };
  }, [eyes, look, float, listening, enabled]);

  return { eyes, look, float };
}

/** Animated IriZ: blinks, glances and floats; breathes faster while listening. */
export function IrizOrb({
  size = 64,
  glow = true,
  listening = false,
  animated = false,
}: {
  size?: number;
  glow?: boolean;
  listening?: boolean;
  /** Idle life (blink, glance, 3D turn, float). On only where IriZ is the focus, e.g. the IriZ page. */
  animated?: boolean;
}) {
  const { eyes, look, float } = useIrizLife(listening, animated || listening);
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if ((!glow || !animated) && !listening) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: listening ? 650 : 2200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: listening ? 650 : 2200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [glow, animated, listening, pulse]);

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, listening ? 1.06 : 1.025] });

  return (
    <Animated.View
      accessibilityLabel="IriZ"
      style={{ transform: [{ translateY: float.interpolate({ inputRange: [0, 1], outputRange: [size * 0.025, -size * 0.025] }) }, { scale }] }}
    >
      <Logo size={size} eyes={eyes} look={look} glow={glow || listening} />
    </Animated.View>
  );
}

/** Compact IriZ for headers and the tab bar: same blinking, glancing eyes and a gentle float. */
export function IrizAvatar({ size = 20, animated = false }: { size?: number; animated?: boolean }) {
  const { eyes, look, float } = useIrizLife(false, animated);
  return (
    <Animated.View style={{ transform: [{ translateY: float.interpolate({ inputRange: [0, 1], outputRange: [size * 0.03, -size * 0.03] }) }] }}>
      <Logo size={size} eyes={eyes} look={look} />
    </Animated.View>
  );
}
