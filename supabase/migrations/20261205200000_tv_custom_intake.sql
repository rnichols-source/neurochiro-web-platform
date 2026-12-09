-- NeuroChiro TV: extra intake details (Google review link, booking link, hours, socials, office photos).
-- Additive and nullable. The app also copies a plain-text summary into notes, so nothing is lost if this runs late.
begin;
alter table public.tv_subscriptions add column if not exists intake_extra jsonb;
commit;
