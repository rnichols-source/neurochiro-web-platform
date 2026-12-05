-- Onboarding video progress and the one-time interview links email.
--
-- A member watches the eight onboarding videos in the doctor portal. Each part
-- is recorded when playback reaches the end. When every required part is
-- recorded, the app sends one email and one text with the Spotlight and Weekly
-- Adjustment IG Live booking links. onboarding_interview_email is the once-only
-- guard for both channels. Email and text are stamped separately so a failure
-- on one does not block the other.
--
-- Files only. Do not run from the app. Not applied to production.
-- Both tables are written by the server with the service role. RLS is on with
-- no policies, so the browser and anon keys cannot read or write them.

begin;

create table if not exists public.onboarding_video_progress (
  doctor_id uuid not null references public.doctors(id) on delete cascade,
  part smallint not null check (part between 1 and 8),
  completed_at timestamptz not null default now(),
  primary key (doctor_id, part)
);

create table if not exists public.onboarding_interview_email (
  doctor_id uuid primary key references public.doctors(id) on delete cascade,
  -- Set when a request takes the send. Cleared when a send fails so it can be retried.
  claimed_at timestamptz,
  -- Set once the email went out. A row with sent_at is never sent again.
  sent_at timestamptz,
  -- Set instead of sent_at when no email was needed, for example both interviews already booked.
  skipped_reason text,
  last_error text,
  -- Text is independent of the email. sms_sent_at or sms_skipped_reason means it will not be sent again.
  sms_claimed_at timestamptz,
  sms_sent_at timestamptz,
  sms_skipped_reason text,
  sms_last_error text,
  created_at timestamptz not null default now()
);

alter table public.onboarding_video_progress enable row level security;
alter table public.onboarding_interview_email enable row level security;

revoke all on public.onboarding_video_progress from anon, authenticated;
revoke all on public.onboarding_interview_email from anon, authenticated;

commit;
