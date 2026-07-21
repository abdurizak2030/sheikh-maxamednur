import { NextRequest, NextResponse } from 'next/server';
import { listUsers } from '@/lib/firestoreUsers';
import { withRoute, requireAdmin, enforceRateLimit } from '@/lib/apiHandler';

export const GET = withRoute(async (req: NextRequest) => {
  enforceRateLimit(req, 'api');
  await requireAdmin(req);
  const users = await listUsers();
  return NextResponse.json(users);
});
