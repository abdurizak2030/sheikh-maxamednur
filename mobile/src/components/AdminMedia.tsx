/** Admin tabs for videos and users. The server checks every request. */
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Chips, Field, Query, Section, T } from './ui';
import { useI18n } from '@/lib/i18n';
import { serverRequest } from '@/lib/server';
import { upload } from '@/lib/upload';

type Run = (action: () => Promise<unknown>) => Promise<void>;
type Item = { id: string; title: string; status?: string };

export function AdminVideos({ content, run }: {
  content: { subjects: Item[]; playlists: Item[]; videos: (Item & { playlist_id: string | null })[] };
  run: Run;
}) {
  const { t } = useI18n();
  const [category, setCategory] = useState('');
  const [playlistTitle, setPlaylistTitle] = useState('');
  const [playlist, setPlaylist] = useState('');
  const [title, setTitle] = useState('');
  const [link, setLink] = useState('');
  const [file, setFile] = useState<{ key: string; name: string } | null>(null);
  const [cover, setCover] = useState<{ key: string; name: string } | null>(null);
  const options = (items: Item[]) => items.map((x) => [x.id, x.title] as const);
  const toggle = (path: string, status?: string) =>
    run(() => serverRequest('PATCH', path, { status: status === 'published' ? 'archived' : 'published' }));

  return (
    <>
      <Card>
        <T className="font-bold text-accent">{t.newPlaylist}</T>
        <T className="text-xs text-muted">{t.categories}</T>
        <Chips value={category} onChange={setCategory} options={options(content.subjects)} />
        <Field label={t.playlistName} value={playlistTitle} onChangeText={setPlaylistTitle} maxLength={300} />
        <Button label={t.create} icon="add" disabled={!category || !playlistTitle.trim()}
          onPress={() => run(async () => {
            await serverRequest('POST', 'admin/video-playlists', { category_id: category, title: playlistTitle });
            setPlaylistTitle('');
          })} />
      </Card>
      <Card>
        <T className="font-bold text-accent">{t.videos}</T>
        <T className="text-xs text-muted">{t.playlists}</T>
        <Chips value={playlist} onChange={setPlaylist} options={options(content.playlists)} />
        <Field label={t.subject} value={title} onChangeText={setTitle} maxLength={300} />
        <View className="flex-row flex-wrap gap-2">
          <Button quiet icon="cloud-upload" label={file ? `${t.videoFile}: ${file.name}` : t.uploadVideo}
            onPress={() => run(async () => { const f = await upload('videos'); if (f) setFile(f); })} />
          <Button quiet icon="image" label={cover ? `${t.cover}: ${cover.name}` : t.cover}
            onPress={() => run(async () => { const f = await upload('images'); if (f) setCover(f); })} />
        </View>
        <T className="text-xs text-muted">{t.orLink}</T>
        <Field label={t.videoLink} value={link} onChangeText={setLink} autoCapitalize="none" />
        <Button label={t.save} icon="save" disabled={!title.trim() || (!file && !link.trim())}
          onPress={() => run(async () => {
            await serverRequest('POST', 'admin/videos', {
              title, external_url: link.trim() || undefined, media_key: file?.key, cover_key: cover?.key,
              playlist_id: playlist || undefined,
            });
            setTitle('');
            setLink('');
            setFile(null);
            setCover(null);
          })} />
      </Card>
      <Section title={t.playlists} />
      {content.playlists.map((p) => (
        <Card key={p.id}>
          <T className="text-white">{p.title}</T>
          <Button quiet label={p.status === 'published' ? 'Archive' : 'Publish'} onPress={() => toggle(`admin/video-playlists/${p.id}`, p.status)} />
        </Card>
      ))}
      <Section title={t.videos} />
      {content.videos.map((v) => (
        <Card key={v.id}>
          <T className="text-white">{v.title}</T>
          <View className="flex-row flex-wrap gap-2">
            <Button quiet label={v.status === 'published' ? 'Archive' : 'Publish'} onPress={() => toggle(`admin/videos/${v.id}`, v.status)} />
            <Button quiet label={t.addToPlaylist} disabled={!playlist || v.playlist_id === playlist}
              onPress={() => run(() => serverRequest('PATCH', `admin/videos/${v.id}`, { playlist_id: playlist }))} />
          </View>
        </Card>
      ))}
    </>
  );
}

type Account = { id: string; full_name: string | null; email: string | null; role: string; status: string; super: boolean };

export function AdminUsers({ run }: { run: Run }) {
  const { t } = useI18n();
  const users = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: async () => (await serverRequest<{ data: Account[] }>('GET', 'admin/users')).data,
  });
  const change = (id: string, patch: object) =>
    run(async () => {
      await serverRequest('PATCH', `admin/users/${id}`, patch);
      await users.refetch();
    });
  return (
    <Query query={users}>
      {(items) => items.map((u) => (
        <Card key={u.id}>
          <T className="font-semibold text-white">{u.full_name ?? u.email ?? u.id}</T>
          <T className="text-xs text-muted">{`${u.email ?? ''} · ${u.super ? t.superAdmin : u.role} · ${u.status}`}</T>
          {u.super || u.role === 'scholar_admin' ? null : (
            <View className="flex-row flex-wrap gap-2">
              <Button quiet label={u.role === 'user' ? t.makeEditor : t.makeMember}
                onPress={() => change(u.id, { role: u.role === 'user' ? 'content_editor' : 'user' })} />
              <Button quiet label={u.status === 'active' ? t.suspend : t.activate}
                onPress={() => change(u.id, { status: u.status === 'active' ? 'suspended' : 'active' })} />
            </View>
          )}
        </Card>
      ))}
    </Query>
  );
}
