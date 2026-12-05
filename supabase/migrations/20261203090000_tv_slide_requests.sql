-- NeuroChiro TV: promo, spotlight and change requests from offices, plus a few fulfillment columns.
--
-- tv_slide_requests: one row per request sent from /tv/request/<intake token>. Admin (/admin/tv)
--   moves it through submitted -> approved -> live (or needs_changes / declined), and it expires
--   after end_date. Photos go to the existing private tv-logos bucket under <subscription id>/requests/.
-- tv_subscriptions gets: shipped_emailed_at (the "your player shipped" email sends once),
--   tracking_url (optional link sent in that email), yodeck_playlist (the office playlist name in
--   Yodeck), reminder_month (YYYY-MM of the last "changes due by the 20th" reminder).
--
-- Server only. No browser access. Apply on merge, not before.

begin;

alter table public.tv_subscriptions add column if not exists shipped_emailed_at timestamptz;
alter table public.tv_subscriptions add column if not exists tracking_url text;
alter table public.tv_subscriptions add column if not exists yodeck_playlist text;
alter table public.tv_subscriptions add column if not exists reminder_month text;

create table if not exists public.tv_slide_requests (
  id uuid primary key default gen_random_uuid(),
  tv_subscription_id uuid not null references public.tv_subscriptions(id) on delete cascade,
  kind text not null check (kind in ('promo', 'spotlight', 'change')),
  title text not null,
  when_text text,
  where_text text,
  details text,
  cta text,
  start_date date,
  end_date date,
  photo_path text,
  cycle_month text not null check (cycle_month ~ '^[0-9]{4}-[0-9]{2}$'),
  go_live_date date not null,
  included boolean not null default true,
  status text not null default 'submitted'
    check (status in ('submitted', 'approved', 'needs_changes', 'live', 'expired', 'declined')),
  admin_note text,
  emailed_at timestamptz,
  status_emailed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists tv_slide_requests_sub on public.tv_slide_requests (tv_subscription_id, created_at desc);
create index if not exists tv_slide_requests_open on public.tv_slide_requests (status, go_live_date);

alter table public.tv_slide_requests enable row level security;
revoke all on public.tv_slide_requests from anon, authenticated;

commit;
