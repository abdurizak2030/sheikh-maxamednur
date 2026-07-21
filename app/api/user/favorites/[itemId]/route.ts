import { NextRequest, NextResponse } from 'next/server';
import { usersCollection, arrayRemove } from '@/lib/firestoreUsers';
import { withRoute, requireAuth, enforceRateLimit } from '@/lib/apiHandler';

export const DELETE = withRoute(async (req: NextRequest, { params }) => {
  enforceRateLimit(req, 'api');
  const user = await requireAuth(req);
  const { itemId } = await params;

  const ref = usersCollection().doc(user.id);
  await ref.update({ favorites: arrayRemove(itemId) });
  const snap = await ref.get();
  const favorites = (snap.data()?.favorites as string[]) ?? [];

  return NextResponse.json({ message: 'Removed from favorites.', favorites });
});
