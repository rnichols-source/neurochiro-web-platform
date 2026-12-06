-- NeuroChiro TV pre-launch waitlist. Additive. Do not apply until merge.
-- The app falls back to emailing drray@neurochirodirectory.com if this table is missing, so signups are not lost.
begin;
create table if not exists public.tv_waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  name text,
  practice text,
  tier_interest text check (tier_interest is null or tier_interest in ('branded', 'custom')),
  is_member boolean not null default false,
  created_at timestamptz not null default now(),
  notified_at timestamptz
);
create unique index if not exists tv_waitlist_email_unique on public.tv_waitlist (lower(email));
alter table public.tv_waitlist enable row level security;
commit;
