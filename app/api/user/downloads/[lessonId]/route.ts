import { NextRequest, NextResponse } from 'next/server';
import { usersCollection, arrayRemove } from '@/lib/firestoreUsers';
import { withRoute, requireAuth, enforceRateLimit } from '@/lib/apiHandler';

export const DELETE = withRoute(async (req: NextRequest, { params }) => {
  enforceRateLimit(req, 'api');
  const user = await requireAuth(req);
  const { lessonId } = await params;

  const ref = usersCollection().doc(user.id);
  await ref.update({ downloads: arrayRemove(lessonId) });
  const snap = await ref.get();
  const downloads = (snap.data()?.downloads as string[]) ?? [];

  return NextResponse.json({ message: 'Download removed.', downloads });
});
