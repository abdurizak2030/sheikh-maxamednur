-- Photo gallery: albums of images stored in R2. Additive; safe to run twice.
create table if not exists public.albums (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete restrict,
  title text not null check (length(title) between 1 and 300),
  description text check (length(description) <= 2000),
  -- When empty, the first photo is the cover.
  cover_key text,
  sort_order integer not null default 0,
  status text not null default 'published' check (status in ('draft', 'published', 'archived')),
  published_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists albums_tenant_idx on public.albums (tenant_id, sort_order);

create table if not exists public.album_photos (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete restrict,
  album_id uuid not null references public.albums(id) on delete cascade,
  media_key text not null,
  caption text check (length(caption) <= 300),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists album_photos_album_idx on public.album_photos (album_id, sort_order);

-- The API connects as the owner and checks access itself. Other roles get no direct access.
alter table public.albums enable row level security;
alter table public.album_photos enable row level security;
