import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import { SignInGate } from '@/components/SignInGate';
import { Notice, Row, Screen } from '@/components/ui';
import { useAnnouncements } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { useMarkSeen } from '@/lib/notes';
import { serverRequest } from '@/lib/server';
import { pickTitle } from '@/lib/text';

type Note = { id: string; title: string; body?: string | null; published_at?: string | null };

// Notices from the administrators for everyone, plus messages for this person (such as the welcome).
export default function Notifications() {
  const { t } = useI18n();
  const markSeen = useMarkSeen();
  // Opening this screen clears the dot on the bell.
  useEffect(() => { markSeen(); }, []);
  return (
    <Screen back narrow title={t.notifications}>
      <SignInGate>
        <List />
      </SignInGate>
    </Screen>
  );
}

function List() {
  const { t, lang } = useI18n();
  const { session } = useAuth();
  const announcements = useAnnouncements();
  const own = useQuery({
    queryKey: ['me', 'notifications', session?.user.id], enabled: !!session,
    queryFn: async () => (await serverRequest<{ data: Note[] }>('GET', 'me/notifications')).data,
  });
  const items: (Note & { personal?: boolean })[] = [
    ...(own.data ?? []).map((n) => ({ ...n, personal: true })),
    ...(announcements.data ?? []).map((a) => ({ ...a, title: pickTitle(a, lang) })),
  ].sort((a, b) => (b.published_at ?? '').localeCompare(a.published_at ?? ''));
  if (!items.length) return <Notice text={announcements.isPending || own.isPending ? t.loading : t.empty} />;
  return items.map((n) => (
    <Row key={n.id} icon={n.personal ? 'mail' : 'megaphone'} title={n.title} subtitle={n.body ?? undefined} />
  ));
}
