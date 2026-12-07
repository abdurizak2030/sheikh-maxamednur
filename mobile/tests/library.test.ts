/** One person can never read or change another's saved items. */
import assert from 'node:assert/strict';
import { before, test } from 'node:test';

import { PGlite } from '@electric-sql/pglite';

import type { Deps } from '../src/server/core.ts';
import { handle } from '../src/server/handler.ts';

const T = '6b59cc79-a8ea-441e-9d7b-d68752608ecb';
const ALICE = '00000000-0000-4000-8000-000000000002';
const BOB = '00000000-0000-4000-8000-000000000003';
const LESSON = '33333333-3333-4333-8333-333333333333';
const users: Record<string, { id: string; email: string; name: string }> = {
  alice: { id: ALICE, email: 'alice@example.test', name: 'Alice' },
  bob: { id: BOB, email: 'bob@example.test', name: 'Bob' },
};
const pg = new PGlite();
const deps: Deps = {
  tenantId: T, siteUrl: '',
  db: { query: async (q, p = []) => (await pg.query(q, p as any[])).rows as any[] },
  verify: async (token) => users[token] ?? null,
  sign: async () => null,
  send: async () => null,
};

async function call(method: string, path: string, who?: string, data?: unknown) {
  const res = await handle(deps, new Request(`https://x.test/api/v1/${path}`, {
    method, headers: who ? { authorization: `Bearer ${who}` } : {}, body: data ? JSON.stringify(data) : undefined,
  }));
  return { status: res.status, body: (await res.json()) as any };
}

before(async () => {
  await pg.exec(`
    create schema private;
    create table private.auth_users (id uuid primary key, email text, raw_user_meta_data jsonb);
    create table public.profiles (id uuid primary key, full_name text);
    create table public.platform_admins (user_id uuid primary key);
    create table public.tenant_memberships (user_id uuid, tenant_id uuid, role text default 'user', status text default 'active', primary key (user_id, tenant_id));
    create table public.cashirs (id uuid primary key, tenant_id uuid);
    create table public.kitaabs (id uuid primary key, tenant_id uuid);
    create table public.kitaab_completions (user_id uuid, tenant_id uuid, kitaab_id uuid, created_at timestamptz default now(), primary key (user_id, kitaab_id));
    create table public.favorites (user_id uuid, tenant_id uuid, content_type text, content_id uuid, created_at timestamptz default now(), primary key (user_id, tenant_id, content_type, content_id));
    create table public.playlists (id uuid primary key default gen_random_uuid(), user_id uuid, tenant_id uuid, name text, created_at timestamptz default now());
    create table public.playlist_items (playlist_id uuid, tenant_id uuid, content_type text, content_id uuid, position int, primary key (playlist_id, content_type, content_id));
    create table public.listening_history (id uuid primary key default gen_random_uuid(), user_id uuid, tenant_id uuid, cashir_id uuid, position_seconds int, completed boolean, updated_at timestamptz, unique (user_id, tenant_id, cashir_id));
    insert into public.cashirs values ('${LESSON}', '${T}');
    insert into public.kitaabs values ('${LESSON}', '${T}');
  `);
});

test('saved items need sign-in and stay private to their owner', async () => {
  assert.equal((await call('GET', 'library')).status, 401);
  const fav = { content_type: 'cashir', content_id: LESSON, on: true };
  assert.equal((await call('POST', 'library/favorites', 'alice', fav)).status, 200);
  await call('POST', 'library/favorites', 'alice', fav);
  await call('POST', 'library/playlists', 'alice', { name: 'Mine' });
  await call('POST', 'library/history', 'alice', { cashir_id: LESSON, position_seconds: 42 });
  await call('POST', 'library/history', 'alice', { cashir_id: LESSON, position_seconds: 90 });

  const mine = (await call('GET', 'library', 'alice')).body.data;
  assert.equal(mine.favorites.length, 1);
  assert.equal(mine.history.length, 1);
  assert.equal(mine.history[0].position_seconds, 90);
  const playlist = mine.playlists[0].id;

  const other = (await call('GET', 'library', 'bob')).body.data;
  assert.deepEqual([other.favorites.length, other.playlists.length, other.history.length], [0, 0, 0]);
  assert.equal((await call('POST', `library/playlists/${playlist}`, 'bob', { delete: true })).status, 404);
  assert.equal((await call('POST', `library/playlists/${playlist}`, 'bob', fav)).status, 404);
  await call('POST', 'library/favorites', 'bob', { ...fav, on: false });
  assert.equal((await call('GET', 'library', 'alice')).body.data.favorites.length, 1);

  await call('POST', `library/playlists/${playlist}`, 'alice', fav);
  assert.equal((await call('GET', 'library', 'alice')).body.data.playlists[0].items.length, 1);
  assert.equal((await call('POST', `library/playlists/${playlist}`, 'alice', { delete: true })).status, 200);
  assert.equal((await call('GET', 'library', 'alice')).body.data.playlists.length, 0);
});

test('bad input and suspended accounts are refused', async () => {
  assert.equal((await call('POST', 'library/favorites', 'alice', { content_type: 'user', content_id: LESSON })).status, 422);
  assert.equal((await call('POST', 'library/history', 'alice', { cashir_id: LESSON, position_seconds: -1 })).status, 422);
  assert.equal((await call('POST', 'library/history', 'alice', { cashir_id: BOB, position_seconds: 1 })).status, 404);
  await pg.exec(`update public.tenant_memberships set status = 'suspended' where user_id = '${BOB}'`);
  assert.equal((await call('GET', 'library', 'bob')).status, 403);
});

test('a book can be saved and marked finished, privately', async () => {
  assert.equal((await call('POST', 'library/favorites', 'alice', { content_type: 'kitaab', content_id: LESSON, on: true })).status, 200);
  assert.equal((await call('POST', 'library/finished', 'alice', { kitaab_id: LESSON, on: true })).status, 200);
  assert.equal((await call('POST', 'library/finished', 'alice', { kitaab_id: ALICE, on: true })).status, 404);
  const mine = (await call('GET', 'library', 'alice')).body.data;
  assert.deepEqual(mine.finished, [LESSON]);
  assert.ok(mine.favorites.some((f: any) => f.content_type === 'kitaab'));
  await call('POST', 'library/finished', 'alice', { kitaab_id: LESSON, on: false });
  assert.deepEqual((await call('GET', 'library', 'alice')).body.data.finished, []);
});
