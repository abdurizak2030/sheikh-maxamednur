// ---------------------------------------------------------------------
// Server-side Firebase Storage helpers, for the handful of uploads that
// still go through a Next.js API route (currently just the avatar editor,
// which sends a small base64 data URL in a JSON body). Bulk media
// (audio/video/images for lessons, books, albums) upload directly from the
// browser to Firebase Storage using the client SDK instead — see
// `lib/firebaseUpload.ts` — since that gives real upload-progress events
// and never routes large files through the Next.js server.
// ---------------------------------------------------------------------
import { randomUUID } from 'crypto';
import { getAdminBucket } from './firebaseAdmin';

export type StoredFile = { url: string; path: string };

function encodeStoragePath(path: string): string {
  return encodeURIComponent(path);
}

/** Builds the same permanent, token-based download URL the client `getDownloadURL()` API returns. */
function buildDownloadUrl(bucketName: string, path: string, token: string): string {
  return `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encodeStoragePath(path)}?alt=media&token=${token}`;
}

/** Uploads a Buffer to Firebase Storage and returns its permanent public download URL. */
export async function uploadBufferToStorage(
  path: string,
  buffer: Buffer,
  contentType: string
): Promise<StoredFile> {
  const bucket = getAdminBucket();
  const token = randomUUID();
  const file = bucket.file(path);

  await file.save(buffer, {
    contentType,
    metadata: { metadata: { firebaseStorageDownloadTokens: token } },
  });

  return { url: buildDownloadUrl(bucket.name, path, token), path };
}

/** Decodes a data URL ("data:image/png;base64,...") into a Buffer + content type. */
export function decodeDataUrl(dataUrl: string): { buffer: Buffer; contentType: string } {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
  if (!match) throw new Error('Invalid data URL.');
  return { contentType: match[1], buffer: Buffer.from(match[2], 'base64') };
}

/** Best-effort delete of a Firebase Storage object by its download URL. Never throws. */
export async function deleteStorageObjectByUrl(url: string | null | undefined): Promise<void> {
  if (!url) return;
  const match = /\/o\/([^?]+)\?/.exec(url);
  if (!match) return; // Not a Firebase Storage URL (e.g. an admin-pasted external link) — nothing to clean up.

  try {
    const path = decodeURIComponent(match[1]);
    await getAdminBucket().file(path).delete({ ignoreNotFound: true });
  } catch (err) {
    console.warn(`Failed to delete Firebase Storage object for "${url}":`, (err as Error).message);
  }
}
