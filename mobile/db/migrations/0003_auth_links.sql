-- Neon Auth replaces Supabase Auth. Neon Auth users live in neon_auth."user" with their own ids,
-- while every app table points at private.auth_users. This table links the two, so an existing
-- account (favorites, history, admin role) follows its owner to the new sign-in. Nothing is moved.
create table if not exists private.auth_links (
  neon_id uuid primary key,
  user_id uuid not null references private.auth_users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists auth_links_user_idx on private.auth_links (user_id);
