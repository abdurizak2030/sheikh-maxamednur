/** One album: a grid of photos and videos, and a full-screen viewer that swipes between them. */
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useState } from 'react';
import { FlatList, Modal, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Query, Screen, T, colors, useWide } from '@/components/ui';
import { useAlbum, type Photo } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

/** A video in the viewer; it plays only while it is the item on screen. */
function AlbumVideo({ url, width, height, active }: { url: string; width: number; height: number; active: boolean }) {
  const player = useVideoPlayer(url);
  if (!active) player.pause();
  return <VideoView player={player} nativeControls contentFit="contain" style={{ width, height: height * 0.8 }} />;
}

function Viewer({ photos, start, onClose }: { photos: Photo[]; start: number; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const [index, setIndex] = useState(start);
  return (
    <Modal visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        <FlatList data={photos} horizontal pagingEnabled initialScrollIndex={start} keyExtractor={(p) => p.id}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
          renderItem={({ item }) => (
            <View style={{ width, height, justifyContent: 'center' }}>
              {item.url && item.kind === 'videos' ? (
                <AlbumVideo url={item.url} width={width} height={height} active={photos[index]?.id === item.id} />
              ) : item.url ? (
                <Image source={{ uri: item.url, cacheKey: item.url.split('?')[0] }} style={{ width, height: height * 0.8 }}
                  contentFit="contain" transition={150} />
              ) : null}
              {item.caption ? (
                <Text className="px-6 pt-3 text-center text-white">{item.caption}</Text>
              ) : null}
            </View>
          )} />
        <View className="absolute w-full flex-row items-center justify-between px-4" style={{ top: insets.top + 8 }}>
          <Text className="rounded-full bg-ink/80 px-3 py-1 text-sm font-bold text-white">{`${index + 1} / ${photos.length}`}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={t.close} hitSlop={12} onPress={onClose}
            className="h-10 w-10 items-center justify-center rounded-full bg-ink/80">
            <Ionicons name="close" size={22} color={colors.white} />
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

export default function Album() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { row } = useI18n();
  const wide = useWide();
  const album = useAlbum(id);
  const [open, setOpen] = useState<number | null>(null);
  const columns = wide ? 4 : 3;
  return (
    <Screen back title={album.data?.title ?? ''}>
      <Query query={album}>
        {(a) => (
          <>
            {a.description ? <T className="text-muted">{a.description}</T> : null}
            <View style={{ flexDirection: row, flexWrap: 'wrap', gap: 6 }}>
              {a.photos.map((p, i) => (
                <Pressable key={p.id} accessibilityRole="imagebutton" accessibilityLabel={p.caption ?? `${i + 1}`}
                  onPress={() => setOpen(i)} className="overflow-hidden rounded-xl bg-card active:opacity-80"
                  style={{ width: `${100 / columns - 1.5}%`, aspectRatio: 1 }}>
                  {p.kind === 'videos' ? (
                    <View className="flex-1 items-center justify-center bg-deep">
                      <View className="h-11 w-11 items-center justify-center rounded-full bg-white/90">
                        <Ionicons name="play" size={20} color="#000" style={{ marginLeft: 3 }} />
                      </View>
                    </View>
                  ) : p.url ? (
                    <Image source={{ uri: p.url, cacheKey: p.url.split('?')[0] }} style={{ width: '100%', height: '100%' }}
                      contentFit="cover" transition={150} />
                  ) : null}
                </Pressable>
              ))}
            </View>
            {open !== null ? <Viewer photos={a.photos} start={open} onClose={() => setOpen(null)} /> : null}
          </>
        )}
      </Query>
    </Screen>
  );
}
