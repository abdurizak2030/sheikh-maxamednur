import { NextRequest, NextResponse } from 'next/server';
import { usersCollection, arrayUnion, increment } from '@/lib/firestoreUsers';
import { statsSchema } from '@/lib/schemas';
import { withRoute, validateBody, requireAuth, enforceRateLimit } from '@/lib/apiHandler';

export const POST = withRoute(async (req: NextRequest) => {
  enforceRateLimit(req, 'api');
  const user = await requireAuth(req);
  const { seconds, itemId, isCompleted, bookId } = await validateBody(req, statsSchema);

  const ref = usersCollection().doc(user.id);
  const patch: Record<string, unknown> = {};

  if (seconds) {
    patch['stats.totalListeningTime'] = increment(Math.round(seconds));
  }
  if (itemId) {
    const current = user.stats?.playedItems?.[itemId] ?? 0;
    patch[`stats.playedItems.${itemId}`] = current + 1;
  }
  if (isCompleted && bookId && !(user.stats?.completedBooks || []).includes(bookId)) {
    patch['stats.completedBooks'] = arrayUnion(bookId);
  }

  if (Object.keys(patch).length > 0) {
    await ref.update(patch);
  }

  const snap = await ref.get();
  const data = snap.data();
  return NextResponse.json({
    stats: data?.stats ?? user.stats ?? { totalListeningTime: 0, playedItems: {}, completedBooks: [] },
  });
});
