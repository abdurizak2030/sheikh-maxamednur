import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { AppError } from '@/lib/AppError';
import { mapScience } from '@/lib/mappers';
import { scienceSchema } from '@/lib/schemas';
import { withRoute, validateBody, requireAdmin, enforceRateLimit } from '@/lib/apiHandler';

export const PUT = withRoute(async (req: NextRequest, { params }) => {
  enforceRateLimit(req, 'api');
  await requireAdmin(req);
  const { id } = await params;
  const { title, description, image } = await validateBody(req, scienceSchema.partial());
  const result = await pool.query(
    `UPDATE sciences SET
       title = COALESCE($1, title),
       description = COALESCE($2, description),
       image = COALESCE($3, image)
     WHERE id = $4 RETURNING *`,
    [title, description, image, id]
  );
  if (!result.rows[0]) throw new AppError('Science not found.', 404);
  return NextResponse.json(mapScience(result.rows[0]));
});

export const DELETE = withRoute(async (req: NextRequest, { params }) => {
  enforceRateLimit(req, 'api');
  await requireAdmin(req);
  const { id } = await params;
  const result = await pool.query('DELETE FROM sciences WHERE id = $1 RETURNING *', [id]);
  if (!result.rows[0]) throw new AppError('Science not found.', 404);
  return NextResponse.json({ message: 'Science deleted successfully.', deleted: mapScience(result.rows[0]) });
});
