/** Runs the real handler against an in-process Postgres. No network, no real accounts. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { before, test } from 'node:test';

import { PGlite } from '@electric-sql/pglite';

import type { Deps } from '../src/server/core.ts';
import { handle } from '../src/server/handler.ts';

const T = '6b59cc79-a8ea-441e-9d7b-d68752608ecb';
const OTHER = '00000000-0000-4000-8000-0000000000ff';
const ADMIN = '00000000-0000-4000-8000-000000000001';
const ALICE = '00000000-0000-4000-8000-000000000002';
const BOB = '00000000-0000-4000-8000-000000000003';
const users: Record<string, { id: string; email: string; name: string }> = {
  admin: { id: ADMIN, email: 'admin@example.test', name: 'Admin' },
  alice: { id: ALICE, email: 'alice@example.test', name: 'Alice' },
  bob: { id: BOB, email: 'bob@example.test', name: 'Bob' },
};

const pg = new PGlite();
const sent: { to: string; subject: string }[] = [];
const deps: Deps = {
  tenantId: T,
  siteUrl: 'https://example.test',
  db: { query: async (q, p = []) => (await pg.query(q, p as any[])).rows as any[] },
  verify: async (token) => users[token] ?? null,
  sign: async (key, method) => `https://files.test/${key}?m=${method}`,
  send: async (to, subject) => {
    sent.push({ to, subject });
    return 'id';
  },
};

async function call(method: string, path: string, who?: string, data?: unknown) {
  const res = await handle(deps, new Request(`https://example.test/api/v1/${path}`, {
    method,
    headers: who ? { authorization: `Bearer ${who}` } : {},
    body: data ? JSON.stringify(data) : undefined,
  }));
  return { status: res.status, body: (await res.json()) as any };
}

const common = `id uuid primary key default gen_random_uuid(), tenant_id uuid not null, created_at timestamptz default now(), updated_at timestamptz default now()`;
const publishing = `status text default 'draft', visibility text default 'public', published_at timestamptz, created_by uuid`;

before(async () => {
  await pg.exec(`
    create schema private; create role authenticated;
    create table private.auth_users (id uuid primary key, email text, raw_user_meta_data jsonb);
    create function private.uid() returns uuid language sql as 'select null::uuid';
    create function private.is_staff(uuid) returns boolean language sql as 'select false';
    create table public.tenants (id uuid primary key, name text, name_ar text, slug text, profile_image_url text);
    create table public.profiles (id uuid primary key, full_name text);
    create table public.platform_admins (user_id uuid primary key);
    create table public.tenant_memberships (user_id uuid, tenant_id uuid, role text default 'user', status text default 'active', primary key (user_id, tenant_id));
    create table public.categories (${common}, name text, name_ar text, name_so text, slug text, description text, sort_order int default 0, cover_key text);
    create table public.kitaabs (${common}, ${publishing}, fanni_id uuid, title text, title_ar text, title_so text, author text, description text, cover_key text, sort_order int default 0);
    create table public.cashirs (${common}, ${publishing}, kitaab_id uuid, title text, title_ar text, title_so text, description text, transcript text, audio_key text, video_key text, pdf_key text, cover_key text, external_video_url text, duration_seconds int, sort_order int default 0);
    create table public.media_objects (${common}, object_key text unique, kind text, content_type text, size_bytes bigint, status text, uploaded_by uuid);
    create table public.announcements (${common}, ${publishing}, title text, body text default '', starts_at timestamptz, ends_at timestamptz);
    create table public.notifications (${common}, title text, body text, kind text, audience text, status text, sent_count int, sent_at timestamptz);
    create table public.notification_recipients (notification_id uuid, tenant_id uuid, user_id uuid, read_at timestamptz, created_at timestamptz default now(), primary key (notification_id, user_id));
    create table public.email_logs (id uuid primary key default gen_random_uuid(), tenant_id uuid, kind text, locale text, recipient_hash text, recipient_domain text, dedupe_key text unique, status text, provider_id text, sent_at timestamptz);
    insert into public.tenants (id, name) values ('${T}', 'Maxamednur'), ('${OTHER}', 'Other');
    insert into public.platform_admins values ('${ADMIN}');
    insert into private.auth_users values ('${ADMIN}', 'admin@example.test', '{}');
    insert into public.profiles values ('${ADMIN}', 'Admin');
  `);
  await pg.exec(`create table public.video_lessons (${common}, ${publishing}, category_id uuid, title text, title_ar text, description text, external_url text, duration_seconds int, media_key text, cover_key text);`);
  await pg.exec('create schema neon_auth; create table neon_auth."user" (id uuid primary key, email text);');
  for (const file of ['0001_app_v2.sql', '0002_video_playlists.sql', '0003_auth_links.sql', '0004_gallery.sql', '0005_design.sql']) {
    const migration = readFileSync(new URL(`../db/migrations/${file}`, import.meta.url), 'utf8');
    await pg.exec(migration);
    await pg.exec(migration); // must be safe to repeat
  }
});

test('only signed-in people can send or read messages', async () => {
  assert.equal((await call('GET', 'reports')).status, 401);
  assert.equal((await call('POST', 'reports', undefined, { kind: 'issue' })).status, 401);
  assert.equal((await call('POST', 'reports', 'forged', { kind: 'issue' })).status, 401);
});

test('people see their own messages; only staff see all and reply', async () => {
  const made = await call('POST', 'reports', 'alice', { kind: 'question', subject: 'Su’aal', message: 'Casharka 2aad?' });
  assert.equal(made.status, 201);
  assert.equal((await call('GET', 'reports', 'alice')).body.data.length, 1);
  assert.equal((await call('GET', 'reports', 'bob')).body.data.length, 0);
  assert.equal((await call('GET', 'reports?all=1', 'bob')).status, 403);
  assert.equal((await call('PATCH', `reports/${made.body.data.id}`, 'bob', { reply: 'hacked' })).status, 403);
  assert.equal((await call('GET', 'reports?all=1', 'admin')).body.data.length, 1);
  const replied = await call('PATCH', `reports/${made.body.data.id}`, 'admin', { reply: 'Waa la soo gelin doonaa.' });
  assert.equal(replied.body.data.status, 'answered');
  assert.ok(sent.some((m) => m.to === 'alice@example.test' && m.subject.startsWith('Jawaab')));
});

test('messages are validated and rate limited', async () => {
  assert.equal((await call('POST', 'reports', 'bob', { kind: 'spam', subject: 'abc', message: 'abcdef' })).status, 422);
  assert.equal((await call('POST', 'reports', 'bob', { kind: 'issue', subject: 'a', message: 'abcdef' })).status, 422);
  const ok = { kind: 'issue', subject: 'abc', message: 'abcdef' };
  for (let i = 0; i < 5; i++) assert.equal((await call('POST', 'reports', 'bob', ok)).status, 201);
  assert.equal((await call('POST', 'reports', 'bob', ok)).status, 429);
});

test('the welcome email is sent once', async () => {
  const count = () => sent.filter((m) => m.subject.startsWith('Ku soo dhawoow')).length;
  await call('POST', 'auth/join', 'alice');
  await call('POST', 'auth/join', 'alice');
  assert.equal(count(), 1);
});

test('administration is closed to normal accounts', async () => {
  for (const [method, path] of [['GET', 'admin/content'], ['POST', 'admin/lessons'], ['POST', 'admin/uploads']]) {
    assert.equal((await call(method, path, 'alice', method === 'POST' ? {} : undefined)).status, 403);
  }
});

test('an administrator uploads a PDF and the lesson shows it', async () => {
  const subject = (await call('POST', 'admin/subjects', 'admin', { title: 'Nahw' })).body.data.id;
  const book = (await call('POST', 'admin/books', 'admin', { title: 'Alfiyya', subject_id: subject })).body.data.id;
  assert.equal((await call('POST', 'admin/uploads', 'admin', { kind: 'documents', content_type: 'text/html', size_bytes: 10 })).status, 422);
  const up = await call('POST', 'admin/uploads', 'admin', { kind: 'documents', content_type: 'application/pdf', size_bytes: 1000 });
  assert.equal(up.status, 201);
  const key = up.body.data.object_key;
  assert.match(key, new RegExp(`^tenants/${T}/documents/`));
  await call('POST', 'admin/uploads/complete', 'admin', { object_key: key });
  assert.equal((await call('POST', 'admin/lessons', 'admin', { kitaab_id: book, title: 'x', pdf_key: 'tenants/other/documents/a.pdf' })).status, 422);
  const lesson = await call('POST', 'admin/lessons', 'admin', { kitaab_id: book, title: 'Darsi 1', pdf_key: key, pdf_page_start: 3, pdf_page_end: 7 });
  assert.equal(lesson.status, 201);
  const shown = (await call('GET', `cashirs/${lesson.body.data.id}`)).body.data;
  assert.ok(shown.pdf_url.includes(key));
  assert.equal(shown.pdf_page_start, 3);
  assert.equal(shown.pdf_key, undefined);
  assert.equal(shown.doc_key, undefined);
});

test('drafts and other scholars stay invisible', async () => {
  await pg.exec(`
    insert into public.kitaabs (tenant_id, title, status) values ('${T}', 'draft', 'draft'), ('${OTHER}', 'foreign', 'published');
  `);
  const titles = (await call('GET', 'kitaabs')).body.data.map((k: any) => k.title);
  assert.ok(!titles.includes('draft') && !titles.includes('foreign'));
  assert.equal((await call('GET', 'articles')).status, 404);
  assert.equal((await call('GET', 'cashirs/not-a-uuid')).status, 422);
  assert.equal((await call('GET', 'nothing')).status, 404);
});

test('videos are organised by category and playlist, with safe links', async () => {
  const category = (await call('POST', 'admin/subjects', 'admin', { title: 'Tafsir' })).body.data.id;
  const playlist = (await call('POST', 'admin/video-playlists', 'admin', { title: 'Juz 1', category_id: category })).body.data.id;
  for (const external_url of ['http://youtube.com/watch?v=1', 'https://evil.test/youtube.com', 'javascript:alert(1)//aaaa', 'https://a@youtube.com/x']) {
    assert.equal((await call('POST', 'admin/videos', 'admin', { title: 'x', external_url })).status, 422, external_url);
  }
  const made = await call('POST', 'admin/videos', 'admin', { title: 'V1', playlist_id: playlist, external_url: 'https://youtu.be/abc' });
  assert.equal(made.status, 201);
  const video = (await call('GET', 'video-lessons')).body.data.find((v: any) => v.id === made.body.data.id);
  assert.equal(video.playlist_id, playlist);
  assert.equal(video.category_id, category);
  assert.equal((await call('GET', 'video-playlists')).body.data.length, 1);
  assert.equal((await call('POST', 'admin/video-playlists', 'alice', { title: 'x', category_id: category })).status, 403);
});

test('an administrator uploads a video file without any link', async () => {
  assert.equal((await call('POST', 'admin/videos', 'admin', { title: 'none' })).status, 422);
  assert.equal((await call('POST', 'admin/videos', 'admin', { title: 'fake', media_key: 'tenants/x/videos/a.mp4' })).status, 422);
  assert.equal((await call('POST', 'admin/uploads', 'admin', { kind: 'videos', content_type: 'video/avi', size_bytes: 10 })).status, 422);
  const up = await call('POST', 'admin/uploads', 'admin', { kind: 'videos', content_type: 'video/mp4', size_bytes: 500_000_000 });
  assert.equal(up.status, 201);
  const key = up.body.data.object_key;
  assert.match(key, /\/videos\/\d{4}\/\d{2}\/[0-9a-f-]+\.mp4$/);
  // Not attachable until the upload is finished.
  assert.equal((await call('POST', 'admin/videos', 'admin', { title: 'early', media_key: key })).status, 422);
  await call('POST', 'admin/uploads/complete', 'admin', { object_key: key });
  const made = await call('POST', 'admin/videos', 'admin', { title: 'Own file', media_key: key });
  assert.equal(made.status, 201);
  const video = (await call('GET', 'video-lessons')).body.data.find((v: any) => v.id === made.body.data.id);
  assert.ok(video.media_url, 'the app gets a playable address');
  assert.equal(video.external_url, null);
});

test('only an administrator manages users, never their own or a super admin', async () => {
  await call('POST', 'auth/join', 'bob');
  await pg.exec(`insert into public.tenant_memberships (user_id, tenant_id) values ('${ADMIN}', '${T}') on conflict do nothing`);
  assert.equal((await call('GET', 'admin/users', 'alice')).status, 403);
  assert.ok((await call('GET', 'admin/users', 'admin')).body.data.some((u: any) => u.id === BOB));
  assert.equal((await call('PATCH', `admin/users/${ADMIN}`, 'admin', { status: 'suspended' })).status, 403);
  assert.equal((await call('PATCH', `admin/users/${BOB}`, 'admin', { role: 'scholar_admin' })).status, 422);
  assert.equal((await call('PATCH', `admin/users/${BOB}`, 'admin', { role: 'content_editor' })).body.data.role, 'content_editor');
  // An editor can edit content but cannot manage people.
  assert.equal((await call('GET', 'admin/content', 'bob')).status, 200);
  assert.equal((await call('GET', 'admin/users', 'bob')).status, 403);
});

test('people can delete their own account; the main administrator cannot', async () => {
  await pg.query('insert into neon_auth."user" (id, email) values ($1, $2)', [BOB, 'bob@example.test']);
  assert.equal((await call('POST', 'auth/join', 'bob')).status, 200);
  assert.equal((await call('POST', 'me/delete')).status, 401);
  assert.equal((await call('POST', 'me/delete', 'admin')).status, 409);
  assert.equal((await call('POST', 'me/delete', 'bob')).status, 200);
  assert.equal((await pg.query('select 1 from private.auth_users where id = $1', [BOB])).rows.length, 0);
  assert.equal((await pg.query('select 1 from neon_auth."user" where id = $1', [BOB])).rows.length, 0);
  assert.equal((await pg.query('select 1 from private.auth_users where id = $1', [ADMIN])).rows.length, 1);
});

test('a new account is welcomed once under Notifications', async () => {
  const carol = { id: '00000000-0000-4000-8000-000000000009', email: 'carol@example.test', name: 'Carol' };
  users.carol = carol;
  assert.equal((await call('POST', 'auth/join', 'carol')).body.data.created, true);
  assert.equal((await call('POST', 'auth/join', 'carol')).body.data.created, false);
  const mine = (await call('GET', 'me/notifications', 'carol')).body.data;
  assert.equal(mine.length, 1);
  assert.equal((await call('GET', 'me/notifications', 'alice')).body.data.length, 0);
});

test('staff send notices and set covers; readers cannot', async () => {
  assert.equal((await call('POST', 'admin/notifications', 'alice', { title: 'x' })).status, 403);
  assert.equal((await call('POST', 'admin/notifications', 'admin', { title: 'Cashar cusub', body: 'Maanta' })).status, 201);
  assert.ok((await call('GET', 'announcements')).body.data.some((a: any) => a.title === 'Cashar cusub'));
  const up = await call('POST', 'admin/uploads', 'admin', { kind: 'images', content_type: 'image/png', size_bytes: 1000 });
  assert.equal(up.status, 201);
  const key = up.body.data.object_key;
  assert.equal((await call('POST', 'admin/uploads', 'admin', { kind: 'images', content_type: 'image/gif', size_bytes: 10 })).status, 422);
  const subject = (await call('POST', 'admin/subjects', 'admin', { title: 'Fiqh cover' })).body.data.id;
  assert.equal((await call('PATCH', `admin/subjects/${subject}`, 'admin', { cover_key: key })).status, 200);
  const cats = (await call('GET', 'categories')).body.data;
  assert.ok(cats.find((c: any) => c.id === subject).cover_url.includes(key));
  assert.equal((await call('PATCH', `admin/subjects/${subject}`, 'admin', { cover_key: 'tenants/x/images/evil.png' })).status, 422);
});

test('albums: staff add photos stored in R2, everyone sees published albums of this scholar only', async () => {
  assert.equal((await call('POST', 'admin/albums', 'alice', { title: 'x' })).status, 403);
  const album = (await call('POST', 'admin/albums', 'admin', { title: 'Safiine', description: 'Kitaabka' })).body.data.id;
  assert.equal((await call('POST', 'admin/album-photos', 'admin', { album_id: album, media_key: 'tenants/x/images/a.jpg' })).status, 422);

  const up = await call('POST', 'admin/uploads', 'admin', { kind: 'images', content_type: 'image/jpeg', size_bytes: 1000 });
  assert.equal(up.status, 201);
  assert.ok(up.body.data.upload_url.includes('m=PUT'));
  await call('POST', 'admin/uploads/complete', 'admin', { object_key: up.body.data.object_key });
  const photo = await call('POST', 'admin/album-photos', 'admin', { album_id: album, media_key: up.body.data.object_key, caption: 'Fasalka' });
  assert.equal(photo.status, 201);

  await pg.exec(`insert into public.albums (tenant_id, title) values ('${OTHER}', 'foreign')`);
  const list = (await call('GET', 'albums')).body.data;
  assert.deepEqual(list.map((a: any) => a.title), ['Safiine']);
  assert.equal(list[0].photo_count, 1);
  assert.ok(list[0].cover_url.includes(up.body.data.object_key), 'first photo is the cover');
  assert.equal(list[0].cover_key, undefined);

  const shown = (await call('GET', `albums/${album}`)).body.data;
  assert.equal(shown.photos[0].caption, 'Fasalka');
  assert.ok(shown.photos[0].url.includes('m=GET'));
  assert.equal(shown.photos[0].media_key, undefined);

  await call('PATCH', `admin/albums/${album}`, 'admin', { status: 'archived' });
  assert.equal((await call('GET', `albums/${album}`)).status, 404);
  assert.equal((await call('PATCH', `admin/album-photos/${photo.body.data.id}`, 'admin', { delete: true })).status, 200);
  assert.equal((await call('GET', 'admin/content', 'admin')).body.data.albums[0].photos.length, 0);
});

test('design features: subject colours, album videos, overview numbers', async () => {
  const subject = (await call('POST', 'admin/subjects', 'admin', { title: 'Fiqh' })).body.data.id;
  assert.equal((await call('PATCH', `admin/subjects/${subject}`, 'admin', { theme: 'gold' })).status, 422);
  assert.equal((await call('PATCH', `admin/subjects/${subject}`, 'admin', { theme: 'teal' })).status, 200);
  const shown = (await call('GET', 'categories')).body.data.find((s: any) => s.id === subject);
  assert.equal(shown.theme, 'teal');

  const album = (await call('POST', 'admin/albums', 'admin', { title: 'Muuqaal' })).body.data.id;
  const up = await call('POST', 'admin/uploads', 'admin', { kind: 'videos', content_type: 'video/mp4', size_bytes: 1000 });
  await call('POST', 'admin/uploads/complete', 'admin', { object_key: up.body.data.object_key });
  assert.equal((await call('POST', 'admin/album-photos', 'admin', { album_id: album, media_key: up.body.data.object_key })).status, 422);
  assert.equal((await call('POST', 'admin/album-photos', 'admin', { album_id: album, media_key: up.body.data.object_key, kind: 'videos' })).status, 201);
  const detail = (await call('GET', `albums/${album}`)).body.data;
  assert.equal(detail.photos[0].kind, 'videos');
  const listed = (await call('GET', 'albums')).body.data.find((a: any) => a.id === album);
  assert.equal(listed.cover_url, null, 'a video is never the cover image');

  assert.equal((await call('GET', 'admin/overview', 'alice')).status, 403);
  const numbers = (await call('GET', 'admin/overview', 'admin')).body.data;
  assert.ok(numbers.subjects >= 1 && numbers.photos >= 1);
});

test('staff edit, hide and remove content; a subject with books stays', async () => {
  const subject = (await call('POST', 'admin/subjects', 'admin', { title: 'Nahwu' })).body.data.id;
  const book = (await call('POST', 'admin/books', 'admin', { subject_id: subject, title: 'Aajuruumiya' })).body.data.id;
  const lesson = (await call('POST', 'admin/lessons', 'admin', { kitaab_id: book, title: 'Cashar' })).body.data.id;

  assert.equal((await call('PATCH', `admin/books/${book}`, 'alice', { title: 'x' })).status, 403);
  assert.equal((await call('PATCH', `admin/books/${book}`, 'admin', { title: 'Al-Aajuruumiya', author: 'Ibn Aajuruum', description: 'Nahwu' })).status, 200);
  assert.equal((await call('PATCH', `admin/lessons/${lesson}`, 'admin', { title: 'Casharka 1aad', sort_order: '3' })).status, 200);
  const shown = (await call('GET', `cashirs/${lesson}`)).body.data;
  assert.equal(shown.title, 'Casharka 1aad');
  assert.equal(shown.sort_order, 3);
  assert.equal((await call('PATCH', `admin/books/${book}`, 'admin', { author: '' })).status, 200);
  const kept = (await call('GET', 'admin/content', 'admin')).body.data.books.find((b: any) => b.id === book);
  assert.deepEqual([kept.title, kept.author, kept.description], ['Al-Aajuruumiya', null, 'Nahwu']);

  assert.equal((await call('PATCH', `admin/subjects/${subject}`, 'admin', { delete: true })).status, 409);
  assert.equal((await call('PATCH', `admin/books/${book}`, 'admin', { status: 'archived' })).status, 200);
  assert.equal((await call('GET', `cashirs/${lesson}`)).status, 404);

  const empty = (await call('POST', 'admin/subjects', 'admin', { title: 'Madhan' })).body.data.id;
  assert.equal((await call('PATCH', `admin/subjects/${empty}`, 'admin', { delete: true })).status, 200);
  assert.ok(!(await call('GET', 'categories')).body.data.some((s: any) => s.id === empty));
});
