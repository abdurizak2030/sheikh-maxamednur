import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { mapMessage } from '@/lib/mappers';
import { withRoute, requireAdmin, enforceRateLimit } from '@/lib/apiHandler';

export const GET = withRoute(async (req: NextRequest) => {
  enforceRateLimit(req, 'api');
  await requireAdmin(req);
  const result = await pool.query('SELECT * FROM admin_messages ORDER BY created_at DESC');
  return NextResponse.json(result.rows.map(mapMessage));
});
