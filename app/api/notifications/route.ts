import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { mapNotification } from '@/lib/mappers';
import { notificationSchema } from '@/lib/schemas';
import { withRoute, validateBody, requireAdmin, enforceRateLimit } from '@/lib/apiHandler';

export const GET = withRoute(async (req: NextRequest) => {
  enforceRateLimit(req, 'api');
  const result = await pool.query('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 100');
  return NextResponse.json(result.rows.map(mapNotification));
});

export const POST = withRoute(async (req: NextRequest) => {
  enforceRateLimit(req, 'api');
  const user = await requireAdmin(req);
  const { title, body } = await validateBody(req, notificationSchema);
  const id = `notif-${Date.now()}`;
  const result = await pool.query(
    `INSERT INTO notifications (id, title, body, sender_id, sender_name)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [id, title, body, user.id, user.name || 'Admin']
  );
  return NextResponse.json(mapNotification(result.rows[0]), { status: 201 });
});
