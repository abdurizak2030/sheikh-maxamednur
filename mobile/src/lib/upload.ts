/** Picks a file and sends it straight to storage with a short-lived link from the server. */
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import { serverRequest } from './server';

export type UploadKind = 'documents' | 'audio' | 'images' | 'videos';

const PICK: Record<UploadKind, string | string[]> = {
  documents: 'application/pdf',
  images: ['image/jpeg', 'image/png', 'image/webp'],
  audio: 'audio/*',
  videos: 'video/*',
};
const FALLBACK: Record<UploadKind, string> = {
  documents: 'application/pdf', images: 'image/jpeg', audio: 'audio/mp4', videos: 'video/mp4',
};

export async function upload(kind: UploadKind): Promise<{ key: string; name: string } | null> {
  const picked = await DocumentPicker.getDocumentAsync({ type: PICK[kind], copyToCacheDirectory: true });
  const asset = picked.assets?.[0];
  if (!asset) return null;
  const body: Blob = Platform.OS === 'web' && asset.file ? asset.file : (new File(asset.uri) as unknown as Blob);
  const type = asset.mimeType ?? FALLBACK[kind];
  const { data } = await serverRequest<{ data: { object_key: string; upload_url: string } }>('POST', 'admin/uploads', {
    kind, content_type: type, size_bytes: asset.size ?? body.size,
  });
  const put = await fetch(data.upload_url, { method: 'PUT', headers: { 'content-type': type }, body });
  if (!put.ok) throw new Error(`Upload HTTP ${put.status}`);
  await serverRequest('POST', 'admin/uploads/complete', { object_key: data.object_key });
  return { key: data.object_key, name: asset.name };
}
