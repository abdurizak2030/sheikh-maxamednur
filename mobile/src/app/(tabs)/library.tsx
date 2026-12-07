/** Funuun: every subject as a coloured tile, with a search shortcut. */
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { SubjectTile, TileGrid } from '@/components/SubjectTile';
import { Query, Screen, T, colors } from '@/components/ui';
import { useSubjects } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

export default function Funuun() {
  const { t, row } = useI18n();
  const subjects = useSubjects();
  return (
    <Screen>
      <View className="gap-1 pt-4">
        <T className="text-white" style={{ fontFamily: 'PlayfairDisplay_700Bold', fontSize: 28 }}>{t.funuunTitle}</T>
        <T className="text-sm text-muted">{t.funuunHint}</T>
      </View>
      <Pressable accessibilityRole="search" onPress={() => router.push('/search')}
        className="items-center gap-3 rounded-2xl border border-line bg-card px-4 py-3 active:opacity-80" style={{ flexDirection: row }}>
        <Ionicons name="search" size={18} color={colors.muted} />
        <Text className="flex-1 text-sm text-muted">{t.searchHint}</Text>
      </Pressable>
      <Query query={subjects}>
        {(items) => <TileGrid>{items.map((s, i) => <SubjectTile key={s.id} subject={s} index={i} />)}</TileGrid>}
      </Query>
    </Screen>
  );
}
