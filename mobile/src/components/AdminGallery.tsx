/** Administration of photo albums. Images go straight to R2 with a link from the server. */
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Field, Section, T } from './ui';
import { useI18n } from '@/lib/i18n';
import { serverRequest } from '@/lib/server';
import { upload } from '@/lib/upload';

export type AdminAlbum = {
  id: string; title: string; status: string; has_cover: boolean;
  photos: { id: string; caption: string | null; kind?: string }[];
};
type Run = (action: () => Promise<unknown>) => Promise<void>;

export function AdminGallery({ albums, run }: { albums: AdminAlbum[]; run: Run }) {
  const { t } = useI18n();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  return (
    <>
      <Card>
        <T className="font-bold text-accent">{t.newAlbum}</T>
        <Field label={t.subject} value={title} onChangeText={setTitle} />
        <Field label={t.message} value={description} onChangeText={setDescription} multiline />
        <Button icon="save" label={t.save} disabled={!title.trim()}
          onPress={() => run(async () => {
            await serverRequest('POST', 'admin/albums', { title, description });
            setTitle(''); setDescription('');
          })} />
      </Card>

      <Section title={t.gallery} />
      {albums.map((a) => (
        <Card key={a.id}>
          <T className="font-semibold text-white">{a.title}</T>
          <T className="text-xs text-muted">{`${a.status} · ${a.photos.length} ${t.photos}`}</T>
          <View className="flex-row flex-wrap gap-2">
            <Button icon="add" label={t.addPhoto}
              onPress={() => run(async () => {
                const f = await upload('images');
                if (f) await serverRequest('POST', 'admin/album-photos', { album_id: a.id, media_key: f.key });
              })} />
            <Button quiet icon="videocam" label={t.addVideo}
              onPress={() => run(async () => {
                const f = await upload('videos');
                if (f) await serverRequest('POST', 'admin/album-photos', { album_id: a.id, media_key: f.key, kind: 'videos' });
              })} />
            <Button quiet icon="image" label={`${t.setCover} ${a.has_cover ? '✓' : ''}`}
              onPress={() => run(async () => {
                const f = await upload('images');
                if (f) await serverRequest('PATCH', `admin/albums/${a.id}`, { cover_key: f.key });
              })} />
            <Button quiet icon={a.status === 'published' ? 'eye-off' : 'eye'} label={a.status === 'published' ? 'Archive' : 'Publish'}
              onPress={() => run(() => serverRequest('PATCH', `admin/albums/${a.id}`, {
                status: a.status === 'published' ? 'archived' : 'published',
              }))} />
          </View>
          {a.photos.map((p, i) => (
            <View key={p.id} className="flex-row items-center justify-between gap-2">
              <T className="flex-1 text-sm text-muted">{p.caption || `${p.kind === 'videos' ? t.videos : t.gallery} ${i + 1}`}</T>
              <Button quiet icon="trash-outline" label={t.remove}
                onPress={() => run(() => serverRequest('PATCH', `admin/album-photos/${p.id}`, { delete: true }))} />
            </View>
          ))}
        </Card>
      ))}
    </>
  );
}
