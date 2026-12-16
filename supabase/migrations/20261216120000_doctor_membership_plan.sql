-- Doctor membership ladder: member, growth, done_for_you.
--
-- This is separate from membership_tier. membership_tier still means access
-- (free, basic, growth, pro, and so on). Do not rewrite those values.
-- The older membership_tier value "growth" is not this new Growth plan.
--
-- Existing paying doctors are recorded as member. Their Stripe subscription,
-- price, and access are not changed. Doctors who are not paying stay null.
--
-- Apply on merge, not before. Safe to run more than once.

begin;

alter table public.doctors
  add column if not exists membership_plan text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'doctors_membership_plan_check'
  ) then
    alter table public.doctors
      add constraint doctors_membership_plan_check
      check (membership_plan is null or membership_plan in ('member', 'growth', 'done_for_you'));
  end if;
end $$;

comment on column public.doctors.membership_plan is
  'Public membership level: member, growth, or done_for_you. Null means not on this ladder. Does not change Stripe billing. membership_tier still controls access.';

-- Paying doctors already on the site stay on Member. Free and unclaimed rows stay null.
update public.doctors
set membership_plan = 'member'
where membership_plan is null
  and (
    is_founding_member is true
    or paid_at is not null
    or membership_tier in ('pro', 'basic', 'growth', 'neuros')
  );

commit;
