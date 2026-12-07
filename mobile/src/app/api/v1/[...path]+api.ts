/** The SH MAXAMEDNUR API. Runs on the server only (Expo API route). */
import { HttpError, json } from '@/server/core';
import { deps } from '@/server/env';
import { handle } from '@/server/handler';
import { schemaReady } from '@/server/ready';

// Native apps need no CORS. A website on another origin must be listed in SITE_URL.
function cors(req: Request, res: Response): Response {
  const origin = req.headers.get('origin');
  const allowed = process.env.SITE_URL?.replace(/\/+$/, '');
  if (origin && origin === allowed) {
    res.headers.set('access-control-allow-origin', origin);
    res.headers.set('access-control-allow-headers', 'authorization, content-type, x-duruus-app');
    res.headers.set('access-control-allow-methods', 'GET, POST, PATCH, OPTIONS');
    res.headers.set('vary', 'origin');
  }
  return res;
}

// Only a "ready" answer is cached, so applying the migrations takes effect without a restart.
let ready = false;

async function respond(req: Request): Promise<Response> {
  if (process.env.DATABASE_URL?.trim()) {
    const d = deps();
    ready = ready || (await schemaReady(d.db));
    if (ready) return handle(d, req);
  }
  throw new HttpError(503, 'The database is not set up yet');
}

const PRIVATE = new Set(['me', 'auth', 'reports', 'admin', 'library']);
const MAX_BODY = 64 * 1024;

// Public content is the same for everyone, so Vercel's edge can answer it instead of the
// database. This is what lets thousands of people open the app at once. Links to files stay
// valid for 6 hours, far longer than the cache lives.
function harden(req: Request, res: Response): Response {
  const resource = new URL(req.url).pathname.replace(/^\/api\/v1\/?/, '').split('/')[0];
  if (req.method === 'GET' && res.status === 200 && !req.headers.get('authorization') && !PRIVATE.has(resource)) {
    res.headers.set('cache-control', 'public, s-maxage=60, stale-while-revalidate=600');
  }
  res.headers.set('x-content-type-options', 'nosniff');
  res.headers.set('referrer-policy', 'strict-origin-when-cross-origin');
  res.headers.set('x-frame-options', 'DENY');
  return res;
}

async function run(req: Request) {
  const length = Number(req.headers.get('content-length') ?? 0);
  if (length > MAX_BODY) return cors(req, json({ error: { message: 'Request too large' } }, 413));
  try {
    return harden(req, cors(req, await respond(req)));
  } catch (e) {
    const status = e instanceof HttpError ? e.status : 500;
    if (!(e instanceof HttpError)) console.error('API error', e instanceof Error ? e.name : 'unknown');
    return cors(req, json({ error: { message: e instanceof HttpError ? e.message : 'Server error' } }, status));
  }
}

export const GET = run;
export const POST = run;
export const PATCH = run;
export const OPTIONS = (req: Request) => cors(req, new Response(null, { status: 204 }));
