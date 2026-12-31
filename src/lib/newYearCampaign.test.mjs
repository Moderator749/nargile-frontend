// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { NEW_YEAR_2027, campaignPointsState, newYearCampaignOpen, nextCampaignChange, spendablePoints } from "./newYearCampaign.ts";

const at = (iso) => Date.parse(iso);

test("open from 1 January 00:00 to 3 January 23:59:59, İstanbul time", () => {
  assert.equal(newYearCampaignOpen(at("2026-12-31T23:59:59+03:00")), false);
  assert.equal(newYearCampaignOpen(at("2027-01-01T00:00:00+03:00")), true);
  assert.equal(newYearCampaignOpen(at("2027-01-03T23:59:59.999+03:00")), true);
  assert.equal(newYearCampaignOpen(at("2027-01-04T00:00:00+03:00")), false);
  // The same edges whatever clock the visitor keeps.
  assert.equal(newYearCampaignOpen(at("2026-12-31T21:00:00Z")), true);
  assert.equal(newYearCampaignOpen(at("2027-01-03T21:00:00Z")), false);
});

test("a page left open knows when to look again", () => {
  assert.equal(nextCampaignChange(at("2026-12-31T12:00:00Z")), NEW_YEAR_2027.startsAt);
  assert.equal(nextCampaignChange(NEW_YEAR_2027.startsAt), NEW_YEAR_2027.endsAt);
  assert.equal(nextCampaignChange(NEW_YEAR_2027.endsAt), null);
});

test("campaign points: locked short of the least cart, open from it, never under a used number", () => {
  assert.equal(campaignPointsState({ missing: "1.00", phone_used: false }), "locked");
  assert.equal(campaignPointsState({ missing: "0.00", phone_used: false }), "open");
  assert.equal(campaignPointsState({ missing: "0.00", phone_used: true }), "phone-used");
});

test("the points asked for are held to what the cart may spend", () => {
  assert.equal(spendablePoints(350, 150), 150);
  assert.equal(spendablePoints(100, 350), 100);
  assert.equal(spendablePoints(200, 0), 0);
  assert.equal(spendablePoints(200, undefined), 200);
});
