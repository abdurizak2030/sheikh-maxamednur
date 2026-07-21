import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin, withRoute, enforceRateLimit } from '@/lib/apiHandler';
import { extractSingleFile, saveImage } from '@/lib/upload';

export const POST = withRoute(async (req: NextRequest) => {
  enforceRateLimit(req, 'api');
  await requireAdmin(req);
  const file = await extractSingleFile(req);
  const saved = await saveImage(file);
  return NextResponse.json({ url: saved.url }, { status: 201 });
});
