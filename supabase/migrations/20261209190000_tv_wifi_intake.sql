-- NeuroChiro TV: office WiFi collected at intake so the player box can be set up before it ships.
--
-- The password is encrypted by the app (AES-256-GCM, key in the NEUROCHIRO_TV_WIFI_KEY environment variable)
-- before it is saved. The database never sees the plain password. It is deleted (set to null) when the box is
-- marked shipped, when an admin presses Delete, or 30 days after the office submitted it.
--
-- Additive and nullable. Server only: tv_subscriptions has row level security on, no policies, and no grants for
-- anon or authenticated, so these columns are not readable from the browser. The revoke below repeats that on purpose.
--
-- Apply on merge, not before.

begin;

alter table public.tv_subscriptions
  add column if not exists wifi_ssid text,
  add column if not exists wifi_security text,
  add column if not exists wifi_hidden boolean not null default false,
  add column if not exists wifi_note text,
  add column if not exists wifi_password_enc text,
  add column if not exists wifi_submitted_at timestamptz,
  add column if not exists wifi_deleted_at timestamptz,
  add column if not exists wifi_last_revealed_at timestamptz,
  add column if not exists wifi_reveal_count integer not null default 0;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'tv_subscriptions_wifi_security_check') then
    alter table public.tv_subscriptions
      add constraint tv_subscriptions_wifi_security_check
      check (wifi_security is null or wifi_security in ('WPA2', 'WPA3', 'Open'));
  end if;
end $$;

comment on column public.tv_subscriptions.wifi_password_enc is
  'AES-256-GCM ciphertext (v1.iv.tag.data). Never plain text. Null once deleted. Never log, never email.';

-- Lets the cleanup find stored passwords quickly. Holds no secret.
create index if not exists tv_subscriptions_wifi_pending
  on public.tv_subscriptions (wifi_submitted_at)
  where wifi_password_enc is not null;

alter table public.tv_subscriptions enable row level security;
revoke all on public.tv_subscriptions from anon, authenticated;

commit;
