# Patient import (practice member CSV)

Status: built, switched off. Nothing reaches patients until every step below is done.

## Flow
1. Owner opens People > "Import your patients from a spreadsheet" (`/doctor/patient-import`).
2. Signs the Practice Member Data Agreement (`pmda-v1`): summary, full text, PDF download, legal name, name, title, covered-entity answer, 4 boxes. Stored in `practice_data_agreements` with text SHA-256, user, time, IP, browser. Signed PDF goes to the private `practice-agreements` bucket and is emailed to the signer and support@neurochiro.co.
3. Uploads a CSV. The browser parses it; only the 7 allowed columns are accepted and only validated rows are sent. The raw file is never uploaded or stored. Every upload needs the 5-box checklist, logged in `patient_import_batches` with row counts and the file hash.
4. Daily cron `/api/cron/patient-import` (15:00 UTC) sends one invite and two reminders (days 7 and 21) and deletes unclaimed records 90 days after the first invite.
5. Patient opens the link, ticks 3 consent boxes (18+, wants an account, link to office), signs in or registers with the invited email, and is linked to the office. Decline or unsubscribe wipes the record and stores a one-way suppression key.

## Switches (all off by default)
- `PATIENT_IMPORT_ENABLED` opens signing/upload. Also needs `NEUROCHIRO_POSTAL_ADDRESS`.
- `PATIENT_IMPORT_TOKEN_SECRET` signs invite links.
- `PATIENT_EMAIL_PROVIDER` (`dry-run` default, `ses` later) and `PATIENT_IMPORT_INVITES_LIVE`. Resend is never used for patient mail because it has no BAA.
- `PATIENT_IMPORT_TEXTS_LIVE` for the single invite text.

## Before turning on
Attorney review, Supabase BAA + HIPAA add-on + High Compliance, Vercel HIPAA BAA, AWS BAA + SES wiring, then apply `supabase/migrations/20261201160000_patient_import_agreement.sql`.

## Team logins (GB-51)
Access is owner-only today via `mayManagePatientImport` / `maySignAgreement` in `src/lib/patient-import/policy.ts`. When practice roles ship, switch uploads to the `patient_import` permission there and widen the RLS select policies (see TODOs). Signing stays owner-only.
