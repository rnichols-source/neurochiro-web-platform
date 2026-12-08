import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { breakEvenRegistrations, clickRate, hostReturn, promotionItems, promotionTimeline, seminarTierFromListing, tierBadge, tierIncludes } from "./promotion.ts";
import { withoutDashes } from "./format.ts";
import { previewPagesEnabled } from "./preview.ts";
import { SEMINAR_HOST_ADDONS, SEMINAR_HOST_TIERS } from "../../config/seminars.ts";

describe("seminar tier prices (Dec 8 spec)", () => {
  it("matches Listed, Boost, Full Launch, Host Partner, Pro prices, and add-ons", () => {
    assert.equal(SEMINAR_HOST_TIERS.listed.priceUsd, 99);
    assert.equal(SEMINAR_HOST_TIERS.listed.memberPriceUsd, 49);
    assert.equal(SEMINAR_HOST_TIERS.boost.priceUsd, 399);
    assert.equal(SEMINAR_HOST_TIERS.boost.memberPriceUsd, 349);
    assert.equal(SEMINAR_HOST_TIERS.full_launch.priceUsd, 999);
    assert.equal(SEMINAR_HOST_TIERS.host_partner.priceUsd, 1490);
    assert.equal(SEMINAR_HOST_TIERS.host_partner.listings, 6);
    assert.equal(SEMINAR_HOST_TIERS.host_partner.boosts, 3);
    assert.equal(SEMINAR_HOST_ADDONS.featured.priceUsd, 99);
    assert.equal(SEMINAR_HOST_ADDONS.stories.priceUsd, 150);
    assert.equal(SEMINAR_HOST_ADDONS.email.priceUsd, 250);
    assert.equal(SEMINAR_HOST_ADDONS.ig_live.priceUsd, 500);
  });
});

describe("promotion", () => {
  it("maps legacy listing tiers", () => {
    assert.equal(seminarTierFromListing("featured"), "boost");
    assert.equal(seminarTierFromListing("premium"), "full_launch");
    assert.equal(seminarTierFromListing("full_launch"), "full_launch");
    assert.equal(seminarTierFromListing("nope"), null);
  });

  it("badges Boost and Full Launch as Featured, only while upcoming", () => {
    assert.equal(tierBadge("boost", { upcoming: true })?.label, "Featured");
    assert.equal(tierBadge("full_launch", { upcoming: true })?.label, "Featured");
    assert.equal(tierBadge("listed", { upcoming: true }), null);
    assert.equal(tierBadge("boost", { upcoming: false }), null);
  });

  it("includes items by tier", () => {
    assert.equal(tierIncludes("listed", "story_roundup"), true);
    assert.equal(tierIncludes("listed", "featured_spot"), false);
    assert.equal(tierIncludes("boost", "member_email_mention"), true);
    assert.equal(tierIncludes("boost", "reel"), false);
    assert.equal(tierIncludes("full_launch", "dedicated_email"), true);
    assert.equal(tierIncludes("host_partner", "reel"), false);
  });

  it("derives statuses from listing state", () => {
    const now = Date.parse("2027-01-20T12:00:00Z");
    const items = promotionItems({ tierId: "boost", published: true, upcoming: true, hasRegistrationLink: true, featuredUntil: "2027-02-05T05:00:00Z", now });
    const by = Object.fromEntries(items.map((item) => [item.key, item.status]));
    assert.equal(by.event_page, "live");
    assert.equal(by.tracked_link, "live");
    assert.equal(by.featured_spot, "live");
    assert.equal(by.reel, "not_included");
    assert.equal(promotionItems({ tierId: "listed", published: false, upcoming: true, hasRegistrationLink: false, featuredUntil: null })[0].status, "pending");
  });

  it("plans a timeline counted back from the start date", () => {
    const timeline = promotionTimeline("full_launch", "2027-02-05", Date.parse("2026-12-08T12:00:00Z"), "2026-12-08");
    const reel = timeline.find((entry) => entry.key === "reel");
    assert.equal(reel?.date, "2027-01-08");
    assert.equal(timeline[0].key, "event_page");
    assert.equal(timeline.at(-1)?.key, "post_event_report");
    assert.equal(promotionTimeline("listed", "2027-02-05").some((entry) => entry.key === "reel"), false);
  });

  it("computes ROI without assumed conversion", () => {
    assert.equal(breakEvenRegistrations(399, 399), 1);
    assert.equal(breakEvenRegistrations(999, 399), 3);
    assert.equal(breakEvenRegistrations(99, 0), null);
    assert.deepEqual(hostReturn(399, 400, 5), { revenue: 2000, net: 1601, multiple: 5 });
    assert.equal(clickRate(0, 3), null);
    assert.equal(clickRate(200, 10), 5);
  });
});

describe("copy and preview gates", () => {
  it("removes em and en dashes", () => {
    assert.equal(withoutDashes("The IN8 Summit 2026 \u2014 Perth"), "The IN8 Summit 2026, Perth");
    assert.equal(withoutDashes("Nov 21\u201322, 2026"), "Nov 21-22, 2026");
  });
  it("hides preview pages on production", () => {
    assert.equal(previewPagesEnabled({ VERCEL_ENV: "production" }), false);
    assert.equal(previewPagesEnabled({ VERCEL_ENV: "preview" }), true);
    assert.equal(previewPagesEnabled({}), true);
  });
});
