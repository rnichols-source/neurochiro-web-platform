-- NeuroChiro membership agreements: personal signing links and signed records.
--
-- Payment is not gated on signing. A member pays through normal checkout (which links the
-- public agreement text and states the 6-month commitment), then signs from a personal,
-- tokenized link in their welcome email: /agreement/sign/<token>. No login needed.
--
-- membership_agreement_requests: one row per paid member. Holds the token, who it is for,
--   when the link was sent, and which signed record answers it. Admin lists these.
-- membership_agreements: one row per signature, with the full audit trail (agreement version,
--   SHA-256 of the agreement text and of the signed record, name, email, time, IP, browser,
--   e-sign consent, initials, typed or drawn signature).
--
-- The 6-month commitment on monthly plans is NOT stored here. It is written onto the Stripe
-- subscription (metadata commitment_ends_at) when the subscription starts, so it counts from
-- the subscription start date, never from the signing date.
--
-- Files only. Do not run from the app. Not applied to production.

begin;

create table if not exists public.membership_agreement_requests (
  id uuid primary key default gen_random_uuid(),
  token text not null unique check (length(token) >= 32),

  doctor_id uuid references public.doctors(id) on delete set null,
  user_id uuid references auth.users(id) on delete set null,
  email text not null,
  full_name text,
  practice_name text,
  phone text,

  plan text check (plan is null or plan in ('monthly', 'annual')),
  currency text not null default 'USD',
  price_label text,
  stripe_customer_id text,
  stripe_subscription_id text,
  paid_at timestamptz,
  commitment_ends_at timestamptz,

  sent_at timestamptz,
  last_sent_at timestamptz,
  send_count integer not null default 0,
  viewed_at timestamptz,

  agreement_id uuid,
  signed_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists membership_agreement_requests_doctor
  on public.membership_agreement_requests (doctor_id) where doctor_id is not null;
create index if not exists membership_agreement_requests_email
  on public.membership_agreement_requests (lower(email));
create index if not exists membership_agreement_requests_unsigned
  on public.membership_agreement_requests (sent_at) where signed_at is null;

create table if not exists public.membership_agreements (
  id uuid primary key default gen_random_uuid(),
  request_id uuid references public.membership_agreement_requests(id) on delete set null,
  agreement_version text not null,
  agreement_hash text not null,
  source text not null default 'signing_link'
    check (source in ('signing_link', 'admin')),

  user_id uuid references auth.users(id) on delete set null,
  doctor_id uuid references public.doctors(id) on delete set null,

  full_name text not null,
  credentials text,
  practice_name text not null,
  email text not null,
  phone text not null,
  address text not null,
  city text,
  state text,
  postal_code text,
  country text not null default 'US',
  website text,
  instagram text,
  license_number text,
  license_states text,

  plan text not null check (plan in ('monthly', 'annual')),
  currency text not null default 'USD',
  price_label text not null,
  commitment_months integer not null default 0 check (commitment_months in (0, 6)),

  signed_name text not null,
  signature_method text not null default 'typed' check (signature_method in ('typed', 'drawn')),
  signature_image text check (signature_image is null or length(signature_image) <= 300000),
  agreed boolean not null check (agreed),
  esign_consent boolean not null check (esign_consent),
  initial_renewal boolean not null default false,
  initial_likeness boolean not null default false,
  initial_liability boolean not null default false,
  signed_at timestamptz not null default now(),
  ip text,
  user_agent text,
  signed_payload_hash text,

  copy_emailed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One signature per link. A double click or a second tab cannot sign twice.
create unique index if not exists membership_agreements_request_once
  on public.membership_agreements (request_id) where request_id is not null;
create index if not exists membership_agreements_doctor on public.membership_agreements (doctor_id, signed_at desc);
create index if not exists membership_agreements_user on public.membership_agreements (user_id, signed_at desc);
create index if not exists membership_agreements_email on public.membership_agreements (lower(email));

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'membership_agreement_requests_agreement_fk') then
    alter table public.membership_agreement_requests
      add constraint membership_agreement_requests_agreement_fk
      foreign key (agreement_id) references public.membership_agreements(id) on delete set null;
  end if;
end $$;

-- Server only. The app reads and writes with the service role. No browser access.
alter table public.membership_agreement_requests enable row level security;
alter table public.membership_agreements enable row level security;
revoke all on public.membership_agreement_requests from anon, authenticated;
revoke all on public.membership_agreements from anon, authenticated;

commit;
