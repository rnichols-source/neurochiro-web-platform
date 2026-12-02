-- Signed NeuroChiro membership agreements.
--
-- Every new member fills in and signs the membership agreement before paying.
-- One row per signature. The row keeps the exact agreement version and a
-- SHA-256 hash of the words they agreed to, who signed, when, from where, and
-- the Stripe ids once the payment goes through.
--
-- Monthly members carry a 6-month commitment. commitment_ends_at is filled in
-- when the first payment is charged (Start Date plus 6 months), and the billing
-- page uses it to hold self-cancel until the commitment is over.
--
-- Files only. Do not run from the app. Not applied to production.

begin;

create table if not exists public.membership_agreements (
  id uuid primary key default gen_random_uuid(),
  agreement_version text not null,
  agreement_hash text not null,
  source text not null default 'application'
    check (source in ('application', 'agreement_page', 'upgrade')),

  user_id uuid references auth.users(id) on delete set null,
  doctor_id uuid references public.doctors(id) on delete set null,
  application_id uuid,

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

  stripe_customer_id text,
  stripe_checkout_session_id text,
  stripe_subscription_id text,
  commitment_starts_at timestamptz,
  commitment_ends_at timestamptz,

  copy_emailed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists membership_agreements_doctor on public.membership_agreements (doctor_id, signed_at desc);
create index if not exists membership_agreements_user on public.membership_agreements (user_id, signed_at desc);
create index if not exists membership_agreements_application on public.membership_agreements (application_id, signed_at desc);
create index if not exists membership_agreements_email on public.membership_agreements (lower(email));
create index if not exists membership_agreements_subscription on public.membership_agreements (stripe_subscription_id)
  where stripe_subscription_id is not null;
create index if not exists membership_agreements_customer on public.membership_agreements (stripe_customer_id)
  where stripe_customer_id is not null;

-- Server only. The app writes and reads with the service role. No browser access.
alter table public.membership_agreements enable row level security;
revoke all on public.membership_agreements from anon, authenticated;

commit;
