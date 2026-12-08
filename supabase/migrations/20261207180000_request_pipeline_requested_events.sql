-- Log every patient request as 'requested' in the doctor request pipeline,
-- so the Today line "This month: X requests, Y booked" counts every request a doctor receives.
--
-- Before this, a 'requested' event was only written for visit requests and the
-- Nov 20 lead backfill. contact_requests (appointment and dm_outreach) never got one.
--
-- What this does:
--   1. Triggers on contact_requests, leads (assigned to a doctor) and community_visit_requests
--      make sure each request has a pipeline row and exactly one 'requested' event,
--      dated at the request's created_at. Hidden spam is skipped (same rule as isHiddenSpamLead).
--   2. A one-time backfill does the same for every existing request.
--
-- Safety:
--   * Never changes the stage on an existing doctor_request_pipeline row, so nothing moves on the People page.
--   * New pipeline rows for older contact requests take the stage the People page already shows
--     from contact_outcome / outcome_detail.
--   * A request saved twice (same doctor and created_at in leads and contact_requests) counts once.
--   * Every insert is guarded by "not exists" or "on conflict do nothing", so this file is safe to run twice.
--   * Trigger errors are caught and logged as warnings, so logging can never block a patient's request.
--   * No contact info is copied. Apply on NeuroChiro project gddapefwrmucimpdhjrz.

begin;

-- Hidden spam, same rule as isHiddenSpamLead() in src/lib/leads/spam.ts
create or replace function public.nc_contact_request_hidden_spam(p_status text, p_admin_note text)
returns boolean
language sql
immutable
set search_path = public
as $$
  select lower(trim(coalesce(p_status, ''))) = 'spam'
      or (lower(trim(coalesce(p_status, ''))) = 'withdrawn'
          and coalesce(p_admin_note, '') ~* '(^|\m)spam/bot(\M)');
$$;

-- Stage the People page shows for a contact request from the older columns.
create or replace function public.nc_contact_request_legacy_stage(p_contact_outcome text, p_outcome_detail text)
returns text
language sql
immutable
set search_path = public
as $$
  select case
    when p_outcome_detail = 'booked' then 'scheduled'
    when p_contact_outcome = 'patient_contacted_confirmed' then 'contacted'
    else 'requested'
  end;
$$;

-- Stage for a lead from leads.stage (same mapping as the Nov 20 backfill).
create or replace function public.nc_lead_legacy_stage(p_stage text)
returns text
language sql
immutable
set search_path = public
as $$
  select case
    when p_stage = 'converted' then 'started_care'
    when p_stage = 'scheduled' then 'scheduled'
    when p_stage = 'contacted' then 'contacted'
    else 'requested'
  end;
$$;

-- leads.doctor_id references profiles(id), the doctor's login. Map it to doctors.id.
create or replace function public.nc_doctor_for_lead(p_lead_doctor_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select d.id from public.doctors d where d.user_id = p_lead_doctor_id order by d.created_at nulls last, d.id limit 1),
    (select d.id from public.doctors d where d.id = p_lead_doctor_id limit 1)
  );
$$;

