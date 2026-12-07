/**
 * Home, as on the original website: a greeting, the daily reminder, lessons to continue,
 * the subjects as coloured tiles, then the newest lessons, photos and videos.
 */
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { AppBadges } from '@/components/AppBadges';
import { Heading } from '@/components/Heading';
import { SubjectTile, TileGrid } from '@/components/SubjectTile';
import { Gradient, Grid, Logo, Query, Row, Screen, T, colors, gradient, useWide, logo, type IconName } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useAlbums, useConfig, useLessons, useSubjects, useVideos, type Lesson } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useUnread } from '@/lib/notes';
import { useListen } from '@/lib/player';
import { reminderFor } from '@/lib/reminders';
import { formatDuration, newestFirst, pickTitle } from '@/lib/text';
import { useHistory } from '@/lib/user';

const RoundIcon = ({ name, label, to, dot }: { name: IconName; label: string; to: Href; dot?: boolean }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={8} onPress={() => router.push(to)}
    className="h-10 w-10 items-center justify-center rounded-full border border-line bg-white/5 active:opacity-80">
    <Ionicons name={name} size={18} color="#CBD5E1" />
    {dot ? <View className="absolute h-2 w-2 rounded-full bg-pink" style={{ top: 8, right: 9 }} /> : null}
  </Pressable>
);

function Hero({ photo }: { photo?: string | null }) {
  const { t, row } = useI18n();
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push('/library')}
      className="overflow-hidden rounded-3xl border border-line bg-card active:opacity-90" style={{ height: 330 }}>
      <Image source={photo ? { uri: photo } : logo} style={{ position: 'absolute', width: '100%', height: '100%' }} contentFit="cover" contentPosition="top" />
      <Gradient colors={['rgba(10,9,22,0)', 'rgba(10,9,22,0.92)']} style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '70%' }} />
      <View className="flex-1 justify-end gap-1.5 p-5">
        <Text className="font-black text-white" style={{ fontSize: 22, lineHeight: 28 }} numberOfLines={1} adjustsFontSizeToFit>Sh. Maxamednur Ibraahim</Text>
        <Text className="text-sm text-muted">{t.heroRole}</Text>
        <View className="mt-1 self-start overflow-hidden rounded-full">
          <Gradient style={{ flexDirection: row, alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 8 }}>
            <View className="h-2 w-2 rounded-full bg-white" />
            <Text className="text-sm font-bold text-white">{t.newLessons}</Text>
          </Gradient>
        </View>
      </View>
    </Pressable>
  );
}

function DailyReminder() {
  const { t } = useI18n();
  const wide = useWide();
  const reminder = reminderFor();
  return (
    <View className="overflow-hidden rounded-3xl border border-white/10 bg-card px-6 py-7">
      <View pointerEvents="none" style={{ position: 'absolute', right: -40, top: -40, width: 190, height: 190, borderRadius: 95, backgroundColor: '#8B5CF6', opacity: 0.18 }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: -40, bottom: -40, width: 160, height: 160, borderRadius: 80, backgroundColor: '#EC4899', opacity: 0.1 }} />
      <View className="mb-5 flex-row items-center justify-center gap-2">
        <View className="h-px w-8 bg-accent/50" />
        <Ionicons name="notifications" size={13} color={colors.accent} />
        <Text className="text-xs font-bold uppercase text-muted" style={{ letterSpacing: 2.5 }}>{t.dailyReminder}</Text>
        <View className="h-px w-8 bg-accent/50" />
      </View>
      <Text className="text-center text-white"
        style={{ fontFamily: 'Amiri_400Regular', fontSize: wide ? 30 : 24, lineHeight: wide ? 60 : 50, writingDirection: 'rtl' }}>
        {reminder.arabic}
      </Text>
      <Text className="mt-3 text-center text-xs font-semibold text-accent" style={{ writingDirection: 'rtl' }}>{reminder.source}</Text>
    </View>
  );
}

