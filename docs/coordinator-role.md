# Coordinator role (Instagram patient matching board)

A coordinator can open **/admin/instagram**, read the batches, copy messages, and tick **Mark sent**. They cannot open any other admin page, import requests, build backfills, or run any other admin action.

## How access works

Access needs both:

1. An active row in `public.admin_coordinators` (RLS on, no policies, service role only).
2. `app_metadata.neurochiro_coordinator = true` on the auth user, read from the verified session token. Only the service role can write `app_metadata`.

Enforcement:

- **Middleware** (`src/middleware.ts`): any session whose verified token carries the flag is redirected to `/admin/instagram` from every other `/admin` path. This runs on client navigation too, so the shared admin layout cannot be used to reach other pages.
- **Admin layout**: non-admins get a bare coordinator shell only on `/admin/instagram`, and only with an active grant plus the token flag. Everyone else is redirected as before.
- **Board page and `markInstagramSent`** use `requireInstagramBoardPage` / `checkInstagramBoardAuth`. All other admin actions still use `checkAdminAuth`, which coordinators fail.
- The coordinator's `profiles.role` is not changed.

## Grant to one person

1. Apply `supabase/migrations/20261209180000_admin_coordinators.sql` (not applied by this PR).
2. The person signs up or signs in once at neurochiro.co so their account exists.
3. Run `node scripts/grant-coordinator.mjs --email kenna@neurochirodirectory.com --name Kenna --by drray@neurochirodirectory.com --apply` (dry run without `--apply`), or in the SQL editor: `select * from public.grant_admin_coordinator('kenna@neurochirodirectory.com', 'Kenna', 'drray@neurochirodirectory.com');`
4. They sign out and back in, then open https://neurochiro.co/admin/instagram.

The function refuses unknown or duplicate emails, existing admin accounts, and names with dashes.

## Revoke

`node scripts/grant-coordinator.mjs --email kenna@neurochirodirectory.com --revoke --apply` or `select public.revoke_admin_coordinator('kenna@neurochirodirectory.com');`. The board stops opening at once (the grant row is checked on every request). Their token flag is removed on the next refresh, and until then it only keeps them locked to the board.

## Message templates

New batches sign every public comment and DM as `<name> on Dr. Ray's NeuroChiro team`, with no dashes. The name comes from the newest active coordinator's `display_name`, then `INSTAGRAM_COORDINATOR_NAME`, then `Kenna`. Rows already on the board keep the text they were created with.
