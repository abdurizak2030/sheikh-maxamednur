import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { ContentRows } from '@/components/ContentRows';
import { Button, Card, Message, Notice, Screen, T } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { useActions, useFavorites, useHistory, type Saved } from '@/lib/user';

export default function SavedScreen() {
  const { kind } = useLocalSearchParams<{ kind: string }>();
  const { t } = useI18n();
  const { session } = useAuth();
  const favorites = useFavorites();
  const history = useHistory();
  const { setFavorite } = useActions();
  const [error, setError] = useState('');
  const isHistory = kind === 'history';
  const title = isHistory ? t.recentlyPlayed : t.favorites;
  const query = isHistory ? history : favorites;

  const items: Saved[] = isHistory
    ? (history.data ?? []).map((h) => ({ content_type: 'cashir', content_id: h.cashir_id }))
    : favorites.data ?? [];

  return (
    <Screen back narrow title={title}>
      {error ? <Message text={error} /> : null}
      {!session ? (
        <Card>
          <T className="text-white">{t.needSignIn}</T>
          <Button label={t.signIn} icon="log-in" onPress={() => router.push('/login')} />
        </Card>
      ) : query.isError ? <Notice text={t.error} />
        : query.data === undefined ? <Notice text={t.loading} />
        : (
          <ContentRows items={items}
            onRemove={isHistory ? undefined : (x) =>
              setFavorite(x.content_type, x.content_id, false).catch((e) => setError(`${t.failed}: ${e.message}`))} />
        )}
    </Screen>
  );
}
