/** In-app PDF reader on phones (needs a development or release build, not Expo Go). */
import { useState } from 'react';
import { View } from 'react-native';
import Pdf from 'react-native-pdf';

import { Message, T } from './ui';
import { useI18n } from '@/lib/i18n';

export function PdfView({ uri, page = 1 }: { uri: string; page?: number }) {
  const { t } = useI18n();
  const [position, setPosition] = useState<{ page: number; total: number }>();
  const [failed, setFailed] = useState(false);
  if (failed) return <Message text={t.error} />;
  return (
    <View style={{ flex: 1 }}>
      <Pdf source={{ uri, cache: true }} page={page} trustAllCerts={false} enablePaging horizontal
        onPageChanged={(current, total) => setPosition({ page: current, total })}
        onError={() => setFailed(true)} style={{ flex: 1, width: '100%', backgroundColor: '#fff' }} />
      {position ? <T className="py-1 text-center text-xs text-muted">{`${position.page} / ${position.total}`}</T> : null}
    </View>
  );
}
