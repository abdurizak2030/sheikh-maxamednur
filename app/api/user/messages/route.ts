import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { mapMessage } from '@/lib/mappers';
import { contactMessageSchema } from '@/lib/schemas';
import { withRoute, validateBody, requireAuth, enforceRateLimit } from '@/lib/apiHandler';

export const GET = withRoute(async (req: NextRequest) => {
  enforceRateLimit(req, 'api');
  const user = await requireAuth(req);
  const result = await pool.query('SELECT * FROM admin_messages WHERE user_id = $1 ORDER BY created_at DESC', [
    user.id,
  ]);
  return NextResponse.json(result.rows.map(mapMessage));
});

export const POST = withRoute(async (req: NextRequest) => {
  enforceRateLimit(req, 'api');
  const user = await requireAuth(req);
  const { subject, body } = await validateBody(req, contactMessageSchema);
  const result = await pool.query(
    `INSERT INTO admin_messages (user_id, user_name, user_email, subject, body)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [user.id, user.name, user.email, subject, body]
  );
  return NextResponse.json(
    { message: 'Your message has been sent to the admin team.', data: mapMessage(result.rows[0]) },
    { status: 201 }
  );
});
