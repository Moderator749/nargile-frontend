// `npm test` — "Siparişlerim" › Detay: the product link, and the labels in TR / EN / AR.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { lineHref } from "./orderDetail.ts";

test("a line links to its product only while it is on the storefront", () => {
  assert.equal(lineHref({ product_slug: "adalya-love-66-50-gr" }), "/adalya-love-66-50-gr");
  assert.equal(lineHref({ product_slug: null }), null);
});

test("the Detay labels exist in Turkish, English and Arabic — the purchased items only", () => {
  const src = readFileSync(new URL("./i18n/messages/orders.ts", import.meta.url), "utf8");
  const blocks = src.split(/\n    detail: \{\n/).slice(1).map((b) => b.slice(0, b.indexOf("\n    },\n")));
  assert.equal(blocks.length, 3, "one detail block per language");
  const keys = blocks.map((b) => [...b.matchAll(/^ {6}(\w+):/gm)].map((m) => m[1]));
  assert.deepEqual(keys[1], keys[0]);
  assert.deepEqual(keys[2], keys[0]);
  for (const k of ["show", "itemsHeading", "notOnSale", "code", "loadFailed", "retry"]) assert.ok(keys[0].includes(k), k);
  // The price breakdown and the delivery / payment / cargo sections are gone (2026-12-18).
  for (const k of ["amountsHeading", "deliveryHeading", "grandTotal", "track", "invoice"]) assert.ok(!keys[0].includes(k), k);
  assert.match(blocks[0], /Alınan Ürünler/);
  assert.match(blocks[1], /Items Purchased/);
  assert.match(blocks[2], /[؀-ۿ]/);
  assert.doesNotMatch(blocks[2], /Alınan|Items Purchased/);
});

test("the detail panel renders the purchased items and nothing else", () => {
  const panel = readFileSync(new URL("../components/orders/OrderDetailPanel.tsx", import.meta.url), "utf8");
  assert.match(panel, /t\.itemsHeading/);
  assert.doesNotMatch(panel, /amountsHeading|deliveryHeading|grandTotal|breakdownRows|trackingHref|shipping_address/);
});
