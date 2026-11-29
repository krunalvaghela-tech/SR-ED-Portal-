-- SR&ED Portal: written records and the email inbox
-- Run in the Supabase SQL Editor AFTER schema.sql. Safe to run again.

-- Records written in the portal (meeting minutes, experiment logs, technical decisions)
-- keep their text here. Like the rest of a record, it is locked once filed.
alter table public.evidence add column if not exists notes text;

-- Email-in: each company gets one address to CC on technical emails and meeting minutes.
-- An inbound mail service (for example a Supabase Edge Function behind Postmark, Mailgun or
-- SendGrid inbound) writes each email here with the service role. Company members can read
-- their company's emails and mark them filed or not SR&ED; nobody can insert or delete them
-- from the browser.
create table if not exists public.inbound_emails (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  from_name text,
  from_email text not null,
  to_line text,
  cc_line text,
  subject text,
  body_text text,
  attachments jsonb not null default '[]'::jsonb,   -- [{ "name": "...", "path": "<org_id>/inbox/..." }]
  received_at timestamptz not null default now(),
  status text not null default 'new' check (status in ('new', 'filed', 'dismissed')),
  evidence_id uuid references public.evidence(id),
  updated_at timestamptz not null default now()
);

create index if not exists inbound_emails_org on public.inbound_emails (org_id, received_at desc);

alter table public.inbound_emails enable row level security;

drop policy if exists inbound_read on public.inbound_emails;
create policy inbound_read on public.inbound_emails for select using (public.can_read(org_id));

drop policy if exists inbound_update on public.inbound_emails;
create policy inbound_update on public.inbound_emails for update
  using (public.can_write(org_id)) with check (public.can_write(org_id));

-- Only the status and the link to the filed record may change; the email itself stays as received.
create or replace function public.lock_inbound_email() returns trigger
language plpgsql as $$
begin
  if new.org_id <> old.org_id or new.from_email is distinct from old.from_email or new.subject is distinct from old.subject
     or new.body_text is distinct from old.body_text or new.attachments is distinct from old.attachments or new.received_at <> old.received_at then
    raise exception 'Received emails cannot be changed.' using errcode = 'P0001';
  end if;
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists inbound_emails_lock on public.inbound_emails;
create trigger inbound_emails_lock before update on public.inbound_emails
  for each row execute function public.lock_inbound_email();
