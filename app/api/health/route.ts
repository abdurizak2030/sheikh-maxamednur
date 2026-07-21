import { NextResponse } from 'next/server';
import { checkDatabaseConnection } from '@/lib/db';

export async function GET() {
  const dbOk = await checkDatabaseConnection();
  return NextResponse.json({ status: dbOk ? 'ok' : 'degraded', database: dbOk }, { status: dbOk ? 200 : 503 });
}
