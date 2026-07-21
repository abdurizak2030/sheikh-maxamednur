import { z } from 'zod';

const password = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(128, 'Password is too long');

// Accepts a full URL — either a Cloudinary URL returned by
// /api/admin/uploads/* (image/audio/media/document) or an external https://
// link an admin pasted in directly. All media now lives in Cloudinary, so
// there is no local /uploads/ path form anymore.
const mediaRef = (message: string) =>
  z
    .string()
    .trim()
    .refine((val) => /^https:\/\/.+/i.test(val), { message });

const optionalMediaRef = (message: string) =>
  z.union([mediaRef(message), z.literal('')]).optional();

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  phone: z.string().trim().max(30).optional().default(''),
  password,
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
});

export const resetPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  code: z.string().min(1, 'Reset code is required'),
  newPassword: password,
});

export const scienceSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().min(2).max(2000),
  image: z.string().trim().max(60).optional(),
});

export const bookSchema = z.object({
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(4000).optional(),
  coverImage: optionalMediaRef('Cover image must be an uploaded file or a valid URL.'),
  scienceId: z.string().trim().min(1),
  teacherName: z.string().trim().max(200).optional(),
  pdfUrl: optionalMediaRef('PDF must be an uploaded file or a valid URL.'),
});

export const lessonSchema = z.object({
  title: z.string().trim().min(2).max(200),
  audioUrl: mediaRef('Audio must be an uploaded file or a valid URL.'),
  duration: z.string().trim().max(20).optional(),
  lessonNumber: z.coerce.number().int().positive().optional(),
  bookId: z.string().trim().min(1),
  videoUrl: optionalMediaRef('Video must be an uploaded file or a valid URL.'),
});

export const albumSchema = z.object({
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(2000).optional(),
  coverImage: optionalMediaRef('Cover image must be an uploaded file or a valid URL.'),
  images: z.array(mediaRef('Each item must be an uploaded file or a valid URL.')).min(1, 'At least one photo or video is required'),
});

export const notificationSchema = z.object({
  title: z.string().trim().min(2).max(200),
  body: z.string().trim().min(2).max(2000),
});

export const favoriteSchema = z.object({
  itemId: z.string().trim().min(1),
});

export const statsSchema = z.object({
  seconds: z.coerce.number().nonnegative().optional(),
  itemId: z.string().trim().optional(),
  isCompleted: z.boolean().optional(),
  bookId: z.string().trim().optional(),
});

export const roleUpdateSchema = z.object({
  role: z.enum(['user', 'admin', 'super_admin']),
});

export const activeStatusSchema = z.object({
  isActive: z.boolean(),
});

export const adminCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email(),
  phone: z.string().trim().min(6).max(30),
  password,
  role: z.enum(['admin', 'super_admin']).default('admin'),
});

export const adminUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().min(6).max(30).optional(),
  password: password.optional(),
});

// A cropped, client-resized image encoded as a data URL (e.g. "data:image/jpeg;base64,...").
// Kept well under the 3mb JSON body limit. The route uploads this to
// Cloudinary and only ever stores the resulting Cloudinary URL — the data
// URL itself never touches the database.
export const avatarSchema = z.object({
  avatarUrl: z
    .string()
    .trim()
    .regex(/^data:image\/(png|jpeg|jpg|webp);base64,/, 'Please upload a valid image (PNG, JPEG, or WEBP).')
    .max(1_500_000, 'Image is too large. Please choose a smaller photo.'),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().min(6).max(30).optional(),
});

export const preferencesSchema = z.object({
  notifyNewLessons: z.boolean().optional(),
  language: z.enum(['so', 'en', 'ar']).optional(),
});

export const contactMessageSchema = z.object({
  subject: z.string().trim().max(200).optional().default(''),
  body: z.string().trim().min(3, 'Please write a short message.').max(3000),
});

export const messageUpdateSchema = z.object({
  status: z.enum(['open', 'replied', 'archived']).optional(),
  adminReply: z.string().trim().max(3000).optional(),
});
