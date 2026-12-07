import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';

import { Button, Card, Chips, Field, Message, Notice, Query, Screen, Section, T } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { serverEnabled, serverRequest } from '@/lib/server';

export type Report = {
  id: string; kind: string; subject: string; message: string; status: 'open' | 'answered' | 'closed';
  reply: string | null; created_at: string; from_name?: string | null;
};
type Kind = 'question' | 'report' | 'issue';

export default function Reports() {
  const { t } = useI18n();
  const { session } = useAuth();
  const [kind, setKind] = useState<Kind>('question');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [result, setResult] = useState<{ ok: boolean; text: string }>();
  const [busy, setBusy] = useState(false);
  const mine = useQuery({
    queryKey: ['reports', session?.user.id],
    queryFn: async () => (await serverRequest<{ data: Report[] }>('GET', 'reports')).data,
    enabled: !!session && serverEnabled,
  });

  const send = async () => {
    setBusy(true);
    setResult(undefined);
    try {
      await serverRequest('POST', 'reports', { kind, subject, message });
      setSubject('');
      setMessage('');
      setResult({ ok: true, text: t.sent });
      mine.refetch();
    } catch (e) {
      setResult({ ok: false, text: `${t.failed}: ${(e as Error).message}` });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen narrow title={t.reports}>
      {!serverEnabled ? <Notice text={t.serverOff} /> : null}
      {!session ? (
        <Card>
          <T className="text-white">{t.needSignIn}</T>
          <Button label={t.signIn} icon="log-in" onPress={() => router.push('/login')} />
        </Card>
      ) : null}

      <Card>
        <Chips<Kind> value={kind} onChange={setKind}
          options={[['question', t.kindQuestion], ['report', t.kindReport], ['issue', t.kindIssue]]} />
        <Field label={t.subject} value={subject} onChangeText={setSubject} maxLength={150} />
        <Field label={t.message} value={message} onChangeText={setMessage} multiline maxLength={4000} />
        {result ? <Message good={result.ok} text={result.text} /> : null}
        <Button label={t.send} icon="send" busy={busy} onPress={send}
          disabled={!session || !serverEnabled || subject.trim().length < 3 || message.trim().length < 5} />
      </Card>

      {session && serverEnabled ? (
        <>
          <Section title={t.myMessages} />
          <Query query={mine}>
            {(items) => items.map((r) => (
              <Card key={r.id}>
                <T className="font-bold text-white">{r.subject}</T>
                <T className="text-xs text-muted">{`${t[r.status]} · ${new Date(r.created_at).toLocaleDateString()}`}</T>
                <T reading className="text-white">{r.message}</T>
                {r.reply ? <T reading className="rounded-xl bg-ink p-3 text-accent">{r.reply}</T> : null}
              </Card>
            ))}
          </Query>
        </>
      ) : null}
    </Screen>
  );
}
