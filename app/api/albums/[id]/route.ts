import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { AppError } from '@/lib/AppError';
import { mapAlbum } from '@/lib/mappers';
import { albumSchema } from '@/lib/schemas';
import { withRoute, validateBody, requireAdmin, enforceRateLimit } from '@/lib/apiHandler';
import { deleteCloudinaryAssets } from '@/lib/cloudinary';

export const GET = withRoute(async (req: NextRequest, { params }) => {
  enforceRateLimit(req, 'api');
  const { id } = await params;
  const result = await pool.query('SELECT * FROM albums WHERE id = $1', [id]);
  if (!result.rows[0]) throw new AppError('Album not found.', 404);
  return NextResponse.json(mapAlbum(result.rows[0]));
});

export const PUT = withRoute(async (req: NextRequest, { params }) => {
  enforceRateLimit(req, 'api');
  await requireAdmin(req);
  const { id } = await params;
  const { title, description, coverImage, images } = await validateBody(req, albumSchema.partial());

  const existing = await pool.query('SELECT cover_image, images FROM albums WHERE id = $1', [id]);
  if (!existing.rows[0]) throw new AppError('Album not found.', 404);

  const result = await pool.query(
    `UPDATE albums SET
       title = COALESCE($1, title),
       description = COALESCE($2, description),
       cover_image = COALESCE($3, cover_image),
       images = COALESCE($4, images)
     WHERE id = $5 RETURNING *`,
    [title, description, coverImage, images, id]
  );
  if (!result.rows[0]) throw new AppError('Album not found.', 404);

  // Best-effort cleanup: delete any old cover image / gallery items that are
  // no longer referenced now that they've been replaced.
  const oldCover: string = existing.rows[0].cover_image;
  const oldImages: string[] = existing.rows[0].images || [];
  const newImages: string[] | undefined = images;

  if (coverImage !== undefined && coverImage !== oldCover && !(newImages || []).includes(oldCover)) {
    void deleteCloudinaryAssets([oldCover]);
  }
  if (newImages !== undefined) {
    const removed = oldImages.filter((url) => !newImages.includes(url) && url !== coverImage);
    void deleteCloudinaryAssets(removed);
  }

  return NextResponse.json(mapAlbum(result.rows[0]));
});

export const DELETE = withRoute(async (req: NextRequest, { params }) => {
  enforceRateLimit(req, 'api');
  await requireAdmin(req);
  const { id } = await params;
  const result = await pool.query('DELETE FROM albums WHERE id = $1 RETURNING *', [id]);
  if (!result.rows[0]) throw new AppError('Album not found.', 404);

  // Best-effort: remove the cover image plus every gallery item from Cloudinary.
  const images: string[] = result.rows[0].images || [];
  void deleteCloudinaryAssets([result.rows[0].cover_image, ...images]);

  return NextResponse.json({ message: 'Album deleted successfully.' });
});
