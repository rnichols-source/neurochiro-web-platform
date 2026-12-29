-- Partner member flow. Additive only. Does not drop tables or rewrite existing rows.
-- Server code reads and writes with the service role. No client access.

alter table public.vendors add column if not exists partner_plan text;
alter table public.vendors add column if not exists partner_plan_status text;
alter table public.vendors add column if not exists tracking_slug text;

comment on column public.vendors.partner_plan is
  'NeuroChiro Partner billing cadence: monthly or annual. Null until Dr. Ray sets it.';
comment on column public.vendors.partner_plan_status is
  'Partner plan status shown in the partner portal: trial, active, paused, or ended.';
comment on column public.vendors.tracking_slug is
  'Optional tracking slug. When empty, the partner page slug is used at /go/partner/[slug].';

create table if not exists public.partner_events (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid references public.vendors(id) on delete set null,
  kind text not null,
  title text not null,
  description text,
  starts_at timestamptz,
  join_url text,
  replay_url text,
  asset_url text,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint partner_events_kind_known check (kind in ('weekly_adjustment', 'demo', 'lecture')),
  constraint partner_events_title_len check (char_length(title) between 1 and 180)
);

create index if not exists partner_events_starts_idx
  on public.partner_events (published, starts_at desc);
create index if not exists partner_events_vendor_idx
  on public.partner_events (vendor_id, starts_at desc);

alter table public.partner_events enable row level security;
revoke all on table public.partner_events from anon, authenticated;

comment on table public.partner_events is
  'Partner live demos, lectures, and Weekly Adjustment spots. Doctors see published rows in the portal. Join and replay links stay member-only.';

create table if not exists public.partner_deliverables (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  kind text not null,
  period_label text not null,
  scheduled_for date,
  status text not null default 'planned',
  notes text,
  event_id uuid references public.partner_events(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint partner_deliverables_kind_known check (kind in ('email_feature', 'social_post', 'weekly_adjustment', 'demo', 'report', 'lecture')),
  constraint partner_deliverables_status_known check (status in ('planned', 'done', 'skipped')),
  constraint partner_deliverables_period_len check (char_length(period_label) between 1 and 80)
);

create index if not exists partner_deliverables_vendor_idx
  on public.partner_deliverables (vendor_id, scheduled_for desc nulls last, created_at desc);

alter table public.partner_deliverables enable row level security;
revoke all on table public.partner_deliverables from anon, authenticated;

comment on table public.partner_deliverables is
  'Included NeuroChiro Partner deliverables: monthly email feature, social posts, quarterly Live spot, demo, and results report.';

create table if not exists public.monthly_doctor_emails (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  preview_text text,
  partner_vendor_id uuid references public.vendors(id) on delete set null,
  partner_headline text,
  partner_body text,
  community_news text,
  spotlight text,
  seminars_note text,
  status text not null default 'draft',
  scheduled_for timestamptz,
  send_enabled boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint monthly_doctor_emails_status_known check (status in ('draft', 'scheduled', 'held')),
  constraint monthly_doctor_emails_subject_len check (char_length(subject) between 1 and 180),
  constraint monthly_doctor_emails_send_off check (send_enabled = false)
);

create index if not exists monthly_doctor_emails_updated_idx
  on public.monthly_doctor_emails (updated_at desc);

alter table public.monthly_doctor_emails enable row level security;
revoke all on table public.monthly_doctor_emails from anon, authenticated;

comment on table public.monthly_doctor_emails is
  'Drafts of the monthly doctor email. send_enabled stays false. Nothing in this table sends mail to members.';
