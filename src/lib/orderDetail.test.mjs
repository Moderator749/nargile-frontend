// `npm test` — "Siparişlerim" › Detay: the amount rows, the product link, and the labels in TR / EN / AR.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { breakdownRows, lineHref, pieceCount } from "./orderDetail.ts";

const order = (o = {}) => ({
  subtotal: "1500.00",
  other_discount: "0.00",
  recovery_discount: "0.00",
  points_discount: "0.00",
  shipping_cost: "0.00",
  shipping_payer: "SHOP",
  grand_total: "1500.00",
  ...o,
});

test("only the discounts the order had are listed, then the carriage", () => {
  const rows = breakdownRows(order({ other_discount: "75.00", points_discount: "20.00", shipping_cost: "99.90", grand_total: "1504.90" }));
  assert.deepEqual(rows.map((r) => [r.key, r.amount, r.discount]), [
    ["subtotal", 1500, false],
    ["discount", 75, true],
    ["points", 20, true],
    ["shipping", 99.9, false],
  ]);
  assert.equal(rows.at(-1).shippingNote, undefined);
  // The rows add up to the order's own grand total.
  const sum = rows.reduce((n, r) => n + (r.discount ? -r.amount : r.amount), 0);
  assert.equal(Math.round(sum * 100) / 100, 1504.9);
});

test("a recovery discount has its own row; a missing one counts as none", () => {
  assert.deepEqual(breakdownRows(order({ recovery_discount: "50.00" })).map((r) => r.key), ["subtotal", "recovery", "shipping"]);
  assert.deepEqual(breakdownRows(order({ recovery_discount: undefined })).map((r) => r.key), ["subtotal", "shipping"]);
});

test("carriage: free when the shop paid, 'paid on delivery' when the buyer pays the carrier", () => {
  assert.equal(breakdownRows(order()).at(-1).shippingNote, "free");
  assert.equal(breakdownRows(order({ shipping_payer: "RECEIVER" })).at(-1).shippingNote, "receiver");
});

test("a line links to its product only while it is on the storefront", () => {
  assert.equal(lineHref({ product_slug: "adalya-love-66-50-gr" }), "/adalya-love-66-50-gr");
  assert.equal(lineHref({ product_slug: null }), null);
  assert.equal(pieceCount([{ quantity: 2 }, { quantity: 3 }]), 5);
});

test("the Detay labels exist in Turkish, English and Arabic", () => {
  const src = readFileSync(new URL("./i18n/messages/orders.ts", import.meta.url), "utf8");
  const blocks = src.split(/\n    detail: \{\n/).slice(1).map((b) => b.slice(0, b.indexOf("\n    },\n")));
  assert.equal(blocks.length, 3, "one detail block per language");
  const keys = blocks.map((b) => [...b.matchAll(/^ {6}(\w+):/gm)].map((m) => m[1]));
  assert.deepEqual(keys[1], keys[0]);
  assert.deepEqual(keys[2], keys[0]);
  for (const k of ["itemsHeading", "amountsHeading", "deliveryHeading", "grandTotal", "track", "notOnSale"]) assert.ok(keys[0].includes(k), k);
  assert.match(blocks[0], /Alınan Ürünler/);
  assert.match(blocks[1], /Items Purchased/);
  assert.match(blocks[2], /[؀-ۿ]/);
  assert.doesNotMatch(blocks[2], /Alınan|Items Purchased/);
});
