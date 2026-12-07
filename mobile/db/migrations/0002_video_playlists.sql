-- Videos are organised as category -> playlist -> video. Additive; safe to run twice.
create table if not exists public.video_playlists (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete restrict,
  category_id uuid references public.categories(id) on delete set null,
  title text not null check (length(title) between 1 and 300),
  sort_order integer not null default 0,
  status text not null default 'published' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now()
);

create index if not exists video_playlists_tenant_idx on public.video_playlists (tenant_id, category_id);
alter table public.video_lessons add column if not exists playlist_id uuid references public.video_playlists(id) on delete set null;

-- The API connects as the owner. Other roles get no direct access.
alter table public.video_playlists enable row level security;
