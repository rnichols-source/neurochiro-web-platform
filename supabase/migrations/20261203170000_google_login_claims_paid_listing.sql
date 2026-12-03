-- Google sign-in claims a paid doctor listing.
--
-- Before: a Google sign-in with an email that had no account always became a
-- "patient" profile, and queued the patient welcome email, even when that
-- email was on a paid doctor listing. Dr. Aaron Whitaker hit this.
--
-- Also: the old doctor stub insert used ON CONFLICT (user_id), but
-- doctors.user_id has no unique constraint, so the insert raised every time
-- and the exception block swallowed it. The stub never existed in practice.
-- ensureSignupDoctor() in src/lib/applications/signup-doctor.ts owns creating
-- a new doctor's row, so the dead insert is removed rather than revived
-- (reviving it would add a second "Private Practice" row next to the one the
-- signup flow creates).
--
-- This keeps the function the same except:
--   1. A new login from an OAuth provider (provider is not "email") whose
--      email is confirmed, and that would otherwise be a patient, is matched
--      against paid doctor listings (pro, growth or neuros, with paid_at or a
--      Stripe subscription, unlinked, not a duplicate or test row). If exactly
--      one listing has that exact email, the profile is created as "doctor"
--      and the listing is linked. Email and password signups are not matched,
--      because their email is not proven at insert time.
--   2. The dead doctor stub insert is removed.
--
-- The app does the same match in /api/auth/callback for logins that already
-- exist (src/lib/auth/claim-paid-listing.ts).
--
-- Files only. Apply when this PR merges, same as earlier migrations.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  user_role_raw text;
  declared_role text;
  app_role text;
  user_full_name text;
  login_provider text;
  paid_listing_id uuid;
  paid_listing_count integer;
begin
  -- App metadata is set by the server (membership checkout). Prefer it when
  -- it says doctor, so a missing user-metadata role cannot fall through to patient.
  app_role := lower(coalesce(nullif(trim(new.raw_app_meta_data->>'role'), ''), ''));
  declared_role := lower(coalesce(nullif(trim(new.raw_user_meta_data->>'role'), ''), ''));
  if app_role like '%doctor%' then
    user_role_raw := app_role;
  elsif declared_role <> '' then
    user_role_raw := declared_role;
  else
    user_role_raw := 'patient';
  end if;

  -- A browser can never sign itself up as staff.
  if user_role_raw in ('admin', 'super_admin', 'founder', 'regional_admin') then
    user_role_raw := 'patient';
  end if;

  -- A Google (or other OAuth) login with a proven email that matches exactly
  -- one paid, unlinked doctor listing is that doctor, not a patient.
  login_provider := lower(coalesce(new.raw_app_meta_data->>'provider', 'email'));
  if user_role_raw = 'patient'
     and login_provider <> 'email'
     and new.email_confirmed_at is not null
     and coalesce(new.email, '') like '%@%' then
    begin
      select min(d.id::text)::uuid, count(*)
        into paid_listing_id, paid_listing_count
      from public.doctors d
      where lower(trim(d.email)) = lower(trim(new.email))
        and d.user_id is null
        and d.duplicate_of is null
        and coalesce(d.is_test, false) = false
        and lower(coalesce(d.membership_tier, '')) in ('pro', 'growth', 'neuros')
        and (d.paid_at is not null or d.stripe_subscription_id is not null);
      if paid_listing_count = 1 then
        user_role_raw := 'doctor';
      else
        paid_listing_id := null;
      end if;
    exception when others then
      paid_listing_id := null;
    end;
  end if;

  user_full_name := coalesce(new.raw_user_meta_data->>'full_name', 'New Member');

  begin
    insert into public.profiles (id, email, full_name, role)
    values (new.id, new.email, user_full_name, user_role_raw)
    on conflict (id) do update set
      email = excluded.email,
      full_name = coalesce(excluded.full_name, public.profiles.full_name);
  exception when others then
    -- Continue if profile fails
  end;

  if paid_listing_id is not null then
    begin
      update public.doctors
         set user_id = new.id
       where id = paid_listing_id
         and user_id is null;
    exception when others then
      -- Leave the listing for the callback or a person to link.
    end;
  end if;

  -- Community members, students, and vendors still get the signup welcome.
  -- Doctors wait for the approval welcome. Team logins get their invite email instead.
  if user_role_raw not like '%doctor%' and user_role_raw <> 'office_staff' then
    begin
      insert into public.automation_queue (event_type, payload)
      values (
        'welcome_email',
        jsonb_build_object(
          'user_id', new.id,
          'email', new.email,
          'full_name', user_full_name,
          'role', user_role_raw
        )
      );
    exception when others then
      -- Fail silently to ensure user creation succeeds
    end;
  end if;

  return new;
end;
$function$;
