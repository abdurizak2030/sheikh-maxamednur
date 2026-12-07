/**
 * Administrator area. Hiding it is a convenience only: the server checks the
 * account on every request.
 */
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import type { Report } from './(tabs)/reports';
import { Button, Card, Chips, Field, Gradient, Message, Notice, Query, Screen, Section, T, type IconName } from '@/components/ui';
import { themes, type Theme } from '@/lib/brand';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { useProfile } from '@/lib/user';
import { serverEnabled, serverRequest } from '@/lib/server';
import { upload } from '@/lib/upload';
import { AdminEdit } from '@/components/AdminEdit';
import { AdminUsers, AdminVideos } from '@/components/AdminMedia';
import { AdminGallery, type AdminAlbum } from '@/components/AdminGallery';

type Item = { id: string; title: string; status?: string; has_pdf?: boolean; has_cover?: boolean; type?: string; theme?: string | null; author?: string | null; description?: string | null; sort_order?: number | null };
type Content = {
  lessons: Item[]; books: Item[]; subjects: Item[]; albums: AdminAlbum[];
  files: { object_key: string; kind: string; size_bytes: number; status: string }[];
  videos: (Item & { playlist_id: string | null })[];
  playlists: Item[];
  announcements: { id: string; title: string; body: string; status: string }[];
};
type Run = (action: () => Promise<unknown>) => Promise<void>;

function Picker({ items, value, onChange }: { items: Item[]; value: string; onChange: (id: string) => void }) {
  return <Chips value={value} onChange={onChange} options={items.map((x) => [x.id, x.title] as const)} />;
}

function Lessons({ content, run }: { content: Content; run: Run }) {
  const { t } = useI18n();
  const [book, setBook] = useState('');
  const [title, setTitle] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [audio, setAudio] = useState<{ key: string; name: string }>();
  const pageRange = { pdf_page_start: from, pdf_page_end: to };
  return (
    <>
      <Card>
        <T className="font-bold text-accent">New lesson</T>
        <T className="text-xs text-muted">{t.book}</T>
        <Picker items={content.books} value={book} onChange={setBook} />
        <Field label={t.subject} value={title} onChangeText={setTitle} />
        <View className="flex-row flex-wrap gap-2">
          <Button quiet icon="musical-notes" label={audio?.name ?? t.audio}
            onPress={() => run(async () => { const f = await upload('audio'); if (f) setAudio(f); })} />
        </View>
        <Field label={`${t.pages} (1)`} value={from} onChangeText={setFrom} keyboardType="number-pad" />
        <Field label={`${t.pages} (2)`} value={to} onChangeText={setTo} keyboardType="number-pad" />
        <Button icon="save" label={t.save} disabled={!book || !title.trim()}
          onPress={() => run(async () => {
            await serverRequest('POST', 'admin/lessons', {
              kitaab_id: book, title, audio_key: audio?.key, ...pageRange,
            });
            setTitle(''); setAudio(undefined); setFrom(''); setTo('');
          })} />
      </Card>

      <Section title={t.lessons} />
      {content.lessons.map((l) => (
        <Card key={l.id}>
          <T className="font-semibold text-white">{l.title}</T>
          <T className="text-xs text-muted">{`${l.status} · PDF: ${l.has_pdf ? '✓' : '—'}`}</T>
          <View className="flex-row flex-wrap gap-2">
            {l.has_pdf ? (
              <Button quiet icon="close" label={`${t.remove} PDF`}
                onPress={() => run(() => serverRequest('PATCH', `admin/lessons/${l.id}`, { remove_pdf: true }))} />
            ) : null}
            <Button quiet icon={l.status === 'published' ? 'eye-off' : 'eye'}
              label={l.status === 'published' ? 'Archive' : 'Publish'}
              onPress={() => run(() => serverRequest('PATCH', `admin/lessons/${l.id}`, {
                status: l.status === 'published' ? 'archived' : 'published',
              }))} />
            <AdminEdit
              fields={[{ name: 'title', label: t.title, value: l.title }, { name: 'sort_order', label: t.lessonNumber, value: l.sort_order ? String(l.sort_order) : '' }]}
              onSave={(v) => run(() => serverRequest('PATCH', `admin/lessons/${l.id}`, v))} />
          </View>
        </Card>
      ))}
    </>
  );
}

