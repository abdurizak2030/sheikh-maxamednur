import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { T, colors } from './ui';
import type { Video } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { formatDuration, pickTitle } from '@/lib/text';
import { youtubeThumbnail } from '@/lib/video-links';

export function VideoCard({ video }: { video: Video }) {
  const { lang } = useI18n();
  const cover = video.cover_url ?? youtubeThumbnail(video.external_url);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={pickTitle(video, lang)}
      onPress={() => router.push(`/video/${video.id}`)} className="overflow-hidden rounded-2xl bg-card active:opacity-80">
      <View className="items-center justify-center bg-black" style={{ aspectRatio: 16 / 9 }}>
        {cover ? (
          <Image source={{ uri: cover, cacheKey: cover.split('?')[0] }}
            style={{ position: 'absolute', width: '100%', height: '100%' }} contentFit="contain" />
        ) : null}
        <Ionicons name="play-circle" size={56} color={colors.accent} />
      </View>
      <View className="p-3">
        <T className="font-semibold text-white" numberOfLines={2}>{pickTitle(video, lang)}</T>
        {video.duration_seconds ? <T className="text-xs text-muted">{formatDuration(video.duration_seconds)}</T> : null}
      </View>
    </Pressable>
  );
}
