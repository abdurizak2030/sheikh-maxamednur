/** Photo albums, two or more to a row. */
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { Query, Screen, T, colors, useWide } from '@/components/ui';
import { useAlbums } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

export default function Gallery() {
  const { t, row } = useI18n();
  const wide = useWide();
  const albums = useAlbums();
  return (
    <Screen title={t.gallery}>
      <Query query={albums}>
        {(items) => (
          <View style={{ flexDirection: row, flexWrap: 'wrap', gap: 14 }}>
            {items.map((a) => (
              <Pressable key={a.id} accessibilityRole="button" accessibilityLabel={a.title ?? undefined}
                onPress={() => router.push(`/album/${a.id}`)}
                className="overflow-hidden rounded-3xl border border-line bg-card active:opacity-80"
                style={{ flexBasis: wide ? '31%' : '47%', flexGrow: 1, maxWidth: wide ? '33%' : '50%' }}>
                <View style={{ aspectRatio: 1, backgroundColor: colors.deep }}>
                  {a.cover_url ? (
                    <Image source={{ uri: a.cover_url, cacheKey: a.cover_url.split('?')[0] }} style={{ width: '100%', height: '100%' }}
                      contentFit="cover" transition={200} />
                  ) : (
                    <View className="flex-1 items-center justify-center">
                      <Ionicons name="images-outline" size={40} color={colors.accent} />
                    </View>
                  )}
                  <View className="absolute rounded-full bg-ink/80 px-3 py-1" style={{ top: 10, [row === 'row' ? 'right' : 'left']: 10 }}>
                    <Text className="text-xs font-bold text-accent">{`${a.photo_count ?? 0} ${t.photos}`}</Text>
                  </View>
                </View>
                <View className="gap-1 p-3">
                  <T className="text-base font-bold text-white" numberOfLines={1}>{a.title}</T>
                  {a.description ? <T className="text-xs text-muted" numberOfLines={2}>{a.description}</T> : null}
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </Query>
    </Screen>
  );
}