function Books({ content, run }: { content: Content; run: Run }) {
  const { t } = useI18n();
  const [subject, setSubject] = useState('');
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  return (
    <>
      <Card>
        <Field label={t.subjects} value={name} onChangeText={setName} />
        <Button label={t.save} disabled={!name.trim()}
          onPress={() => run(async () => { await serverRequest('POST', 'admin/subjects', { title: name }); setName(''); })} />
      </Card>
      <Card>
        <Picker items={content.subjects} value={subject} onChange={setSubject} />
        <Field label={t.book} value={title} onChangeText={setTitle} />
        <Button label={t.save} disabled={!subject || !title.trim()}
          onPress={() => run(async () => {
            await serverRequest('POST', 'admin/books', { subject_id: subject, title });
            setTitle('');
          })} />
      </Card>
      <Section title={t.categories} />
      {content.subjects.map((s) => (
        <Card key={s.id}>
          <T className="font-semibold text-white">{s.title}</T>
          <View className="flex-row flex-wrap gap-2">
            <Button quiet icon="image" label={`${t.cover} ${s.has_cover ? '✓' : ''}`}
              onPress={() => run(async () => {
                const f = await upload('images');
                if (f) await serverRequest('PATCH', `admin/subjects/${s.id}`, { cover_key: f.key });
              })} />
            <AdminEdit
              fields={[{ name: 'title', label: t.title, value: s.title }, { name: 'description', label: t.description, value: s.description ?? '', multiline: true }]}
              onSave={(v) => run(() => serverRequest('PATCH', `admin/subjects/${s.id}`, v))} />
            <Button quiet icon="trash-outline" label={t.remove}
              onPress={() => run(() => serverRequest('PATCH', `admin/subjects/${s.id}`, { delete: true }))} />
          </View>
          <T className="text-xs text-muted">{t.colour}</T>
          <View className="flex-row flex-wrap gap-2">
            {(Object.keys(themes) as Theme[]).map((name) => (
              <Pressable key={name} accessibilityRole="button" accessibilityLabel={name} accessibilityState={{ selected: s.theme === name }}
                onPress={() => run(() => serverRequest('PATCH', `admin/subjects/${s.id}`, { theme: name }))}>
                <LinearGradient colors={[...themes[name]]} style={{ width: 34, height: 34, borderRadius: 10, borderWidth: s.theme === name ? 3 : 0, borderColor: '#fff' }} />
              </Pressable>
            ))}
          </View>
        </Card>
      ))}
      <Section title={t.books} />
      {content.books.map((b) => (
        <Card key={b.id}>
          <T className="font-semibold text-white">{b.title}</T>
          <T className="text-xs text-muted">{[b.status, b.author].filter(Boolean).join(' · ')}</T>
          <View className="flex-row flex-wrap gap-2">
            <Button quiet icon="attach" label={`PDF ${b.has_pdf ? '✓' : ''}`}
              onPress={() => run(async () => {
                const f = await upload('documents');
                if (f) await serverRequest('PATCH', `admin/books/${b.id}`, { pdf_key: f.key });
              })} />
            <Button quiet icon="image" label={`${t.cover} ${b.has_cover ? '✓' : ''}`}
              onPress={() => run(async () => {
                const f = await upload('images');
                if (f) await serverRequest('PATCH', `admin/books/${b.id}`, { cover_key: f.key });
              })} />
            <Button quiet icon={b.status === 'published' ? 'eye-off' : 'eye'} label={b.status === 'published' ? 'Archive' : 'Publish'}
              onPress={() => run(() => serverRequest('PATCH', `admin/books/${b.id}`, { status: b.status === 'published' ? 'archived' : 'published' }))} />
            <AdminEdit
              fields={[{ name: 'title', label: t.title, value: b.title }, { name: 'author', label: t.author, value: b.author ?? '' }, { name: 'description', label: t.description, value: b.description ?? '', multiline: true }]}
              onSave={(v) => run(() => serverRequest('PATCH', `admin/books/${b.id}`, v))} />
          </View>
        </Card>
      ))}
    </>
  );
}

function Notices({ content, run }: { content: Content; run: Run }) {
  const { t } = useI18n();
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  return (
    <>
      <Card>
        <T className="font-bold text-accent">{t.sendNotice}</T>
        <Field label={t.noticeTitle} value={title} onChangeText={setTitle} maxLength={300} />
        <Field label={t.noticeBody} value={text} onChangeText={setText} multiline />
        <Button icon="send" label={t.send} disabled={!title.trim()}
          onPress={() => run(async () => {
            await serverRequest('POST', 'admin/notifications', { title, body: text });
            setTitle(''); setText('');
          })} />
      </Card>
      {content.announcements.map((a) => (
        <Card key={a.id}>
          <T className="font-semibold text-white">{a.title}</T>
          {a.body ? <T className="text-muted">{a.body}</T> : null}
          <Button quiet icon={a.status === 'published' ? 'eye-off' : 'eye'} label={a.status === 'published' ? 'Archive' : 'Publish'}
            onPress={() => run(() => serverRequest('PATCH', `admin/notifications/${a.id}`, {
              status: a.status === 'published' ? 'archived' : 'published',
            }))} />
        </Card>
      ))}
    </>
  );
}

function ReportItem({ report, run }: { report: Report; run: Run }) {
  const { t } = useI18n();
  const [reply, setReply] = useState('');
  return (
    <Card>
      <T className="font-bold text-white">{report.subject}</T>
      <T className="text-xs text-muted">{`${report.from_name ?? ''} · ${report.kind} · ${t[report.status]}`}</T>
      <T reading className="text-white">{report.message}</T>
      {report.reply ? <T reading className="text-accent">{report.reply}</T> : null}
      <Field label={t.reply} value={reply} onChangeText={setReply} multiline />
      <View className="flex-row flex-wrap gap-2">
        <Button label={t.send} icon="send" disabled={reply.trim().length < 2}
          onPress={() => run(async () => { await serverRequest('PATCH', `reports/${report.id}`, { reply }); setReply(''); })} />
        <Button quiet label={report.status === 'closed' ? t.open : t.closed}
          onPress={() => run(() => serverRequest('PATCH', `reports/${report.id}`, {
            status: report.status === 'closed' ? 'open' : 'closed',
          }))} />
      </View>
    </Card>
  );
}

