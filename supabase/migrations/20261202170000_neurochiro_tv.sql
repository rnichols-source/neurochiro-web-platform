-- NeuroChiro TV: waiting-room TV slideshow subscriptions, their intake details, and logo storage.
--
-- tv_subscriptions: one row per Stripe Checkout for NeuroChiro TV. Created by the Stripe webhook
--   (checkout.session.completed) or by the /tv/welcome page, whichever comes first (upsert on the
--   checkout session id). The intake form at /tv/intake/<token> fills in practice details.
--   Admin (/admin/tv) toggles shipped and Yodeck-paired.
-- tv-logos: private bucket for custom-tier logos. The app uploads and reads with the service role.
--
-- Server only. No browser access. Apply on merge, not before.

begin;

create table if not exists public.tv_subscriptions (
  id uuid primary key default gen_random_uuid(),
  intake_token text not null unique check (length(intake_token) >= 32),

  stripe_checkout_session_id text not null unique,
  stripe_customer_id text,
  stripe_subscription_id text unique,

  user_id uuid references auth.users(id) on delete set null,
  doctor_id uuid references public.doctors(id) on delete set null,
  email text not null,
  contact_name text,

  is_member boolean not null default false,
  tier text not null check (tier in ('branded', 'custom')),
  billing text not null check (billing in ('monthly', 'annual')),
  screens integer not null default 1 check (screens between 1 and 50),
  status text not null default 'pending'
    check (status in ('pending', 'active', 'past_due', 'canceled', 'incomplete')),
  amount_total_cents integer,
  currency text not null default 'usd',

  shipping_name text,
  shipping_address jsonb,

  practice_name text,
  contact_phone text,
  website text,
  brand_colors text,
  services text,
  offer text,
  logo_path text,
  notes text,
  intake_completed_at timestamptz,

  shipped boolean not null default false,
  shipped_at timestamptz,
  tracking_number text,
  yodeck_paired boolean not null default false,
  yodeck_paired_at timestamptz,

  paid_at timestamptz,
  canceled_at timestamptz,
  confirmation_emailed_at timestamptz,
  intake_emailed_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists tv_subscriptions_doctor on public.tv_subscriptions (doctor_id);
create index if not exists tv_subscriptions_email on public.tv_subscriptions (lower(email));
create index if not exists tv_subscriptions_created on public.tv_subscriptions (created_at desc);

alter table public.tv_subscriptions enable row level security;
revoke all on public.tv_subscriptions from anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tv-logos', 'tv-logos', false, 3145728, array['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'])
on conflict (id) do nothing;

commit;
