import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { mapAlbum } from '@/lib/mappers';
import { albumSchema } from '@/lib/schemas';
import { withRoute, validateBody, requireAdmin, enforceRateLimit } from '@/lib/apiHandler';

export const GET = withRoute(async (req: NextRequest) => {
  enforceRateLimit(req, 'api');
  const result = await pool.query('SELECT * FROM albums ORDER BY created_at DESC');
  return NextResponse.json(result.rows.map(mapAlbum));
});

export const POST = withRoute(async (req: NextRequest) => {
  enforceRateLimit(req, 'api');
  await requireAdmin(req);
  const { title, description, coverImage, images } = await validateBody(req, albumSchema);
  const id = `album-${Date.now()}`;
  const result = await pool.query(
    `INSERT INTO albums (id, title, description, cover_image, images)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [id, title, description || '', coverImage || images[0] || '', images]
  );
  return NextResponse.json(mapAlbum(result.rows[0]), { status: 201 });
});
