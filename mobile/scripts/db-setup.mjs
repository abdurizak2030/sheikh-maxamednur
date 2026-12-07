// Applies db/migrations, then copies the content of the previous SH MAXAMEDNUR database
// (subjects, books, photo albums) and moves its images from Cloudinary into R2.
// Usage: fill DATABASE_URL (and OLD_DATABASE_URL + R2_* to copy the old content) in .env,
// then: npm run db:setup
// Safe to repeat: every copied row keeps an id derived from its old id, so nothing is doubled.
// Never deletes anything, and only reads from the old database.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

import { Pool, neon } from '@neondatabase/serverless';
import { AwsClient } from 'aws4fetch';

const env = (name) => process.env[name]?.trim() ?? '';
const url = env('DATABASE_URL');
if (!url) {
  console.error('DATABASE_URL is empty. Fill it in .env (Neon console > sh-maxamednur-app > Connect).');
  process.exit(1);
}
const T = env('TENANT_ID') || '6b59cc79-a8ea-441e-9d7b-d68752608ecb';

// Each file runs as one transaction, so function bodies may contain semicolons.
const pool = new Pool({ connectionString: url });
const dir = new URL('../db/migrations/', import.meta.url);
for (const file of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
  const client = await pool.connect();
  try {
    await client.query(`begin;\n${readFileSync(new URL(file, dir), 'utf8')}\ncommit;`);
    console.log('applied', file);
  } catch (e) {
    await client.query('rollback').catch(() => {});
    throw new Error(`${file}: ${e.message}`);
  } finally {
    client.release();
  }
}
await pool.end();

const oldUrl = env('OLD_DATABASE_URL');
if (!oldUrl) {
  console.log('OLD_DATABASE_URL is empty: no old content copied. Done.');
  process.exit(0);
}

const sql = neon(url);
const old = neon(oldUrl);
// The same old id always gives the same new id.
const idFor = (oldId) => {
  const h = createHash('md5').update(`sh-maxamednur:${oldId}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const slug = (name, oldId) =>
  `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'fanni'}-${idFor(oldId).slice(0, 4)}`;

const account = env('R2_ACCOUNT_ID');
const r2 = account && env('R2_ACCESS_KEY_ID') && env('R2_SECRET_ACCESS_KEY')
  ? new AwsClient({ accessKeyId: env('R2_ACCESS_KEY_ID'), secretAccessKey: env('R2_SECRET_ACCESS_KEY'), service: 's3', region: 'auto' })
  : null;
// Copied rows are never updated later, so copying without storage would lose the images for good.
if (!r2) {
  console.error('R2_ACCOUNT_ID, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY are needed to copy the old images. Migrations are applied; old content not copied.');
  process.exit(1);
}
const filesBucket = env('R2_FILES_BUCKET_NAME') || 'sh-maxamednur';
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

/** Copies one old image into R2 and returns its key, or null when it cannot be copied. */
async function moveImage(link) {
  if (!link || !/^https:\/\//.test(link)) return null;
  if (!r2) {
    console.warn('  R2_* is empty: image not copied', link);
    return null;
  }
  const key = `tenants/${T}/images/legacy/${createHash('md5').update(link).digest('hex')}`;
  const [known] = await sql.query('select object_key from public.media_objects where object_key like $1 limit 1', [`${key}.%`]);
  if (known) return known.object_key;
  const res = await fetch(link);
  const type = (res.headers.get('content-type') ?? '').split(';')[0];
  if (!res.ok || !TYPES[type]) {
    console.warn(`  could not copy ${link} (HTTP ${res.status}, ${type || 'no type'})`);
    return null;
  }
  const bytes = new Uint8Array(await res.arrayBuffer());
  const objectKey = `${key}.${TYPES[type]}`;
  const put = await r2.fetch(`https://${account}.r2.cloudflarestorage.com/${filesBucket}/${objectKey}`, {
    method: 'PUT', body: bytes, headers: { 'content-type': type },
  });
  if (!put.ok) throw new Error(`R2 upload failed: HTTP ${put.status}`);
  await sql.query(
    `insert into public.media_objects (tenant_id, object_key, kind, content_type, size_bytes, status)
     values ($1, $2, 'images', $3, $4, 'uploaded')`, [T, objectKey, type, bytes.length]);
  return objectKey;
}

// The old website named each subject's colour; the app keeps six close matches.
const THEME = { indigo: 'violet', purple: 'violet', violet: 'violet', emerald: 'teal', teal: 'teal', cyan: 'blue', sky: 'blue', amber: 'amber', orange: 'amber', rose: 'rose', pink: 'pink' };

let added = 0;
const count = (rows) => { added += rows.length; };

for (const [i, s] of (await old.query('select * from sciences order by created_at')).entries()) {
  count(await sql.query(
    `insert into public.categories (id, tenant_id, name, slug, description, sort_order, theme) values ($1, $2, $3, $4, $5, $6, $7)
     on conflict (id) do nothing returning id`,
    [idFor(s.id), T, s.title.slice(0, 200), slug(s.title, s.id), s.description || null, i + 1, THEME[s.image] ?? null]));
}

for (const [i, b] of (await old.query('select * from books order by created_at')).entries()) {
  const cover = await moveImage(b.cover_image);
  count(await sql.query(
    `insert into public.kitaabs (id, tenant_id, fanni_id, title, author, description, cover_key, sort_order, status, visibility, published_at, created_by)
     values ($1, $2, $3, $4, $5, $6, $7, $8, 'published', 'public', $9, null) on conflict (id) do nothing returning id`,
    [idFor(b.id), T, idFor(b.science_id), b.title.slice(0, 300), b.teacher_name || null, b.description || null, cover, i + 1, b.created_at]));
  if (b.pdf_url) console.warn(`  book "${b.title}" has a PDF at ${b.pdf_url}: upload it again from Admin > Books`);
}

for (const [i, a] of (await old.query('select * from albums order by created_at')).entries()) {
  const album = idFor(a.id);
  count(await sql.query(
    `insert into public.albums (id, tenant_id, title, description, cover_key, sort_order, published_at)
     values ($1, $2, $3, $4, $5, $6, $7) on conflict (id) do nothing returning id`,
    [album, T, a.title.slice(0, 300), a.description || null, await moveImage(a.cover_image), i + 1, a.created_at]));
  for (const [j, link] of (a.images ?? []).entries()) {
    const key = await moveImage(link);
    if (!key) continue;
    count(await sql.query(
      `insert into public.album_photos (id, tenant_id, album_id, media_key, sort_order) values ($1, $2, $3, $4, $5)
       on conflict (id) do nothing returning id`, [idFor(`${a.id}:${j}`), T, album, key, j + 1]));
  }
}

console.log(`Old content copied: ${added} new rows. Rows that already existed were left unchanged.`);
