import { NextRequest, NextResponse } from 'next/server';
import { ZodSchema } from 'zod';
import { getAdminAuth, getAdminDb } from './firebaseAdmin';
import { AppError } from './AppError';
import { env } from './env';
import type { User } from './types';

export type MappedUser = User;

// ---------------------------------------------------------------------
// Reads the Firestore `users/{uid}` profile document for a verified
// Firebase Auth uid. Firestore is the single source of truth for profile
// fields (role, isActive, favorites, stats, ...) — Firebase Auth itself
// only holds the credential (email/password).
// ---------------------------------------------------------------------
async function loadUserProfile(uid: string): Promise<MappedUser | null> {
  const snap = await getAdminDb().collection('users').doc(uid).get();
  if (!snap.exists) return null;
  return { id: snap.id, ...(snap.data() as Omit<User, 'id'>) };
}

async function verifyBearerToken(req: NextRequest): Promise<string | null> {
  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.substring(7);
  try {
    const decoded = await getAdminAuth().verifyIdToken(idToken);
    return decoded.uid;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------
// Route wrapper: catches thrown AppErrors (and anything else) the same
// way the old Express errorHandler middleware did, and always returns JSON.
// ---------------------------------------------------------------------
type Handler = (req: NextRequest, ctx: { params: Promise<Record<string, string>> }) => Promise<NextResponse>;

export function withRoute(handler: Handler): Handler {
  return async (req, ctx) => {
    try {
      return await handler(req, ctx);
    } catch (err: any) {
      const statusCode = err instanceof AppError ? err.statusCode : err?.statusCode || 500;
      const isOperational = err instanceof AppError ? err.isOperational : false;

      if (!isOperational) {
        console.error('Unexpected server error:', err);
      }

      const message =
        isOperational || statusCode < 500 ? err.message : 'Something went wrong on our end. Please try again later.';

      return NextResponse.json(
        { error: message, ...(env.isProd ? {} : { stack: err?.stack }) },
        { status: statusCode }
      );
    }
  };
}

// ---------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------
export async function getUserFromRequest(req: NextRequest): Promise<MappedUser | null> {
  const uid = await verifyBearerToken(req);
  if (!uid) return null;

  const profile = await loadUserProfile(uid);
  if (!profile || !profile.isActive) return null;
  return profile;
}

export async function requireAuth(req: NextRequest): Promise<MappedUser> {
  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Please sign in.', 401);
  }

  const uid = await verifyBearerToken(req);
  if (!uid) {
    throw new AppError('Your session has expired or is invalid. Please sign in again.', 401);
  }

  const profile = await loadUserProfile(uid);
  if (!profile) throw new AppError('Account not found.', 401);
  if (!profile.isActive) throw new AppError('This account has been deactivated. Contact an administrator.', 403);

  return profile;
}

export function requireRole(user: MappedUser, ...roles: Array<'user' | 'admin' | 'super_admin'>) {
  if (!roles.includes(user.role)) {
    throw new AppError('You do not have permission to perform this action.', 403);
  }
}

export async function requireAdmin(req: NextRequest): Promise<MappedUser> {
  const user = await requireAuth(req);
  requireRole(user, 'admin', 'super_admin');
  return user;
}

export async function requireSuperAdmin(req: NextRequest): Promise<MappedUser> {
  const user = await requireAuth(req);
  requireRole(user, 'super_admin');
  return user;
}

// ---------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------
export async function validateBody<T>(req: NextRequest, schema: ZodSchema<T>): Promise<T> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    throw new AppError('Request body must be valid JSON.', 400);
  }
  const result = schema.safeParse(json);
  if (!result.success) {
    const message = result.error.errors.map((e) => e.message).join(', ');
    throw new AppError(message, 400);
  }
  return result.data;
}

// ---------------------------------------------------------------------
// Rate limiting — simple in-memory sliding window, keyed by IP + bucket.
// Good enough for a single-instance deployment; swap for a Redis-backed
// limiter if you scale to multiple server instances.
// ---------------------------------------------------------------------
const buckets = new Map<string, { count: number; resetAt: number }>();

function clientIp(req: NextRequest): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
}

export function enforceRateLimit(req: NextRequest, bucket: 'api' | 'auth') {
  const windowMs = env.RATE_LIMIT_WINDOW_MS;
  const max = bucket === 'auth' ? env.AUTH_RATE_LIMIT_MAX : env.RATE_LIMIT_MAX;
  const key = `${bucket}:${clientIp(req)}`;
  const now = Date.now();

  const entry = buckets.get(key);
  if (!entry || entry.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }

  entry.count += 1;
  if (entry.count > max) {
    const message =
      bucket === 'auth'
        ? 'Too many attempts. Please wait a few minutes before trying again.'
        : 'Too many requests. Please slow down and try again shortly.';
    throw new AppError(message, 429);
  }
}
