import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { DownloadButton } from '@/components/DownloadButton';
import { Card, Grid, Notice, Query, Row, Screen, Section, T, colors } from '@/components/ui';
import { useLessons } from '@/lib/api';
import { sourcesFor } from '@/lib/download-types';
import { offlineSupported, removeDownload, useDownloads } from '@/lib/downloads';
import { useI18n } from '@/lib/i18n';
import { newestFirst, pickTitle } from '@/lib/text';

const megabytes = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export default function Downloads() {
  const { t, lang, row } = useI18n();
  const { saved } = useDownloads();
  const lessons = useLessons();
  const items = Object.values(saved);

  return (
    <Screen title={t.downloads}>
      {offlineSupported ? (
        <>
          <Section title={t.myDownloads} />
          <T className="text-xs text-muted">{`${t.storage}: ${megabytes(items.reduce((n, x) => n + x.size, 0))}`}</T>
          {!items.length ? <Notice text={t.empty} /> : null}
          {items.map((x) => (
            <Row key={x.key} icon={x.kind === 'pdf' ? 'document' : 'headset'} title={x.title}
              subtitle={`${x.kind === 'pdf' ? t.pdf : t.audio} · ${megabytes(x.size)}`}
              onPress={() => router.push(`/lesson/${x.lessonId}`)}
              trailing={
                <Pressable accessibilityRole="button" accessibilityLabel={t.remove} hitSlop={10}
                  onPress={() => removeDownload(x.key)}>
                  <Ionicons name="trash" size={22} color={colors.muted} />
                </Pressable>
              } />
          ))}
        </>
      ) : null}

      <Section title={t.available} />
      <Query query={lessons}>
        {(all) => (
          <Grid>
            {newestFirst(all).map((l) => (
              <Card key={l.id}>
                <Pressable accessibilityRole="button" onPress={() => router.push(`/lesson/${l.id}`)}>
                  <T className="font-bold text-white">{pickTitle(l, lang)}</T>
                  {l.kitaab ? <T className="text-xs text-muted">{pickTitle(l.kitaab, lang)}</T> : null}
                </Pressable>
                {/* Audio and its PDF are always listed together. */}
                <View style={{ flexDirection: row, flexWrap: 'wrap', gap: 8 }}>
                  {sourcesFor(l, pickTitle(l, lang)).map((s) => <DownloadButton key={s.key} source={s} />)}
                </View>
                {!l.pdf_url ? <T className="text-xs text-muted">{t.noPdf}</T> : null}
              </Card>
            ))}
          </Grid>
        )}
      </Query>
    </Screen>
  );
}
