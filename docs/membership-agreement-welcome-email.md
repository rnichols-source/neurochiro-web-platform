# Membership agreement: welcome email block and member links

Members pay first, then sign from a personal link. No login, nothing to download. The form is prefilled with their name, practice, email, phone and plan.

## Paste into the welcome / onboarding email

Plain text:

```
Sign your membership agreement (2 minutes): https://neurochiro.co/agreement/sign/<their link>
Your details are filled in already. Check them, initial, and sign. A signed copy is emailed to you.
```

The first line is the whole block. The second line is optional.

## Getting a member's link

1. Admin: /admin/agreements, find the member, click Copy link. The link is created the first time and stays the same afterwards. Copying it marks the link as sent.
2. Admin endpoint (signed in as admin): `GET /api/admin/agreements/link?doctorId=<id>` or `?email=<address>`. Returns `url` and the welcome block (`welcome.text`, `welcome.detail`, `welcome.html`). It sends nothing.
3. Code: `signingLinkForDoctor(doctorId)` or `signingLinkForEmail(email)` in `src/lib/membership-agreement/link-service.ts`.
4. The live go-live welcome email adds the line automatically when the link can be made. Set `MEMBERSHIP_AGREEMENT_WELCOME_LINK=false` to switch that off.

## After they sign

The signed record (full audit trail) is stored, a signed PDF copy is emailed to the doctor and drray@, and the member shows as Signed in /admin/agreements and on their admin member panel. Nothing is emailed automatically to remind them. Admin shows a 3 day and 7 day flag for unsigned members.

## Settings

- `MEMBERSHIP_AGREEMENT_EMAILS`: true forces signed-copy and link emails, false disables. Default is production only.
- `MEMBERSHIP_AGREEMENT_COPY_TO`: extra copy address (default drray@neurochirodirectory.com).
- `MEMBERSHIP_AGREEMENT_REQUIRED_FROM`: members who paid before this are not flagged (default 2026-12-02T05:00:00Z).
- `MEMBERSHIP_CHECKOUT_TERMS`: true adds Stripe's "I agree" checkbox at checkout. Turn on only after the Terms of service URL is saved in Stripe (Settings, Business, Public details): https://neurochiro.co/membership-agreement.
