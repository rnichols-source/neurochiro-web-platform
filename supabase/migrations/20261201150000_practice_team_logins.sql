-- Team logins for a practice.
--
-- Each person on a doctor's team gets their own NeuroChiro login. The doctor
-- (or someone the doctor lets manage the team) chooses what each person can
-- open. Removing a person ends their access on their next click, because every
-- check below reads this table live.
--
-- This builds on public.kpi_office_members, which already exists in
-- production with zero rows. The table keeps its name so the scorecard and
-- the People desk keep working.
--
-- Files only. Do not run from the app. Not applied to production.

begin;

-- 1. Columns for names, presets, per area permissions, invites and removal.
alter table public.kpi_office_members add column if not exists full_name text;
alter table public.kpi_office_members add column if not exists permissions jsonb not null default '{}'::jsonb;
alter table public.kpi_office_members add column if not exists invited_by uuid references auth.users(id) on delete set null;
alter table public.kpi_office_members add column if not exists invite_token_hash text;
alter table public.kpi_office_members add column if not exists invite_expires_at timestamptz;
alter table public.kpi_office_members add column if not exists joined_at timestamptz;
alter table public.kpi_office_members add column if not exists removed_at timestamptz;
alter table public.kpi_office_members add column if not exists removed_by uuid references auth.users(id) on delete set null;

alter table public.kpi_office_members drop constraint if exists kpi_office_members_role_check;
alter table public.kpi_office_members
  add constraint kpi_office_members_role_check
  check (role in ('office_manager', 'front_desk', 'associate', 'custom'));

alter table public.kpi_office_members drop constraint if exists kpi_office_members_permissions_object;
alter table public.kpi_office_members
  add constraint kpi_office_members_permissions_object
  check (jsonb_typeof(permissions) = 'object');

create unique index if not exists kpi_office_members_invite_token
  on public.kpi_office_members (invite_token_hash)
  where invite_token_hash is not null;

create index if not exists kpi_office_members_member_active
  on public.kpi_office_members (member_user_id)
  where status = 'active';

-- Carry the old scorecard rows forward (there are none in production today).
update public.kpi_office_members
set permissions = jsonb_build_object(
  'patients', true,
  'home_plans', role = 'associate',
  'patient_import', false,
  'scorecard', true,
  'pl', coalesce(can_view_pl, false),
  'profile', false,
  'referrals', role = 'associate',
  'billing', false,
  'team', false
)
where permissions = '{}'::jsonb;

-- 2. One permission check used by every policy below.
-- True for the doctor who owns the office, or an active teammate with that area on.
create or replace function public.team_can(p_office_user_id uuid, p_permission text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    p_office_user_id = auth.uid()
    or exists (
      select 1
      from public.kpi_office_members m
      where m.office_user_id = p_office_user_id
        and m.member_user_id = auth.uid()
        and m.status = 'active'
        and coalesce((m.permissions ->> p_permission)::boolean, false)
    )
$$;

revoke all on function public.team_can(uuid, text) from public, anon;
grant execute on function public.team_can(uuid, text) to authenticated;

-- Doctor listings a person may work patient requests for.
-- Teammates now need the "patients" area turned on.
create or replace function public.office_doctor_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select d.id
  from public.doctors d
  where d.user_id = auth.uid()
  union
  select d.id
  from public.kpi_office_members m
  join public.doctors d on d.user_id = m.office_user_id
  where m.member_user_id = auth.uid()
    and m.status = 'active'
    and coalesce((m.permissions ->> 'patients')::boolean, false)
$$;

revoke all on function public.office_doctor_ids() from public, anon;
grant execute on function public.office_doctor_ids() to authenticated;

-- 3. The team table itself.
-- Closes a gap: the old claim policy matched profiles.email, which a signed in
-- person can edit on their own row. Joining now happens only on the server,
-- after the one time invite link is checked.
drop policy if exists kpi_office_members_claim on public.kpi_office_members;
drop policy if exists kpi_office_members_self_select on public.kpi_office_members;

create policy kpi_office_members_self_select on public.kpi_office_members
  for select to authenticated
  using (member_user_id = (select auth.uid()));

drop policy if exists kpi_office_members_manager_select on public.kpi_office_members;
create policy kpi_office_members_manager_select on public.kpi_office_members
  for select to authenticated
  using (public.team_can(office_user_id, 'team'));

-- The doctor keeps full control of their own rows (kpi_office_members_owner).
-- Office managers change the team through the server, which checks what they may grant.

-- 4. Scorecard and P&L follow the new areas.
do $$
begin
  if to_regclass('public.kpi_office_settings') is not null then
    drop policy if exists kpi_office_settings_member_select on public.kpi_office_settings;
    create policy kpi_office_settings_member_select on public.kpi_office_settings
      for select to authenticated
      using (public.team_can(user_id, 'scorecard'));
  end if;
  if to_regclass('public.kpi_closed_dates') is not null then
    drop policy if exists kpi_closed_dates_member_select on public.kpi_closed_dates;
    create policy kpi_closed_dates_member_select on public.kpi_closed_dates
      for select to authenticated
      using (public.team_can(user_id, 'scorecard'));
  end if;
  if to_regclass('public.kpi_definitions') is not null then
    drop policy if exists kpi_definitions_member_select on public.kpi_definitions;
    create policy kpi_definitions_member_select on public.kpi_definitions
      for select to authenticated
      using (public.team_can(user_id, 'scorecard'));
  end if;
  if to_regclass('public.kpi_values') is not null then
    drop policy if exists kpi_values_member_all on public.kpi_values;
    create policy kpi_values_member_all on public.kpi_values
      for all to authenticated
      using (public.team_can(user_id, 'scorecard'))
      with check (public.team_can(user_id, 'scorecard'));
  end if;
  if to_regclass('public.pl_snapshots') is not null then
    drop policy if exists pl_snapshots_member_select on public.pl_snapshots;
    create policy pl_snapshots_member_select on public.pl_snapshots
      for select to authenticated
      using (public.team_can(user_id, 'pl'));
  end if;
end $$;

-- 5. Who did what on the team.
create table if not exists public.practice_team_events (
  id uuid primary key default gen_random_uuid(),
  office_user_id uuid not null references auth.users(id) on delete cascade,
  actor_user_id uuid references auth.users(id) on delete set null,
  actor_name text,
  action text not null,
  member_id uuid references public.kpi_office_members(id) on delete set null,
  member_email text,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint practice_team_events_action_check check (
    action in ('invited', 'invite_resent', 'joined', 'access_changed', 'removed', 'patient_list_uploaded')
  )
);

create index if not exists practice_team_events_office_created
  on public.practice_team_events (office_user_id, created_at desc);

alter table public.practice_team_events enable row level security;

drop policy if exists practice_team_events_read on public.practice_team_events;
create policy practice_team_events_read on public.practice_team_events
  for select to authenticated
  using (public.team_can(office_user_id, 'team'));

-- No insert, update or delete policy: only the server writes this log.
revoke insert, update, delete on public.practice_team_events from anon, authenticated;

commit;
