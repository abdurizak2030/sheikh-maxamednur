import assert from 'node:assert/strict';
import { test } from 'node:test';

import { HttpError } from '../src/server/core.ts';
import { resolveUser } from '../src/server/env.ts';

const NEON = '11111111-1111-4111-8111-111111111111';
const OLD = '22222222-2222-4222-8222-222222222222';

/** A tiny stand-in for the database: it answers the four lookups resolveUser makes. */
function fake(opts: { verified?: boolean; linked?: boolean; sameId?: boolean; oldEmail?: boolean; person?: boolean }) {
  const writes: unknown[][] = [];
  const query = async (q: string, params: unknown[] = []) => {
    if (q.includes('neon_auth."user"')) {
      return opts.person === false ? [] : [{ email: 'Sara@Example.com', name: 'Sara', verified: !!opts.verified }];
    }
    if (q.includes('from private.auth_links')) return opts.linked ? [{ user_id: OLD }] : [];
    if (q.includes('where id = $1')) return opts.sameId ? [{ id: NEON }] : [];
    if (q.includes('lower(email)')) return opts.oldEmail ? [{ id: OLD }] : [];
    if (q.startsWith('insert into private.auth_links')) writes.push(params);
    return [];
  };
  return { query, writes };
}

test('a person with no history gets their own id', async () => {
  const db = fake({});
  assert.deepEqual(await resolveUser(db.query, NEON), { id: NEON, email: 'Sara@Example.com', name: 'Sara', neonId: NEON });
});

test('an unknown Neon id is refused', async () => {
  assert.equal(await resolveUser(fake({ person: false }).query, NEON), null);
});

test('a linked account keeps its earlier id', async () => {
  assert.equal((await resolveUser(fake({ linked: true }).query, NEON))?.id, OLD);
});

test('a verified email is linked to the earlier account once', async () => {
  const db = fake({ oldEmail: true, verified: true });
  assert.equal((await resolveUser(db.query, NEON))?.id, OLD);
  assert.deepEqual(db.writes, [[NEON, OLD]]);
});

test('an unverified email never takes over an existing account', async () => {
  const db = fake({ oldEmail: true, verified: false });
  await assert.rejects(resolveUser(db.query, NEON), (e) => e instanceof HttpError && e.status === 403);
  assert.equal(db.writes.length, 0);
});
