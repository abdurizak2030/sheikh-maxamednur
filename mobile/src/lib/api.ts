import { useQuery } from '@tanstack/react-query';
import { serverBase } from './server';
import type { Titled } from './text';

const APP_ID = 'com.duruus.maxamednur';
// The website uses its own /api/v1. The phone app needs EXPO_PUBLIC_API_URL (checked before each build).
const BASE = serverBase;

type Row = Titled & { id: string; published_at?: string | null; cover_url?: string | null };
export type Subject = Row & { description?: string | null; theme?: string | null; kitaabs?: { count: number }[] };
export type Book = Row & {
  fanni_id?: string | null;
  author?: string | null;
  description?: string | null;
  cashirs?: { count: number }[];
  pdf_url?: string | null;
};
export type Lesson = Row & {
  description?: string | null;
  duration_seconds?: number | null;
  sort_order?: number;
  kitaab_id?: string;
  audio_url?: string | null;
  pdf_url?: string | null;
  pdf_page_start?: number | null;
  pdf_page_end?: number | null;
  kitaab?: Titled | null;
};
export type VideoPlaylist = Row & { category_id?: string | null; sort_order?: number };
export type Video = Row & {
  category_id?: string | null;
  playlist_id?: string | null;
  duration_seconds?: number | null;
  description?: string | null;
  media_url?: string | null;
  video_url?: string | null;
  external_url?: string | null;
};
export type Album = Row & { description?: string | null; photo_count?: number };
export type Photo = { id: string; url: string | null; caption?: string | null; kind?: 'images' | 'videos' };
export type AlbumDetail = Album & { photos: Photo[] };
export type Announcement = Row & { body?: string | null };
export type Config = { tenant: { profile_image_url: string | null } };

async function get<T>(path: string): Promise<T> {
  const res = await fetch(BASE + path, { headers: { 'X-Duruus-App': APP_ID } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as T;
}

/** Reads every page of a list endpoint. */
async function list<T>(path: string): Promise<T[]> {
  const out: T[] = [];
  const join = path.includes('?') ? '&' : '?';
  for (let page = 1; page <= 50; page++) {
    const body = await get<{ data: T[]; total?: number }>(`${path}${join}page=${page}&pageSize=100`);
    out.push(...body.data);
    if (!body.data.length || out.length >= (body.total ?? out.length)) break;
  }
  return out;
}

const useList = <T>(path: string) => useQuery({ queryKey: [path], queryFn: () => list<T>(path) });

export const useConfig = () => useQuery({ queryKey: ['config'], queryFn: () => get<Config>('/config') });
export const useSubjects = () => useList<Subject>('/categories');
// The list filters are `fanni` and `kitaab`; other spellings are silently ignored by the API.
export const useBooks = (subjectId?: string) =>
  useList<Book>(subjectId ? `/kitaabs?fanni=${encodeURIComponent(subjectId)}` : '/kitaabs');
export const useLessons = (bookId?: string) =>
  useList<Lesson>(bookId ? `/cashirs?kitaab=${encodeURIComponent(bookId)}` : '/cashirs');
export const useLesson = (id: string) =>
  useQuery({
    queryKey: ['lesson', id],
    queryFn: async () => (await get<{ data: Lesson }>(`/cashirs/${encodeURIComponent(id)}`)).data,
  });
export const useVideos = () => useList<Video>('/video-lessons');
export const useVideoPlaylists = () =>
  useQuery({ queryKey: ['video-playlists'], queryFn: () => list<VideoPlaylist>('/video-playlists').catch(() => [] as VideoPlaylist[]) });
export const useAlbums = () => useList<Album>('/albums');
export const useAlbum = (id: string) =>
  useQuery({
    queryKey: ['album', id],
    queryFn: async () => (await get<{ data: AlbumDetail }>(`/albums/${encodeURIComponent(id)}`)).data,
  });
export const useAnnouncements = () => useList<Announcement>('/announcements');
