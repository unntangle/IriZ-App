import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/Screen';
import { HomeHeader } from '@/components/HomeHeader';
import { Tile } from '@/components/Tile';
import { Fab } from '@/components/Fab';
import { TodayStrip } from '@/components/TodayStrip';
import { useTileWidth } from '@/components/useGrid';
import { useHome } from '@/state/HomeContext';

export default function Spaces() {
  const { spaces, devicesIn, showToast } = useHome();
  const tileWidth = useTileWidth();

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: 96 }}>
        <HomeHeader onSearch={() => router.push('/iriz')} />
        <TodayStrip />
        <View style={styles.grid}>
          {spaces.map((space) => {
            const list = devicesIn(space.id);
            const onCount = list.filter((d) => d.on || (d.kind === 'curtain' && (d.level ?? 0) > 0)).length;
            return (
              <Tile
                key={space.id}
                label={space.name}
                icon={space.icon}
                gradient={space.gradient}
                image={space.image}
                badge={onCount ? `${onCount} on` : undefined}
                width={tileWidth}
                onPress={() => router.push({ pathname: '/space/[id]', params: { id: space.id } })}
              />
            );
          })}
        </View>
      </ScrollView>
      <Fab label="Add a space" onPress={() => showToast('Adding spaces is done by your uBIQ installer for now')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16 },
});
