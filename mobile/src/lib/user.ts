/**
 * The signed-in person's own data (favorites, playlists, history, profile). It lives in Neon and is
 * reached through the server API, which checks the Neon Auth token and filters by that person.
 */
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from './auth';
import { serverBase, serverRequest } from './server';

export const TENANT = '6b59cc79-a8ea-441e-9d7b-d68752608ecb';
export type ContentType = 'cashir' | 'audio' | 'video' | 'fanni' | 'kitaab';
export type Saved = { content_type: ContentType; content_id: string; created_at?: string };
export type Playlist = { id: string; name: string; items: Saved[] };
export type Played = { cashir_id: string; position_seconds: number; completed: boolean; updated_at: string };
export type Role = 'super' | 'scholar_admin' | 'content_editor' | 'user';
export type Profile = { full_name: string | null; role: Role };
type Library = { favorites: Saved[]; playlists: Playlist[]; history: Played[]; finished: string[]; profile: Profile };

// --- Reading ---

function useOwn<T>(key: keyof Library) {
  const { session } = useAuth();
  const id = session?.user.id;
  return useQuery({
    // One request returns the whole library, shared by these hooks.
    queryKey: ['library', id],
    enabled: !!id && !!serverBase,
    queryFn: async () => (await serverRequest<{ data: Library }>('GET', 'library')).data,
    select: (data): T => data[key] as T,
  });
}

export const useFavorites = () => useOwn<Saved[]>('favorites');
export const usePlaylists = () => useOwn<Playlist[]>('playlists');
export const useHistory = () => useOwn<Played[]>('history');
export const useProfile = () => useOwn<Profile>('profile');
export const useFinished = () => useOwn<string[]>('finished');

// --- Writing ---

export function useActions() {
  const { session } = useAuth();
  const queries = useQueryClient();
  const userId = session?.user.id;

  const write = async (onServer: () => Promise<unknown>) => {
    if (!userId) throw new Error('Sign in first');
    await onServer();
    await queries.invalidateQueries({ queryKey: ['library'] });
  };
  const post = (path: string, data: object) => serverRequest('POST', `library/${path}`, data);

  return {
    signedIn: !!userId,
    setFavorite: (type: ContentType, id: string, on: boolean) =>
      write(() => post('favorites', { content_type: type, content_id: id, on })),
    createPlaylist: (name: string) => write(() => post('playlists', { name })),
    deletePlaylist: (id: string) => write(() => post(`playlists/${id}`, { delete: true })),
    setInPlaylist: (playlist: Playlist, type: ContentType, id: string, on: boolean) =>
      write(() => post(`playlists/${playlist.id}`, { content_type: type, content_id: id, on })),
    savePosition: (cashirId: string, seconds: number, completed: boolean) =>
      write(() => post('history', { cashir_id: cashirId, position_seconds: Math.floor(seconds), completed })),
    setName: (name: string) => write(() => post('profile', { full_name: name })),
    setFinished: (bookId: string, on: boolean) => write(() => post('finished', { kitaab_id: bookId, on })),
  };
}
