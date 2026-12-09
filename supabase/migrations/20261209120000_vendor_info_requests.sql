-- Request Info on partner pages (/marketplace/[slug]).
-- Server code writes and reads with the service role. No client access.
create table if not exists public.vendor_info_requests (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  doctor_user_id uuid references auth.users(id) on delete set null,
  name text not null,
  email text not null,
  clinic text,
  message text,
  share_contact boolean not null default false,
  partner_emailed_at timestamptz,
  notice_emailed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists vendor_info_requests_vendor_created_idx
  on public.vendor_info_requests (vendor_id, created_at desc);

alter table public.vendor_info_requests enable row level security;
revoke all on table public.vendor_info_requests from anon, authenticated;

comment on table public.vendor_info_requests is
  'Request Info submissions from partner pages. Partners see name, practice and email only when share_contact is true.';
