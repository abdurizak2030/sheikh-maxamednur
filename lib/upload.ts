import { AppError } from './AppError';
import {
  uploadBuffer,
  deleteCloudinaryAsset,
  deleteCloudinaryAssets,
  cloudinaryErrorMessage,
  type CloudinaryResourceType,
} from './cloudinary';

// ---------------------------------------------------------------------
// Cover images, gallery media, and PDF/document attachments are streamed
// straight to Cloudinary and never touch local disk - required for
// serverless hosts like Vercel, where the filesystem is read-only/ephemeral.
// Only the resulting Cloudinary URL (and a little metadata) is ever saved
// to the database. Lesson audio/video and avatars now go to Firebase
// Storage instead — see `lib/firebaseUpload.ts` and `lib/firebaseAdminStorage.ts`.
// This file (and Cloudinary) will be removed entirely once Books, Sciences,
// and Albums are migrated to Firebase Storage too.
// ---------------------------------------------------------------------

const IMAGE_TYPES = {
  mimetypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
  extensions: ['.jpg', '.jpeg', '.png', '.webp'],
  label: 'JPG, PNG, or WebP image',
  maxSize: 8 * 1024 * 1024, // 8MB
};

const MEDIA_TYPES = {
  mimetypes: [
    ...IMAGE_TYPES.mimetypes,
    'video/mp4', 'video/quicktime', 'video/webm', 'video/x-m4v',
  ],
  extensions: [...IMAGE_TYPES.extensions, '.mp4', '.mov', '.webm', '.m4v'],
  label: 'JPG, PNG, WebP image, or MP4/MOV/WebM video',
  maxSize: 200 * 1024 * 1024, // 200MB - gallery videos
};

const DOCUMENT_TYPES = {
  mimetypes: ['application/pdf'],
  extensions: ['.pdf'],
  label: 'PDF file',
  maxSize: 50 * 1024 * 1024, // 50MB - book attachments
};

type FileKind = { mimetypes: string[]; extensions: string[]; label: string; maxSize: number };
type UploadFileLike = { name: string; type: string; size: number };

export type SavedFile = {
  url: string;
  publicId: string;
  resourceType: CloudinaryResourceType;
  mimetype: string;
  duration: number | null; // seconds - present for audio/video uploads
};

function extOf(filename: string): string {
  const i = filename.lastIndexOf('.');
  return i === -1 ? '' : filename.slice(i).toLowerCase();
}

function formatBytes(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return `${mb >= 10 ? Math.round(mb) : Math.round(mb * 10) / 10} MB`;
}

function assertAllowed(file: UploadFileLike, allowed: FileKind) {
  const ext = extOf(file.name || '');
  const type = (file.type || '').toLowerCase();
  const mimeOk = Boolean(type) && allowed.mimetypes.includes(type);
  const extOk = allowed.extensions.includes(ext);

  if (!mimeOk && !extOk) {
    const detail = type ? `Received ${type}${ext ? ` (${ext})` : ''}.` : `Received ${ext || 'an unknown file type'}.`;
    throw new AppError(`Please upload a ${allowed.label}. ${detail}`, 400);
  }
  if (file.size <= 0) {
    throw new AppError('The selected file is empty. Please choose another file.', 400);
  }
  if (file.size > allowed.maxSize) {
    throw new AppError(
      `That file is too large. ${allowed.label} uploads must be ${formatBytes(allowed.maxSize)} or smaller; this file is ${formatBytes(file.size)}.`,
      400
    );
  }
}

type UploadOptions = {
  detailedUploadErrors?: boolean;
  label?: string;
  filename?: string;
  timeoutMs?: number;
};

async function uploadFile(
  file: File,
  allowed: FileKind,
  folder: string,
  resourceType: CloudinaryResourceType,
  options: UploadOptions = {}
): Promise<SavedFile> {
  assertAllowed(file, allowed);
  const buffer = Buffer.from(await file.arrayBuffer());

  let result;
  try {
    result = await uploadBuffer(buffer, {
      folder,
      resourceType,
      filename: options.filename,
      timeoutMs: options.timeoutMs,
    });
  } catch (err) {
    const detail = cloudinaryErrorMessage(err);
    const label = options.label || 'File';
    console.error(`${label} Cloudinary upload failed:`, detail);
    throw new AppError(
      options.detailedUploadErrors ? `${label} upload failed in Cloudinary: ${detail}` : 'Could not upload the file. Please try again.',
      502
    );
  }

  return {
    url: result.url,
    publicId: result.publicId,
    resourceType: result.resourceType,
    mimetype: file.type,
    duration: result.duration ?? null,
  };
}

export function saveImage(file: File) {
  return uploadFile(file, IMAGE_TYPES, 'maktabada/images', 'image');
}

// Gallery uploads can be either an image or a video; resource_type is set
// automatically by asking the file's own mimetype which bucket it belongs to.
export function saveMedia(file: File) {
  const isVideo = file.type.toLowerCase().startsWith('video/');
  return uploadFile(file, MEDIA_TYPES, 'maktabada/media', isVideo ? 'video' : 'image');
}

export function saveDocument(file: File) {
  return uploadFile(file, DOCUMENT_TYPES, 'maktabada/documents', 'raw');
}

export async function extractSingleFile(req: Request): Promise<File> {
  const formData = await req.formData();
  const file = formData.get('file');
  if (!file || !(file instanceof File)) {
    throw new AppError('No file was received.', 400);
  }
  return file;
}

// Re-exported so callers that already `import from '@/lib/upload'` can clean
// up a replaced/removed asset without also reaching into '@/lib/cloudinary'.
export const deleteAsset = deleteCloudinaryAsset;
export const deleteAssets = deleteCloudinaryAssets;
