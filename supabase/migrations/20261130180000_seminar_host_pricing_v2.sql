-- Seminar host pricing v2 (Listed / Boost / Full Launch / Host Partner + add-ons).
-- NOT YET RUN on prod (gddapefwrmucimpdhjrz). Additive only. Safe to re-run.
-- The app works before this runs: inserts drop unknown columns, so credits and
-- sources are just not recorded until it is applied.

begin;

alter table public.host_packages add column if not exists boosts_total integer not null default 0;
alter table public.host_packages add column if not exists boosts_used integer not null default 0;
alter table public.host_packages add column if not exists featured_days integer not null default 0;
-- stripe | stripe_member_price | founding_free | admin
alter table public.host_packages add column if not exists source text;
alter table public.host_packages add column if not exists amount_cents integer;
alter table public.host_packages add column if not exists currency text;
alter table public.host_packages add column if not exists seminar_id uuid references public.seminars (id) on delete set null;
alter table public.host_packages add column if not exists notes text;

-- Full Launch monthly cap counts rows by package and month.
create index if not exists host_packages_package_created_idx on public.host_packages (package_id, created_at);
create index if not exists host_packages_user_idx on public.host_packages (user_id);

-- Hosts can read their own credit balance (same RLS policy as before).
grant select (boosts_total, boosts_used, featured_days, source, seminar_id) on public.host_packages to authenticated;

commit;
