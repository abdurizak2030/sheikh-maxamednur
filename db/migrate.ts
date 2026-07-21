/**
 * Runs db/schema.sql against DATABASE_URL. Idempotent — safe to re-run.
 * Usage: npm run db:migrate
 */
import { config } from 'dotenv';
// Static `import` declarations are hoisted and evaluated before any other
// top-level code in this file (including the call below) — so importing
// `../lib/db` normally here would run lib/env.ts's required-env checks
// *before* dotenv ever gets a chance to populate process.env. Loading env
// vars first, then dynamically importing lib/db afterwards, avoids that.
config({ path: '.env.local' });

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const { pool } = await import('../lib/db');

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function migrate() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf-8');

  console.log('📦 Applying schema to database...');
  const client = await pool.connect();
  try {
    await client.query(sql);
    console.log('✅ Migration complete.');
  } catch (err) {
    console.error('❌ Migration failed:', err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();
