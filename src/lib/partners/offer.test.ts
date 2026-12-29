import assert from "node:assert/strict";
import test from "node:test";
import {
  PARTNER_CALL_URL,
  PARTNER_EXTRAS,
  PARTNER_INCLUDES,
  PARTNER_PACKAGE,
  PARTNER_PROTECT,
  PARTNER_TERMS,
} from "./offer.ts";

test("the public partner offer is one package at the approved prices", () => {
  assert.equal(PARTNER_PACKAGE.name, "NeuroChiro Partner");
  assert.equal(PARTNER_PACKAGE.monthlyPrice, "$500");
  assert.equal(PARTNER_PACKAGE.annualPrice, "$5,000");
  assert.equal(PARTNER_INCLUDES.length, 6);
  assert.equal(PARTNER_INCLUDES[2]?.cadence, "Every day");
  assert.equal(PARTNER_INCLUDES[2]?.detail, "1 post or story on NeuroChiro's social media pages promoting your business");
  assert.equal(PARTNER_EXTRAS[0]?.name, "Live Lecture");
  assert.equal(PARTNER_EXTRAS[0]?.price, "$1,000");
  assert.equal(PARTNER_EXTRAS[1]?.name, "Category Lock");
  assert.match(PARTNER_EXTRAS[1]?.price || "", /\$15,000/);
  assert.equal(PARTNER_TERMS.length, 4);
  assert.match(PARTNER_PROTECT, /never sold or shared/);
  assert.equal(PARTNER_CALL_URL, "https://calendly.com/drray-neurochirodirectory/neurochiro-partnership-call");
});

test("partner offer copy has no dash punctuation or retired tier names", () => {
  const blob = JSON.stringify({ PARTNER_PACKAGE, PARTNER_INCLUDES, PARTNER_TERMS, PARTNER_EXTRAS, PARTNER_PROTECT });
  assert.doesNotMatch(blob, /[\u2013\u2014]/);
  assert.doesNotMatch(blob, /Founding Partner|Exclusive Founding|\bAlly\b|Proof Panel|Student Launch Kit|revenue share|pay per result/i);
  assert.doesNotMatch(blob, /patients/i);
  assert.doesNotMatch(blob, /every other week|2 a month/i);
});
