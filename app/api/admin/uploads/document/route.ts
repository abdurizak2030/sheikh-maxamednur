import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin, withRoute, enforceRateLimit } from '@/lib/apiHandler';
import { extractSingleFile, saveDocument } from '@/lib/upload';

// Uploads a book/lesson attachment (currently PDFs) straight to Cloudinary.
// Previously `pdfUrl` could only be set by pasting an external link — this
// gives admins the same "upload a file" workflow as images/audio/video.
export const POST = withRoute(async (req: NextRequest) => {
  enforceRateLimit(req, 'api');
  await requireAdmin(req);
  const file = await extractSingleFile(req);
  const saved = await saveDocument(file);
  return NextResponse.json({ url: saved.url }, { status: 201 });
});
