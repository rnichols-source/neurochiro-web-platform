-- Practice member (patient) import: office agreement, upload batches, pending invite records.
-- FILE ONLY. Not applied to production. Apply only after:
--   1. a licensed attorney approves the agreement text,
--   2. the Supabase BAA is signed and the HIPAA add-on + High Compliance settings are on,
--   3. Raymond says "merge".
-- Pending records are NOT auth users. A patient account exists only after the patient claims it.
-- The raw CSV is never stored. Only validated rows from the allowed columns are inserted.

begin;

-- 1. Signed agreements. One row per acceptance. A new agreement version needs a new row.
create table if not exists public.practice_data_agreements (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid not null references public.doctors(id) on delete cascade,
  signed_by uuid references public.profiles(id) on delete set null,
  agreement_version text not null,
  agreement_sha256 text not null,
  practice_legal_name text not null,
  signer_name text not null,
  signer_title text not null,
  signer_email text not null,
  covered_entity text not null,
  confirmations jsonb not null default '{}'::jsonb,
  ip_address text,
  user_agent text,
  accepted_at timestamptz not null default now(),
  pdf_path text,
  pdf_emailed_at timestamptz,
  revoked_at timestamptz,
  revoked_by uuid references public.profiles(id) on delete set null,
  constraint practice_data_agreements_covered_check check (covered_entity in ('yes', 'no', 'unsure')),
  constraint practice_data_agreements_sha_check check (agreement_sha256 ~ '^[0-9a-f]{64}$'),
  constraint practice_data_agreements_ua_len check (user_agent is null or char_length(user_agent) <= 500)
);

create index if not exists practice_data_agreements_doctor_idx
  on public.practice_data_agreements (doctor_id, accepted_at desc);

-- 2. One row per upload. Stores the five-box checklist and counts. No patient data here.
create table if not exists public.patient_import_batches (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid not null references public.doctors(id) on delete cascade,
  agreement_id uuid not null references public.practice_data_agreements(id) on delete restrict,
  uploaded_by uuid references public.profiles(id) on delete set null,
  checklist jsonb not null,
  checklist_version text not null,
  file_sha256 text,
  row_count integer not null,
  added_count integer not null default 0,
  skipped_count integer not null default 0,
  duplicate_count integer not null default 0,
  ip_address text,
  user_agent text,
  created_at timestamptz not null default now(),
  constraint patient_import_batches_rows_check check (row_count between 0 and 500),
  constraint patient_import_batches_sha_check check (file_sha256 is null or file_sha256 ~ '^[0-9a-f]{64}$')
);

create index if not exists patient_import_batches_doctor_idx
  on public.patient_import_batches (doctor_id, created_at desc);

-- 3. Pending invite records. Only the allowed columns. Contact fields are wiped on opt-out, decline, or removal.
create table if not exists public.patient_import_records (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid not null references public.doctors(id) on delete cascade,
  batch_id uuid references public.patient_import_batches(id) on delete set null,
  first_name text,
  last_name text,
  email text,
  mobile_phone text,
  zip_code text,
  sms_consent boolean not null default false,
  sms_consent_date date,
  status text not null default 'pending',
  invites_sent integer not null default 0,
  texts_sent integer not null default 0,
  first_invited_at timestamptz,
  last_invited_at timestamptz,
  patient_consent jsonb,
  claimed_profile_id uuid references public.profiles(id) on delete set null,
  claimed_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint patient_import_records_status_check check (status in ('pending', 'invited', 'activated', 'opted_out', 'declined', 'removed')),
  constraint patient_import_records_open_has_email check (status not in ('pending', 'invited') or email is not null),
  constraint patient_import_records_closed_wiped check (
    status not in ('opted_out', 'declined', 'removed')
    or (email is null and mobile_phone is null and first_name is null and last_name is null and zip_code is null)
  ),
  constraint patient_import_records_sms_check check (not sms_consent or (sms_consent_date is not null and mobile_phone is not null)),
  constraint patient_import_records_name_len check (
    (first_name is null or char_length(first_name) <= 60) and (last_name is null or char_length(last_name) <= 60)
  ),
  constraint patient_import_records_email_len check (email is null or char_length(email) <= 200),
  constraint patient_import_records_invites_check check (invites_sent between 0 and 3)
);

create unique index if not exists patient_import_records_doctor_email_uidx
  on public.patient_import_records (doctor_id, lower(email))
  where email is not null;

create index if not exists patient_import_records_due_idx
  on public.patient_import_records (status, first_invited_at)
  where status in ('pending', 'invited');

create index if not exists patient_import_records_doctor_idx
  on public.patient_import_records (doctor_id, created_at desc);

-- 4. One-way keys of people who opted out or declined, so they are never invited again.
create table if not exists public.patient_import_suppressions (
  key_sha256 text primary key,
  kind text not null,
  reason text not null,
  created_at timestamptz not null default now(),
  constraint patient_import_suppressions_kind_check check (kind in ('email', 'phone')),
  constraint patient_import_suppressions_reason_check check (reason in ('opted_out', 'declined', 'deletion_request', 'office_removed'))
);

-- 5. Audit log. No names, emails, or phones in detail.
create table if not exists public.patient_import_events (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid references public.doctors(id) on delete set null,
  actor_id uuid references public.profiles(id) on delete set null,
  record_id uuid,
  batch_id uuid,
  event text not null,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists patient_import_events_doctor_idx
  on public.patient_import_events (doctor_id, created_at desc);

-- RLS: the owning doctor can read their own office's rows. All writes go through the server (service role).
-- TODO(GB-51): when practice roles ship, widen the select policies to staff who hold the patient_import permission.
alter table public.practice_data_agreements enable row level security;
alter table public.patient_import_batches enable row level security;
alter table public.patient_import_records enable row level security;
alter table public.patient_import_suppressions enable row level security;
alter table public.patient_import_events enable row level security;

drop policy if exists practice_data_agreements_owner_select on public.practice_data_agreements;
create policy practice_data_agreements_owner_select
  on public.practice_data_agreements for select to authenticated
  using (doctor_id in (select d.id from public.doctors d where d.user_id = (select auth.uid())));

drop policy if exists patient_import_batches_owner_select on public.patient_import_batches;
create policy patient_import_batches_owner_select
  on public.patient_import_batches for select to authenticated
  using (doctor_id in (select d.id from public.doctors d where d.user_id = (select auth.uid())));

drop policy if exists patient_import_records_owner_select on public.patient_import_records;
create policy patient_import_records_owner_select
  on public.patient_import_records for select to authenticated
  using (doctor_id in (select d.id from public.doctors d where d.user_id = (select auth.uid())));

-- Suppressions and events: no client access at all.
revoke all on table public.practice_data_agreements from public, anon;
revoke all on table public.patient_import_batches from public, anon;
revoke all on table public.patient_import_records from public, anon;
revoke all on table public.patient_import_suppressions from public, anon, authenticated;
revoke all on table public.patient_import_events from public, anon, authenticated;
grant select on table public.practice_data_agreements to authenticated;
grant select on table public.patient_import_batches to authenticated;
grant select on table public.patient_import_records to authenticated;

-- Private bucket for signed agreement PDFs. Served only through the app after an owner check.
insert into storage.buckets (id, name, public)
values ('practice-agreements', 'practice-agreements', false)
on conflict (id) do update set public = false;

commit;
