import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { etMonthBounds, foundingEligible, foundingWindowOpen, fullLaunchSoldOut, normalizePackageId, packageGrant, tierPrice } from "./host-pricing.ts";
import { buildAddonCheckoutSession, buildPackageCheckoutSession } from "./checkout-params.ts";
import { buildAdminSeminarRow, validateAdminListing } from "./admin-listing.ts";
import { fulfillSeminarSession, type SeminarStore } from "./fulfill.ts";

const env = (values: Record<string, string>) => (name: string) => values[name];

describe("seminar host tiers", () => {
  it("charges Pro members the member price for Listed and Boost only", () => {
    const prices = env({ STRIPE_SEMINAR_LISTED_PRICE_ID: "p_l", STRIPE_SEMINAR_LISTED_MEMBER_PRICE_ID: "p_lm", STRIPE_SEMINAR_BOOST_MEMBER_PRICE_ID: "p_bm", STRIPE_SEMINAR_FULL_LAUNCH_PRICE_ID: "p_f" });
    assert.deepEqual([tierPrice("listed", false, prices).amountUsd, tierPrice("listed", false, prices).priceId], [99, "p_l"]);
    assert.deepEqual([tierPrice("listed", true, prices).amountUsd, tierPrice("listed", true, prices).priceId], [49, "p_lm"]);
    assert.equal(tierPrice("boost", true, prices).amountUsd, 349);
    assert.equal(tierPrice("boost", false, prices).amountUsd, 399);
    assert.equal(tierPrice("full_launch", true, prices).amountUsd, 999);
    assert.equal(tierPrice("full_launch", true, prices).priceId, "p_f");
  });

  it("opens the founding window through Mar 31, 2027 ET", () => {
    assert.equal(foundingWindowOpen(Date.parse("2027-03-31T23:30:00-04:00")), true);
    assert.equal(foundingWindowOpen(Date.parse("2027-04-01T00:00:01-04:00")), false);
    assert.equal(foundingEligible({ priorPackages: 0, now: Date.parse("2026-12-01T12:00:00Z") }), true);
    assert.equal(foundingEligible({ priorPackages: 1, now: Date.parse("2026-12-01T12:00:00Z") }), false);
  });

  it("bounds the Full Launch cap by the ET calendar month", () => {
    assert.deepEqual(etMonthBounds(Date.parse("2026-12-01T03:00:00Z")), { start: "2026-11-01T04:00:00.000Z", end: "2026-12-01T05:00:00.000Z" });
    assert.deepEqual(etMonthBounds(Date.parse("2026-12-15T12:00:00Z")), { start: "2026-12-01T05:00:00.000Z", end: "2027-01-01T05:00:00.000Z" });
    assert.equal(fullLaunchSoldOut(1), false);
    assert.equal(fullLaunchSoldOut(2), true);
  });

  it("grants Host Partner 6 listings and 3 Boosts for 12 months", () => {
    const grant = packageGrant("host_partner", new Date("2026-12-01T00:00:00Z"));
    assert.equal(grant.seminars_total, 6);
    assert.equal(grant.boosts_total, 3);
    assert.ok(grant.expires_at);
    assert.equal(normalizePackageId("single"), "listed");
    assert.equal(normalizePackageId("annual"), "host_partner");
    assert.equal(normalizePackageId("addon_stories"), "addon_stories");
    assert.equal(normalizePackageId("nope"), null);
  });

  it("builds checkout sessions from env price ids", () => {
    const prices = env({ STRIPE_SEMINAR_HOST_PARTNER_PRICE_ID: "p_hp", STRIPE_SEMINAR_ADDON_STORIES_PRICE_ID: "p_s" });
    const partner = buildPackageCheckoutSession({ packageId: "host_partner", email: "a@b.co", userId: "u1", env: prices });
    assert.ok(!("error" in partner));
    if (!("error" in partner)) {
      assert.equal(partner.mode, "subscription");
      assert.equal(partner.line_items[0].price, "p_hp");
      assert.equal(partner.subscription_data?.metadata.package_id, "host_partner");
    }
    const missing = buildPackageCheckoutSession({ packageId: "boost", email: "a@b.co", userId: "u1", env: prices });
    assert.ok("error" in missing);
    const addon = buildAddonCheckoutSession({ addonId: "stories", email: "a@b.co", userId: "u1", env: prices });
    assert.ok(!("error" in addon) && addon.metadata.type === "seminar_addon");
  });
});

describe("admin seminar listing", () => {
  const base = { title: "Brave Practice", startDate: "2027-02-12", endDate: "2027-02-13", city: "Atlanta", state: "GA", country: "United States", registrationLink: "https://example.com/r", tier: "boost", publish: true };

  it("validates required fields", () => {
    assert.equal(validateAdminListing(base), null);
    assert.match(validateAdminListing({ ...base, registrationLink: "http://x" }) || "", /https/);
    assert.match(validateAdminListing({ ...base, tier: "host_partner" }) || "", /Listed, Boost, or Full Launch/);
  });

  it("publishes with is_approved and status=published, and features Boost for 30 days", () => {
    const now = Date.parse("2026-12-01T12:00:00Z");
    const row = buildAdminSeminarRow(base, now);
    assert.equal(row.is_approved, true);
    assert.equal(row.status, "published");
    assert.equal(row.is_featured, true);
    assert.equal(row.featured_until, new Date(now + 30 * 86400000).toISOString());
    assert.equal(row.slug, "brave-practice-atlanta-2027");
    assert.equal(row.dates, "February 12 to February 13, 2027");
    const draft = buildAdminSeminarRow({ ...base, tier: "listed", publish: false }, now);
    assert.equal(draft.is_approved, false);
    assert.equal(draft.status, "draft");
    assert.equal(draft.is_featured, false);
  });
});

describe("add-on fulfillment", () => {
  it("routes a featured add-on with a seminar to saveFeatured and others to saveAddon", async () => {
    const calls: string[] = [];
    const store = {
      async markPaid() { return "paid" as const; },
      async incrementSold() {},
      async enqueueReminders() {},
      async cancelPending() {},
      async markRefunded() { return "missing" as const; },
      async savePackage() { calls.push("package"); },
      async saveFeatured() { calls.push("featured"); },
      async saveAddon(input: { addonId: string }) { calls.push(`addon:${input.addonId}`); },
      async expirePackage() {},
    } satisfies SeminarStore;
    await fulfillSeminarSession(store, { id: "cs_1", payment_status: "paid", metadata: { type: "seminar_addon", addon_id: "featured", seminar_id: "s1" } });
    await fulfillSeminarSession(store, { id: "cs_2", payment_status: "paid", metadata: { type: "seminar_addon", addon_id: "ig_live" } });
    await fulfillSeminarSession(store, { id: "cs_3", payment_status: "paid", metadata: { type: "seminar_package", package_id: "boost" } });
    assert.deepEqual(calls, ["featured", "addon:ig_live", "package"]);
  });
});
