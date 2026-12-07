import { useLocalSearchParams } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import * as WebBrowser from 'expo-web-browser';

import { Button, Notice, Screen, T } from '@/components/ui';
import { useVideos } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { pickTitle } from '@/lib/text';

function Player({ url }: { url: string }) {
  const player = useVideoPlayer(url);
  return <VideoView player={player} nativeControls contentFit="contain"
    style={{ width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000' }} />;
}

export default function VideoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, lang } = useI18n();
  const videos = useVideos();
  const v = videos.data?.find((x) => x.id === id);
  const file = v?.video_url ?? v?.media_url;
  return (
    <Screen back title={t.videos}>
      {!v ? (
        <Notice text={videos.isPending ? t.loading : videos.isError ? t.error : t.noResults} />
      ) : (
        <>
          {file ? <Player url={file} /> : null}
          {/* YouTube and Vimeo links open on their own sites. */}
          {!file && v.external_url?.startsWith('https://') ? (
            <Button label={t.watch} icon="open" onPress={() => WebBrowser.openBrowserAsync(v.external_url!)} />
          ) : null}
          <T className="text-xl font-bold text-white">{pickTitle(v, lang)}</T>
          {v.description ? <T className="text-muted">{v.description}</T> : null}
        </>
      )}
    </Screen>
  );
}
