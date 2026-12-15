// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { allIn, anyIn, foldTr, formatPrice, matchesFilter, matchesQuery, parsePrice, scopedPrice } from "./aromaKiosk.ts";

const grid = (bhs, esn) => ({
  bahcelievler: { 25: bhs[0] === "1", 50: bhs[1] === "1", 250: bhs[2] === "1" },
  esenyurt: { 25: esn[0] === "1", 50: esn[1] === "1", 250: esn[2] === "1" },
});
const flavor = (stock) => ({ code: "ADL 01", name_tr: "İzmir Romantik", notes_tr: "Karpuz, çilek", brand_id: 1, stock });

test("Turkish folding for search", () => {
  assert.equal(foldTr("İZMİR Çift ELMA"), "izmir cift elma");
});

test("any / all sizes of a branch", () => {
  assert.equal(anyIn({ 25: false, 50: true, 250: false }), true);
  assert.equal(anyIn({ 25: false, 50: false, 250: false }), false);
  assert.equal(allIn({ 25: true, 50: true, 250: false }), false);
  assert.equal(anyIn(undefined), false);
});

test("stock filters: out at a branch means no size left; partial means any size missing", () => {
  const full = flavor(grid("111", "111"));
  const outBhs = flavor(grid("000", "101"));
  assert.equal(matchesFilter(full, "all"), true);
  assert.equal(matchesFilter(full, "partial"), false);
  assert.equal(matchesFilter(outBhs, "out-bahcelievler"), true);
  assert.equal(matchesFilter(outBhs, "out-esenyurt"), false);
  assert.equal(matchesFilter(outBhs, "partial"), true);
});

test("search: every word, code without spaces, brand name", () => {
  const f = flavor(grid("111", "111"));
  assert.equal(matchesQuery(f, "izmir cilek"), true);
  assert.equal(matchesQuery(f, "adl01"), true);
  assert.equal(matchesQuery(f, "adalya", "Adalya"), true);
  assert.equal(matchesQuery(f, "mango"), false);
  assert.equal(matchesQuery(f, "  "), true);
});

test("prices: Turkish formats in, never '0 ₺' out", () => {
  assert.equal(formatPrice(120), "120 ₺");
  assert.equal(formatPrice(1250), "1.250 ₺");
  assert.equal(formatPrice(122.5), "122,50 ₺");
  assert.equal(formatPrice(0), "—");
  assert.equal(formatPrice(null), "—");
  assert.equal(parsePrice("1.250"), 1250);
  assert.equal(parsePrice("122,50"), 122.5);
  assert.equal(parsePrice("1.250,5"), 1250.5);
  assert.equal(parsePrice(" 95 ₺"), 95);
  assert.equal(parsePrice(""), null);
  assert.equal(parsePrice("abc"), undefined);
  assert.equal(parsePrice("-5"), undefined);
});

test("scopedPrice: shared value, one branch, or mixed", () => {
  const p = { bahcelievler: { 25: 120, 50: null, 250: 900 }, esenyurt: { 25: 120, 50: 200, 250: 950 } };
  assert.equal(scopedPrice(p, "both", 25), 120);
  assert.equal(scopedPrice(p, "both", 50), "mixed");
  assert.equal(scopedPrice(p, "esenyurt", 250), 950);
  assert.equal(scopedPrice(p, "bahcelievler", 50), null);
});
