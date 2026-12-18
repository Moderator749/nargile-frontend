// `npm test` — the Aroma Kiosk stock list's brand accordion (same file as kiosk_app's lib/brandAccordion.ts).
import assert from "node:assert/strict";
import { test } from "node:test";

import { brandChangeCounts, filterKey, groupByBrand, isNarrowed, openBrands } from "./aromaKioskAccordion.ts";
import { changeCount, draftPrice, draftRule, draftStock, EMPTY_DRAFT } from "./aromaKioskDraft.ts";

const grid = (v) => ({ 25: v, 50: v, 250: v });
const flavor = (id, brand_id) => ({
  id, brand_id,
  stock: { bahcelievler: grid(true), esenyurt: grid(true) },
  prices: { bahcelievler: grid(null), esenyurt: grid(null) },
  tiers: { WHOLESALE: grid(null), CAFE: grid(null) },
});

test("groups by brand, brands in first-seen order", () => {
  const g = groupByBrand([flavor(3, 2), flavor(1, 1), flavor(4, 2)]);
  assert.deepEqual(g.map((x) => [x.brandId, x.flavors.map((f) => f.id)]), [[2, [3, 4]], [1, [1]]]);
  assert.deepEqual(groupByBrand([]), []);
});

test("per-brand changes add up to changeCount (shared price = 1, rule counts for its brand)", () => {
  const a = flavor(1, 1);
  const b = flavor(3, 2);
  let d = draftStock(EMPTY_DRAFT, a, "esenyurt", 25, false);
  d = draftPrice(d, a, ["bahcelievler", "esenyurt"], 50, 200);           // two entries, one change
  d = draftStock(d, b, "bahcelievler", 250, false);
  d = draftRule(d, null, 2, 25, { cost: "100", vat_mode: "EXCL", vat_rate: 20, wholesale_pct: "10", cafe_pct: "10", retail_pct: "20" });
  const per = brandChangeCounts(Object.values(d), (id) => ({ 1: 1, 3: 2 })[id]);
  assert.deepEqual([...per], [[1, 2], [2, 2]]);
  assert.equal(per.get(1) + per.get(2), changeCount(d));
});

test("narrowing: search, status filter or one brand", () => {
  assert.equal(isNarrowed({ query: "  ", filter: "all", brand: "all" }), false);
  assert.equal(isNarrowed({ query: "elma", filter: "all", brand: "all" }), true);
  assert.equal(isNarrowed({ query: "", filter: "out-esenyurt", brand: "all" }), true);
  assert.equal(isNarrowed({ query: "", filter: "all", brand: 3 }), true);
});

test("open brands: own choice when not narrowed; all matches open while searching, re-opened when the search changes", () => {
  const manual = new Set([1]);
  assert.deepEqual([...openBrands(false, "", manual, null, [1, 2])], [1]);
  assert.deepEqual([...openBrands(false, "", new Set(), null, [1, 2])], []);                       // first load: all closed
  const key = filterKey({ query: "elma", filter: "all", brand: "all" });
  assert.deepEqual([...openBrands(true, key, manual, null, [2, 3])], [2, 3]);
  assert.deepEqual([...openBrands(true, key, manual, { key, open: new Set([3]) }, [2, 3])], [3]);   // closed during this search
  const next = filterKey({ query: "elmas", filter: "all", brand: "all" });
  assert.deepEqual([...openBrands(true, next, manual, { key, open: new Set([3]) }, [2, 3])], [2, 3]);
});
