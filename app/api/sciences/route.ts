import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { mapScience } from '@/lib/mappers';
import { scienceSchema } from '@/lib/schemas';
import { withRoute, validateBody, requireAdmin, enforceRateLimit } from '@/lib/apiHandler';

export const GET = withRoute(async (req: NextRequest) => {
  enforceRateLimit(req, 'api');
  const result = await pool.query('SELECT * FROM sciences ORDER BY created_at ASC');
  return NextResponse.json(result.rows.map(mapScience));
});

export const POST = withRoute(async (req: NextRequest) => {
  enforceRateLimit(req, 'api');
  await requireAdmin(req);
  const { title, description, image } = await validateBody(req, scienceSchema);
  const id = `sci-${Date.now()}`;
  const result = await pool.query(
    'INSERT INTO sciences (id, title, description, image) VALUES ($1,$2,$3,$4) RETURNING *',
    [id, title, description, image || 'indigo']
  );
  return NextResponse.json(mapScience(result.rows[0]), { status: 201 });
});
