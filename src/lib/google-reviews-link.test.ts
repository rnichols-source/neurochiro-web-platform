import { test } from "node:test";
import assert from "node:assert/strict";
import { toGoogleReviewsLink, extractGoogleFeatureId, placeIdToFeatureId } from "./google-reviews-link.ts";

const reviews = (fid: string) => `https://www.google.com/maps/place//data=!4m4!3m3!1s${fid}!9m1!1b1`;

test("place id converts to feature id", () => {
  assert.equal(placeIdToFeatureId("ChIJ71Qbg9gwV0ARys07gTO83sE"), "0x405730d8831b54ef:0xc1debc33813bcdca");
});

test("feature id in maps data link", () => {
  assert.equal(
    toGoogleReviewsLink("https://www.google.com/maps/place/Anchor+Chiropractic/@36.1136949,-115.2842809,17z/data=!4m6!3m5!1s0x80c8b8bd7ea3fb37:0x2e475ef7b87fcdef!8m2!3d36.1136949!4d-115.2842809"),
    reviews("0x80c8b8bd7ea3fb37:0x2e475ef7b87fcdef"),
  );
});

test("feature id in #lrd search link", () => {
  assert.equal(
    toGoogleReviewsLink("https://www.google.com/search?q=O%E2%80%99Dell+Family+Chiropractic+lathrup+mi#lrd=0x8824c86e18103093:0x26501f30ca819ddd,3,,,"),
    reviews("0x8824c86e18103093:0x26501f30ca819ddd"),
  );
});

test("cid links", () => {
  assert.equal(toGoogleReviewsLink("https://www.google.com/maps?cid=13969810023547391434"), reviews("0x0:0xc1debc33813bcdca"));
  assert.equal(toGoogleReviewsLink("https://maps.google.com/?cid=12129183956402307538"), reviews("0x0:0x" + (BigInt("12129183956402307538")).toString(16)));
});

test("place id links", () => {
  assert.equal(toGoogleReviewsLink("https://www.google.com/maps/place/?q=place_id:ChIJu3xz5odxV4gRg5CaqZ0ifd4"), reviews("0x88577187e6737cbb:0xde7d229da99a9083"));
  assert.equal(toGoogleReviewsLink("https://www.google.com/maps/search/?api=1&query=Monarch+Chiropractic+Kalispell+MT&query_place_id=ChIJIXsmtVBbZlMRoGs4ZIQipaU"), reviews("0x53665b50b5267b21:0xa5a5228464386ba0"));
});

test("g.page business review link uses its CID", () => {
  assert.equal(toGoogleReviewsLink("https://g.page/r/CekY7vzp4FRzEBM/review"), reviews("0x0:0x7354e0e9fcee18e9"));
});

test("links without an id are left unchanged", () => {
  const whitby = "https://www.google.com/maps/place/124+Athol+St,+Whitby,+ON+L1N+3Y9/@43.879596,-78.939592,17z";
  assert.equal(toGoogleReviewsLink(whitby), whitby);
  assert.equal(extractGoogleFeatureId("https://share.google/35gZQvAcEUHc3f4nh"), null);
  assert.equal(toGoogleReviewsLink(""), null);
  assert.equal(toGoogleReviewsLink(null), null);
});
