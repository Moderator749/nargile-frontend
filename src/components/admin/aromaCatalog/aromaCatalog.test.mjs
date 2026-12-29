// `npm test` — the Aroma price catalogue's pure logic (same file as kiosk_app's admin/catalog/aromaCatalog.ts).
import assert from "node:assert/strict";
import { test } from "node:test";

import { buildCatalog, catalogFileTitle, catalogTitle, catPrice, paginate } from "./aromaCatalog.ts";

const S = (b, e) => ({
  bahcelievler: { 25: b[0] === "1", 50: b[1] === "1", 250: b[2] === "1" },
  esenyurt: { 25: e[0] === "1", 50: e[1] === "1", 250: e[2] === "1" },
});
const P = (b, e) => ({ bahcelievler: { 25: b[0], 50: b[1], 250: b[2] }, esenyurt: { 25: e[0], 50: e[1], 250: e[2] } });
const flavors = [
  { id: 1, brand_id: 1, code: "ADL 01", name_tr: "Love 66", notes_tr: "Karpuz", stock: S("110", "111"), prices: P([120, null, 1250], [125, 210, 1300]) },
  { id: 2, brand_id: 1, code: "ADL 02", name_tr: "Lady killer", notes_tr: "", stock: S("000", "011"), prices: P([150, 260, 0], [150, 260, null]) },
  { id: 3, brand_id: 2, code: "DA 01", name_tr: "Çift elma", notes_tr: "", stock: S("111", "111"), prices: P([90, null, null], [95, null, null]) },
  { id: 4, brand_id: 2, code: "DA 99", name_tr: "Gizli", notes_tr: "", visible: false, stock: S("111", "111"), prices: P([1, 1, 1], [1, 1, 1]) },
];
const brands = [{ id: 1, name: "Adalya", logoUrl: null }, { id: 2, name: "Daim", logoUrl: null }, { id: 3, name: "Pasif", logoUrl: null, active: false }];
const sizes = [25, 50, 250];

test("catalogue: picked brands, the branch's prices, '—' for none, hidden flavours left out", () => {
  const all = buildCatalog(brands, flavors, { brandIds: [1, 2, 3], branch: "bahcelievler", sizes, hideOutOfStock: false });
  assert.deepEqual(all.map((s) => [s.brand.name, s.rows.map((r) => r.code)]), [["Adalya", ["ADL 01", "ADL 02"]], ["Daim", ["DA 01"]]]);
  assert.deepEqual(all[0].rows[1].prices, [150, 260, null]);           // 0 → —
  const hide = buildCatalog(brands, flavors, { brandIds: [1], branch: "bahcelievler", sizes, hideOutOfStock: true });
  // the out-of-stock 250 keeps its price and is flagged red (stock false)
  assert.deepEqual(hide[0].rows.map((r) => [r.code, r.prices, r.stock]), [["ADL 01", [120, null, 1250], [true, true, false]]]);
  assert.deepEqual(buildCatalog(brands, flavors, { brandIds: [], branch: "esenyurt", sizes, hideOutOfStock: false }), []);
});

test("catalogue: pages never strand a brand heading and carry a brand on with (devam)", () => {
  const rows = (n) => Array.from({ length: n }, (_, i) => ({ id: i, code: `C${i}`, name: "", notes: "", prices: [] }));
  const pages = paginate([{ brand: brands[0], rows: rows(5) }, { brand: brands[1], rows: rows(4) }], { capacity: 60, head: 15, row: 10 });
  assert.deepEqual(pages.map((p) => p.blocks.map((b) => `${b.brand.name}:${b.rows.length}${b.continued ? "+" : ""}`)),
    [["Adalya:4"], ["Adalya:1+", "Daim:2"], ["Daim:2+"]]);
});

test("catalogue: prices, title and file name", () => {
  assert.equal(catPrice(1250), "1.250 ₺");
  assert.equal(catPrice(0), "—");
  const br = { slug: "esenyurt", name: "Esenyurt", code: "ESN" };
  assert.equal(catalogTitle(br, brands, [1, 2]), "Esenyurt (ESN) · Perakende · Tüm Markalar");
  assert.equal(catalogTitle(br, brands, [1], "CAFE"), "Esenyurt (ESN) · Kafe · Adalya");
  assert.equal(catalogFileTitle(br, "Esenyurt (ESN) · Kafe · Adalya", "15.12.2026"), "Aroma Fiyat Listesi - ESN - Kafe - Adalya - 15.12.2026");
  assert.equal(catalogFileTitle(br, "Esenyurt (ESN) · Kafe · Adalya", "15.12.2026", "Aroma İçerik Listesi"), "Aroma İçerik Listesi - ESN - Kafe - Adalya - 15.12.2026");
});

