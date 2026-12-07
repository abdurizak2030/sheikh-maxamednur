/** Offline lesson files on phones. The website version is downloads.web.ts. */
import { Directory, File, Paths } from 'expo-file-system';
import { useSyncExternalStore } from 'react';

import type { Saved, Source } from './download-types';

export const offlineSupported = true;

const root = () => {
  const dir = new Directory(Paths.document, 'downloads');
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
};
const indexFile = () => new File(root(), 'index.json');

let saved: Record<string, Saved> = {};
let progress: Record<string, number> = {};
let loaded = false;
let snapshot = { saved, progress };
const listeners = new Set<() => void>();
const emit = () => {
  snapshot = { saved, progress };
  listeners.forEach((l) => l());
};

function load() {
  if (loaded) return;
  loaded = true;
  try {
    const file = indexFile();
    if (!file.exists) return;
    const all = JSON.parse(file.textSync()) as Record<string, Saved>;
    // Drop entries whose files the system or the user removed.
    saved = Object.fromEntries(Object.entries(all).filter(([, v]) => new File(v.uri).exists));
    emit();
  } catch {
    saved = {};
  }
}

const persist = () => indexFile().write(JSON.stringify(saved));

export function useDownloads() {
  load();
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => snapshot,
  );
}

export async function startDownload(source: Source): Promise<void> {
  load();
  const { key } = source;
  if (saved[key] || key in progress) return; // never download twice
  progress = { ...progress, [key]: 0 };
  emit();
  // A partial file must never look complete, so download to a temporary name first.
  const temp = new File(root(), `${key}.part`);
  try {
    await File.downloadFileAsync(source.url, temp, {
      idempotent: true,
      onProgress: ({ bytesWritten, totalBytes }) => {
        progress = { ...progress, [key]: totalBytes > 0 ? bytesWritten / totalBytes : 0 };
        emit();
      },
    });
    const target = new File(root(), `${key}.${source.extension}`);
    if (target.exists) target.delete();
    temp.rename(target.name);
    const { url: _url, extension: _extension, ...rest } = source;
    saved = { ...saved, [key]: { ...rest, uri: temp.uri, size: temp.size ?? 0 } };
    persist();
  } catch (e) {
    if (temp.exists) temp.delete();
    throw e;
  } finally {
    const { [key]: _done, ...others } = progress;
    progress = others;
    emit();
  }
}

export function removeDownload(key: string) {
  const entry = saved[key];
  if (!entry) return;
  const file = new File(entry.uri);
  if (file.exists) file.delete();
  const { [key]: _gone, ...others } = saved;
  saved = others;
  persist();
  emit();
}
