import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { AppError } from '@/lib/AppError';
import { lessonSchema } from '@/lib/schemas';
import { listLessons, createLesson, countLessonsByBook } from '@/lib/firestoreLessons';
import { withRoute, validateBody, requireAdmin, enforceRateLimit } from '@/lib/apiHandler';

export const GET = withRoute(async (req: NextRequest) => {
  enforceRateLimit(req, 'api');
  const lessons = await listLessons();
  return NextResponse.json(lessons);
});

export const POST = withRoute(async (req: NextRequest) => {
  enforceRateLimit(req, 'api');
  const user = await requireAdmin(req);
  const { title, audioUrl, duration, lessonNumber, bookId, videoUrl } = await validateBody(req, lessonSchema);

  // Books haven't been migrated to Firestore yet in this pass, so this
  // existence check still reads from Postgres — it'll switch to Firestore
  // once the Books vertical is migrated.
  const bookExists = await pool.query('SELECT id, title FROM books WHERE id = $1', [bookId]);
  if (!bookExists.rows[0]) throw new AppError('The selected book does not exist.', 400);

  let number = lessonNumber;
  if (!number) {
    number = (await countLessonsByBook(bookId)) + 1;
  }

  const lesson = await createLesson({
    title,
    audioUrl,
    duration: duration || '45:00',
    lessonNumber: number,
    bookId,
    videoUrl,
  });

  // Notify users that a new Cashar (lesson) was added. Notifications still
  // live in Postgres pending their own migration pass — this is a
  // best-effort side effect and must not turn a successful upload into a
  // false "something went wrong" error for the admin.
  try {
    await pool.query(
      `INSERT INTO notifications (id, title, body, sender_id, sender_name, type)
       VALUES ($1,$2,$3,$4,$5,'new_lesson')`,
      [
        `notif-lesson-${lesson.id}`,
        `Cashar Cusub: ${title}`,
        `Waxa lagu daray cashar cusub oo kaynta ah "${bookExists.rows[0]?.title || ''}".`,
        user.id,
        user.name || 'Admin',
      ]
    );
  } catch (err) {
    console.warn(`Failed to create "new lesson" notification for lesson ${lesson.id}:`, (err as Error).message);
  }

  return NextResponse.json(lesson, { status: 201 });
});
