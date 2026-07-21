import { NextRequest, NextResponse } from 'next/server';
import { updateUserProfile } from '@/lib/firestoreUsers';
import { avatarSchema } from '@/lib/schemas';
import { withRoute, validateBody, requireAuth, enforceRateLimit } from '@/lib/apiHandler';
import { uploadBufferToStorage, decodeDataUrl, deleteStorageObjectByUrl } from '@/lib/firebaseAdminStorage';
import { AppError } from '@/lib/AppError';

export const PUT = withRoute(async (req: NextRequest) => {
  enforceRateLimit(req, 'api');
  const user = await requireAuth(req);
  const { avatarUrl: dataUrl } = await validateBody(req, avatarSchema);

  let uploaded;
  try {
    const { buffer, contentType } = decodeDataUrl(dataUrl);
    // Fixed path per user (rather than a random name) so re-uploading a
    // photo overwrites the previous one instead of accumulating orphans.
    uploaded = await uploadBufferToStorage(`images/avatars/${user.id}`, buffer, contentType);
  } catch (err) {
    console.error('Firebase Storage avatar upload failed:', (err as Error).message);
    throw new AppError('Could not upload your photo. Please try again.', 502);
  }

  const updated = await updateUserProfile(user.id, { avatarUrl: uploaded.url });
  return NextResponse.json({ message: 'Profile picture updated.', user: updated });
});

export const DELETE = withRoute(async (req: NextRequest) => {
  enforceRateLimit(req, 'api');
  const user = await requireAuth(req);

  // Best-effort: clear the field even if Storage cleanup fails, so the
  // user never gets stuck with a photo they tried to remove.
  await deleteStorageObjectByUrl(user.avatarUrl);

  const updated = await updateUserProfile(user.id, { avatarUrl: '' });
  return NextResponse.json({ message: 'Profile picture removed.', user: updated });
});
