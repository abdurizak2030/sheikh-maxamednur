import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { AppError } from '@/lib/AppError';
import { mapMessage } from '@/lib/mappers';
import { messageUpdateSchema } from '@/lib/schemas';
import { withRoute, validateBody, requireAdmin, enforceRateLimit } from '@/lib/apiHandler';

export const PUT = withRoute(async (req: NextRequest, { params }) => {
  enforceRateLimit(req, 'api');
  await requireAdmin(req);
  const { id } = await params;
  const { status, adminReply } = await validateBody(req, messageUpdateSchema);
  const result = await pool.query(
    `UPDATE admin_messages SET
       status = COALESCE($1, status),
       admin_reply = COALESCE($2, admin_reply),
       replied_at = CASE WHEN $2 IS NOT NULL THEN now() ELSE replied_at END
     WHERE id = $3 RETURNING *`,
    [status || null, adminReply || null, id]
  );
  if (!result.rows[0]) throw new AppError('Message not found.', 404);
  return NextResponse.json(mapMessage(result.rows[0]));
});

export const DELETE = withRoute(async (req: NextRequest, { params }) => {
  enforceRateLimit(req, 'api');
  await requireAdmin(req);
  const { id } = await params;
  const result = await pool.query('DELETE FROM admin_messages WHERE id = $1 RETURNING id', [id]);
  if (!result.rows[0]) throw new AppError('Message not found.', 404);
  return NextResponse.json({ message: 'Message deleted.' });
});
