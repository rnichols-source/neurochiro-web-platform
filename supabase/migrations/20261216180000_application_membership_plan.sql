-- Level chosen on the doctor application: member, growth, or done_for_you.
--
-- Nullable so older application rows and older code keep working.
-- Null is treated as member. New rows default to member.
-- The existing plan column stays monthly or annual. It is not rewritten.
-- This does not change Stripe billing or doctors.membership_plan.
--
-- Apply on merge, not before. Safe to run more than once.

begin;

alter table public.doctor_applications
  add column if not exists membership_plan text default 'member';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'doctor_applications_membership_plan_check'
  ) then
    alter table public.doctor_applications
      add constraint doctor_applications_membership_plan_check
      check (membership_plan is null or membership_plan in ('member', 'growth', 'done_for_you'));
  end if;
end $$;

comment on column public.doctor_applications.membership_plan is
  'Level chosen on the application: member, growth, or done_for_you. Null is treated as member. The plan column is still monthly or annual.';

update public.doctor_applications
set membership_plan = 'member'
where membership_plan is null;

commit;
