/**
 * Now playing: gradient artwork, titles, progress, transport, then playback and library actions.
 * It drives the app's one shared player, so leaving this screen keeps the lesson playing.
 */
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Share, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Pill } from '@/components/layout';
import { PdfView } from '@/components/PdfView';
import { Gradient, Glow, Message, Notice, T, colors, useWide } from '@/components/ui';
import { useLesson, useLessons, useSubjects, useBooks, type Lesson } from '@/lib/api';
import { themeOf } from '@/lib/brand';
import { sourcesFor } from '@/lib/download-types';
import { startDownload, useDownloads } from '@/lib/downloads';
import { useI18n } from '@/lib/i18n';
import { RATES, SLEEP, sortLessons, usePlayback, usePlayer } from '@/lib/player';
import type { Repeat } from '@/lib/queue';
import { formatDuration, pickTitle } from '@/lib/text';
import { useActions, useFavorites } from '@/lib/user';


function RoundButton({ icon, label, onPress, disabled, badge }: {
  icon: 'play-skip-forward' | 'play-skip-back' | 'refresh'; label: string; onPress: () => void; disabled?: boolean; badge?: 'forward' | 'back';
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} disabled={disabled} hitSlop={8}
      className="h-12 w-12 items-center justify-center active:opacity-70" style={{ opacity: disabled ? 0.35 : 1 }}>
      <Ionicons name={icon} size={badge ? 40 : 30} color={colors.white}
        style={badge === 'back' ? { transform: [{ scaleX: -1 }] } : undefined} />
      {badge ? <Text className="absolute text-xs font-bold text-white" style={{ top: 17 }}>15</Text> : null}
    </Pressable>
  );
}

