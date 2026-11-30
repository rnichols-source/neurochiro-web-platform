# Seminar host pricing (v2, approved Nov 30, 2026)

| Tier | Price | Pro member price | Env var(s) |
|---|---|---|---|
| Listed | $99 per seminar | $49 (50% off) | `STRIPE_SEMINAR_LISTED_PRICE_ID`, `STRIPE_SEMINAR_LISTED_MEMBER_PRICE_ID` |
| Boost (recommended) | $399 per seminar | $349 ($50 off) | `STRIPE_SEMINAR_BOOST_PRICE_ID`, `STRIPE_SEMINAR_BOOST_MEMBER_PRICE_ID` |
| Full Launch | $999 per seminar, 2 per ET calendar month sitewide | none | `STRIPE_SEMINAR_FULL_LAUNCH_PRICE_ID` |
| Host Partner | $1,490 / year (6 listings + 3 Boosts) | none | `STRIPE_SEMINAR_HOST_PARTNER_PRICE_ID` (recurring yearly) |

| Add-on | Price | Env var |
|---|---|---|
| Featured slot, 30 days | $99 | `STRIPE_SEMINAR_ADDON_FEATURED_PRICE_ID` |
| 2 more stories | $150 | `STRIPE_SEMINAR_ADDON_STORIES_PRICE_ID` |
| Dedicated member email | $250 | `STRIPE_SEMINAR_ADDON_EMAIL_PRICE_ID` |
| IG Live or interview alone | $500 | `STRIPE_SEMINAR_ADDON_IG_LIVE_PRICE_ID` |

A tier or add-on whose env var is empty shows "Coming soon" on `/seminars/host`.

## How it works
- **Pro discount:** separate member prices (not coupons). Pro = `doctors.membership_tier` resolves to pro or neuros, or a founding member (same rule as the portal). Checkout leaves promotion codes off.
- **Founding free listing:** a logged-in host with no prior `host_packages` row can claim one free Listed credit through Mar 31, 2027, 11:59 PM ET. No Stripe charge; the row is saved with `source = founding_free`.
- **Full Launch cap:** checkout counts `host_packages` rows with `package_id = full_launch` created in the current ET month (not refunded or cancelled). At 2 the card shows "Sold out this month" and checkout refuses. Admin can override.
- **Credits:** each paid tier writes a `host_packages` row (`seminars_total`, `boosts_total`). Admin's New listing form can spend a credit; Host Partner Boosts are tracked in `boosts_used`.
- **Webhook:** `seminar_package` and the new `seminar_addon` checkout types are fulfilled in `src/lib/seminars/fulfill*.ts`. Host Partner now stores `stripe_subscription_id`, so a canceled subscription expires the package.
- **Admin:** `/admin/seminars/new` creates and (optionally) publishes a listing for a host. Approving in `/admin/seminars` or `/admin/approvals/seminars` now also sets `status = published`.
- **Migration:** `supabase/migrations/20261130180000_seminar_host_pricing_v2.sql` (additive). Code runs before it is applied; the new columns are simply not saved until then.
