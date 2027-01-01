-- Mark Sue's Nov 29 request to Dr. Kelsey Clevenger as not a fit, and add
-- doctor-reported NeuroChiro patients. Idempotent. Does not send email or SMS.
-- Apply on NeuroChiro project gddapefwrmucimpdhjrz.

begin;

-- Sue, request 96872f30-8a67-49d7-82ce-b669ee9d0240, doctor kelsey-clevenger-mwhxjj4a.
update public.contact_requests
set
  status = 'acknowledged',
  contact_outcome = 'not_a_fit',
  outcome_detail = 'not_a_fit',
  acknowledged_at = coalesce(acknowledged_at, now()),
  acknowledged_via = coalesce(acknowledged_via, 'admin'),
  admin_note = case
    when coalesce(admin_note, '') like '%Medicare - office does not accept%' then admin_note
    when coalesce(admin_note, '') = '' then 'Medicare - office does not accept'
    else admin_note || E'\nMedicare - office does not accept'
  end,
  will_call_deadline = null
where id = '96872f30-8a67-49d7-82ce-b669ee9d0240'
  and doctor_id = 'c7a60c6f-b8f1-4c1d-872d-cb68df7ac4aa'
  and name = 'Sue';

update public.doctor_request_pipeline
set stage = 'not_a_fit',
    updated_at = now()
where id = 'eaa0f8e6-1949-4655-ba69-e0c5d94d5bb7'
  and source = 'contact_request'
  and source_id = '96872f30-8a67-49d7-82ce-b669ee9d0240'
  and doctor_id = 'c7a60c6f-b8f1-4c1d-872d-cb68df7ac4aa'
  and stage is distinct from 'not_a_fit';

insert into public.doctor_request_stage_events (pipeline_id, doctor_id, stage, happened_at)
select 'eaa0f8e6-1949-4655-ba69-e0c5d94d5bb7', 'c7a60c6f-b8f1-4c1d-872d-cb68df7ac4aa', 'not_a_fit', now()
where exists (
  select 1 from public.doctor_request_pipeline
  where id = 'eaa0f8e6-1949-4655-ba69-e0c5d94d5bb7'
    and stage = 'not_a_fit'
)
and not exists (
  select 1 from public.doctor_request_stage_events
  where pipeline_id = 'eaa0f8e6-1949-4655-ba69-e0c5d94d5bb7'
    and stage = 'not_a_fit'
);

create table if not exists public.doctor_reported_referrals (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid not null references public.doctors(id) on delete cascade,
  patient_label text,
  channel text not null,
  status text not null,
  reported_at timestamptz not null default now(),
  reported_by text not null,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint doctor_reported_referrals_channel_check
    check (channel in ('instagram', 'website', 'phone', 'walk_in', 'other')),
  constraint doctor_reported_referrals_status_check
    check (status in ('inquired', 'scheduled', 'came_in', 'started_care', 'not_scheduled')),
  constraint doctor_reported_referrals_reported_by_check
    check (reported_by in ('doctor', 'admin'))
);

create index if not exists doctor_reported_referrals_doctor_idx
  on public.doctor_reported_referrals (doctor_id, reported_at desc);

alter table public.doctor_reported_referrals enable row level security;

revoke all on table public.doctor_reported_referrals from public, anon;
grant select, insert, update on table public.doctor_reported_referrals to authenticated;
grant all on table public.doctor_reported_referrals to service_role;

drop policy if exists doctor_reported_referrals_doctor_select on public.doctor_reported_referrals;
create policy doctor_reported_referrals_doctor_select
  on public.doctor_reported_referrals
  for select
  to authenticated
  using (
    doctor_id in (select d.id from public.doctors d where d.user_id = (select auth.uid()))
  );

drop policy if exists doctor_reported_referrals_doctor_insert on public.doctor_reported_referrals;
create policy doctor_reported_referrals_doctor_insert
  on public.doctor_reported_referrals
  for insert
  to authenticated
  with check (
    reported_by = 'doctor'
    and doctor_id in (select d.id from public.doctors d where d.user_id = (select auth.uid()))
  );

drop policy if exists doctor_reported_referrals_admin_all on public.doctor_reported_referrals;
create policy doctor_reported_referrals_admin_all
  on public.doctor_reported_referrals
  for all
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.role in ('founder', 'admin', 'super_admin', 'regional_admin')
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.role in ('founder', 'admin', 'super_admin', 'regional_admin')
    )
  );

-- Kelsey Clevenger, admin-reported Jan 1, 2027. No patient names.
insert into public.doctor_reported_referrals (id, doctor_id, patient_label, channel, status, reported_at, reported_by, note)
values
  (
    '7c2e1a90-4b11-4d6a-9f01-202701010001',
    'c7a60c6f-b8f1-4c1d-872d-cb68df7ac4aa',
    null,
    'instagram',
    'not_scheduled',
    '2027-01-01T18:00:00Z',
    'admin',
    'Family found the office on NeuroChiro and reached out on Instagram.'
  ),
  (
    '7c2e1a90-4b11-4d6a-9f01-202701010002',
    'c7a60c6f-b8f1-4c1d-872d-cb68df7ac4aa',
    null,
    'website',
    'scheduled',
    '2027-01-01T18:00:00Z',
    'admin',
    'Heard of the office through NeuroChiro and booked through the office website for January 2027.'
  )
on conflict (id) do nothing;

commit;
