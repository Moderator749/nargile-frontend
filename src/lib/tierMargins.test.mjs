// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { breakdown, havaleLabel, minimumParams, percent, priceOf, ratioOf, signedLira, signedPercent, DEFAULT_MINIMUMS } from "./tierMargins.ts";

// PRO-V1-01-KR, Toptan: 5,850 after VAT, 4,875 before, cost 4,000; havale 5%.
const toptan = {
  price_incl_vat: "5850.00",
  price_excl_vat: "4875.00",
  profit: "875.00",
  margin_percent: "17.9",
  markup_percent: "21.9",
  status: "ok",
  havale: [
    {
      rate_percent: "5.0",
      from_subtotal: "0.01",
      below_subtotal: null,
      discount_incl_vat: "292.50",
      discount_excl_vat: "243.75",
      price_incl_vat: "5557.50",
      price_excl_vat: "4631.25",
      profit: "631.25",
      margin_percent: "13.6",
      markup_percent: "15.8",
    },
  ],
};

test("figures are written the way the shop writes them", () => {
  assert.equal(percent("13.6"), "%13,6");
  assert.equal(percent("-4.2"), "−%4,2");
  assert.equal(signedPercent("21.9"), "+%21,9");
  assert.equal(signedLira("631.25"), "+631 TL");
  assert.equal(signedLira("875.00"), "+875 TL");
  assert.equal(signedLira("-12.4"), "−12 TL");
  assert.equal(signedLira("6643"), "+6.643 TL");
  assert.equal(signedLira("-38512.75"), "−38,5 bin TL");
});

test("the bar's switches pick the price and the ratio", () => {
  assert.equal(priceOf(toptan, "incl"), "5.850,00 TL");
  assert.equal(priceOf(toptan, "excl"), "4.875,00 TL");
  assert.equal(ratioOf(toptan, "margin"), "%17,9");
  assert.equal(ratioOf(toptan, "markup"), "+%21,9");
  assert.equal(ratioOf(toptan.havale[0], "markup"), "+%15,8");
});

test("a badge names the discount it took off", () => {
  assert.equal(havaleLabel(toptan.havale[0], false), "Havale (%5)");
  assert.equal(havaleLabel({ ...toptan.havale[0], rate_percent: "7.0", from_subtotal: "30000.00" }, true), "≥30.000 TL (%7)");
});

test("the working: cost → price → havale → net profit → margin and markup", () => {
  assert.deepEqual(breakdown("4000.00", toptan, toptan.havale[0]), [
    { label: "Maliyet (KDV hariç)", value: "4.000,00 TL" },
    { label: "Satış (KDV hariç)", value: "4.875,00 TL" },
    { label: "Havale İndirimi (−%5)", value: "−243,75 TL" },
    { label: "Havale ile Satış (KDV hariç)", value: "4.631,25 TL" },
    { label: "Net Kâr", value: "631,25 TL" },
    { label: "Brüt Marj", value: "%13,6" },
    { label: "Maliyet Üzeri", value: "+%15,8" },
  ]);
  assert.equal(breakdown("4000.00", toptan).length, 5);
});

test("only the minimums changed from the default go to the server", () => {
  assert.deepEqual(minimumParams(DEFAULT_MINIMUMS), {});
  assert.deepEqual(minimumParams({ ...DEFAULT_MINIMUMS, WHOLESALE: 12 }), { min_wholesale: 12 });
});
