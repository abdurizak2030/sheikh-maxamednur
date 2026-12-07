/** A subject (fanni) as a coloured square tile, as on the original website. */
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { Gradient, T, useWide } from '@/components/ui';
import type { Subject } from '@/lib/api';
import { themeOf } from '@/lib/brand';
import { useI18n } from '@/lib/i18n';
import { pickTitle } from '@/lib/text';

export function SubjectTile({ subject, index }: { subject: Subject; index: number }) {
  const { t, lang } = useI18n();
  const count = subject.kitaabs?.[0]?.count ?? 0;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={pickTitle(subject, lang)}
      onPress={() => router.push(`/subject/${subject.id}`)} className="active:opacity-80" style={{ aspectRatio: 1 }}>
      <Gradient colors={themeOf(subject.theme, index)}
        style={{ flex: 1, borderRadius: 18, padding: 14, justifyContent: 'flex-end', overflow: 'hidden' }}>
        {subject.cover_url ? (
          <>
            <Image source={{ uri: subject.cover_url, cacheKey: subject.cover_url.split('?')[0] }}
              style={{ position: 'absolute', inset: 0, opacity: 0.35 }} contentFit="cover" />
            <View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.15)' }} />
          </>
        ) : null}
        <View pointerEvents="none" style={{ position: 'absolute', top: -30, right: -30, width: 110, height: 110, borderRadius: 55, backgroundColor: 'rgba(255,255,255,0.12)' }} />
        <Ionicons name="book" size={20} color="rgba(255,255,255,0.85)" style={{ marginBottom: 8 }} />
        <T className="text-sm font-extrabold text-white" numberOfLines={2}>{pickTitle(subject, lang)}</T>
        <Text className="mt-0.5 text-xs font-semibold" style={{ color: 'rgba(255,255,255,0.75)' }}>{`${count} ${t.books}`}</Text>
      </Gradient>
    </Pressable>
  );
}

/** Two tiles a row on phones, up to five on wide screens. */
export function TileGrid({ children }: { children: React.ReactNode[] }) {
  const { row } = useI18n();
  const wide = useWide();
  const basis = wide ? '18.4%' : '47.5%';
  return (
    <View style={{ flexDirection: row, flexWrap: 'wrap', gap: 14 }}>
      {children.map((child, i) => (
        <View key={i} style={{ flexBasis: basis, flexGrow: 0, width: basis }}>{child}</View>
      ))}
    </View>
  );
}

