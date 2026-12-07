import { router } from 'expo-router';

import { Grid, Query, Row, Screen, Section } from '@/components/ui';
import { useSubjects, useVideoPlaylists, useVideos } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { groupVideos } from '@/lib/video-groups';
import { pickTitle } from '@/lib/text';

/** First level: categories that have videos. */
export default function Videos() {
  const { t, lang } = useI18n();
  const videos = useVideos();
  const playlists = useVideoPlaylists();
  const subjects = useSubjects();
  const data = videos.data && playlists.data && subjects.data
    ? groupVideos(subjects.data, playlists.data, videos.data) : undefined;

  return (
    <Screen title={t.videos}>
      <Section title={t.categories} />
      <Query query={{ data, isError: videos.isError || subjects.isError, refetch: () => Promise.all([videos.refetch(), subjects.refetch()]) }}>
        {(groups) => (
          <Grid>
            {groups.map((g) => (
              <Row key={g.id} icon="folder-open" cover={g.cover} title={g.category ? pickTitle(g.category, lang) : t.otherVideos}
                subtitle={`${t.playlists}: ${g.playlists.length} · ${t.videos}: ${g.count}`}
                onPress={() => router.push(`/video-category/${g.id}`)} />
            ))}
          </Grid>
        )}
      </Query>
    </Screen>
  );
}
