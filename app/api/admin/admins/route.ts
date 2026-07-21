import { NextRequest, NextResponse } from 'next/server';
import { AppError } from '@/lib/AppError';
import { getUserByEmail, createUserProfile } from '@/lib/firestoreUsers';
import { getAdminAuth } from '@/lib/firebaseAdmin';
import { adminCreateSchema } from '@/lib/schemas';
import { withRoute, validateBody, requireSuperAdmin, enforceRateLimit } from '@/lib/apiHandler';

export const POST = withRoute(async (req: NextRequest) => {
  enforceRateLimit(req, 'api');
  await requireSuperAdmin(req);
  const { name, email, phone, password, role } = await validateBody(req, adminCreateSchema);

  const existing = await getUserByEmail(email);
  if (existing) throw new AppError('An account with this email already exists.', 409);

  let uid: string;
  try {
    const created = await getAdminAuth().createUser({
      email,
      password,
      displayName: name,
    });
    uid = created.uid;
  } catch (err: any) {
    if (err?.code === 'auth/email-already-exists') {
      throw new AppError('An account with this email already exists.', 409);
    }
    throw new AppError(`Could not create the admin account: ${err?.message || 'Unknown error.'}`, 502);
  }

  const profile = await createUserProfile(uid, { name, email, phone, role: role ?? 'admin', isActive: true });
  return NextResponse.json(profile, { status: 201 });
});
