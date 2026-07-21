import { NextRequest, NextResponse } from 'next/server';
import { updateUserProfile } from '@/lib/firestoreUsers';
import { preferencesSchema } from '@/lib/schemas';
import { withRoute, validateBody, requireAuth, enforceRateLimit } from '@/lib/apiHandler';

export const PUT = withRoute(async (req: NextRequest) => {
  enforceRateLimit(req, 'api');
  const user = await requireAuth(req);
  const { notifyNewLessons, language } = await validateBody(req, preferencesSchema);

  const patch: Record<string, unknown> = {};
  if (notifyNewLessons !== undefined) patch.notifyNewLessons = notifyNewLessons;
  if (language !== undefined) patch.language = language;

  const updated = await updateUserProfile(user.id, patch);
  return NextResponse.json(updated);
});