type Numbers = { subjects: number; books: number; lessons: number; videos: number; photos: number; members: number; open_reports: number; storage_bytes: number | string };

/** The scholar's library at a glance. */
function Overview() {
  const { t } = useI18n();
  const numbers = useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: async () => (await serverRequest<{ data: Numbers }>('GET', 'admin/overview')).data,
  });
  return (
    <Query query={numbers}>
      {(n) => {
        const cells: [string, string | number, IconName][] = [
          [t.subjects, n.subjects, 'library'], [t.books, n.books, 'book'], [t.lessons, n.lessons, 'headset'],
          [t.videos, n.videos, 'videocam'], [t.photos, n.photos, 'images'], [t.members, n.members, 'people'],
          [t.openReports, n.open_reports, 'chatbubbles'], [t.storage, `${(Number(n.storage_bytes) / 1024 ** 3).toFixed(2)} GB`, 'cloud'],
        ];
        return (
          <View className="flex-row flex-wrap gap-3">
            {cells.map(([label, value, icon]) => (
              <View key={label} className="gap-2 rounded-2xl border border-line bg-card p-4" style={{ flexBasis: 150, flexGrow: 1 }}>
                <Gradient style={{ width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={icon} size={18} color="#fff" />
                </Gradient>
                <Text className="text-2xl font-extrabold text-white">{value}</Text>
                <Text className="text-xs text-muted">{label}</Text>
              </View>
            ))}
          </View>
        );
      }}
    </Query>
  );
}

type Tab = 'overview' | 'reports' | 'notify' | 'lessons' | 'books' | 'videos' | 'gallery' | 'users' | 'files';

export default function Admin() {
  const { t } = useI18n();
  const { staff, session } = useAuth();
  const role = useProfile().data?.role;
  const [tab, setTab] = useState<Tab>('overview');
  const [result, setResult] = useState<{ ok: boolean; text: string }>();
  const enabled = staff && serverEnabled;
  const content = useQuery({
    queryKey: ['admin', 'content'], enabled,
    queryFn: async () => (await serverRequest<{ data: Content }>('GET', 'admin/content')).data,
  });
  const reports = useQuery({
    queryKey: ['admin', 'reports'], enabled,
    queryFn: async () => (await serverRequest<{ data: Report[] }>('GET', 'reports?all=1')).data,
  });

  const run: Run = async (action) => {
    setResult(undefined);
    try {
      await action();
      setResult({ ok: true, text: t.saved });
      await Promise.all([content.refetch(), reports.refetch()]);
    } catch (e) {
      setResult({ ok: false, text: `${t.failed}: ${(e as Error).message}` });
    }
  };

  if (!enabled) {
    const admin = !!role && role !== 'user';
    return (
      <Screen back narrow title={t.admin}>
        <Notice text={!session || (!admin && serverEnabled) ? t.adminOnly : t.serverOff} />
        {!session ? <Button label={t.signIn} onPress={() => router.push('/login')} /> : null}
      </Screen>
    );
  }
  return (
    <Screen back title={t.admin}>
      <Chips<Tab> value={tab} onChange={setTab} options={[
        ['overview', t.overview], ['reports', t.messages], ['notify', t.notifications], ['lessons', t.lessons], ['books', t.books], ['videos', t.videos], ['gallery', t.gallery],
        ['users', t.users], ['files', 'Files'],
      ]} />
      {result ? <Message good={result.ok} text={result.text} /> : null}
      {tab === 'overview' ? <Overview /> : tab === 'reports' ? (
        <Query query={reports}>{(items) => items.length
          ? items.map((r) => <ReportItem key={r.id} report={r} run={run} />)
          : <Notice text={t.noMessages} />}</Query>
      ) : tab === 'users' ? <AdminUsers run={run} /> : (
        <Query query={content}>
          {(data) => {
            if (tab === 'lessons') return <Lessons content={data} run={run} />;
            if (tab === 'books') return <Books content={data} run={run} />;
            if (tab === 'videos') return <AdminVideos content={data} run={run} />;
            if (tab === 'gallery') return <AdminGallery albums={data.albums} run={run} />;
            if (tab === 'notify') return <Notices content={data} run={run} />;
            return data.files.map((f) => (
              <Card key={f.object_key}>
                <T className="text-white">{f.object_key.split('/').pop() ?? ''}</T>
                <T className="text-xs text-muted">{`${f.kind} · ${(f.size_bytes / 1024 / 1024).toFixed(1)} MB · ${f.status}`}</T>
              </Card>
            ));
          }}
        </Query>
      )}
    </Screen>
  );
}
