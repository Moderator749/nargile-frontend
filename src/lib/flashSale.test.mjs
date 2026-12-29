// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { saleState, whileStocksLast } from "./flashSale.ts";

const price = { price_incl_tax: "100.00", currency: "TRY" };
const deal = (ends_at) => ({ flash_sale: { price, ends_at } });
const product = { is_opportunity: true };
const NOW = Date.parse("2026-12-29T12:00:00Z");

test("a deal without an end date lasts while the stock does", () => {
  const sale = saleState(product, deal(null), NOW);
  assert.equal(sale.kind, "live");
  assert.equal(whileStocksLast(sale, false), true);
  // The same on the server, before the browser's clock is known.
  assert.equal(whileStocksLast(saleState(product, deal(null), null), false), true);
  // Nothing left: it is sold out, not "while stocks last".
  assert.equal(whileStocksLast(sale, true), false);
});

test("a deal with an end date shows its clock instead", () => {
  const sale = saleState(product, deal("2026-12-31T21:00:00Z"), NOW);
  assert.equal(sale.kind, "live");
  assert.equal(whileStocksLast(sale, false), false);
});

test("nothing is said once the deal is over, or where there is none", () => {
  assert.equal(whileStocksLast(saleState(product, deal("2026-12-28T21:00:00Z"), NOW), false), false);
  assert.equal(whileStocksLast(saleState(product, {}, NOW), false), false);
  assert.equal(whileStocksLast(saleState({ is_opportunity: false }, {}, NOW), false), false);
});
