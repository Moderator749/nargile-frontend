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
  assert.deepEqual(hide[0].rows.map((r) => [r.code, r.prices]), [["ADL 01", [120, null, null]]]);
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
  assert.equal(catalogTitle(br, brands, [1, 2]), "Esenyurt (ESN) · Tüm Markalar");
  assert.equal(catalogTitle(br, brands, [1]), "Esenyurt (ESN) · Adalya");
  assert.equal(catalogFileTitle(br, "Esenyurt (ESN) · Adalya", "15.12.2026"), "Aroma Fiyat Listesi - ESN - Adalya - 15.12.2026");
});
