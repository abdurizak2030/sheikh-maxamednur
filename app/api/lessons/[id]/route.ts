import { NextRequest, NextResponse } from 'next/server';
import { AppError } from '@/lib/AppError';
import { lessonSchema } from '@/lib/schemas';
import { getLessonById, updateLesson, deleteLesson } from '@/lib/firestoreLessons';
import { withRoute, validateBody, requireAdmin, enforceRateLimit } from '@/lib/apiHandler';
import { deleteStorageObjectByUrl } from '@/lib/firebaseAdminStorage';

export const PUT = withRoute(async (req: NextRequest, { params }) => {
  enforceRateLimit(req, 'api');
  await requireAdmin(req);
  const { id } = await params;
  const { title, audioUrl, duration, lessonNumber, bookId, videoUrl } = await validateBody(req, lessonSchema.partial());

  const existing = await getLessonById(id);
  if (!existing) throw new AppError('Lesson not found.', 404);

  const patch: Record<string, unknown> = {};
  if (title !== undefined) patch.title = title;
  if (audioUrl !== undefined) patch.audioUrl = audioUrl;
  if (duration !== undefined) patch.duration = duration;
  if (lessonNumber !== undefined) patch.lessonNumber = lessonNumber;
  if (bookId !== undefined) patch.bookId = bookId;
  if (videoUrl !== undefined) patch.videoUrl = videoUrl || null;

  const updated = await updateLesson(id, patch);
  if (!updated) throw new AppError('Lesson not found.', 404);

  // Best-effort cleanup: if audio or video was replaced with a different
  // file, delete the old Firebase Storage object. Never blocks the update.
  if (audioUrl !== undefined && audioUrl !== existing.audioUrl) void deleteStorageObjectByUrl(existing.audioUrl);
  if (videoUrl !== undefined && videoUrl !== existing.videoUrl) void deleteStorageObjectByUrl(existing.videoUrl);

  return NextResponse.json(updated);
});

export const DELETE = withRoute(async (req: NextRequest, { params }) => {
  enforceRateLimit(req, 'api');
  await requireAdmin(req);
  const { id } = await params;

  const deleted = await deleteLesson(id);
  if (!deleted) throw new AppError('Lesson not found.', 404);

  // Best-effort: also remove the lesson's audio and video from Firebase Storage.
  void deleteStorageObjectByUrl(deleted.audioUrl);
  void deleteStorageObjectByUrl(deleted.videoUrl);

  return NextResponse.json({ message: 'Lesson deleted successfully.', deleted });
});
