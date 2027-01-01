-- Lead follow-through: reminder texts, digest log, pipeline backfill, faster first reminder.
-- Additive. Safe to run more than once. Does not send email or SMS.
-- Apply on NeuroChiro project gddapefwrmucimpdhjrz before the new cron behavior is expected.

begin;

-- Allow reminder, voicemail, not-yet, and patient check-in texts.
alter table public.sms_log drop constraint if exists sms_log_kind_check;
alter table public.sms_log
  add constraint sms_log_kind_check check (kind in (
    'patient_request_confirm',
    'doctor_new_lead',
    'doctor_lead_reminder',
    'doctor_voicemail_nudge',
    'doctor_patient_not_yet',
    'patient_checkin'
  ));

create table if not exists public.lead_digest_log (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  sent boolean not null default false,
  recipient text,
  open_count integer not null default 0,
  attention_count integer not null default 0,
  failed_count integer not null default 0,
  provider_message_id text,
  error text,
  created_at timestamptz not null default now(),
  constraint lead_digest_log_kind_check check (kind in ('daily', 'weekly'))
);

create index if not exists lead_digest_log_created_idx
  on public.lead_digest_log (created_at desc);

alter table public.lead_digest_log enable row level security;
revoke all on table public.lead_digest_log from public, anon, authenticated;

-- Faster first reminder, earlier patient check-in, daily follow-up after 48h.
update public.platform_settings
set value = coalesce(value, '{}'::jsonb) || '{
  "reminder_1_hours": 1,
  "reminder_2_hours": 24,
  "admin_escalation_hours": 48,
  "patient_checkin_hours": 36,
  "daily_reminder_hours": 24,
  "reminder_cap_days": 14,
  "voicemail_nudge_days": 5
}'::jsonb,
    updated_at = now()
where key = 'lead_followup';

-- New pipeline rows pick up unreachable and not-a-fit.
create or replace function public.nc_contact_request_legacy_stage(p_contact_outcome text, p_outcome_detail text)
returns text
language sql
immutable
set search_path = public
as $$
  select case
    when p_outcome_detail = 'booked' then 'scheduled'
    when p_outcome_detail = 'not_a_fit' or p_contact_outcome = 'not_a_fit' then 'not_a_fit'
    when p_outcome_detail = 'unreachable' or p_contact_outcome = 'doctor_unreachable' then 'no_answer'
    when p_contact_outcome = 'patient_contacted_confirmed' then 'contacted'
    else 'requested'
  end;
$$;

-- Advance pipeline rows that are still behind the doctor's reported outcome.
-- Never moves started_care, scheduled, or a closed stage backward.
with desired as (
  select
    p.id,
    p.doctor_id,
    p.stage as current_stage,
    case
      when c.outcome_detail = 'booked' then 'scheduled'
      when c.outcome_detail = 'not_a_fit' or c.contact_outcome = 'not_a_fit' then 'not_a_fit'
      when c.outcome_detail = 'unreachable' or c.contact_outcome = 'doctor_unreachable' then 'no_answer'
      when c.outcome_detail = 'called' or c.contact_outcome = 'patient_contacted_confirmed' then 'contacted'
      else null
    end as next_stage
  from public.doctor_request_pipeline p
  join public.contact_requests c on c.id = p.source_id
  where p.source = 'contact_request'
),
movable as (
  select *
  from desired
  where next_stage is not null
    and current_stage not in ('started_care', 'not_a_fit', 'no_answer', 'went_elsewhere', 'closed')
    and (
      (next_stage = 'contacted' and current_stage = 'requested')
      or (next_stage = 'scheduled' and current_stage in ('requested', 'contacted'))
      or (next_stage in ('not_a_fit', 'no_answer') and current_stage in ('requested', 'contacted', 'scheduled'))
    )
)
update public.doctor_request_pipeline p
set stage = m.next_stage,
    updated_at = now()
from movable m
where p.id = m.id;

insert into public.doctor_request_stage_events (pipeline_id, doctor_id, stage, happened_at)
select p.id, p.doctor_id, p.stage, now()
from public.doctor_request_pipeline p
join public.contact_requests c on c.id = p.source_id
where p.source = 'contact_request'
  and p.stage in ('contacted', 'scheduled', 'not_a_fit', 'no_answer')
  and (
    c.outcome_detail in ('called', 'booked', 'unreachable', 'not_a_fit')
    or c.contact_outcome in ('patient_contacted_confirmed', 'doctor_unreachable', 'not_a_fit')
  )
  and not exists (
    select 1
    from public.doctor_request_stage_events e
    where e.pipeline_id = p.id
      and e.stage = p.stage
  );

commit;
