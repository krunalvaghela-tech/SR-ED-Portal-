-- SR&ED Portal: terms of use acceptance
-- Run in the Supabase SQL Editor AFTER schema.sql. Safe to run again.
--
-- One person from each company (a company admin or staff member) accepts the terms on the
-- company's behalf. The record keeps who, their title, the terms version and when. It can't be
-- edited or deleted. Until a company has accepted the current terms, nobody in it can add
-- records, projects or hours (KV admins excepted).

create table if not exists public.terms_acceptances (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.profiles(id),
  terms_version text not null,
  full_name text not null check (length(trim(full_name)) > 0),
  job_title text,
  authority_confirmed boolean not null default false check (authority_confirmed),
  user_agent text,
  accepted_at timestamptz not null default now(),
  unique (org_id, terms_version)
);

alter table public.terms_acceptances enable row level security;

drop policy if exists terms_read on public.terms_acceptances;
create policy terms_read on public.terms_acceptances for select using (public.can_read(org_id));

drop policy if exists terms_accept on public.terms_acceptances;
create policy terms_accept on public.terms_acceptances for insert with check (
  user_id = auth.uid() and public.org_role(org_id) in ('admin', 'staff'));
-- No update or delete policies: an acceptance is permanent.

drop trigger if exists terms_acceptances_audit on public.terms_acceptances;
create trigger terms_acceptances_audit after insert on public.terms_acceptances
  for each row execute function public.write_audit();

create or replace function public.terms_accepted(o uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.terms_acceptances where org_id = o);
$$;

create or replace function public.require_terms() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_kv_admin() or public.terms_accepted(new.org_id) then return new; end if;
  raise exception 'Someone from your company needs to accept the terms of use before records can be added.' using errcode = 'P0001';
end $$;

do $$ declare t text; begin
  foreach t in array array['evidence','projects','time_entries'] loop
    execute format('drop trigger if exists %1$s_require_terms on public.%1$s', t);
    execute format('create trigger %1$s_require_terms before insert on public.%1$s for each row execute function public.require_terms()', t);
  end loop;
end $$;
