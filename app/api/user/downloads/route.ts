import { NextRequest, NextResponse } from 'next/server';
import { usersCollection, arrayUnion } from '@/lib/firestoreUsers';
import { withRoute, requireAuth, enforceRateLimit } from '@/lib/apiHandler';

export const POST = withRoute(async (req: NextRequest) => {
  enforceRateLimit(req, 'api');
  const user = await requireAuth(req);
  let body: any;
  try {
    body = await req.json();
  } catch {
    body = {};
  }
  const { lessonId } = body || {};
  if (!lessonId) return NextResponse.json({ error: 'Lesson ID is required.' }, { status: 400 });

  const ref = usersCollection().doc(user.id);
  await ref.update({ downloads: arrayUnion(lessonId) });
  const snap = await ref.get();
  const downloads = (snap.data()?.downloads as string[]) ?? user.downloads;

  return NextResponse.json({ message: 'Download registered.', downloads });
});
