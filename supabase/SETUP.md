# Supabase setup (about 10 minutes)

The portal uses Supabase for member sign-in, saved data and evidence files.
Supabase's free tier is enough to start.

## 1. Create the project
1. Go to https://supabase.com and sign up (GitHub sign-in is easiest).
2. Click **New project**.
   - Name: `sred-portal`
   - Database password: let Supabase generate one and keep it in your password manager.
   - Region: **Canada (Central)**, so client records stay in Canada.
3. Wait about two minutes for the project to start.

## 2. Create the database
In the project, open **SQL Editor** > **New query**. Run each file below in this order: open it,
paste all of it, click **Run**, and wait for "Success. No rows returned" before the next one.
The order matters, because later files build on earlier ones. Every file is safe to run again.

1. `supabase/schema.sql`: companies, people, projects, records, hours and the security rules
2. `supabase/billing.sql`: each company’s plan and 14-day trial
3. `supabase/deadlines.sql`: year end and the claim-strength checklist
4. `supabase/company.sql`: company profile and plan limits
5. `supabase/terms.sql`: terms of use; records stay locked until a company accepts
6. `supabase/records.sql`: written records and the email inbox
7. `supabase/claim_package.sql`: claim package, equipment register and pre-claim drafts
8. `supabase/project_photos.sql`: a photo for each project
9. `supabase/funding_guides.sql`: the table for the member-only funding guides

Then run KV’s private `funding_guides_seed.sql`. It holds the paid guide content, is kept outside
this public repository, and must never be added to it.

If you ran an older copy of these files, run all nine again in the same order.

## 3. Turn on email sign-in
1. **Authentication** > **Sign In / Providers** > **Email**: make sure it is enabled.
2. **Authentication** > **URL Configuration**:
   - Site URL: `https://krunalvaghela-tech.github.io/SR-ED-Portal-/`
   - Redirect URLs: add `https://krunalvaghela-tech.github.io/SR-ED-Portal-/**` and `http://localhost:8765/**`

## 4. Send Claude the two public values
**Project Settings** > **API** (or **Data API**):
- **Project URL**, like `https://abcdefgh.supabase.co`
- **Publishable key** (older projects call it the **anon public** key)

Both are designed to be public and are safe to paste in chat. Security comes from
the row-level rules in `schema.sql`, not from hiding these.

**Never share the `service_role` / secret key.** It bypasses every rule.

## 5. Make yourself KV admin
Sign in to the portal once, then run this in the SQL Editor with your email:

```sql
update public.profiles set is_kv_admin = true where email = 'you@example.com';
```

## Who can do what

| Role | Sees | Can change |
|---|---|---|
| KV admin | Every company | Everything, creates companies |
| Company admin | Own company | Everything in own company, invites members |
| Staff | Own company | Files records, logs hours, edits projects |
| Advisor | Assigned companies | Nothing (read-only), sees the change history |

Evidence is locked once filed: the database sets its timestamp and refuses edits
or deletes. Every change to company data is written to an append-only log, shown on the
**Change history** page to company admins, advisors and KV admins.

When a trial or plan ends, members can still sign in, read and download everything, but the
database refuses anything new until a plan is chosen. A late payment does not lock anyone out.

## Memberships
To charge companies for the portal, follow `STRIPE.md` after finishing this file.
