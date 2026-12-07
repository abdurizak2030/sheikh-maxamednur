/** The lesson that is playing, above the tab bar: tap to open the player, or play and pause here. */
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { Gradient, T, colors } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { usePlayback, usePlayer } from '@/lib/player';
import { formatDuration, pickTitle } from '@/lib/text';

export function MiniPlayer({ compact }: { compact?: boolean }) {
  const { t, lang, row } = useI18n();
  const player = usePlayer();
  const status = usePlayback();
  const lesson = player.lesson;
  if (!lesson) return null;
  const total = status.duration || lesson.duration_seconds || 0;
  const progress = total ? Math.min(1, status.currentTime / total) : 0;

  return (
    <View className={`border-line bg-card ${compact ? 'rounded-2xl border' : 'border-t'}`}>
      <View className="h-0.5 w-full bg-line">
        <Gradient style={{ height: '100%', width: `${progress * 100}%` }} />
      </View>
      <View className="items-center gap-3 px-4 py-2.5" style={{ flexDirection: row }}>
        <Pressable accessibilityRole="button" accessibilityLabel={pickTitle(lesson, lang)}
          onPress={() => router.push(`/lesson/${lesson.id}`)}
          className="flex-1 items-center gap-3 active:opacity-80" style={{ flexDirection: row }}>
          <Gradient style={{ width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="musical-notes" size={18} color={colors.white} />
          </Gradient>
          <View className="flex-1">
            <T className="text-sm font-bold text-white" numberOfLines={1}>{pickTitle(lesson, lang)}</T>
            <Text className="text-xs text-muted" numberOfLines={1}>
              {[lesson.kitaab ? pickTitle(lesson.kitaab, lang) : '', compact ? '' : `${formatDuration(status.currentTime)} / ${formatDuration(total)}`]
                .filter(Boolean).join(' · ')}
            </Text>
          </View>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={status.playing ? t.pause : t.play} hitSlop={8}
          onPress={player.toggle} className="h-9 w-9 items-center justify-center rounded-full bg-white active:opacity-80">
          <Ionicons name={status.playing ? 'pause' : 'play'} size={18} color="#000" style={status.playing ? undefined : { marginLeft: 2 }} />
        </Pressable>
        {!compact ? (
          <Pressable accessibilityRole="button" accessibilityLabel={t.close} hitSlop={8} onPress={player.stop}>
            <Ionicons name="close" size={20} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
