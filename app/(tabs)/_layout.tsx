import React from 'react';
import { View } from 'react-native';
import { Redirect, Tabs } from 'expo-router';
import { TabBar } from '@/components/TabBar';
import { Toast } from '@/components/Toast';
import { useHome } from '@/state/HomeContext';
import { colors } from '@/theme';

export default function TabsLayout() {
  const { signedIn } = useHome();
  if (!signedIn) return <Redirect href="/sign-in" />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgPhone }}>
      <Tabs
        screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bgPhone } }}
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        tabBar={(props: any) => <TabBar {...props} />}
      >
        <Tabs.Screen name="spaces" />
        <Tabs.Screen name="scenes" />
        <Tabs.Screen name="iriz" />
        <Tabs.Screen name="energy" />
        <Tabs.Screen name="alerts" />
      </Tabs>
      <Toast aboveTabBar />
    </View>
  );
}