/** Lessons the person started and did not finish, newest first. */
function ContinueListening({ lessons }: { lessons: Lesson[] | undefined }) {
  const { t, lang, row } = useI18n();
  const listen = useListen();
  const history = useHistory().data;
  const open = (history ?? [])
    .filter((h) => !h.completed)
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .map((h) => ({ h, lesson: lessons?.find((l) => l.id === h.cashir_id) }))
    .filter((x): x is { h: typeof x.h; lesson: Lesson } => !!x.lesson)
    .slice(0, 6);
  if (!open.length) return null;
  return (
    <>
      <Heading title={t.continueListening} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, flexDirection: row }}>
        {open.map(({ h, lesson }) => {
          const total = lesson.duration_seconds ?? 0;
          const done = total ? Math.min(1, h.position_seconds / total) : 0;
          return (
            <Pressable key={lesson.id} accessibilityRole="button" onPress={() => listen(lesson, lessons)}
              className="w-60 gap-2.5 rounded-2xl border border-line bg-card p-3.5 active:opacity-80">
              <View className="items-center gap-3" style={{ flexDirection: row }}>
                <Gradient style={{ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="play" size={16} color={colors.white} />
                </Gradient>
                <View className="flex-1">
                  <T className="text-sm font-bold text-white" numberOfLines={1}>{pickTitle(lesson, lang)}</T>
                  <T className="text-xs text-muted" numberOfLines={1}>{lesson.kitaab ? pickTitle(lesson.kitaab, lang) : formatDuration(total)}</T>
                </View>
              </View>
              <View className="h-1 overflow-hidden rounded-full bg-white/10">
                <Gradient style={{ height: '100%', width: `${Math.round(done * 100)}%` }} />
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </>
  );
}

export default function Home() {
  const { t, lang, row } = useI18n();
  const wide = useWide();
  const { session, welcome, dismissWelcome } = useAuth();
  const unread = useUnread();
  const lessons = useLessons();
  const subjects = useSubjects();
  const videos = useVideos();
  const albums = useAlbums();
  const listen = useListen();
  const latest = lessons.data ? newestFirst(lessons.data) : undefined;
  const meta = session?.user.user_metadata;
  const photo = useConfig().data?.tenant.profile_image_url;
  const first = (meta?.full_name || meta?.name || '').split(' ')[0];

  return (
    <Screen>
      <View className="items-center gap-3 pb-1 pt-3" style={{ flexDirection: row }}>
        <View className="flex-1">
          <T className="text-base text-muted">{t.hello}</T>
          <T className="font-black text-white" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}
            style={{ fontSize: wide ? 40 : 34, lineHeight: wide ? 48 : 42 }}>
            {first || t.library}
          </T>
          <T className="text-sm font-semibold text-accent" numberOfLines={1}>Sh. Maxamednur Ibraahim</T>
        </View>
        <RoundIcon name="notifications-outline" label={t.notifications} to="/notifications" dot={unread} />
        <Pressable accessibilityRole="button" accessibilityLabel={t.account} onPress={() => router.push(session ? '/account' : '/login')}>
          <View className="overflow-hidden rounded-full border-2 border-line" style={{ width: 52, height: 52 }}>
            <Image source={photo ? { uri: photo } : logo} style={{ width: '100%', height: '100%' }} contentFit="cover" />
          </View>
        </Pressable>
      </View>

      <Hero photo={photo} />

      {welcome ? (
        <View className="items-center gap-3 rounded-2xl border border-accent/40 bg-card p-4" style={{ flexDirection: row }}>
          <Ionicons name="sparkles" size={22} color={colors.accent} />
          <T className="flex-1 font-bold text-white">{t.welcomeHome}</T>
          <Pressable accessibilityRole="button" accessibilityLabel={t.dismiss} hitSlop={8} onPress={dismissWelcome}>
            <Ionicons name="close" size={20} color={colors.white} />
          </Pressable>
        </View>
      ) : null}

      <DailyReminder />

      <ContinueListening lessons={lessons.data} />

      <Heading title={t.funuunTitle} to="/library" />
      <Query query={subjects}>
        {(items) => <TileGrid>{items.slice(0, 10).map((s, i) => <SubjectTile key={s.id} subject={s} index={i} />)}</TileGrid>}
      </Query>

      <Heading title={t.recent} />
      <Query query={{ data: latest, isError: lessons.isError, refetch: lessons.refetch }}>
        {(items) => (
          <Grid>
            {items.slice(0, 6).map((l) => (
              <Row key={l.id} icon="headset" title={pickTitle(l, lang)}
                subtitle={[l.kitaab ? pickTitle(l.kitaab, lang) : '', formatDuration(l.duration_seconds), l.pdf_url ? 'PDF' : '']
                  .filter(Boolean).join(' · ')}
                onPress={() => listen(l, lessons.data)} />
            ))}
          </Grid>
        )}
      </Query>

      {albums.data?.length ? (
        <>
          <Heading title={t.gallery} to="/gallery" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, flexDirection: row }}>
            {albums.data.map((a) => (
              <Pressable key={a.id} accessibilityRole="button" accessibilityLabel={a.title ?? undefined} onPress={() => router.push(`/album/${a.id}`)}
                className="w-44 overflow-hidden rounded-2xl border border-line bg-card active:opacity-80">
                <View style={{ height: 120, backgroundColor: colors.deep }}>
                  {a.cover_url ? (
                    <Image source={{ uri: a.cover_url, cacheKey: a.cover_url.split('?')[0] }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
                  ) : null}
                </View>
                <View className="p-3">
                  <T className="text-sm font-bold text-white" numberOfLines={1}>{a.title}</T>
                  <T className="text-xs text-muted">{`${a.photo_count ?? 0} ${t.photos}`}</T>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </>
      ) : null}

      {videos.data?.length ? (
        <>
          <Heading title={t.videos} to="/videos" />
          <Grid>
            {newestFirst(videos.data).slice(0, 2).map((v) => (
              <Row key={v.id} icon="videocam" cover={v.cover_url} title={pickTitle(v, lang)}
                subtitle={`${t.watch} · ${formatDuration(v.duration_seconds)}`} onPress={() => router.push(`/video/${v.id}`)} />
            ))}
          </Grid>
        </>
      ) : null}

      <AppBadges />
    </Screen>
  );
}