function Player({ lesson }: { lesson: Lesson }) {
  const { t, lang, row, rtl } = useI18n();
  const wide = useWide();
  const { width, height } = useWindowDimensions();
  const downloads = useDownloads();
  const title = pickTitle(lesson, lang);
  const pdf = downloads.saved[`${lesson.id}-pdf`]?.uri ?? lesson.pdf_url;
  const audio = lesson.audio_url || downloads.saved[`${lesson.id}-audio`]?.uri;

  const player = usePlayer();
  const status = usePlayback();
  const total = status.duration || lesson.duration_seconds || 0;
  const progress = total ? Math.min(status.currentTime / total, 1) : 0;
  const queue = player.queue.length ? player.queue : [lesson];
  const book = useBooks().data?.find((b) => b.id === lesson.kitaab_id);
  const subjects = useSubjects().data;
  const subjectIndex = subjects?.findIndex((s) => s.id === book?.fanni_id) ?? -1;
  const subject = subjectIndex >= 0 ? subjects?.[subjectIndex] : undefined;

  const favorites = useFavorites().data;
  const actions = useActions();
  const isFavorite = !!favorites?.some((f) => f.content_id === lesson.id && f.content_type === 'cashir');

  const { rate, shuffle, repeat, sleep, nextId, previousId } = player;
  const [panel, setPanel] = useState<'' | 'queue' | 'book'>('');
  const [note, setNote] = useState<{ ok: boolean; text: string }>();
  const [barWidth, setBarWidth] = useState(0);

  const seek = player.seek;
  const toggle = player.toggle;
  const open = player.go;
  const cycleRate = () => player.setRate(RATES[(RATES.indexOf(rate) + 1) % RATES.length]);

  const guarded = (action: () => Promise<unknown>, done?: string) => {
    if (!actions.signedIn) return router.push('/login');
    setNote(undefined);
    action()
      .then(() => done && setNote({ ok: true, text: done }))
      .catch((e) => setNote({ ok: false, text: `${t.failed}: ${e.message}` }));
  };

  const sources = sourcesFor(lesson, title);
  const downloaded = sources.length > 0 && sources.every((s) => downloads.saved[s.key]);
  const downloading = sources.some((s) => s.key in downloads.progress);
  const download = () => {
    setNote(undefined);
    Promise.all(sources.map(startDownload)).catch(() => setNote({ ok: false, text: t.downloadFailed }));
  };

  const art = Math.min(wide ? 340 : width * 0.68, height * 0.36, 380);

  const bookView: ReactNode = pdf ? <PdfView key={pdf} uri={pdf} page={lesson.pdf_page_start ?? 1} /> : <Notice text={t.noPdf} />;

  const controls = (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 28, gap: 14, alignItems: 'center' }}>
      {panel === 'book' && !wide ? (
        <View style={{ width: '100%', height: height * 0.46 }}>{bookView}</View>
      ) : (
        <Gradient colors={themeOf(subject?.theme, Math.max(0, subjectIndex))}
          style={{ width: art, height: art, borderRadius: 28, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
          {lesson.cover_url || book?.cover_url ? (
            <Image source={{ uri: (lesson.cover_url || book?.cover_url) as string }} style={{ width: '100%', height: '100%' }}
              contentFit="cover" accessibilityLabel={title} />
          ) : (
            <>
              <View pointerEvents="none" style={{ position: 'absolute', top: -art * 0.2, right: -art * 0.2, width: art * 0.7, height: art * 0.7, borderRadius: art, backgroundColor: 'rgba(255,255,255,0.12)' }} />
              <Ionicons name="musical-notes" size={art * 0.3} color="rgba(255,255,255,0.9)" />
            </>
          )}
        </Gradient>
      )}

      <View className="items-center gap-1">
        <Text className="text-center text-white" style={{ fontFamily: 'PlayfairDisplay_700Bold', fontSize: 22 }} numberOfLines={2}>{title}</Text>
        {lesson.kitaab ? <Text className="text-center text-base font-bold text-accent">{pickTitle(lesson.kitaab, lang)}</Text> : null}
        <Text className="text-center text-sm text-muted">
          {[subject ? pickTitle(subject, lang) : null, t.sheikh].filter(Boolean).join(' · ')}
        </Text>
      </View>

      {audio ? (
        <View className="w-full gap-1">
          <Pressable accessibilityRole="adjustable" accessibilityLabel={t.seek} className="h-7 justify-center"
            onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
            onPress={(e) => {
              if (!barWidth) return;
              const at = Math.min(1, Math.max(0, e.nativeEvent.locationX / barWidth));
              seek((rtl ? 1 - at : at) * total);
            }}>
            <View pointerEvents="none" className="h-1.5 rounded-full bg-white/10" style={{ flexDirection: row }}>
              <Gradient style={{ width: `${progress * 100}%`, height: '100%', borderRadius: 3 }} />
              <View className="h-4 w-4 rounded-full bg-white" style={{ marginTop: -5, marginHorizontal: -8 }} />
            </View>
          </Pressable>
          <View className="justify-between" style={{ flexDirection: row }}>
            <Text className="text-xs text-muted">{formatDuration(status.currentTime)}</Text>
            <Text className="text-xs text-muted">{formatDuration(total)}</Text>
          </View>
        </View>
      ) : <Notice text={t.noAudio} />}

      <View className="w-full items-center justify-between" style={{ flexDirection: row, maxWidth: 420 }}>
        <RoundButton icon={rtl ? 'play-skip-forward' : 'play-skip-back'} label={t.previous} disabled={!previousId} onPress={() => open(previousId)} />
        <RoundButton icon="refresh" badge="back" label={t.rewind} disabled={!audio} onPress={() => seek(status.currentTime - 15)} />
        <Pressable accessibilityRole="button" accessibilityLabel={status.playing ? t.pause : t.play} onPress={toggle} disabled={!audio}
          className="h-20 w-20 items-center justify-center rounded-full bg-white active:opacity-80" style={{ opacity: audio ? 1 : 0.4 }}>
          <Ionicons name={status.playing ? 'pause' : 'play'} size={34} color="#000" style={status.playing ? undefined : { marginLeft: 4 }} />
        </Pressable>
        <RoundButton icon="refresh" badge="forward" label={t.forward} disabled={!audio} onPress={() => seek(status.currentTime + 15)} />
        <RoundButton icon={rtl ? 'play-skip-back' : 'play-skip-forward'} label={t.next} disabled={!nextId} onPress={() => open(nextId)} />
      </View>

      {/* The everyday actions, on one line. */}
      <View className="w-full items-center justify-between" style={{ flexDirection: row, maxWidth: 420 }}>
        <Tool icon="speedometer-outline" text={`${rate}×`} label={t.speed} onPress={cycleRate} />
        <Tool icon="moon-outline" text={sleep ? `${sleep}′` : undefined} label={t.sleepTimer} active={!!sleep}
          onPress={() => player.setSleep(SLEEP[(SLEEP.indexOf(sleep) + 1) % SLEEP.length])} />
        <Tool icon={isFavorite ? 'heart' : 'heart-outline'} label={t.favorite} active={isFavorite}
          onPress={() => guarded(() => actions.setFavorite('cashir', lesson.id, !isFavorite))} />
        <Tool icon={downloaded ? 'checkmark-circle' : downloading ? 'hourglass-outline' : 'download-outline'}
          label={downloaded ? t.downloaded : downloading ? t.downloading : t.download} active={downloaded}
          disabled={!sources.length || downloaded || downloading} onPress={download} />
        <Tool icon="share-social-outline" label={t.share}
          onPress={() => { Share.share({ message: `${title} · SH MAXAMEDNUR` }).catch(() => {}); }} />
      </View>
      <View className="justify-center gap-2" style={{ flexDirection: row }}>
        <Pill iconOnly icon="list-outline" label={t.queue} active={panel === 'queue'}
          onPress={() => setPanel(panel === 'queue' ? '' : 'queue')} />
        <Pill iconOnly icon="shuffle" label={t.shuffle} active={shuffle}
          onPress={() => player.setShuffle(!shuffle)} />
        <Pill icon="repeat" iconOnly={repeat !== 'one'} label={repeat === 'one' ? '1' : t.repeat} active={repeat !== 'off'}
          onPress={() => {
            const next: Repeat = repeat === 'off' ? 'all' : repeat === 'all' ? 'one' : 'off';
            player.setRepeat(next);
          }} />
        {!wide && pdf ? (
          <Pill icon="book-outline" label={panel === 'book' ? t.hidePdf : t.showPdf} active={panel === 'book'}
            onPress={() => setPanel(panel === 'book' ? '' : 'book')} />
        ) : null}
      </View>

      {note ? <Message good={note.ok} text={note.text} /> : null}

      {panel === 'queue' ? (
        <View className="w-full gap-2">
          {queue.map((x, i) => (
            <Pressable key={x.id} accessibilityRole="button" onPress={() => x.id !== lesson.id && open(x.id)}
              className={`rounded-2xl border p-3 ${x.id === lesson.id ? 'border-accent bg-card' : 'border-line'}`}>
              <T className="text-white">{`${i + 1}. ${pickTitle(x, lang)}`}</T>
            </Pressable>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );

  if (wide && pdf) {
    return (
      <View style={{ flex: 1, flexDirection: row, gap: 12, paddingBottom: 16 }}>
        <View style={{ width: 460 }}>{controls}</View>
        <View style={{ flex: 1, paddingHorizontal: 12 }}>{bookView}</View>
      </View>
    );
  }
  return <View style={{ flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center' }}>{controls}</View>;
}

/** A round icon button for the action row;  shows a short value such as the speed. */
function Tool({ icon, label, text, onPress, active, disabled }: {
  icon: React.ComponentProps<typeof Ionicons>['name']; label: string; text?: string; onPress: () => void; active?: boolean; disabled?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!active, disabled: !!disabled }}
      onPress={onPress} disabled={disabled}
      className={`h-12 w-12 items-center justify-center rounded-full border bg-card/60 active:opacity-80 ${active ? 'border-accent' : 'border-line'}`}
      style={{ opacity: disabled && !active ? 0.45 : 1 }}>
      {text ? <Text className={`text-sm font-bold ${active ? 'text-accent' : 'text-white'}`}>{text}</Text>
        : <Ionicons name={icon} size={20} color={active ? colors.accent : colors.white} />}
    </Pressable>
  );
}

export default function LessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const lesson = useLesson(id);
  const player = usePlayer();
  const bookLessons = useLessons(lesson.data?.kitaab_id).data;
  // Opened from a link: start this lesson with its book queued after it.
  useEffect(() => {
    if (!lesson.data || player.lesson?.id === lesson.data.id || !bookLessons) return;
    if (player.lesson && player.queue.some((x) => x.id === id)) return;
    player.play(lesson.data, sortLessons(bookLessons.filter((x) => x.kitaab_id === lesson.data?.kitaab_id)));
  }, [lesson.data?.id, bookLessons]);
  // Next and previous change the lesson in the player; the screen follows it.
  useEffect(() => {
    if (player.lesson && player.lesson.id !== id) router.setParams({ id: player.lesson.id });
  }, [player.lesson?.id]);
  const shown = player.lesson?.id === id ? player.lesson : lesson.data;
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <View className="flex-1 overflow-hidden bg-ink" style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <Glow />
      {/* Share on one side, close on the other, in both directions. */}
      <View className="flex-row items-center justify-between px-4 py-3">
        <Pressable accessibilityRole="button" accessibilityLabel={t.share} hitSlop={12}
          onPress={() => { Share.share({ message: `${lesson.data?.title ?? ''} · SH MAXAMEDNUR` }).catch(() => {}); }}>
          <Ionicons name="share-social-outline" size={24} color={colors.white} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={t.close} hitSlop={12} onPress={close}>
          <Ionicons name="chevron-down" size={28} color={colors.white} />
        </Pressable>
      </View>
      {shown ? <Player key={shown.id} lesson={shown} /> : (
        <View className="p-4"><Notice text={lesson.isError ? t.error : t.loading} /></View>
      )}
    </View>
  );
}
