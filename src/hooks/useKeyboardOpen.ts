import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Keyboard, LayoutAnimation, Platform, View } from 'react-native';

/** True while the on-screen keyboard is up. Changes are animated with the keyboard's own timing on iOS. */
export function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hide = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const animate = (duration?: number) => {
      if (Platform.OS === 'web') return;
      LayoutAnimation.configureNext({
        duration: duration && duration > 10 ? duration : 250,
        update: { type: LayoutAnimation.Types.keyboard ?? 'easeInEaseOut' },
      });
    };
    const a = Keyboard.addListener(show, (e) => {
      animate(e?.duration);
      setOpen(true);
    });
    const b = Keyboard.addListener(hide, (e) => {
      animate(e?.duration);
      setOpen(false);
    });
    return () => {
      a.remove();
      b.remove();
    };
  }, []);
  return open;
}

/** Current on-screen keyboard height in points (0 when hidden), animated with the keyboard on iOS. */
export function useKeyboardHeight() {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const show = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hide = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const animate = (duration?: number) => {
      if (Platform.OS === 'web') return;
      LayoutAnimation.configureNext({
        duration: duration && duration > 10 ? duration : 250,
        update: { type: LayoutAnimation.Types.keyboard ?? 'easeInEaseOut' },
      });
    };
    const a = Keyboard.addListener(show, (e) => {
      animate(e?.duration);
      setHeight(e?.endCoordinates?.height ?? 0);
    });
    const b = Keyboard.addListener(hide, (e) => {
      animate(e?.duration);
      setHeight(0);
    });
    return () => {
      a.remove();
      b.remove();
    };
  }, []);
  return height;
}

/**
 * How far a view must lift so its bottom sits on top of the keyboard.
 * Measures the view on screen, so it is exact whatever sits below it (a tab bar, a home indicator).
 * Attach `ref` to the view and add the returned `lift` as its paddingBottom.
 */
export function useKeyboardLift(gap = 8) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [lift, setLift] = useState(0);
  useEffect(() => {
    const show = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hide = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const animate = (duration?: number) => {
      if (Platform.OS === 'web') return;
      LayoutAnimation.configureNext({
        duration: duration && duration > 10 ? duration : 250,
        update: { type: LayoutAnimation.Types.keyboard ?? 'easeInEaseOut' },
      });
    };
    const a = Keyboard.addListener(show, (e) => {
      const keyboardTop = e?.endCoordinates?.screenY ?? 0;
      const duration = e?.duration;
      ref.current?.measureInWindow((_x, y, _w, h) => {
        // padding doesn't move the view's frame, so its bottom is the same with or without a lift
        const bottom = y + h;
        animate(duration);
        setLift(Math.max(0, bottom - keyboardTop + gap));
      });
    });
    const b = Keyboard.addListener(hide, (e) => {
      animate(e?.duration);
      setLift(0);
    });
    return () => {
      a.remove();
      b.remove();
    };
  }, [gap]);
  return { ref, lift };
}
