/** One book: cover and details, play all, save, mark finished, its PDF, and the numbered lessons. */
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { MiniPlayer } from '@/components/MiniPlayer';
import { Button, Gradient, Query, Screen, T, colors, useWide } from '@/components/ui';
import { useBooks, useLessons, useSubjects } from '@/lib/api';
import { themeOf } from '@/lib/brand';
import { useI18n } from '@/lib/i18n';
import { sortLessons, useListen, usePlayback, usePlayer } from '@/lib/player';
import { formatDuration, pickTitle } from '@/lib/text';
import { useActions, useFavorites, useFinished } from '@/lib/user';
import { SaveButton } from '@/components/SaveButton';

function Equalizer() {
  const status = usePlayback();
  return <Ionicons name={status.playing ? 'volume-high' : 'pause'} size={16} color={colors.accent} />;
}

export default function BookScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, lang, row, rtl } = useI18n();
  const wide = useWide();
  const book = useBooks().data?.find((b) => b.id === id);
  const subjects = useSubjects().data;
  const subjectIndex = subjects?.findIndex((s) => s.id === book?.fanni_id) ?? -1;
  const subject = subjectIndex >= 0 ? subjects?.[subjectIndex] : undefined;
  const lessons = useLessons(id);
  const sorted = lessons.data ? sortLessons(lessons.data) : undefined;
  const listen = useListen();
  const player = usePlayer();
  const actions = useActions();
  const finished = !!useFinished().data?.includes(id);
  const favorites = useFavorites().data;
  const liked = (lessonId: string) => !!favorites?.some((f) => f.content_type === 'cashir' && f.content_id === lessonId);
  const guard = (run: () => Promise<unknown>) => (actions.signedIn ? run().catch(() => {}) : router.push('/login'));
  const size = wide ? 220 : 150;

  return (
    <Screen footer={<MiniPlayer />}>
      <Pressable accessibilityRole="button" accessibilityLabel={t.back} hitSlop={12} className="mt-3 self-start"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/library'))}>
        <Ionicons name={rtl ? 'arrow-forward' : 'arrow-back'} size={22} color={colors.white} />
      </Pressable>

      <View className="gap-5" style={{ flexDirection: wide ? row : 'column', alignItems: wide ? 'flex-end' : 'center' }}>
        <View className="overflow-hidden rounded-3xl border border-line" style={{ width: size, height: size }}>
          {book?.cover_url ? (
            <Image source={{ uri: book.cover_url, cacheKey: book.cover_url.split('?')[0] }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
          ) : (
            <Gradient colors={themeOf(subject?.theme, Math.max(0, subjectIndex))} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="book" size={size * 0.3} color="rgba(255,255,255,0.9)" />
            </Gradient>
          )}
        </View>
        <View className="gap-1.5" style={{ flex: wide ? 1 : undefined, alignItems: wide ? 'flex-start' : 'center' }}>
          {subject ? (
            <Pressable onPress={() => router.push(`/subject/${subject.id}`)} className="items-center gap-1" style={{ flexDirection: row }}>
              <Text className="text-xs font-bold text-muted">{t.funuun}</Text>
              <Ionicons name={rtl ? 'chevron-back' : 'chevron-forward'} size={12} color={colors.muted} />
              <Text className="text-xs font-bold text-accent">{pickTitle(subject, lang)}</Text>
            </Pressable>
          ) : null}
          <T className="text-white" style={{ fontFamily: 'PlayfairDisplay_700Bold', fontSize: wide ? 34 : 24, textAlign: wide ? undefined : 'center' }}>
            {book ? pickTitle(book, lang) : ''}
          </T>
          {book?.author ? <Text className="text-sm font-semibold text-muted">{book.author}</Text> : null}
          <Text className="text-xs text-muted">{`${sorted?.length ?? 0} ${t.lessonsCount}`}</Text>
        </View>
      </View>
      {book?.description ? <T className="text-sm leading-6 text-muted">{book.description}</T> : null}

      <View className="flex-wrap items-center gap-2" style={{ flexDirection: row, justifyContent: wide ? 'flex-start' : 'center' }}>
        {sorted?.length ? <Button icon="play" label={t.playAll} onPress={() => listen(sorted[0], sorted)} /> : null}
        {book ? <SaveButton type="kitaab" id={book.id} /> : null}
        {book ? (
          <Pressable accessibilityRole="button" accessibilityState={{ selected: finished }}
            onPress={() => guard(() => actions.setFinished(book.id, !finished))}
            className={`items-center gap-2 rounded-full border px-4 py-2 active:opacity-80 ${finished ? 'border-good bg-good/15' : 'border-line bg-white/5'}`}
            style={{ flexDirection: row }}>
            <Ionicons name={finished ? 'checkmark-circle' : 'checkmark-circle-outline'} size={16} color={finished ? colors.good : colors.white} />
            <Text className="text-sm font-bold text-white">{finished ? t.finished : t.markFinished}</Text>
          </Pressable>
        ) : null}
        {book?.pdf_url ? (
          <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/read/[id]' as never, params: { id: book.id } })}
            className="items-center gap-2 rounded-full border border-line bg-white/5 px-4 py-2 active:opacity-80" style={{ flexDirection: row }}>
            <Ionicons name="document-text-outline" size={16} color={colors.white} />
            <Text className="text-sm font-bold text-white">PDF</Text>
          </Pressable>
        ) : null}
      </View>

      <T className="mt-3 text-base font-extrabold text-white">{t.lessons}</T>
      <Query query={{ data: sorted, isError: lessons.isError, refetch: lessons.refetch }}>
        {(items) => (
          <View className="overflow-hidden rounded-2xl border border-line bg-card">
            {items.map((l, i) => {
              const current = player.lesson?.id === l.id;
              return (
                <View key={l.id} className={`items-center gap-3 px-4 py-3 ${i ? 'border-t border-line' : ''} ${current ? 'bg-accent/10' : ''}`}
                  style={{ flexDirection: row }}>
                  <Pressable accessibilityRole="button" onPress={() => listen(l, items)}
                    className="flex-1 items-center gap-3 active:opacity-70" style={{ flexDirection: row }}>
                    <View className="w-7 items-center">
                      {current ? <Equalizer /> : <Text className="text-sm font-bold text-muted">{i + 1}</Text>}
                    </View>
                    <View className="flex-1">
                      <T className={`text-sm font-semibold ${current ? 'text-accent' : 'text-white'}`} numberOfLines={2}>{pickTitle(l, lang)}</T>
                      {l.duration_seconds ? <Text className="text-xs text-muted">{formatDuration(l.duration_seconds)}</Text> : null}
                    </View>
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel={t.favorite} hitSlop={10}
                    onPress={() => guard(() => actions.setFavorite('cashir', l.id, !liked(l.id)))}>
                    <Ionicons name={liked(l.id) ? 'heart' : 'heart-outline'} size={18} color={liked(l.id) ? colors.pink : colors.muted} />
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}
      </Query>
    </Screen>
  );
}
