const YOUTUBE = /^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/;

export const youtubeId = (url: string | null | undefined) => YOUTUBE.exec(url ?? '')?.[1] ?? null;
export const youtubeThumbnail = (url: string | null | undefined) => {
  const id = youtubeId(url);
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
};
