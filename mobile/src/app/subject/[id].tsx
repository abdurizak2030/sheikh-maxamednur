/** One subject: its colour header, description, a save button and its books as cards. */
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { MiniPlayer } from '@/components/MiniPlayer';
import { SaveButton } from '@/components/SaveButton';
import { Gradient, Query, Screen, T, colors, useWide } from '@/components/ui';
import { useBooks, useSubjects } from '@/lib/api';
import { themeOf } from '@/lib/brand';
import { useI18n } from '@/lib/i18n';
import { pickTitle } from '@/lib/text';

export default function SubjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, lang, row, rtl } = useI18n();
  const wide = useWide();
  const all = useSubjects().data;
  const index = all?.findIndex((s) => s.id === id) ?? 0;
  const subject = all?.[index];
  const books = useBooks(id);
  return (
    <Screen footer={<MiniPlayer />}>
      <Gradient colors={themeOf(subject?.theme, Math.max(0, index))} style={{ borderRadius: 24, padding: 20, marginTop: 12, overflow: 'hidden' }}>
        <View pointerEvents="none" style={{ position: 'absolute', top: -50, right: -40, width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(255,255,255,0.12)' }} />
        <Pressable accessibilityRole="button" accessibilityLabel={t.back} hitSlop={12}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/library'))}
          className="mb-6 h-9 w-9 items-center justify-center rounded-full bg-black/20">
          <Ionicons name={rtl ? 'arrow-forward' : 'arrow-back'} size={20} color={colors.white} />
        </Pressable>
        <Text className="text-xs font-bold uppercase" style={{ color: 'rgba(255,255,255,0.75)', letterSpacing: 2 }}>{t.funuun}</Text>
        <T className="mt-1 text-white" style={{ fontFamily: 'PlayfairDisplay_700Bold', fontSize: wide ? 34 : 26 }}>
          {subject ? pickTitle(subject, lang) : ''}
        </T>
        <Text className="mt-1 text-sm font-semibold" style={{ color: 'rgba(255,255,255,0.8)' }}>
          {`${subject?.kitaabs?.[0]?.count ?? books.data?.length ?? 0} ${t.books}`}
        </Text>
      </Gradient>
      {subject?.description ? <T className="text-sm leading-6 text-muted">{subject.description}</T> : null}
      {subject ? <SaveButton type="fanni" id={subject.id} /> : null}

      <T className="mt-3 text-base font-extrabold text-white">{t.books}</T>
      <Query query={books}>
        {(items) => (
          <View style={{ flexDirection: row, flexWrap: 'wrap', gap: 14 }}>
            {items.map((b) => (
              <Pressable key={b.id} accessibilityRole="button" onPress={() => router.push(`/book/${b.id}`)}
                className="active:opacity-80" style={{ width: wide ? '18.4%' : '47.5%' }}>
                <View className="overflow-hidden rounded-2xl border border-line bg-card" style={{ aspectRatio: 1 }}>
                  {b.cover_url ? (
                    <Image source={{ uri: b.cover_url, cacheKey: b.cover_url.split('?')[0] }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
                  ) : (
                    <Gradient colors={themeOf(subject?.theme, Math.max(0, index))} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', opacity: 0.85 }}>
                      <Ionicons name="book" size={34} color="rgba(255,255,255,0.9)" />
                    </Gradient>
                  )}
                </View>
                <T className="mt-2 text-sm font-bold text-white" numberOfLines={2}>{pickTitle(b, lang)}</T>
                <T className="text-xs text-muted" numberOfLines={1}>
                  {[b.author, `${b.cashirs?.[0]?.count ?? 0} ${t.lessonsCount}`].filter(Boolean).join(' · ')}
                </T>
              </Pressable>
            ))}
          </View>
        )}
      </Query>
    </Screen>
  );
}
