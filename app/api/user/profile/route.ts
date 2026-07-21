import { NextRequest, NextResponse } from 'next/server';
import { updateUserProfile } from '@/lib/firestoreUsers';
import { profileUpdateSchema } from '@/lib/schemas';
import { withRoute, validateBody, requireAuth, enforceRateLimit } from '@/lib/apiHandler';

export const PUT = withRoute(async (req: NextRequest) => {
  enforceRateLimit(req, 'api');
  const user = await requireAuth(req);
  const { name, phone } = await validateBody(req, profileUpdateSchema);

  const patch: Record<string, unknown> = {};
  if (name !== undefined) patch.name = name;
  if (phone !== undefined) patch.phone = phone;

  const updated = await updateUserProfile(user.id, patch);
  return NextResponse.json(updated);
});
