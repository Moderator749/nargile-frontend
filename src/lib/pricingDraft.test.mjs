// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { draftFrom, withDayRates, withTypedRate } from "./pricingDraft.ts";
import { computeSheet, parseAmount, sheetProblem } from "./pricingMath.ts";
import { originOf } from "./pricingOrigin.ts";

/** A USD row saved in October at 41.20, as the API returns it. */
const saved = (vat_mode, currency = "USD") => ({
  id: "r1",
  product_code: "KUR-1",
  product_name: "Eski kurlu ürün",
  file_id: 7,
  file_name: "Ekim",
  updated_at: "2026-10-12T09:00:00Z",
  sheet: {
    vat_mode,
    currency,
    cost: "10.0000",
    columns: [{ label: "Bayi Fiyatı", segment: "DEALER", percent: "15.0000", computed: "11.50", desired: null, price: "11.50", erp_price: "12.5000" }],
    retail: { label: "Perakende Fiyat", segment: "RETAIL", percent: "20.0000", vat_rate: "20.00", computed: "16.56", desired: null, price: "16.56", erp_price: null },
    extras: [],
    applied_percent: "5.0000",
    usd_rate: "41.2000",
    eur_rate: "48.0500",
    try_price: "683.00",
    final_try: null,
  },
});
const DAY = { USD: "44.1234", EUR: "51.6" };
const tryPrice = (d) =>
  computeSheet({
    cost: parseAmount(d.cost),
    columns: d.columns.map((c) => ({ percent: parseAmount(c.percent), desired: null, erpPrice: null })),
    retail: { percent: parseAmount(d.retailPercent), desired: null, erpPrice: null, vatRate: parseAmount(d.vatRate) },
    vatMode: d.vatMode,
    currency: d.currency,
    usdRate: parseAmount(d.usdRate),
    eurRate: parseAmount(d.eurRate),
  }).tryPrice;

for (const [sheet, mode, retail] of [["Cetvel 1", "EXCL", 16.56], ["Cetvel 2", "INCL", 13.8]]) {
  test(`${sheet}: a row saved at an old rate opens on the day's, and its TL price with it`, () => {
    const row = saved(mode);
    const d = draftFrom(row);
    // Product, cost and percents are the row's.
    assert.deepEqual(
      [d.vatMode, d.code, d.name, d.currency, d.cost, d.columns[0].percent, d.columns[0].erpPrice, d.retailPercent, d.appliedPercent],
      [mode, "KUR-1", "Eski kurlu ürün", "USD", "10", "15", "12,5", "20", "5"],
    );
    // The old rates never reach the fields, and no save goes out without one.
    assert.deepEqual([d.usdRate, d.eurRate], ["", ""]);
    assert.match(sheetProblem(d), /Dolar kurunu/);

    const today = withDayRates(d, DAY);
    assert.deepEqual([today.usdRate, today.eurRate], ["44,1234", "51,6000"]);
    assert.equal(sheetProblem(today), null);
    assert.equal(tryPrice(today), Math.ceil(retail * 44.1234));
    // The row's own are kept to read.
    assert.deepEqual(originOf(row).rates, { usd: "41.2000", eur: "48.0500", savedAt: "2026-10-12T09:00:00Z" });
  });
}

test("a euro row goes by the day's euro", () => {
  assert.equal(tryPrice(withDayRates(draftFrom(saved("INCL", "EUR")), DAY)), Math.ceil(13.8 * 51.6));
});

test("a rate typed, or cleared to be typed, before the day's arrive is left alone", () => {
  const d = withDayRates(withTypedRate(draftFrom(saved("EXCL")), "usdRate", "45"), DAY);
  assert.deepEqual([d.usdRate, d.eurRate], ["45", "51,6000"]);
  assert.equal(withDayRates(withTypedRate(d, "eurRate", ""), DAY).eurRate, "");
});
