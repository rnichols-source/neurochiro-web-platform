-- Limited "coordinator" access to the admin Instagram patient matching board.
--
-- A coordinator can open /admin/instagram, read it, and mark people sent.
-- Nothing else in admin. Access needs BOTH an active row here and the
-- app_metadata flag neurochiro_coordinator = true on the auth user. Only the
-- service role can write either one. The app reads this table with the
-- service role; anon and signed-in users have no access at all.
--
-- Grant:  select * from public.grant_admin_coordinator('kenna@neurochirodirectory.com', 'Kenna', 'drray@neurochirodirectory.com');
-- Revoke: select public.revoke_admin_coordinator('kenna@neurochirodirectory.com');
-- (Run as the service role or in the SQL editor. The person signs out and
-- back in after a grant so their session picks up the flag.)

create table if not exists public.admin_coordinators (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text not null default 'Kenna',
  scopes text[] not null default array['instagram_board']::text[],
  granted_by text,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  constraint admin_coordinators_scopes_known check (scopes <@ array['instagram_board']::text[]),
  constraint admin_coordinators_name_len check (char_length(display_name) between 1 and 40)
);

create index if not exists admin_coordinators_active_idx
  on public.admin_coordinators (granted_at desc)
  where revoked_at is null;

alter table public.admin_coordinators enable row level security;
-- No policies on purpose: only the service role (which bypasses RLS) reads or writes.
revoke all on table public.admin_coordinators from anon, authenticated;

comment on table public.admin_coordinators is
  'People allowed to use only the admin Instagram patient matching board. Service role only. Grant and revoke with grant_admin_coordinator and revoke_admin_coordinator.';

create or replace function public.grant_admin_coordinator(
  p_email text,
  p_display_name text default 'Kenna',
  p_granted_by text default null
)
returns table (user_id uuid, email text, display_name text)
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_name text := trim(coalesce(p_display_name, ''));
  v_user uuid;
  v_count integer;
  v_role text;
begin
  if v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'A valid email is required';
  end if;
  if char_length(v_name) not between 1 and 40
     or v_name ~ ('[' || chr(8211) || chr(8212) || chr(10) || chr(13) || ']') then
    raise exception 'Display name must be 1 to 40 characters with no dashes or line breaks';
  end if;

  select count(*) into v_count from auth.users u where lower(u.email) = v_email;
  if v_count <> 1 then
    raise exception 'Expected exactly one account for %, found %. The person must sign up first.', v_email, v_count;
  end if;
  select u.id into v_user from auth.users u where lower(u.email) = v_email;

  select p.role into v_role from public.profiles p where p.id = v_user;
  if v_role in ('founder', 'admin', 'super_admin', 'regional_admin') then
    raise exception 'This account already has admin access. Coordinator access is for non-admin accounts only.';
  end if;

  insert into public.admin_coordinators as c (user_id, email, display_name, granted_by)
  values (v_user, v_email, v_name, p_granted_by)
  on conflict (user_id) do update
    set email = excluded.email,
        display_name = excluded.display_name,
        granted_by = excluded.granted_by,
        scopes = array['instagram_board']::text[],
        granted_at = now(),
        revoked_at = null;

  update auth.users
     set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('neurochiro_coordinator', true)
   where id = v_user;

  return query select v_user, v_email, v_name;
end;
$$;

create or replace function public.revoke_admin_coordinator(p_email text)
returns boolean
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_user uuid;
begin
  select c.user_id into v_user from public.admin_coordinators c where c.email = v_email;
  if v_user is null then
    return false;
  end if;
  update public.admin_coordinators set revoked_at = now() where user_id = v_user;
  update auth.users
     set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) - 'neurochiro_coordinator'
   where id = v_user;
  return true;
end;
$$;

revoke all on function public.grant_admin_coordinator(text, text, text) from public, anon, authenticated;
revoke all on function public.revoke_admin_coordinator(text) from public, anon, authenticated;
grant execute on function public.grant_admin_coordinator(text, text, text) to service_role;
grant execute on function public.revoke_admin_coordinator(text) to service_role;
