import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import { useI18n } from '@/lib/i18n';

/** Minutes and seconds left on the email code, counting down every second. */
export function CodeTimer({ sentAt, seconds, onExpired }: { sentAt: number; seconds: number; onExpired?: () => void }) {
  const { t } = useI18n();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [sentAt]);
  const left = Math.max(0, seconds - Math.floor((now - sentAt) / 1000));
  useEffect(() => { if (left === 0) onExpired?.(); }, [left === 0]); // eslint-disable-line react-hooks/exhaustive-deps
  const mm = Math.floor(left / 60);
  const ss = String(left % 60).padStart(2, '0');
  return left > 0 ? (
    <Text accessibilityLiveRegion="polite" className="text-center font-semibold text-white">
      {t.codeExpiresIn} <Text style={{ fontVariant: ['tabular-nums'], color: left <= 60 ? '#EF4444' : '#22C55E' }}>{mm}:{ss}</Text>
    </Text>
  ) : (
    <Text accessibilityLiveRegion="polite" className="text-center font-semibold" style={{ color: '#EF4444' }}>{t.codeExpired}</Text>
  );
}
