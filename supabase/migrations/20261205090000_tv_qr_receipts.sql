-- NeuroChiro TV QR receipts: one short code per office and slide, a log of scans, and a record of monthly impact reports.
--
-- tv_qr_codes:  neurochiro.co/q/<code> belongs to one office (a tv_subscriptions row) and one slide key.
--               subscription_id is null for a network code, used on shared slides that do not belong to one office.
-- tv_qr_scans:  one row per scan, with no patient detail. visitor_hash is an anonymous per-day key, never an address.
-- tv_impact_reports: one row per office per month, so a report is built and sent once.
-- Patient notes sent from a scan page go through the existing contact_requests pipeline, tagged
-- utm_source = 'neurochiro_tv', utm_campaign = slide key, utm_content = office code. Nothing new is stored for them.
--
-- Server only. No browser access. NOT applied to production yet: apply on merge, after tv_slide_requests.

begin;

create table if not exists public.tv_qr_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[2-9a-hj-km-np-z]{7}$'),
  subscription_id uuid references public.tv_subscriptions(id) on delete cascade,
  doctor_id uuid references public.doctors(id) on delete set null,
  office_code text not null check (office_code ~ '^[a-z0-9-]{3,40}$'),
  slide_key text not null check (slide_key ~ '^[a-z0-9][a-z0-9-]{0,40}$'),
  target_kind text not null default 'profile' check (target_kind in ('profile', 'path')),
  target_path text check (target_path is null or (target_path like '/%' and target_path not like '//%')),
  capture boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- One code per office and slide. A network code (no office) is unique per slide.
create unique index if not exists tv_qr_codes_office_slide
  on public.tv_qr_codes (coalesce(subscription_id, '00000000-0000-0000-0000-000000000000'::uuid), slide_key);
create index if not exists tv_qr_codes_subscription on public.tv_qr_codes (subscription_id);

create table if not exists public.tv_qr_scans (
  id bigint generated always as identity primary key,
  code_id uuid not null references public.tv_qr_codes(id) on delete cascade,
  subscription_id uuid references public.tv_subscriptions(id) on delete cascade,
  slide_key text not null,
  scanned_at timestamptz not null default now(),
  visitor_hash text,
  device text not null default 'other' check (device in ('ios', 'android', 'other')),
  is_bot boolean not null default false
);

create index if not exists tv_qr_scans_office_time on public.tv_qr_scans (subscription_id, scanned_at desc);
create index if not exists tv_qr_scans_code_time on public.tv_qr_scans (code_id, scanned_at desc);

create table if not exists public.tv_impact_reports (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.tv_subscriptions(id) on delete cascade,
  month text not null check (month ~ '^[0-9]{4}-[0-9]{2}$'),
  scans integer not null default 0,
  visitors integer not null default 0,
  leads integer not null default 0,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  unique (subscription_id, month)
);

alter table public.tv_qr_codes enable row level security;
alter table public.tv_qr_scans enable row level security;
alter table public.tv_impact_reports enable row level security;
revoke all on public.tv_qr_codes from anon, authenticated;
revoke all on public.tv_qr_scans from anon, authenticated;
revoke all on public.tv_impact_reports from anon, authenticated;

commit;
