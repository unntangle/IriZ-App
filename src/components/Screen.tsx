import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, Edge } from 'react-native-safe-area-context';
import { colors } from '@/theme';

// Black app background with the faint purple glow used on the IriZ page.
export function Screen({
  children,
  glow = false,
  edges = ['top'],
  style,
}: {
  children: React.ReactNode;
  glow?: boolean;
  edges?: Edge[];
  style?: ViewStyle;
}) {
  return (
    <View style={styles.root}>
      {glow && (
        <LinearGradient
          colors={['rgba(123,44,191,0.42)', 'rgba(60,9,108,0.12)', 'rgba(0,0,0,0)']}
          locations={[0, 0.35, 0.7]}
          style={StyleSheet.absoluteFill}
        />
      )}
      <SafeAreaView edges={edges} style={[styles.safe, style]}>
        {children}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bgPhone },
  safe: { flex: 1 },
});
