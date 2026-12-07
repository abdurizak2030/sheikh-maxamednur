/** Mirrors the Neon Auth account into the app tables and joins this scholar. */
import { HttpError, type Deps, type User } from './core.ts';

/** Returns true the first time, when the account is new to this app. */
export async function join(deps: Deps, user: User): Promise<boolean> {
  await deps.db.query(
    `insert into private.auth_users (id, email, raw_user_meta_data) values ($1, $2, $3) on conflict (id) do nothing`,
    [user.id, user.email, JSON.stringify({ full_name: user.name })],
  );
  const created = await deps.db.query(
    'insert into public.profiles (id, full_name) values ($1, $2) on conflict (id) do nothing returning id',
    [user.id, user.name?.slice(0, 200) ?? null],
  );
  await deps.db.query(
    `insert into public.tenant_memberships (user_id, tenant_id) values ($1, $2) on conflict do nothing`,
    [user.id, deps.tenantId],
  );
  return created.length > 0;
}

/** Joins if needed, and refuses accounts an administrator has suspended. */
export async function requireMember(deps: Deps, user: User) {
  await join(deps, user);
  const rows = await deps.db.query(
    `select 1 from public.tenant_memberships where user_id = $1 and tenant_id = $2 and status = 'suspended'`,
    [user.id, deps.tenantId],
  );
  if (rows.length) throw new HttpError(403, 'This account is suspended');
}
