import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { AppError } from '@/lib/AppError';
import { mapBook } from '@/lib/mappers';
import { bookSchema } from '@/lib/schemas';
import { withRoute, validateBody, requireAdmin, enforceRateLimit } from '@/lib/apiHandler';

export const GET = withRoute(async (req: NextRequest) => {
  enforceRateLimit(req, 'api');
  const scienceId = req.nextUrl.searchParams.get('scienceId');
  const result = scienceId
    ? await pool.query('SELECT * FROM books WHERE science_id = $1 ORDER BY created_at ASC', [scienceId])
    : await pool.query('SELECT * FROM books ORDER BY created_at ASC');
  return NextResponse.json(result.rows.map(mapBook));
});

export const POST = withRoute(async (req: NextRequest) => {
  enforceRateLimit(req, 'api');
  const user = await requireAdmin(req);
  void user;
  const { title, description, coverImage, scienceId, teacherName, pdfUrl } = await validateBody(req, bookSchema);

  const scienceExists = await pool.query('SELECT id FROM sciences WHERE id = $1', [scienceId]);
  if (!scienceExists.rows[0]) throw new AppError('The selected science does not exist.', 400);

  const id = `book-${Date.now()}`;
  const result = await pool.query(
    `INSERT INTO books (id, title, description, cover_image, science_id, teacher_name, pdf_url)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [id, title, description || '', coverImage || '', scienceId, teacherName || 'Sh. Maxamednur Ibrahim', pdfUrl || null]
  );
  return NextResponse.json(mapBook(result.rows[0]), { status: 201 });
});
