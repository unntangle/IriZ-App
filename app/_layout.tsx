import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  PlusJakartaSans_200ExtraLight,
  PlusJakartaSans_300Light,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { HomeProvider } from '@/state/HomeContext';
import { colors } from '@/theme';
import { LaunchIntro } from '@/components/LaunchIntro';
import { AppSiriGlow } from '@/components/SiriGlow';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_200ExtraLight,
    PlusJakartaSans_300Light,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });
  const [intro, setIntro] = useState(true);

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync().catch(() => {});
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <HomeProvider>
        <StatusBar style="light" />
        <View style={{ flex: 1, backgroundColor: '#050507' }}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.bgPhone },
            animation: 'fade',
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="sign-in" />
          <Stack.Screen name="sign-up" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="space/[id]" options={{ animation: 'slide_from_right' }} />
          {['live', 'essentials', 'care', 'digest', 'members', 'health', 'requests'].map((name) => (
            <Stack.Screen key={name} name={name} options={{ animation: 'slide_from_right' }} />
          ))}
          <Stack.Screen name="menu" options={{ presentation: 'modal' }} />
          <Stack.Screen name="sites" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        </Stack>
          {/* Siri-style edge glow while IriZ listens or thinks */}
          <AppSiriGlow />
          {/* app-opening animation, over the first screen */}
          {intro && <LaunchIntro onDone={() => setIntro(false)} />}
        </View>
      </HomeProvider>
    </SafeAreaProvider>
  );
}