-- Make sure a pipeline row exists. Never overwrites an existing stage.
create or replace function public.nc_ensure_pipeline_row(
  p_doctor_id uuid, p_source text, p_source_id uuid, p_stage text, p_created_at timestamptz
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  insert into public.doctor_request_pipeline (doctor_id, source, source_id, stage, created_at, updated_at)
  values (p_doctor_id, p_source, p_source_id, p_stage, coalesce(p_created_at, now()), now())
  on conflict (source, source_id) do nothing;

  select id into v_id
  from public.doctor_request_pipeline
  where source = p_source and source_id = p_source_id;

  return v_id;
end;
$$;

-- Make sure exactly one 'requested' event exists for a pipeline row.
-- Some older requests were saved twice, once in leads and once in contact_requests,
-- with the same doctor and the same created_at. The twin already counted keeps its
-- event and this one is skipped, so one patient request is never counted twice.
create or replace function public.nc_ensure_requested_event(p_pipeline_id uuid, p_happened_at timestamptz)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.doctor_request_stage_events (pipeline_id, doctor_id, stage, happened_at)
  select p.id, p.doctor_id, 'requested', coalesce(p_happened_at, p.created_at, now())
  from public.doctor_request_pipeline p
  where p.id = p_pipeline_id
    and not exists (
      select 1 from public.doctor_request_stage_events e
      where e.pipeline_id = p.id and e.stage = 'requested'
    )
    and not exists (
      select 1
      from public.doctor_request_stage_events t
      join public.doctor_request_pipeline tp on tp.id = t.pipeline_id
      where t.stage = 'requested'
        and t.doctor_id = p.doctor_id
        and tp.source <> p.source
        and t.happened_at = coalesce(p_happened_at, p.created_at)
    );
end;
$$;

-- A request moved to another doctor: its pipeline row and history follow it.
create or replace function public.nc_move_pipeline_doctor(p_pipeline_id uuid, p_doctor_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.doctor_request_pipeline
    set doctor_id = p_doctor_id
    where id = p_pipeline_id and doctor_id is distinct from p_doctor_id;
  update public.doctor_request_stage_events
    set doctor_id = p_doctor_id
    where pipeline_id = p_pipeline_id and doctor_id is distinct from p_doctor_id;
end;
$$;

-- contact_requests trigger
create or replace function public.nc_trg_contact_request_pipeline()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pid uuid;
begin
  begin
    if public.nc_contact_request_hidden_spam(new.status, new.admin_note) then
      -- Marked spam after it arrived: it no longer counts as a request.
      if tg_op = 'UPDATE' then
        delete from public.doctor_request_stage_events e
        using public.doctor_request_pipeline p
        where e.pipeline_id = p.id
          and p.source = 'contact_request'
          and p.source_id = new.id
          and e.stage = 'requested';
      end if;
      return new;
    end if;

    if new.doctor_id is null then
      return new;
    end if;

    v_pid := public.nc_ensure_pipeline_row(
      new.doctor_id, 'contact_request', new.id,
      public.nc_contact_request_legacy_stage(new.contact_outcome, new.outcome_detail),
      new.created_at);
    if v_pid is null then
      return new;
    end if;
    perform public.nc_move_pipeline_doctor(v_pid, new.doctor_id);
    perform public.nc_ensure_requested_event(v_pid, new.created_at);
  exception when others then
    raise warning 'nc_trg_contact_request_pipeline skipped %: %', new.id, sqlerrm;
  end;
  return new;
end;
$$;

drop trigger if exists nc_contact_request_pipeline on public.contact_requests;
create trigger nc_contact_request_pipeline
  after insert or update of status, admin_note, doctor_id on public.contact_requests
  for each row execute function public.nc_trg_contact_request_pipeline();

-- leads trigger (only leads assigned to a doctor are a doctor's patient requests)
create or replace function public.nc_trg_lead_pipeline()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_doc uuid;
  v_pid uuid;
begin
  begin
    if new.doctor_id is null then
      return new;
    end if;
    v_doc := public.nc_doctor_for_lead(new.doctor_id);
    if v_doc is null then
      return new;
    end if;
    v_pid := public.nc_ensure_pipeline_row(v_doc, 'lead', new.id, public.nc_lead_legacy_stage(new.stage), new.created_at);
    if v_pid is null then
      return new;
    end if;
    perform public.nc_move_pipeline_doctor(v_pid, v_doc);
    perform public.nc_ensure_requested_event(v_pid, new.created_at);
  exception when others then
    raise warning 'nc_trg_lead_pipeline skipped %: %', new.id, sqlerrm;
  end;
  return new;
end;
$$;

drop trigger if exists nc_lead_pipeline on public.leads;
create trigger nc_lead_pipeline
  after insert or update of doctor_id on public.leads
  for each row execute function public.nc_trg_lead_pipeline();

-- community_visit_requests trigger
create or replace function public.nc_trg_visit_request_pipeline()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pid uuid;
begin
  begin
    if new.doctor_id is null then
      return new;
    end if;
    v_pid := public.nc_ensure_pipeline_row(new.doctor_id, 'visit', new.id, 'requested', new.created_at);
    if v_pid is null then
      return new;
    end if;
    perform public.nc_ensure_requested_event(v_pid, new.created_at);
  exception when others then
    raise warning 'nc_trg_visit_request_pipeline skipped %: %', new.id, sqlerrm;
  end;
  return new;
end;
$$;

drop trigger if exists nc_visit_request_pipeline on public.community_visit_requests;
create trigger nc_visit_request_pipeline
  after insert on public.community_visit_requests
  for each row execute function public.nc_trg_visit_request_pipeline();

-- Not callable over the API. Triggers still run them.
revoke all on function public.nc_contact_request_hidden_spam(text, text) from public, anon, authenticated;
revoke all on function public.nc_contact_request_legacy_stage(text, text) from public, anon, authenticated;
revoke all on function public.nc_lead_legacy_stage(text) from public, anon, authenticated;
revoke all on function public.nc_doctor_for_lead(uuid) from public, anon, authenticated;
revoke all on function public.nc_ensure_pipeline_row(uuid, text, uuid, text, timestamptz) from public, anon, authenticated;
revoke all on function public.nc_ensure_requested_event(uuid, timestamptz) from public, anon, authenticated;
revoke all on function public.nc_move_pipeline_doctor(uuid, uuid) from public, anon, authenticated;
revoke all on function public.nc_trg_contact_request_pipeline() from public, anon, authenticated;
revoke all on function public.nc_trg_lead_pipeline() from public, anon, authenticated;
revoke all on function public.nc_trg_visit_request_pipeline() from public, anon, authenticated;

-- One-time backfill. Safe to run again: it only adds what is missing.

-- contact_requests: pipeline rows that are missing, with the stage the People page shows today.
insert into public.doctor_request_pipeline (doctor_id, source, source_id, stage, created_at, updated_at)
select c.doctor_id, 'contact_request', c.id,
       public.nc_contact_request_legacy_stage(c.contact_outcome, c.outcome_detail),
       coalesce(c.created_at, now()), now()
from public.contact_requests c
where c.doctor_id is not null
  and not public.nc_contact_request_hidden_spam(c.status, c.admin_note)
on conflict (source, source_id) do nothing;

-- contact_requests: one 'requested' event at the request's created_at (oldest first).
select public.nc_ensure_requested_event(x.id, x.created_at)
from (
  select p.id, coalesce(c.created_at, p.created_at) as created_at
  from public.doctor_request_pipeline p
  join public.contact_requests c on c.id = p.source_id
  where p.source = 'contact_request'
    and not public.nc_contact_request_hidden_spam(c.status, c.admin_note)
  order by 2, 1
) x;

-- leads assigned to a doctor.
insert into public.doctor_request_pipeline (doctor_id, source, source_id, stage, created_at, updated_at)
select public.nc_doctor_for_lead(l.doctor_id), 'lead', l.id, public.nc_lead_legacy_stage(l.stage),
       coalesce(l.created_at, now()), now()
from public.leads l
where l.doctor_id is not null
  and public.nc_doctor_for_lead(l.doctor_id) is not null
on conflict (source, source_id) do nothing;

select public.nc_ensure_requested_event(x.id, x.created_at)
from (
  select p.id, coalesce(l.created_at, p.created_at) as created_at
  from public.doctor_request_pipeline p
  join public.leads l on l.id = p.source_id
  where p.source = 'lead'
  order by 2, 1
) x;

-- visit requests.
insert into public.doctor_request_pipeline (doctor_id, source, source_id, stage, created_at, updated_at)
select v.doctor_id, 'visit', v.id, 'requested', coalesce(v.created_at, now()), now()
from public.community_visit_requests v
where v.doctor_id is not null
on conflict (source, source_id) do nothing;

select public.nc_ensure_requested_event(x.id, x.created_at)
from (
  select p.id, coalesce(v.created_at, p.created_at) as created_at
  from public.doctor_request_pipeline p
  join public.community_visit_requests v on v.id = p.source_id
  where p.source = 'visit'
  order by 2, 1
) x;

commit;
