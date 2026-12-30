import assert from "node:assert/strict";
import test from "node:test";
import {
  PARTNER_CALL_URL,
  PARTNER_LOCK_NOTE,
  PARTNER_PROTECT,
  PARTNER_SUBHEAD,
  PARTNER_TERMS,
  PARTNER_TIERS,
  partnerLockNote,
  partnerNetworkLabel,
  partnerPlansSummary,
  partnerTierByKey,
} from "./offer.ts";

test("the public partner offer is the approved 3-tier lineup", () => {
  assert.equal(PARTNER_TIERS.length, 3);
  assert.equal(PARTNER_TIERS[0]?.name, "Portal Partner");
  assert.equal(PARTNER_TIERS[0]?.monthlyPrice, "$250");
  assert.equal(PARTNER_TIERS[0]?.annualPrice, "$2,500");
  assert.equal(PARTNER_TIERS[1]?.name, "Growth Partner");
  assert.equal(PARTNER_TIERS[1]?.recommended, true);
  assert.equal(PARTNER_TIERS[1]?.monthlyPrice, "$750");
  assert.equal(PARTNER_TIERS[1]?.annualPrice, "$7,500");
  assert.equal(PARTNER_TIERS[2]?.name, "Category Owner");
  assert.equal(PARTNER_TIERS[2]?.monthlyPrice, "$2,000");
  assert.equal(PARTNER_TIERS[2]?.annualPrice, "$20,000");
  assert.match(PARTNER_TIERS[1]?.includes.join(" ") || "", /Partner Spotlight/);
  assert.match(PARTNER_TIERS[2]?.includes.join(" ") || "", /category lock/i);
  assert.equal(PARTNER_TERMS.length, 4);
  assert.match(PARTNER_PROTECT, /never sold or shared/);
  assert.equal(PARTNER_CALL_URL, "https://calendly.com/drray-neurochirodirectory/neurochiro-partnership-call");
  assert.equal(partnerTierByKey("growth")?.name, "Growth Partner");
  assert.equal(partnerNetworkLabel(171), "171 paying nervous system chiropractors");
  assert.match(partnerLockNote(171), /Currently 171 paying nervous system chiropractors/);
  assert.match(PARTNER_LOCK_NOTE, /lock in their rate for 12 months/);
  assert.match(partnerPlansSummary(), /\$250 a month/);
  assert.match(partnerPlansSummary(), /\$750 a month/);
  assert.match(partnerPlansSummary(), /\$20,000 a year/);
  assert.match(PARTNER_SUBHEAD, /Three plans/);
});

test("partner offer copy has no dash punctuation or retired package names", () => {
  const blob = JSON.stringify({ PARTNER_TIERS, PARTNER_TERMS, PARTNER_PROTECT, PARTNER_LOCK_NOTE, PARTNER_SUBHEAD });
  assert.doesNotMatch(blob, /[\u2013\u2014]/);
  assert.doesNotMatch(blob, /Founding Partner|Exclusive Founding|\bAlly\b|Proof Panel|Student Launch Kit|revenue share|pay per result/i);
  assert.doesNotMatch(blob, /patients/i);
  assert.doesNotMatch(blob, /\$500 a month|\$5,000 a year|6-month trial|Category Lock extra|Live Lecture extra/i);
  assert.doesNotMatch(blob, /Perfect Storm|AlignLife/i);
});
