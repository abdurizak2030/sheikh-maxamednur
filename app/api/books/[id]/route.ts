import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { AppError } from '@/lib/AppError';
import { mapBook } from '@/lib/mappers';
import { bookSchema } from '@/lib/schemas';
import { withRoute, validateBody, requireAdmin, enforceRateLimit } from '@/lib/apiHandler';
import { deleteCloudinaryAsset, deleteCloudinaryAssets } from '@/lib/cloudinary';

export const GET = withRoute(async (req: NextRequest, { params }) => {
  enforceRateLimit(req, 'api');
  const { id } = await params;
  const result = await pool.query('SELECT * FROM books WHERE id = $1', [id]);
  if (!result.rows[0]) throw new AppError('Book not found.', 404);
  return NextResponse.json(mapBook(result.rows[0]));
});

export const PUT = withRoute(async (req: NextRequest, { params }) => {
  enforceRateLimit(req, 'api');
  await requireAdmin(req);
  const { id } = await params;
  const { title, description, coverImage, scienceId, teacherName, pdfUrl } = await validateBody(
    req,
    bookSchema.partial()
  );

  const existing = await pool.query('SELECT cover_image, pdf_url FROM books WHERE id = $1', [id]);
  if (!existing.rows[0]) throw new AppError('Book not found.', 404);

  const result = await pool.query(
    `UPDATE books SET
       title = COALESCE($1, title),
       description = COALESCE($2, description),
       cover_image = COALESCE($3, cover_image),
       science_id = COALESCE($4, science_id),
       teacher_name = COALESCE($5, teacher_name),
       pdf_url = COALESCE($6, pdf_url)
     WHERE id = $7 RETURNING *`,
    [title, description, coverImage, scienceId, teacherName, pdfUrl, id]
  );
  if (!result.rows[0]) throw new AppError('Book not found.', 404);

  // Best-effort cleanup: if the cover image or PDF was replaced with a
  // different file, delete the old Cloudinary asset so it doesn't sit around
  // unused. This never blocks or fails the update itself.
  const oldCover = existing.rows[0].cover_image;
  const oldPdf = existing.rows[0].pdf_url;
  if (coverImage !== undefined && coverImage !== oldCover) void deleteCloudinaryAsset(oldCover);
  if (pdfUrl !== undefined && pdfUrl !== oldPdf) void deleteCloudinaryAsset(oldPdf);

  return NextResponse.json(mapBook(result.rows[0]));
});

export const DELETE = withRoute(async (req: NextRequest, { params }) => {
  enforceRateLimit(req, 'api');
  await requireAdmin(req);
  const { id } = await params;

  // Deleting a book cascades to its lessons (see db/schema.sql), so grab
  // their audio/video URLs first — otherwise those Cloudinary assets would
  // be orphaned once the rows referencing them are gone.
  const lessons = await pool.query('SELECT audio_url, video_url FROM lessons WHERE book_id = $1', [id]);

  const result = await pool.query('DELETE FROM books WHERE id = $1 RETURNING *', [id]);
  if (!result.rows[0]) throw new AppError('Book not found.', 404);

  // Best-effort: remove the book's own cover image/PDF plus every cascaded
  // lesson's audio/video from Cloudinary. Never blocks the response.
  const lessonAssets = lessons.rows.flatMap((row) => [row.audio_url, row.video_url]);
  void deleteCloudinaryAssets([result.rows[0].cover_image, result.rows[0].pdf_url, ...lessonAssets]);

  return NextResponse.json({ message: 'Book deleted successfully.', deleted: mapBook(result.rows[0]) });
});
