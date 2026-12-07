-- SH MAXAMEDNUR app v2. Additive only: nothing is dropped or rewritten. Safe to run twice.

-- A lesson may attach its own PDF (cashirs.pdf_key already exists) or point at pages of the book PDF.
alter table public.kitaabs add column if not exists pdf_key text;
alter table public.cashirs add column if not exists pdf_page_start integer check (pdf_page_start >= 1);
alter table public.cashirs add column if not exists pdf_page_end integer check (pdf_page_end >= 1);

-- Reports, questions and issues sent to the administrator.
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete restrict,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('report', 'question', 'issue')),
  subject text not null check (length(subject) between 3 and 150),
  message text not null check (length(message) between 5 and 4000),
  status text not null default 'open' check (status in ('open', 'answered', 'closed')),
  reply text check (length(reply) <= 4000),
  replied_by uuid references public.profiles(id) on delete set null,
  replied_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists reports_tenant_idx on public.reports (tenant_id, created_at desc);
create index if not exists reports_user_idx on public.reports (user_id, created_at desc);

-- The API connects as the owner and checks access itself. These policies keep every
-- other role locked down: people see their own reports, staff see their tenant's.
alter table public.reports enable row level security;
drop policy if exists reports_select on public.reports;
create policy reports_select on public.reports for select to authenticated
  using (user_id = (select private.uid()) or private.is_staff(tenant_id));
