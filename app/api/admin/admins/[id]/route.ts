import { NextRequest, NextResponse } from 'next/server';
import { AppError } from '@/lib/AppError';
import { getUserById, updateUserProfile } from '@/lib/firestoreUsers';
import { getAdminAuth } from '@/lib/firebaseAdmin';
import { adminUpdateSchema } from '@/lib/schemas';
import { withRoute, validateBody, requireSuperAdmin, enforceRateLimit } from '@/lib/apiHandler';

export const PUT = withRoute(async (req: NextRequest, { params }) => {
  enforceRateLimit(req, 'api');
  await requireSuperAdmin(req);
  const { id } = await params;
  const { name, phone, password } = await validateBody(req, adminUpdateSchema);

  const target = await getUserById(id);
  if (!target || (target.role !== 'admin' && target.role !== 'super_admin')) {
    throw new AppError('Admin account not found.', 404);
  }

  if (password) {
    try {
      await getAdminAuth().updateUser(id, { password });
    } catch (err: any) {
      throw new AppError(`Could not update the password: ${err?.message || 'Unknown error.'}`, 502);
    }
  }
  if (name) {
    await getAdminAuth().updateUser(id, { displayName: name }).catch(() => {});
  }

  const patch: Record<string, unknown> = {};
  if (name !== undefined) patch.name = name;
  if (phone !== undefined) patch.phone = phone;

  const updated = Object.keys(patch).length > 0 ? await updateUserProfile(id, patch) : target;
  return NextResponse.json(updated);
});
