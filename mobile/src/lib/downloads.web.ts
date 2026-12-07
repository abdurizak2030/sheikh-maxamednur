/** Browsers save files themselves, so the website keeps no offline index. */
import type { Saved, Source } from './download-types';

export const offlineSupported = false;

const empty = { saved: {} as Record<string, Saved>, progress: {} as Record<string, number> };
export const useDownloads = () => empty;

export async function startDownload(source: Source): Promise<void> {
  if (!source.url.startsWith('https://')) throw new Error('Unsupported link');
  window.open(source.url, '_blank', 'noopener,noreferrer');
}

export const removeDownload = (_key: string) => {};
