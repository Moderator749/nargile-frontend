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

import { applyDraftAll, changeCount, draftPrice, draftStock, EMPTY_DRAFT, toBatch } from "./aromaKioskDraft.ts";
import { guardedHref } from "./aromaKiosk.ts";

const kf = (id, prices = { bahcelievler: { 25: 120, 50: null, 250: null }, esenyurt: { 25: 120, 50: null, 250: null } }) =>
  ({ id, stock: grid("111", "111"), prices });

test("draft: a cell put back to its saved value leaves the draft", () => {
  const f = kf(1);
  let d = draftStock(EMPTY_DRAFT, f, "esenyurt", 25, false);
  assert.equal(changeCount(d), 1);
  d = draftStock(d, f, "esenyurt", 25, true);
  assert.deepEqual(d, {});
});

test("draft: a shared price is one change written to both branches; 0 clears", () => {
  const f = kf(1);
  const d = draftPrice(EMPTY_DRAFT, f, ["bahcelievler", "esenyurt"], 50, 200);
  assert.equal(changeCount(d), 1);
  assert.deepEqual(toBatch(d).prices, [
    { flavor_id: 1, branch: "bahcelievler", size: 50, price: 200 },
    { flavor_id: 1, branch: "esenyurt", size: 50, price: 200 },
  ]);
  const [shown] = applyDraftAll([f], draftPrice(EMPTY_DRAFT, f, ["esenyurt"], 25, 0));
  assert.equal(shown.prices.esenyurt[25], null);
  assert.equal(shown.prices.bahcelievler[25], 120);
  assert.deepEqual(draftPrice(EMPTY_DRAFT, f, ["esenyurt"], 25, 120), {});
});

test("draft: the batch body carries stock and prices together", () => {
  const f = kf(7);
  let d = draftStock(EMPTY_DRAFT, f, "bahcelievler", 250, false);
  d = draftPrice(d, f, ["esenyurt"], 50, 99.5);
  assert.deepEqual(toBatch(d), {
    stock: [{ flavor_id: 7, branch: "bahcelievler", size: 250, in_stock: false }],
    prices: [{ flavor_id: 7, branch: "esenyurt", size: 50, price: 99.5 }],
  });
});

test("guardedHref: only same-tab, same-site navigation away from this page", () => {
  const here = { origin: "https://www.nargilemalzemesi.com", pathname: "/admin/aroma-kiosk", search: "" };
  const click = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, defaultPrevented: false };
  assert.equal(guardedHref({ href: "https://www.nargilemalzemesi.com/admin/orders" }, click, here), "/admin/orders");
  assert.equal(guardedHref({ href: "/admin/products?page=2" }, click, here), "/admin/products?page=2");
  assert.equal(guardedHref({ href: "/admin/orders" }, { ...click, metaKey: true }, here), null);
  assert.equal(guardedHref({ href: "/admin/orders" }, { ...click, button: 1 }, here), null);
  assert.equal(guardedHref({ href: "/admin/orders", target: "_blank" }, click, here), null);
  assert.equal(guardedHref({ href: "https://menu.sultannargile.com/yonetim" }, click, here), null);
  assert.equal(guardedHref({ href: "/admin/aroma-kiosk#x" }, click, here), null);
  assert.equal(guardedHref({ href: "/export.csv", hasDownload: true }, click, here), null);
  assert.equal(guardedHref({ href: "/admin/orders" }, { ...click, defaultPrevented: true }, here), null);
});
