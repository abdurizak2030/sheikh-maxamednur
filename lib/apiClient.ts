'use client';

import { auth } from './firebase';

// Frontend and backend share one Next.js origin (API routes live under
// /api), so there is no separate API base URL to configure.
const API_BASE_URL = '';

async function getAuthToken(): Promise<string | null> {
  const user = auth.currentUser;
  if (!user) return null;
  try {
    // Firebase caches this and silently refreshes it in the background, so
    // this is cheap to call on every request — no manual token storage or
    // expiry handling needed (that used to be `getToken()`/`setToken()`).
    return await user.getIdToken();
  } catch {
    return null;
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });

  let data: any = null;
  try {
    data = await res.json();
  } catch {
    // response had no JSON body
  }

  if (!res.ok) {
    throw new ApiError(data?.error || 'Something went wrong. Please try again.', res.status);
  }

  return data as T;
}

export const api = {
  get: <T = any>(path: string) => request<T>(path, { method: 'GET' }),
  post: <T = any>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: body !== undefined ? JSON.stringify(body) : undefined }),
  put: <T = any>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PUT', body: body !== undefined ? JSON.stringify(body) : undefined }),
  delete: <T = any>(path: string) => request<T>(path, { method: 'DELETE' }),
};

// Uploaded files (cover images, gallery media, documents) come back from the
// API as full URLs (Cloudinary today; Firebase Storage for lesson audio —
// see `lib/firebaseUpload.ts`), so this just passes them through as-is.
// Kept as a helper (rather than using the value directly) so any legacy/
// relative URL still resolves safely.
export function resolveMediaUrl(url?: string | null): string {
  if (!url) return '';
  if (/^https?:\/\//i.test(url) || url.startsWith('data:')) return url;
  return `${API_BASE_URL}${url}`;
}

// Uploads a single file as multipart/form-data to a Next.js API route (used
// by image/media/document kinds, which are still Cloudinary-backed pending
// their own migration pass). Uses XMLHttpRequest (rather than fetch) so we
// can report upload progress.
export function uploadFile<T = { url: string }>(
  path: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<T> {
  return new Promise((resolve, reject) => {
    (async () => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${API_BASE_URL}${path}`);

      const token = await getAuthToken();
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
      };

      xhr.onload = () => {
        let data: any = null;
        try {
          data = JSON.parse(xhr.responseText);
        } catch {
          // no JSON body
        }
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(data as T);
        } else {
          reject(new ApiError(data?.error || 'Upload failed. Please try again.', xhr.status));
        }
      };

      xhr.onerror = () => reject(new ApiError('Network error during upload.', 0));

      const formData = new FormData();
      formData.append('file', file);
      xhr.send(formData);
    })();
  });
}
