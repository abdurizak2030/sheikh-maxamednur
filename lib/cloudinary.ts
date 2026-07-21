import { v2 as cloudinary } from 'cloudinary';
import { env } from './env';

// ---------------------------------------------------------------------
// All media for this app (images, audio, video, and PDF/document
// attachments) lives in Cloudinary - there is no local/on-disk storage.
// This is required for serverless hosts like Vercel, where the filesystem
// is effectively read-only and nothing written to disk survives past the
// current request/instance.
// ---------------------------------------------------------------------
cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
  secure: true,
});

export { cloudinary };

// Cloudinary's own resource-type buckets. Audio files are uploaded as
// "video" - Cloudinary has no separate "audio" resource type, but treats
// audio the same as video (transcoding, duration extraction, streaming,
// etc. all work identically).
export type CloudinaryResourceType = 'image' | 'video' | 'raw';

export type CloudinaryUploadResult = {
  url: string;
  publicId: string;
  resourceType: CloudinaryResourceType;
  format?: string;
  bytes: number;
  duration?: number | null; // seconds - present for audio/video resources
};

function numberFromCloudinaryValue(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function extractCloudinaryDuration(result: any): number | null {
  return (
    numberFromCloudinaryValue(result?.duration) ??
    numberFromCloudinaryValue(result?.video?.duration) ??
    numberFromCloudinaryValue(result?.audio?.duration) ??
    numberFromCloudinaryValue(result?.media_metadata?.duration) ??
    null
  );
}

function toResult(result: any): CloudinaryUploadResult {
  return {
    url: result.secure_url,
    publicId: result.public_id,
    resourceType: result.resource_type as CloudinaryResourceType,
    format: result.format,
    bytes: result.bytes,
    duration: extractCloudinaryDuration(result),
  };
}

export function cloudinaryUploadUrl(resourceType: CloudinaryResourceType): string {
  return `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`;
}

export function cloudinaryClientUploadConfig(resourceType: CloudinaryResourceType) {
  return {
    cloudName: env.CLOUDINARY_CLOUD_NAME,
    apiKey: env.CLOUDINARY_API_KEY,
    uploadUrl: cloudinaryUploadUrl(resourceType),
  };
}

export type CloudinaryUploadSignatureParams = Record<string, string | number | boolean>;

export function signCloudinaryUploadParams(params: CloudinaryUploadSignatureParams): string {
  return cloudinary.utils.api_sign_request(params, env.CLOUDINARY_API_SECRET);
}

export function cloudinaryErrorMessage(err: unknown): string {
  if (typeof err === 'string') return err;
  if (err && typeof err === 'object') {
    const cloudinaryError = err as {
      error?: { message?: unknown };
      message?: unknown;
      http_code?: unknown;
      name?: unknown;
    };
    if (typeof cloudinaryError.error?.message === 'string') return cloudinaryError.error.message;
    if (typeof cloudinaryError.message === 'string') return cloudinaryError.message;
    if (typeof cloudinaryError.http_code === 'number') return `Cloudinary returned HTTP ${cloudinaryError.http_code}.`;
    if (typeof cloudinaryError.name === 'string') return cloudinaryError.name;
  }
  return 'Cloudinary did not provide an error message.';
}

/**
 * Uploads an in-memory buffer (e.g. from a multipart/form-data file) to
 * Cloudinary via a streamed upload - no temp file, no local disk writes.
 */
export function uploadBuffer(
  buffer: Buffer,
  options: {
    folder: string;
    resourceType: CloudinaryResourceType;
    publicId?: string;
    filename?: string;
    timeoutMs?: number;
  }
): Promise<CloudinaryUploadResult> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: options.folder,
        resource_type: options.resourceType,
        public_id: options.publicId,
        filename_override: options.filename,
        overwrite: Boolean(options.publicId),
        invalidate: Boolean(options.publicId),
        use_filename: false,
        unique_filename: true,
        ...(options.timeoutMs ? { timeout: options.timeoutMs } : {}),
      },
      (error, result) => {
        if (error || !result) {
          reject(error instanceof Error ? error : new Error('Cloudinary upload failed with no result.'));
          return;
        }
        resolve(toResult(result));
      }
    );
    stream.on('error', reject);
    stream.end(buffer);
  });
}

export async function getCloudinaryAsset(
  publicId: string,
  resourceType: CloudinaryResourceType
): Promise<CloudinaryUploadResult> {
  const result = await cloudinary.api.resource(publicId, {
    resource_type: resourceType,
  });
  return toResult(result);
}

/**
 * Uploads a base64 data URI (e.g. "data:image/jpeg;base64,...") directly -
 * used for the client-side-cropped avatar image, which never has an
 * intermediate `File`/formdata step.
 */
export async function uploadDataUri(
  dataUri: string,
  options: { folder: string; resourceType?: CloudinaryResourceType; publicId?: string }
): Promise<CloudinaryUploadResult> {
  const result = await cloudinary.uploader.upload(dataUri, {
    folder: options.folder,
    resource_type: options.resourceType || 'image',
    public_id: options.publicId,
    overwrite: Boolean(options.publicId),
    invalidate: Boolean(options.publicId),
  });
  return toResult(result);
}

// Matches URLs Cloudinary itself generated, e.g.:
//   https://res.cloudinary.com/<cloud>/image/upload/v1700000000/maktabada/images/167-abc.jpg
//   https://res.cloudinary.com/<cloud>/raw/upload/v1700000000/maktabada/documents/167-abc.pdf
const CLOUDINARY_URL_PATTERN = /^https:\/\/res\.cloudinary\.com\/([^/]+)\/(image|video|raw)\/upload\/(?:v\d+\/)?(.+)$/i;

/**
 * Recovers the { publicId, resourceType } needed to delete an asset from one
 * of our own Cloudinary delivery URLs. Returns null for anything that isn't
 * a Cloudinary URL from our cloud (e.g. an admin-pasted external image URL),
 * so callers can safely no-op instead of trying to delete someone else's file.
 */
export function parseCloudinaryUrl(
  url: string
): { publicId: string; resourceType: CloudinaryResourceType } | null {
  const match = CLOUDINARY_URL_PATTERN.exec(url.trim());
  if (!match) return null;

  const [, cloudName, resourceType, rest] = match;
  if (cloudName !== env.CLOUDINARY_CLOUD_NAME) return null;

  // For "image"/"video" resources the file extension is a delivery format
  // suffix, not part of the public_id, so it must be stripped. "raw"
  // resources (PDFs, etc.) keep the extension as part of the public_id.
  const publicId = resourceType === 'raw' ? rest : rest.replace(/\.[a-zA-Z0-9]+$/, '');

  return { publicId, resourceType: resourceType as CloudinaryResourceType };
}

/**
 * Best-effort delete of a single Cloudinary asset by its delivery URL.
 * Never throws - a failed cleanup should not turn a successful update/delete
 * of the underlying record into an error for the caller.
 */
export async function deleteCloudinaryAsset(url: string | null | undefined): Promise<void> {
  if (!url) return;
  const parsed = parseCloudinaryUrl(url);
  if (!parsed) return;

  try {
    await cloudinary.uploader.destroy(parsed.publicId, {
      resource_type: parsed.resourceType,
      invalidate: true,
    });
  } catch (err) {
    console.warn(`Failed to delete Cloudinary asset "${parsed.publicId}":`, (err as Error).message);
  }
}

/** Best-effort delete of several Cloudinary assets in parallel. */
export async function deleteCloudinaryAssets(urls: Array<string | null | undefined>): Promise<void> {
  await Promise.all(urls.map((url) => deleteCloudinaryAsset(url)));
}
