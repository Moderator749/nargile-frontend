// `npm test` — the customer price list's pure logic (Aroma Kiosk › Fiyat Listesi).
import assert from "node:assert/strict";
import { test } from "node:test";

import { buildPriceList, hasPrices, listName, PRICE_GROUP_KEYS, PRICE_GROUPS, priceListFileName } from "./aromaPriceList.ts";

const sizes = [25, 50, 250];
const at = (values) => Object.fromEntries(sizes.map((g, i) => [g, values[i] ?? null]));
/** One aroma: Toptan, Kafe, Perakende (the same at both branches, unless the second is given). */
const aroma = (brand_id, wholesale, cafe, retail, { esenyurt = retail, visible = true } = {}) =>
  ({ brand_id, visible, prices: { bahcelievler: at(retail), esenyurt: at(esenyurt) }, tiers: { WHOLESALE: at(wholesale), CAFE: at(cafe) } });
const brand = (id, slug, name, active = true) => ({ id, slug, name, active });

// In the panel's own order. Each group's figures are its own, so a mixed-up group cannot pass.
const CATALOG = {
  sizes,
  brands: [
    brand(1, "adalya", "Adalya"), brand(2, "daim", "Daim"), brand(9, "daim-dark", "Daim Dark"), brand(3, "revoshi", "Revoshi"),
    brand(10, "revoshi-dark", "Revoshi Dark"), brand(5, "manterra", "Manterra"), brand(6, "serbetli", "Şerbetli"), brand(4, "rosanna", "Rosanna"),
    brand(8, "cosmic", "Cosmic"), brand(11, "kapali", "Kapalı", false), brand(12, "yeni", "Yeni Marka"), brand(13, "darkside", "Darkside"),
  ],
  flavors: [
    aroma(1, [65, 122, 550], [72, 135, 600], [80, 150, 650]), aroma(1, [65, 122, 550], [72, 135, 600], [80, 150, 650]), aroma(1, [], [], []),
    aroma(2, [66, 123, 551], [73, 136, 601], [81, 151, 651]), aroma(3, [63, 117.5, 540], [71, 134, 599], [79, 149, 649]),
    aroma(4, [64, null, 545], [70, null, 598], [78, null, 648]), aroma(5, [80, null, 750], [85, null, 800], [95, null, 850]),
    aroma(6, [null, null, 602], [null, null, 630], [null, null, 652]), aroma(8, [null, null, 200], [null, null, 250], [null, null, 300]),
    aroma(9, [70], [82], [90]), aroma(10, [67, 127, 603], [75, 140, 655], [85, 160, 753]),
    aroma(11, [1, 1, 1], [1, 1, 1], [1, 1, 1]), aroma(12, [2, 2, 2], [2, 2, 2], [2, 2, 2], { visible: false }), aroma(13, [99], [98], [97]),
  ],
  // As the kiosk sends it: the worksheet's rules, the only place a purchase price is.
  rules: [{ brand_id: 1, size: 25, cost: "98765.43", vat_mode: "EXCL", vat_rate: 20, wholesale_pct: "11.17", cafe_pct: "12.19", retail_pct: "13.23" }],
};
const names = (brands) => brands.map((b) => b.name);
const prices = (list, name) => [...list.normal, ...list.dark].find((b) => b.name === name)?.rows.map((r) => r.price);

test("each group shows its own prices, under its own title and heading", () => {
  const [wholesale, cafe, retail] = ["WHOLESALE", "CAFE", "RETAIL"].map((g) => buildPriceList(CATALOG, g, false));
  assert.deepEqual([wholesale, cafe, retail].map((l) => prices(l, "ADALYA")), [[65, 122, 550], [72, 135, 600], [80, 150, 650]]);
  assert.deepEqual([wholesale, cafe, retail].map((l) => prices(l, "REVOSHI")), [[63, 117.5, 540], [71, 134, 599], [79, 149, 649]]);
  assert.deepEqual([wholesale, cafe, retail].map((l) => prices(l, "REVOSHI DARK")), [[67, 127, 603], [75, 140, 655], [85, 160, 753]]);
  assert.deepEqual(PRICE_GROUP_KEYS.map((g) => [PRICE_GROUPS[g].title, PRICE_GROUPS[g].column]), [
    ["Toptan Fiyat Listesi", "TOPTAN FİYAT"], ["Kafe Fiyat Listesi", "KAFE FİYATI"], ["Satış Fiyat Listesi", "SATIŞ FİYATI"]]);
});

