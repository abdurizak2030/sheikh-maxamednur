import { NextRequest, NextResponse } from 'next/server';
import { usersCollection, arrayUnion } from '@/lib/firestoreUsers';
import { favoriteSchema } from '@/lib/schemas';
import { withRoute, validateBody, requireAuth, enforceRateLimit } from '@/lib/apiHandler';

export const GET = withRoute(async (req: NextRequest) => {
  enforceRateLimit(req, 'api');
  const user = await requireAuth(req);
  return NextResponse.json({ favorites: user.favorites });
});

export const POST = withRoute(async (req: NextRequest) => {
  enforceRateLimit(req, 'api');
  const user = await requireAuth(req);
  const { itemId } = await validateBody(req, favoriteSchema);

  const ref = usersCollection().doc(user.id);
  await ref.update({ favorites: arrayUnion(itemId) });
  const snap = await ref.get();
  const favorites = (snap.data()?.favorites as string[]) ?? user.favorites;

  return NextResponse.json({ message: 'Added to favorites.', favorites });
});
