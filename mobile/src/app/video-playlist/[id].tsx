import { useLocalSearchParams } from 'expo-router';

import { Grid, Notice, Screen } from '@/components/ui';
import { VideoCard } from '@/components/VideoCard';
import { useVideoPlaylists, useVideos } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { pickTitle } from '@/lib/text';

export default function VideoPlaylistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, lang } = useI18n();
  const videos = useVideos();
  const playlists = useVideoPlaylists();
  const playlist = playlists.data?.find((p) => p.id === id);
  const inside = videos.data?.filter((v) => v.playlist_id === id) ?? [];
  return (
    <Screen back title={playlist ? pickTitle(playlist, lang) : t.playlist}>
      {!inside.length ? <Notice text={videos.isPending ? t.loading : t.empty} />
        : <Grid>{inside.map((v) => <VideoCard key={v.id} video={v} />)}</Grid>}
    </Screen>
  );
}