test("catalogue: a Kafe / Toptan catalogue reads the tier prices, coloured by the branch's stock", () => {
  const withTiers = flavors.map((f) => (f.id === 1 ? { ...f, tiers: { CAFE: { 25: 110, 50: 190, 250: null }, WHOLESALE: { 25: 100 } } } : f));
  const cafe = buildCatalog(brands, withTiers, { brandIds: [1], branch: "bahcelievler", sizes, hideOutOfStock: false, tier: "CAFE" });
  assert.deepEqual(cafe[0].rows[0].prices, [110, 190, null]);
  assert.deepEqual(cafe[0].rows[0].stock, [true, true, false]);
  const ws = buildCatalog(brands, withTiers, { brandIds: [1], branch: "bahcelievler", sizes, hideOutOfStock: false, tier: "WHOLESALE" });
  assert.deepEqual(ws[0].rows[0].prices, [100, null, null]);
});

import { computeRule, EMPTY_RULE, finalRule, ruleForServer, ruleProblem } from "./tobaccoPricing.ts";

test("tobacco cetvel: the same vectors as the kiosk server (test_tobacco_pricing.py)", () => {
  const VECTORS = [
    ["100", "EXCL", 20, "10", "10", "20", 132, 145.2, 175],
    ["120", "INCL", 20, "10", "10", "20", 132, 145.2, 175],
    ["57.5", "EXCL", 20, "12.5", "8", "25", 77.63, 83.84, 105],
    ["250", "EXCL", 0, "0", "0", "0", 250, 250, 250],
    ["99.99", "EXCL", 10, "-10", "5", "33.33", 98.99, 103.94, 139],
    ["57.5", "INCL", 20, "0", "0", "0", 57.5, 57.5, 58],
    ["69", "INCL", 20, "0", "0", "0", 69, 69, 69],
  ];
  for (const [cost, vat_mode, vat_rate, w, c, r, ew, ec, er] of VECTORS) {
    assert.deepEqual(computeRule({ ...EMPTY_RULE, cost, vat_mode, vat_rate, wholesale_pct: w, cafe_pct: c, retail_pct: r }),
      { WHOLESALE: ew, CAFE: ec, RETAIL: er }, `${cost} ${vat_mode}`);
  }
  const rule = { ...EMPTY_RULE, cost: "57,5", vat_mode: "EXCL", vat_rate: 20, wholesale_pct: "12,5", cafe_pct: "", retail_pct: "25" };
  assert.deepEqual(ruleForServer(rule), { cost: "57.5", vat_mode: "EXCL", vat_rate: 20, wholesale_pct: "12.5", cafe_pct: "0", retail_pct: "25",
    wholesale_price: null, cafe_price: null, retail_price: null });
  assert.match(ruleProblem({ ...rule, cost: "0" }), /Alış/);
  assert.match(ruleProblem({ ...rule, vat_rate: 18 }), /KDV/);
});

test("tobacco cetvel: a hand-typed final price wins for its tier only; retail stays whole lira; empty = calculated", () => {
  const base = { ...EMPTY_RULE, cost: "100", wholesale_pct: "10", cafe_pct: "10", retail_pct: "20" };
  assert.deepEqual(finalRule(base), { WHOLESALE: 132, CAFE: 145.2, RETAIL: 175 });
  assert.deepEqual(finalRule({ ...base, cafe_price: "125" }), { WHOLESALE: 132, CAFE: 125, RETAIL: 175 });
  assert.deepEqual(finalRule({ ...base, retail_price: "134,50", wholesale_price: "1.130" }), { WHOLESALE: 1130, CAFE: 145.2, RETAIL: 135 });
  assert.deepEqual(finalRule({ ...base, cafe_price: " " }), finalRule(base));
  assert.equal(ruleForServer({ ...base, cafe_price: "125,5" }).cafe_price, "125.5");
  assert.match(ruleProblem({ ...base, cafe_price: "0" }), /Kafe elle/);
  assert.deepEqual(computeRule({ ...EMPTY_RULE, cost: "0.375", vat_rate: 0 }), { WHOLESALE: 0.38, CAFE: 0.38, RETAIL: 1 });
});
