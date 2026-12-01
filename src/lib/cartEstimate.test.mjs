// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { coalInCart, estimateCart } from "./cartEstimate.ts";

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

// The "%50 Kuralı", as checkout_engine.shipping_quote has it (2026-12-01 live parameters).
const coalParams = {
  ...params,
  coal_max_ratio: "0.5000",
  coal_rule_basis: "kg",
  coal_min_kg: "20",
  coal_min_quantity: 20,
};
const line = (price, quantity, extra = {}) => ({ variant_id: "v", product_name: "p", price, segment_price: null, quantity, ...extra });

test("a coal-heavy cart over the threshold is not free below 20 kg of coal", () => {
  // 4 × 900 TL of coal (1 kg each) + 400 TL of hardware: 90% coal, 4 kg.
  const lines = [line("900.00", 4, { coal: true, weight_kg: "1.000" }), line("400.00", 1, { coal: false })];
  const coal = coalInCart(lines);
  assert.deepEqual(coal, { amount: 3600, kg: 4, quantity: 4, weightUnknown: false });
  const e = estimateCart(4000, coalParams, { coal });
  assert.equal(e.freeShipping, false);
  assert.equal(e.toFreeShipping, 0);
  assert.deepEqual(e.coalHeld, { basis: "kg", minimum: 20, have: 4, weightUnknown: false });
});

test("20 kg of coal, or coal at half the cart or less, ships free from the threshold", () => {
  const heavy = coalInCart([line("200.00", 20, { coal: true, weight_kg: "1.000" })]);
  assert.equal(estimateCart(4000, coalParams, { coal: heavy }).freeShipping, true);
  // Exactly 50% is not over the ratio.
  const half = coalInCart([line("1500.00", 1, { coal: true, weight_kg: "1" }), line("1500.00", 1, { coal: false })]);
  const e = estimateCart(3000, coalParams, { coal: half });
  assert.equal(e.freeShipping, true);
  assert.equal(e.coalHeld, null);
});

test("a coal line without a weight counts 0 kg, and an old line without the flag counts as coal", () => {
  const coal = coalInCart([line("3500.00", 1, { weight_kg: null })]);
  assert.deepEqual(coal, { amount: 3500, kg: 0, quantity: 1, weightUnknown: true });
  assert.deepEqual(estimateCart(3500, coalParams, { coal }).coalHeld, { basis: "kg", minimum: 20, have: 0, weightUnknown: true });
});

test("the quantity basis counts units; a Kargo Bedava line frees the cart whatever its coal", () => {
  const coal = coalInCart([line("200.00", 19, { coal: true })]);
  const byUnits = { ...coalParams, coal_rule_basis: "quantity" };
  assert.deepEqual(estimateCart(3800, byUnits, { coal }).coalHeld, { basis: "quantity", minimum: 20, have: 19, weightUnknown: false });
  assert.equal(estimateCart(4000, byUnits, { coal: coalInCart([line("200.00", 20, { coal: true })]) }).freeShipping, true);
  const e = estimateCart(3800, coalParams, { coal, shipsFree: true });
  assert.equal(e.freeShipping, true);
  assert.equal(e.coalHeld, null);
});

test("below the threshold the coal rule says nothing: the way to free shipping stays", () => {
  const coal = coalInCart([line("1000.00", 2, { coal: true })]);
  const e = estimateCart(2000, coalParams, { coal });
  assert.equal(e.coalHeld, null);
  assert.equal(e.toFreeShipping, 1000);
});
