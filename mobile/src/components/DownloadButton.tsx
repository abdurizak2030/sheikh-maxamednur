import { useState } from 'react';
import { View } from 'react-native';

import { Button, Message } from './ui';
import type { Source } from '@/lib/download-types';
import { startDownload, useDownloads } from '@/lib/downloads';
import { useI18n } from '@/lib/i18n';

export function DownloadButton({ source }: { source: Source }) {
  const { t } = useI18n();
  const { saved, progress } = useDownloads();
  const [failed, setFailed] = useState(false);
  const label = source.kind === 'pdf' ? t.pdf : t.audio;
  const running = progress[source.key];
  return (
    <View className="gap-2">
      {saved[source.key] ? (
        <Button quiet disabled icon="checkmark-circle" label={`${label}: ${t.downloaded}`} onPress={() => {}} />
      ) : (
        <Button quiet icon="download" busy={false} disabled={running !== undefined}
          label={running !== undefined ? `${t.downloading} ${Math.round(running * 100)}%` : `${t.download} ${label}`}
          onPress={() => {
            setFailed(false);
            startDownload(source).catch(() => setFailed(true));
          }} />
      )}
      {failed ? <Message text={t.downloadFailed} /> : null}
    </View>
  );
}
