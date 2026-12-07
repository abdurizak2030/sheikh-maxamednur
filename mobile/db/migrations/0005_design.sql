-- Features of the original website: subject colours, saving a subject or book,
-- books marked as finished, and videos inside photo albums. Additive; safe to run twice.

-- The colour pair a subject's tile wears.
alter table public.categories add column if not exists theme text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'categories_theme_check') then
    alter table public.categories add constraint categories_theme_check
      check (theme is null or theme in ('violet', 'pink', 'blue', 'teal', 'amber', 'rose'));
  end if;
end $$;

-- Saving a subject (fanni) or a book (kitaab), next to lessons and videos.
do $$ begin
  if to_regclass('public.favorites') is not null then
    alter table public.favorites drop constraint if exists favorites_content_type_check;
    alter table public.favorites add constraint favorites_content_type_check
      check (content_type in ('audio', 'video', 'article', 'poem', 'cashir', 'fanni', 'kitaab'));
  end if;
end $$;

-- Books a person has finished.
create table if not exists public.kitaab_completions (
  user_id uuid not null,
  tenant_id uuid not null references public.tenants(id) on delete restrict,
  kitaab_id uuid not null references public.kitaabs(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, kitaab_id)
);
alter table public.kitaab_completions enable row level security;

-- An album item is a photo or a short video.
alter table public.album_photos add column if not exists kind text not null default 'images';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'album_photos_kind_check') then
    alter table public.album_photos add constraint album_photos_kind_check check (kind in ('images', 'videos'));
  end if;
end $$;
