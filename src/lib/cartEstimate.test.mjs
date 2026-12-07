// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { estimateCart } from "./cartEstimate.ts";

const params = {
  free_shipping_threshold: "3000.00",
  volume_tiers: [
    { threshold: "50000.00", rate: "0.08" },
    { threshold: "30000.00", rate: "0.05" },
  ],
};

test("below the first tier: no discount, the way to free shipping", () => {
  const e = estimateCart(1190, params);
  assert.equal(e.volumeDiscount, 0);
  assert.equal(e.total, 1190);
  assert.equal(e.freeShipping, false);
  assert.equal(e.toFreeShipping, 1810);
  assert.deepEqual(e.nextTier, { threshold: 30000, rate: 0.05, remaining: 28810 });
});

test("the highest tier reached gives its rate; the threshold itself counts", () => {
  assert.equal(estimateCart(30000, params).volumeRate, 0.05);
  const e = estimateCart(33874, params);
  assert.equal(e.volumeDiscount, 1693.7);
  assert.equal(e.total, 32180.3);
  assert.equal(e.freeShipping, true);
  assert.equal(e.toFreeShipping, 0);
  assert.equal(e.nextTier.threshold, 50000);
  const top = estimateCart(60000, params);
  assert.equal(top.volumeRate, 0.08);
  assert.equal(top.nextTier, null);
});

test("a line meeting its product's Kargo Bedava switch frees the cart under the threshold", () => {
  const e = estimateCart(1190, params, { shipsFree: true });
  assert.equal(e.freeShipping, true);
  assert.equal(e.toFreeShipping, 0); // no "3.000 TL'ye X TL kaldı"
  // Without one, the threshold still rules (a 3,000 TL+ cart ships free with no switch).
  assert.equal(estimateCart(1190, params).freeShipping, false);
  assert.equal(estimateCart(3000, params).freeShipping, true);
});

// The coal "%50 Kuralı" was retired on 2026-12-07: coal carts follow the threshold like any other.
test("a cart of coal follows the threshold alone: no 20 kg minimum, nothing held back", () => {
  // 4 × 900 TL of 1 kg coal boxes + 400 TL of hardware (90% coal, 4 kg): free from 3,000 TL.
  const e = estimateCart(4000, params);
  assert.equal(e.freeShipping, true);
  assert.equal(e.toFreeShipping, 0);
  assert.equal("coalHeld" in e, false);
  // A 20 kg case under the threshold: the way to free shipping, as for anything else.
  const below = estimateCart(2000, params);
  assert.equal(below.freeShipping, false);
  assert.equal(below.toFreeShipping, 1000);
  // Old coal parameters still in a cached read are ignored.
  const old = { ...params, coal_max_ratio: "0.5000", coal_rule_basis: "kg", coal_min_kg: "20", coal_min_quantity: 20 };
  assert.equal(estimateCart(4000, old).freeShipping, true);
});
