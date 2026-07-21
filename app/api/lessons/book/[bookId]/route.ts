import { NextRequest, NextResponse } from 'next/server';
import { listLessonsByBook } from '@/lib/firestoreLessons';
import { withRoute, enforceRateLimit } from '@/lib/apiHandler';

export const GET = withRoute(async (req: NextRequest, { params }) => {
  enforceRateLimit(req, 'api');
  const { bookId } = await params;
  const lessons = await listLessonsByBook(bookId);
  return NextResponse.json(lessons);
});
