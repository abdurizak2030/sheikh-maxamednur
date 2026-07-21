function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const isProd = process.env.NODE_ENV === 'production';

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  isProd,

  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',

  RATE_LIMIT_WINDOW_MS: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  RATE_LIMIT_MAX: Number(process.env.RATE_LIMIT_MAX) || 300,
  AUTH_RATE_LIMIT_MAX: Number(process.env.AUTH_RATE_LIMIT_MAX) || 10,

  // --- Postgres/Neon (kept only for the verticals not yet migrated to
  // Firestore: books, sciences, albums, notifications, messages). Remove
  // this once those are migrated too. ---
  DATABASE_URL: required('DATABASE_URL'),

  // --- Cloudinary (kept only for the not-yet-migrated verticals' image/
  // video/document uploads: books covers, album media, PDFs). Lesson audio/
  // video and avatars now use Firebase Storage instead — see
  // lib/firebaseAdmin.ts / lib/firebaseUpload.ts. Remove this once Books,
  // Sciences, and Albums are migrated too. ---
  CLOUDINARY_CLOUD_NAME: required('CLOUDINARY_CLOUD_NAME'),
  CLOUDINARY_API_KEY: required('CLOUDINARY_API_KEY'),
  CLOUDINARY_API_SECRET: required('CLOUDINARY_API_SECRET'),
};
