-- SR&ED Portal: claim package, equipment register and pre-claim approval drafts
-- Run this in the Supabase SQL Editor AFTER schema.sql, deadlines.sql and terms.sql. Safe to run again.

-- One row per company and tax year (by its year end). The portal keeps the T661 worksheet answers,
-- costs by project, equipment and pre-claim drafts together in "data".
create table if not exists public.claim_package (
  org_id uuid not null references public.organizations(id) on delete cascade,
  year_end date not null,
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 1000000),
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  primary key (org_id, year_end)
);

alter table public.claim_package enable row level security;

drop policy if exists package_read on public.claim_package;
create policy package_read on public.claim_package for select using (public.can_read(org_id));
drop policy if exists package_insert on public.claim_package;
create policy package_insert on public.claim_package for insert with check (public.can_write(org_id));
drop policy if exists package_update on public.claim_package;
create policy package_update on public.claim_package for update using (public.can_write(org_id)) with check (public.can_write(org_id));

drop trigger if exists claim_package_touch on public.claim_package;
create trigger claim_package_touch before update on public.claim_package
  for each row execute function public.touch_updated_at();

-- Same rules as other company data: the terms must be accepted first, and every change is audited.
drop trigger if exists claim_package_require_terms on public.claim_package;
create trigger claim_package_require_terms before insert on public.claim_package
  for each row execute function public.require_terms();
drop trigger if exists claim_package_audit on public.claim_package;
create trigger claim_package_audit after insert or update or delete on public.claim_package
  for each row execute function public.write_audit();
