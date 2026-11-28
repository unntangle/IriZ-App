import { useEffect, useState } from 'react';
import { Keyboard, LayoutAnimation, Platform } from 'react-native';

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
