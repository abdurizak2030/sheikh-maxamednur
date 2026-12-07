import { router, useLocalSearchParams } from 'expo-router';

import { Grid, Notice, Row, Screen, Section } from '@/components/ui';
import { VideoCard } from '@/components/VideoCard';
import { useSubjects, useVideoPlaylists, useVideos } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { pickTitle } from '@/lib/text';
import { groupVideos } from '@/lib/video-groups';

/** Second level: a category's playlists, then its videos that are in no playlist. */
export default function VideoCategory() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, lang } = useI18n();
  const videos = useVideos();
  const playlists = useVideoPlaylists();
  const subjects = useSubjects();
  const group = videos.data && playlists.data && subjects.data
    ? groupVideos(subjects.data, playlists.data, videos.data).find((g) => g.id === id) : undefined;
  const loading = videos.isPending || playlists.isPending || subjects.isPending;

  return (
    <Screen back title={group?.category ? pickTitle(group.category, lang) : t.otherVideos}>
      {!group ? <Notice text={loading ? t.loading : t.empty} /> : (
        <>
          {group.playlists.length ? <Section title={t.playlists} /> : null}
          <Grid>
            {group.playlists.map(({ playlist, videos: inside }) => (
              <Row key={playlist.id} icon="albums" title={pickTitle(playlist, lang)} subtitle={`${t.videos}: ${inside.length}`}
                onPress={() => router.push(`/video-playlist/${playlist.id}`)} />
            ))}
          </Grid>
          {group.loose.length ? <Section title={t.videos} /> : null}
          <Grid>{group.loose.map((v) => <VideoCard key={v.id} video={v} />)}</Grid>
        </>
      )}
    </Screen>
  );
}
