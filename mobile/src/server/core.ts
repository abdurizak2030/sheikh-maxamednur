/** Server-only code. Never import this from a screen. */
export type Row = Record<string, any>;
export type Db = { query: (sql: string, params?: unknown[]) => Promise<Row[]> };

export type User = { id: string; email: string; name: string | null; /** The Neon Auth id, when it differs from id. */ neonId?: string };

export type Deps = {
  db: Db;
  tenantId: string;
  /** Returns the signed-in user for a bearer token, or null. */
  verify: (token: string) => Promise<User | null>;
  /** Signed R2 URL, or null when storage is not configured. */
  sign: (key: string, method: 'GET' | 'PUT', contentType?: string) => Promise<string | null>;
  /** Sends one email. Returns the provider id, or null when email is not configured. */
  send: (to: string, subject: string, html: string, text: string) => Promise<string | null>;
  siteUrl: string;
};

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const uuid = (value: unknown, name = 'id'): string => {
  if (typeof value !== 'string' || !UUID.test(value)) throw new HttpError(422, `Invalid ${name}`);
  return value.toLowerCase();
};

export function text(value: unknown, name: string, min: number, max: number): string {
  const v = typeof value === 'string' ? value.trim() : '';
  if (v.length < min || v.length > max) throw new HttpError(422, `${name} must be ${min} to ${max} characters`);
  return v;
}

export const optionalText = (value: unknown, name: string, max: number) =>
  value === undefined || value === null || value === '' ? null : text(value, name, 1, max);

export function optionalInt(value: unknown, name: string): number | null {
  if (value === undefined || value === null || value === '') return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 100000) throw new HttpError(422, `Invalid ${name}`);
  return n;
}

export async function requireUser(deps: Deps, req: Request): Promise<User> {
  const token = /^Bearer (.+)$/.exec(req.headers.get('authorization') ?? '')?.[1];
  const user = token ? await deps.verify(token) : null;
  if (!user) throw new HttpError(401, 'Sign in first');
  return user;
}

/** Super admins, and this scholar's admins and editors. Decided by the database only. */
export async function isStaff(deps: Deps, userId: string): Promise<boolean> {
  const rows = await deps.db.query(
    `select 1 from public.platform_admins where user_id = $1
     union all
     select 1 from public.tenant_memberships
      where user_id = $1 and tenant_id = $2 and status = 'active' and role in ('scholar_admin', 'content_editor')`,
    [userId, deps.tenantId],
  );
  return rows.length > 0;
}

export async function requireStaff(deps: Deps, req: Request): Promise<User> {
  const user = await requireUser(deps, req);
  if (!(await isStaff(deps, user.id))) throw new HttpError(403, 'Administrators only');
  return user;
}

export async function body(req: Request): Promise<Row> {
  const data = await req.json().catch(() => null);
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new HttpError(400, 'Invalid JSON body');
  return data as Row;
}
