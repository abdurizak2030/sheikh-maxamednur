/** Categories -> playlists -> videos. Pure, so it can be tested. */
type Category = { id: string; cover_url?: string | null };
type Playlist = { id: string; category_id?: string | null };
type Video = { id: string; category_id?: string | null; playlist_id?: string | null; cover_url?: string | null };

export const OTHER = 'other';

export function groupVideos<C extends Category, P extends Playlist, V extends Video>(
  categories: C[], playlists: P[], videos: V[],
) {
  const playlistById = new Map(playlists.map((p) => [p.id, p]));
  const known = new Set(categories.map((c) => c.id));
  // A video belongs to its playlist's category, else its own, else "other".
  const categoryOf = (v: V) => {
    const id = playlistById.get(v.playlist_id ?? '')?.category_id ?? v.category_id;
    return id && known.has(id) ? id : OTHER;
  };

  return [...categories, null]
    .map((category) => {
      const id = category?.id ?? OTHER;
      const own = videos.filter((v) => categoryOf(v) === id);
      const lists = playlists
        .filter((p) => (p.category_id ?? OTHER) === id)
        .map((playlist) => ({ playlist, videos: own.filter((v) => v.playlist_id === playlist.id) }))
        .filter((x) => x.videos.length);
      const inLists = new Set(lists.flatMap((x) => x.videos.map((v) => v.id)));
      return {
        id,
        category,
        cover: category?.cover_url ?? own.find((v) => v.cover_url)?.cover_url ?? null,
        count: own.length,
        playlists: lists,
        loose: own.filter((v) => !inLists.has(v.id)),
      };
    })
    .filter((g) => g.count > 0);
}
