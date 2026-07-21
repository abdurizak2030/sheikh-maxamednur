// ---------------------------------------------------------------------
// Server-side Firestore CRUD helpers for the `lessons` collection. Document
// shape mirrors `Lesson` from `lib/types.ts` (minus `id`, the document ID).
// ---------------------------------------------------------------------
import { getAdminDb } from './firebaseAdmin';
import type { Lesson } from './types';

const LESSONS_COLLECTION = 'lessons';

export function lessonsCollection() {
  return getAdminDb().collection(LESSONS_COLLECTION);
}

function toLesson(id: string, data: FirebaseFirestore.DocumentData): Lesson {
  return {
    id,
    title: data.title,
    audioUrl: data.audioUrl,
    duration: data.duration,
    lessonNumber: data.lessonNumber,
    bookId: data.bookId,
    videoUrl: data.videoUrl || undefined,
  };
}

export async function listLessons(): Promise<Lesson[]> {
  const snap = await lessonsCollection().orderBy('lessonNumber', 'asc').get();
  return snap.docs.map((d) => toLesson(d.id, d.data()));
}

export async function listLessonsByBook(bookId: string): Promise<Lesson[]> {
  const snap = await lessonsCollection().where('bookId', '==', bookId).get();
  return snap.docs.map((d) => toLesson(d.id, d.data())).sort((a, b) => a.lessonNumber - b.lessonNumber);
}

export async function countLessonsByBook(bookId: string): Promise<number> {
  const snap = await lessonsCollection().where('bookId', '==', bookId).count().get();
  return snap.data().count;
}

export async function getLessonById(id: string): Promise<Lesson | null> {
  const snap = await lessonsCollection().doc(id).get();
  if (!snap.exists) return null;
  return toLesson(snap.id, snap.data()!);
}

export async function createLesson(input: {
  title: string;
  audioUrl: string;
  duration: string;
  lessonNumber: number;
  bookId: string;
  videoUrl?: string;
}): Promise<Lesson> {
  const id = `les-${Date.now()}`;
  const doc = {
    title: input.title,
    audioUrl: input.audioUrl,
    duration: input.duration,
    lessonNumber: input.lessonNumber,
    bookId: input.bookId,
    videoUrl: input.videoUrl || null,
  };
  await lessonsCollection().doc(id).set(doc);
  return toLesson(id, doc);
}

export async function updateLesson(id: string, patch: Record<string, unknown>): Promise<Lesson | null> {
  const ref = lessonsCollection().doc(id);
  const snap = await ref.get();
  if (!snap.exists) return null;
  await ref.update(patch);
  const updated = await ref.get();
  return toLesson(updated.id, updated.data()!);
}

export async function deleteLesson(id: string): Promise<Lesson | null> {
  const ref = lessonsCollection().doc(id);
  const snap = await ref.get();
  if (!snap.exists) return null;
  const lesson = toLesson(snap.id, snap.data()!);
  await ref.delete();
  return lesson;
}
