import { Pool } from 'pg';
import { env } from './env';

// Neon requires SSL. `sslmode=require` is typically already in the connection
// string Neon gives you, but we set `rejectUnauthorized: false` defensively
// since Neon's certs are not always in Node's default trust store on some hosts.
//
// A global is used to preserve the pool across Next.js hot-reloads / route
// handler re-invocations in dev, so we don't leak new connections on every save.
const globalForDb = globalThis as unknown as { pgPool?: Pool };

export const pool =
  globalForDb.pgPool ??
  new Pool({
    connectionString: env.DATABASE_URL,
    ssl: env.DATABASE_URL.includes('localhost') ? false : { rejectUnauthorized: false },
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });

if (!env.isProd) globalForDb.pgPool = pool;

pool.on('error', (err) => {
  // Idle client errors should never crash the whole server.
  console.error('Unexpected PostgreSQL pool error:', err);
});

export async function checkDatabaseConnection(): Promise<boolean> {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch (err) {
    console.error('Database connection check failed:', err);
    return false;
  }
}
