/** Wires the handler to Neon (database and Neon Auth), R2 and Resend from environment variables. */
import { neon } from '@neondatabase/serverless';
import { AwsClient } from 'aws4fetch';
import { createRemoteJWKSet, jwtVerify } from 'jose';

import { HttpError, type Deps, type User } from './core.ts';

const read = (name: string) => process.env[name]?.trim() ?? '';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Query = (q: string, params?: unknown[]) => Promise<Record<string, any>[]>;

/**
 * Turns a verified Neon Auth person into the id the app tables use. Accounts that existed before
 * Neon Auth keep their id: they are matched by a verified email address and linked once.
 */
export async function resolveUser(query: Query, neonId: string): Promise<User | null> {
  const [person] = await query(
    `select email, name, "emailVerified" as verified from neon_auth."user" where id = $1`, [neonId]);
  if (!person?.email) return null;
  const [linked] = await query('select user_id from private.auth_links where neon_id = $1', [neonId]);
  let id: string = linked?.user_id ?? '';
  if (!id) {
    const [same] = await query('select id from private.auth_users where id = $1', [neonId]);
    if (same) id = neonId;
  }
  if (!id) {
    const [old] = await query('select id from private.auth_users where lower(email) = lower($1) limit 1', [person.email]);
    if (old) {
      // Never hand over an existing account to someone who has not proved they own the address.
      if (!person.verified) {
        throw new HttpError(403, 'This email already has an account. Continue with Google to open it.');
      }
      await query('insert into private.auth_links (neon_id, user_id) values ($1, $2) on conflict do nothing', [neonId, old.id]);
      id = old.id;
    }
  }
  return { id: id || neonId, email: person.email, name: person.name ?? null, neonId };
}

// Signed-in people are checked again at most every 30 seconds per server instance.
const seen = new Map<string, { user: User; until: number }>();

const keySets = new Map<string, ReturnType<typeof createRemoteJWKSet>>();
const jwks = (authUrl: string) => {
  if (!keySets.has(authUrl)) keySets.set(authUrl, createRemoteJWKSet(new URL(`${authUrl}/.well-known/jwks.json`)));
  return keySets.get(authUrl)!;
};

export function deps(): Deps {
  const databaseUrl = read('DATABASE_URL');
  const authUrl = read('EXPO_PUBLIC_NEON_AUTH_URL').replace(/\/+$/, '');
  const tenantId = read('TENANT_ID') || '6b59cc79-a8ea-441e-9d7b-d68752608ecb';
  if (!databaseUrl || !authUrl) throw new HttpError(503, 'Server is not configured yet');

  const sql = neon(databaseUrl);
  const keys = jwks(authUrl);
  const account = read('R2_ACCOUNT_ID');
  const storage = account && read('R2_ACCESS_KEY_ID') && read('R2_SECRET_ACCESS_KEY')
    ? new AwsClient({ accessKeyId: read('R2_ACCESS_KEY_ID'), secretAccessKey: read('R2_SECRET_ACCESS_KEY'), service: 's3', region: 'auto' })
    : null;

  return {
    tenantId,
    siteUrl: read('SITE_URL').replace(/\/+$/, ''),
    db: { query: (q, params = []) => sql.query(q, params) as Promise<Record<string, any>[]> },
    async verify(token) {
      const hit = seen.get(token);
      if (hit && hit.until > Date.now()) return hit.user;
      let neonId: unknown;
      try {
        neonId = (await jwtVerify(token, keys)).payload.sub;
      } catch {
        return null; // bad signature, wrong key or expired
      }
      if (typeof neonId !== 'string' || !UUID.test(neonId)) return null;
      const user = await resolveUser((q, params = []) => sql.query(q, params) as Promise<Record<string, any>[]>, neonId.toLowerCase());
      if (user) {
        if (seen.size > 500) seen.clear();
        seen.set(token, { user, until: Date.now() + 30_000 });
      }
      return user;
    },
    async sign(key, method, contentType) {
      if (!storage) return null;
      const media = key.includes('/audio/') || key.includes('/videos/');
      const bucket = media ? read('R2_AUDIO_BUCKET_NAME') || 'sh-maxamednur-media' : read('R2_FILES_BUCKET_NAME') || 'duruus';
      const url = new URL(`https://${account}.r2.cloudflarestorage.com/${bucket}/${key}`);
      url.searchParams.set('X-Amz-Expires', method === 'PUT' ? '600' : '21600');
      const signed = await storage.sign(url.toString(), {
        method,
        headers: contentType ? { 'content-type': contentType } : undefined,
        aws: { signQuery: true },
      });
      return signed.url;
    },
    async send(to, subject, html, textBody) {
      const apiKey = read('RESEND_API_KEY');
      const from = read('EMAIL_FROM');
      if (!apiKey || !from) return null;
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
        body: JSON.stringify({ from, to: [to], subject, html, text: textBody }),
      });
      if (!res.ok) return null;
      return ((await res.json()) as { id?: string }).id ?? null;
    },
  };
}
