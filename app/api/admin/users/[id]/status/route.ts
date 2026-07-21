import { NextRequest, NextResponse } from 'next/server';
import { AppError } from '@/lib/AppError';
import { getUserById, updateUserProfile } from '@/lib/firestoreUsers';
import { activeStatusSchema } from '@/lib/schemas';
import { withRoute, validateBody, requireSuperAdmin, enforceRateLimit } from '@/lib/apiHandler';

export const PUT = withRoute(async (req: NextRequest, { params }) => {
  enforceRateLimit(req, 'api');
  const admin = await requireSuperAdmin(req);
  const { id } = await params;
  const { isActive } = await validateBody(req, activeStatusSchema);

  const target = await getUserById(id);
  if (!target) throw new AppError('User not found.', 404);
  if (target.role === 'super_admin' && admin.id !== target.id && !isActive) {
    throw new AppError('You cannot deactivate another Super Admin.', 403);
  }

  const updated = await updateUserProfile(id, { isActive });
  return NextResponse.json(updated);
});
