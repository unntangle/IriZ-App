import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Screen } from '@/components/Screen';
import { HomeHeader } from '@/components/HomeHeader';
import { Tile } from '@/components/Tile';
import { Fab } from '@/components/Fab';
import { Text } from '@/components/Text';
import { useTileWidth } from '@/components/useGrid';
import { useHome } from '@/state/HomeContext';

export default function Scenes() {
  const { scenes, activeSceneId, runScene } = useHome();
  const tileWidth = useTileWidth();
  const active = scenes.find((s) => s.id === activeSceneId);

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: 96 }}>
        <HomeHeader onSearch={() => router.push('/iriz')} />
        <View style={styles.grid}>
          {scenes.map((scene) => (
            <Tile
              key={scene.id}
              label={scene.name}
              icon={scene.icon}
              gradient={scene.gradient}
              image={scene.image}
              active={scene.id === activeSceneId}
              width={tileWidth}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                runScene(scene.id);
              }}
            />
          ))}
        </View>
        {active ? (
          <View style={styles.activeNote}>
            <Text variant="small">Active scene</Text>
            <Text variant="body">
              {active.name} · {active.description}
            </Text>
          </View>
        ) : null}
      </ScrollView>
      {/* New scenes are created by describing them to IriZ (with safety rails). */}
      <Fab label="Create a scene with IriZ" onPress={() => router.push('/iriz')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16 },
  activeNote: { marginHorizontal: 16, marginTop: 20, gap: 4 },
});
