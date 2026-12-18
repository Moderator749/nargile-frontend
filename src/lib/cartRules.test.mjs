// `npm test` — Node's own runner; it reads the TypeScript module as is.
// Mirrors saas_backend/tests/test_cart_rule_quantities.py.
import assert from "node:assert/strict";
import { test } from "node:test";

import { cartRules, ruleLine } from "./cartRules.ts";
import { estimateCart } from "./cartEstimate.ts";

const line = (key, unit, quantity, rules = {}) => ({
  key,
  quantity,
  amount: unit * quantity,
  shipsFreeFrom: null,
  cartRuleFrom: null,
  volumeDiscount: true,
  ...rules,
});
const params = {
  free_shipping_threshold: "3000.00",
  volume_tiers: [
    { threshold: "30000.00", rate: "0.05" },
    { threshold: "50000.00", rate: "0.08" },
  ],
};

test("Kargo Bedava: below its Adet şartı nothing, from it the whole cart", () => {
  assert.equal(cartRules([line("lule", 200, 2, { shipsFreeFrom: 3 })]).shipsFree, false);
  assert.equal(cartRules([line("lule", 200, 3, { shipsFreeFrom: 3 })]).shipsFree, true);
  assert.equal(cartRules([line("lule", 200, 4, { shipsFreeFrom: 3 })]).shipsFree, true);
});

test("Kargo Bedava: a product's colours count together, two products do not", () => {
  const red = line("lule", 200, 2, { shipsFreeFrom: 3 });
  assert.equal(cartRules([red, line("lule", 200, 1, { shipsFreeFrom: 3 })]).shipsFree, true);
  assert.equal(cartRules([red, line("other", 200, 1, { shipsFreeFrom: 3 })]).shipsFree, false);
});

test("%50 Kuralı: a dominant cart short of its minimum is held back past the threshold", () => {
  const r = cartRules([line("coal", 400, 10, { cartRuleFrom: 20 })]);
  assert.deepEqual(r.cartRuleShort, { minimum: 20, quantity: 10 });
  const e = estimateCart(4000, params, r);
  assert.equal(e.freeShipping, false);
  assert.deepEqual(e.cartRuleShort, { minimum: 20, quantity: 10 });
  assert.equal(e.toFreeShipping, 0);
});

test("%50 Kuralı: met, the threshold decides; it never grants free shipping on its own", () => {
  assert.equal(cartRules([line("coal", 200, 20, { cartRuleFrom: 20 })]).cartRuleShort, null);
  const small = cartRules([line("coal", 50, 20, { cartRuleFrom: 20 })]);
  assert.equal(estimateCart(1000, params, small).freeShipping, false);
});

test("%50 Kuralı: half or less of the cart changes nothing; just over applies it", () => {
  assert.equal(cartRules([line("coal", 300, 5, { cartRuleFrom: 20 }), line("set", 1500, 1)]).cartRuleShort, null);
  assert.notEqual(cartRules([line("coal", 301, 5, { cartRuleFrom: 20 }), line("set", 1500, 1)]).cartRuleShort, null);
});

test("%50 Kuralı: different minimums count as shares", () => {
  assert.equal(
    cartRules([line("a", 200, 10, { cartRuleFrom: 20 }), line("b", 200, 5, { cartRuleFrom: 10 })]).cartRuleShort,
    null,
  );
  assert.deepEqual(
    cartRules([line("a", 200, 10, { cartRuleFrom: 20 }), line("b", 200, 4, { cartRuleFrom: 10 })]).cartRuleShort,
    { minimum: null, quantity: 14 },
  );
});

test("%50 Kuralı: Kargo Bedava still frees the cart", () => {
  const r = cartRules([line("coal", 400, 10, { cartRuleFrom: 20 }), line("lule", 100, 1, { shipsFreeFrom: 1 })]);
  const e = estimateCart(4100, params, r);
  assert.equal(e.freeShipping, true);
  assert.equal(e.cartRuleShort, null);
});

test("Sepet İndirimi: the ciro is judged on, and taken off, the lines with it on", () => {
  const r = cartRules([line("on", 1000, 25), line("off", 1000, 25, { volumeDiscount: false })]);
  assert.equal(r.volumeBase, 25000);
  const e = estimateCart(50000, params, r);
  assert.equal(e.volumeDiscount, 0);
  assert.deepEqual(e.nextTier, { threshold: 30000, rate: 0.05, remaining: 5000 });
  const all = estimateCart(35000, params, cartRules([line("on", 1000, 35)]));
  assert.equal(all.volumeDiscount, 1750);
});

test("ruleLine: the live rules win over the line's snapshot", () => {
  const stored = { variant_id: "v1", quantity: 2, product_id: "p1", ships_free_from: 1, cart_rule_from: null };
  const live = { product_id: "p1", ships_free_from: null, cart_rule_from: 20, volume_discount: false };
  assert.deepEqual(ruleLine(stored, 100, live), {
    key: "p1", quantity: 2, amount: 100, shipsFreeFrom: null, cartRuleFrom: 20, volumeDiscount: false,
  });
  // An old line with no rules kept and no live answer: keyed by its colour, nothing applies.
  assert.deepEqual(ruleLine({ variant_id: "v9", quantity: 1 }, 50), {
    key: "v9", quantity: 1, amount: 50, shipsFreeFrom: null, cartRuleFrom: null, volumeDiscount: true,
  });
});