test("the purchase price and the percentages are in no list", () => {
  for (const group of PRICE_GROUP_KEYS) {
    for (const hide of [false, true]) {
      const text = JSON.stringify(buildPriceList(CATALOG, group, hide));
      assert.doesNotMatch(text, /98765|11\.17|12\.19|13\.23|cost|pct|rule/, `${group} ${hide}`);
      const allowed = new Set(CATALOG.flavors.flatMap((f) => (group === "RETAIL" ? Object.values(f.prices) : [f.tiers[group]]).flatMap(Object.values)));
      for (const b of [...JSON.parse(text).normal, ...JSON.parse(text).dark]) for (const r of b.rows) assert.ok(allowed.has(r.price), `${b.name} ${r.price}`);
    }
  }
});

test("normal brands first, then DARK, in the owner's order; the others follow in the panel's", () => {
  const list = buildPriceList(CATALOG, "WHOLESALE", false);
  assert.deepEqual(names(list.normal), ["DAİM", "REVOSHI", "ADALYA", "ROSANNA", "ŞERBETLİ", "COSMIC"]);
  assert.deepEqual(names(list.dark), ["MANTERRA", "DAİM DARK", "REVOSHI DARK", "DARKSIDE"]);     // closed brands and ones with nothing on show are out
});

test("a size without a price is '—' in its place, or left out with its brand when hidden", () => {
  const shown = buildPriceList(CATALOG, "CAFE", false);
  assert.deepEqual(prices(shown, "ŞERBETLİ"), [null, null, 630]);
  assert.ok([...shown.normal, ...shown.dark].every((b) => b.rows.map((r) => r.size).join() === "25,50,250"));
  const hidden = buildPriceList(CATALOG, "CAFE", true);
  assert.deepEqual(hidden.normal.at(-1), { name: "COSMIC", rows: [{ size: 250, price: 250 }] });
  assert.deepEqual(hidden.dark.find((b) => b.name === "DAİM DARK").rows, [{ size: 25, price: 82 }]);
  assert.equal(shown.unpriced, 10);
  assert.equal(hidden.unpriced, 10);
  const none = { ...CATALOG, flavors: [aroma(1, [], [0, 0, 0], [])] };                             // 0 is no price either
  assert.deepEqual(prices(buildPriceList(none, "CAFE", false), "ADALYA"), [null, null, null]);
  assert.deepEqual(buildPriceList(none, "CAFE", true).normal, []);
  assert.deepEqual([shown, hidden, buildPriceList(none, "CAFE", false), buildPriceList(none, "CAFE", true)].map(hasPrices), [true, true, false, false]);
});

test("aromas of one brand at different prices: the most used is listed and the difference reported", () => {
  const flavors = [aroma(1, [65], [72], [80]), aroma(1, [65], [72], [80]), aroma(1, [70], [72], [80]), aroma(1, [1], [1], [1], { visible: false })];
  const list = buildPriceList({ ...CATALOG, flavors }, "WHOLESALE", true);
  assert.deepEqual(list.normal, [{ name: "ADALYA", rows: [{ size: 25, price: 65 }] }]);
  assert.deepEqual(list.mixed, [{ brand: "ADALYA", size: 25, price: 65, others: [70] }]);
  assert.deepEqual(buildPriceList({ ...CATALOG, flavors }, "CAFE", true).mixed, []);
  // Perakende per branch: as many aromas at either price, so the higher one is listed.
  const branches = { ...CATALOG, flavors: [aroma(1, [], [], [80], { esenyurt: [85] }), aroma(1, [], [], [80], { esenyurt: [85] })] };
  assert.deepEqual(buildPriceList(branches, "RETAIL", true).mixed, [{ brand: "ADALYA", size: 25, price: 85, others: [80] }]);
});

test("brand names in capitals: the dotted İ only in Turkish words", () => {
  for (const [name, caps] of [["Daim", "DAİM"], ["Daim Dark", "DAİM DARK"], ["Şerbetli", "ŞERBETLİ"], ["Revoshi Dark", "REVOSHI DARK"], ["Cosmic", "COSMIC"], ["DAİM", "DAİM"], ["Blackburn 7", "BLACKBURN 7"]]) assert.equal(listName(name), caps);
});

test("the file is named by group and by the day in Turkey", () => {
  const beforeMidnight = Date.UTC(2026, 11, 29, 20, 59), afterMidnight = Date.UTC(2026, 11, 29, 21, 0);
  assert.equal(priceListFileName("WHOLESALE", beforeMidnight), "sultan-nargile-toptan-fiyat-listesi-20261229.pdf");
  assert.equal(priceListFileName("CAFE", afterMidnight), "sultan-nargile-kafe-fiyat-listesi-20261230.pdf");
  assert.equal(priceListFileName("RETAIL", afterMidnight), "sultan-nargile-satis-fiyat-listesi-20261230.pdf");
});
