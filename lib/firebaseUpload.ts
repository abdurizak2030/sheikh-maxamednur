'use client';

import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { storage } from './firebase';
import { formatDuration } from './formatDuration';

export type FirebaseUploadFolder = 'audio' | 'videos' | 'images' | 'documents';

/**
 * Uploads a File directly from the browser to Firebase Storage under
 * `{folder}/{timestamp}-{filename}`, reporting progress along the way.
 * This replaces the old two-step "get a signed Cloudinary URL, then POST to
 * Cloudinary" dance — Firebase's client SDK handles resumable uploads and
 * progress events natively, with no server round trip for the file bytes.
 */
export function uploadToFirebaseStorage(
  folder: FirebaseUploadFolder,
  file: File,
  onProgress?: (percent: number) => void
): Promise<{ url: string; path: string }> {
  return new Promise((resolve, reject) => {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `${folder}/${Date.now()}-${safeName}`;
    const storageRef = ref(storage, path);
    const task = uploadBytesResumable(storageRef, file, { contentType: file.type || undefined });

    task.on(
      'state_changed',
      (snapshot) => {
        if (onProgress) {
          const percent = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          onProgress(Math.min(99, Math.max(1, percent)));
        }
      },
      (error) => reject(error),
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          onProgress?.(100);
          resolve({ url, path });
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

/** Best-effort delete of a previously-uploaded Firebase Storage file by its path. */
export async function deleteFromFirebaseStorage(path: string): Promise<void> {
  try {
    await deleteObject(ref(storage, path));
  } catch {
    // Ignore — the object may already be gone, or the user may lack
    // permission to delete it directly (admin-only paths are cleaned up
    // server-side instead). Never block the UI on cleanup.
  }
}

/**
 * Reads an audio/video file's playback duration client-side by loading it
 * into a hidden <audio> element, formatted as "MM:SS" (or "H:MM:SS").
 * Firebase Storage — unlike Cloudinary — doesn't inspect or transcode
 * uploads, so there is no server-side duration to read back after upload;
 * this is why detection happens in the browser before/alongside the upload.
 */
export function getMediaDuration(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const el = document.createElement(file.type.startsWith('video/') ? 'video' : 'audio');
    el.preload = 'metadata';

    const cleanup = () => URL.revokeObjectURL(url);

    el.onloadedmetadata = () => {
      cleanup();
      resolve(formatDuration(el.duration));
    };
    el.onerror = () => {
      cleanup();
      resolve(null);
    };

    el.src = url;
  });
}
