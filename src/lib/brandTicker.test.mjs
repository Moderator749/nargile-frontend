// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { tickerBrands } from "./brandTicker.ts";

const brand = (slug, product_count, extra = {}) => ({
  id: slug.length, name: slug.toUpperCase(), slug, search_term: slug, logo_url: null, is_active: true, sort_order: 0, product_count, ...extra,
});

test("the ticker leaves out brands with nothing to buy, and sends BuCoco to its coal category", () => {
  const shown = tickerBrands(
    [brand("oduman", 97), brand("bucoco", 0), brand("sultancoco", 0), brand("alkamik-bowl", 0), brand("kong", 13), brand("eski", 5, { is_active: false })],
    [],
  );
  assert.deepEqual(shown.map((b) => b.slug), ["oduman", "bucoco", "kong"]);
  assert.equal(shown.find((b) => b.slug === "bucoco").href, "/bucoco-nargile-komuru");
  assert.equal(shown.find((b) => b.slug === "oduman").href, undefined);
});

test("a brand comes back once it has a product; an API without counts keeps every brand", () => {
  assert.deepEqual(tickerBrands([brand("sultancoco", 2)], []).map((b) => b.slug), ["sultancoco"]);
  assert.deepEqual(tickerBrands([brand("alkamik-bowl", undefined)], []).map((b) => b.slug), ["alkamik-bowl"]);
  assert.deepEqual(tickerBrands(null, ["A", "B"]), [{ name: "A" }, { name: "B" }]);
});
