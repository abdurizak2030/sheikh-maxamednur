import { NextRequest, NextResponse } from 'next/server';
import { AppError } from '@/lib/AppError';
import { getUserById, deleteUserProfile } from '@/lib/firestoreUsers';
import { getAdminAuth } from '@/lib/firebaseAdmin';
import { withRoute, requireSuperAdmin, enforceRateLimit } from '@/lib/apiHandler';

export const DELETE = withRoute(async (req: NextRequest, { params }) => {
  enforceRateLimit(req, 'api');
  await requireSuperAdmin(req);
  const { id } = await params;

  const target = await getUserById(id);
  if (!target) throw new AppError('User not found.', 404);
  if (target.role === 'super_admin') {
    throw new AppError('Super Admin accounts cannot be deleted.', 403);
  }

  // Remove both the Firebase Auth credential and the Firestore profile.
  await getAdminAuth().deleteUser(id).catch(() => {
    // The Auth user may already be gone (e.g. deleted directly in the
    // Firebase Console) — the Firestore profile still needs cleaning up.
  });
  await deleteUserProfile(id);

  return NextResponse.json({ message: 'User removed successfully.' });
});
