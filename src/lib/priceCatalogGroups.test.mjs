// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { GROUP_ORDER, catalogGroupName, catalogGroupsFor, isB2BSegment } from "./priceCatalogGroups.ts";

// The plate's names (catalogMessages.tr.priceCatalog.groupLabel) and the dialog's ("… Fiyatları").
const PLATE_TR = { DEALER: "Bayi", WHOLESALE: "Toptan", CAFE: "Kafe", RETAIL: "Perakende" };
const DIALOG_TR = { DEALER: "Bayi Fiyatları", WHOLESALE: "Toptan Fiyatları", CAFE: "Kafe Fiyatları", RETAIL: "Perakende Fiyatları" };
const OWN = "Alış Fiyatınız";
const dialogOf = (own) => catalogGroupsFor(own).map((g) => catalogGroupName(g, own, DIALOG_TR, OWN));
const plateOf = (own, groups) => groups.map((g) => catalogGroupName(g, own, PLATE_TR, OWN).toLocaleUpperCase("tr-TR"));

test("each B2B account is offered its own group first, then every dearer one — never a cheaper one", () => {
  assert.deepEqual(catalogGroupsFor("DEALER"), ["DEALER", "WHOLESALE", "CAFE", "RETAIL"]);
  assert.deepEqual(catalogGroupsFor("WHOLESALE"), ["WHOLESALE", "CAFE", "RETAIL"]);
  assert.deepEqual(catalogGroupsFor("CAFE"), ["CAFE", "RETAIL"]);
  for (const own of ["DEALER", "WHOLESALE", "CAFE"]) {
    const cheaper = GROUP_ORDER.slice(0, GROUP_ORDER.indexOf(own));
    assert.ok(cheaper.every((g) => !catalogGroupsFor(own).includes(g)), own);
  }
});

test("the dialog names the account's own group “Alış Fiyatınız”, never by its group", () => {
  assert.deepEqual(dialogOf("DEALER"), ["Alış Fiyatınız", "Toptan Fiyatları", "Kafe Fiyatları", "Perakende Fiyatları"]);
  assert.deepEqual(dialogOf("WHOLESALE"), ["Alış Fiyatınız", "Kafe Fiyatları", "Perakende Fiyatları"]);
  assert.deepEqual(dialogOf("CAFE"), ["Alış Fiyatınız", "Perakende Fiyatları"]);
  assert.ok(!dialogOf("DEALER").includes("Bayi Fiyatları"));
  assert.ok(!dialogOf("WHOLESALE").includes("Toptan Fiyatları"));
  assert.ok(!dialogOf("CAFE").includes("Kafe Fiyatları"));
});

test("the preview's and the PDF's price lines say ALIŞ FİYATINIZ for the own group, the others by name", () => {
  assert.deepEqual(plateOf("WHOLESALE", ["WHOLESALE", "CAFE", "RETAIL"]), ["ALIŞ FİYATINIZ", "KAFE", "PERAKENDE"]);
  assert.deepEqual(plateOf("CAFE", ["CAFE", "RETAIL"]), ["ALIŞ FİYATINIZ", "PERAKENDE"]);
  assert.deepEqual(plateOf("DEALER", ["DEALER", "RETAIL"]), ["ALIŞ FİYATINIZ", "PERAKENDE"]);
  // Own box unticked, a catalogue for the account's customers: only the chosen dearer groups.
  assert.deepEqual(plateOf("WHOLESALE", ["CAFE"]), ["KAFE"]);
  assert.deepEqual(plateOf("DEALER", ["CAFE", "RETAIL"]), ["KAFE", "PERAKENDE"]);
});

test("an admin's catalogue (no own group) names every group as it is", () => {
  assert.deepEqual(plateOf(null, GROUP_ORDER), ["BAYİ", "TOPTAN", "KAFE", "PERAKENDE"]);
  assert.deepEqual(plateOf(undefined, ["DEALER"]), ["BAYİ"]);
});

test("only Bayi, Toptan and Kafe are B2B accounts", () => {
  assert.deepEqual(["DEALER", "WHOLESALE", "CAFE", "RETAIL", null, undefined, "dealer"].map(isB2BSegment), [
    true, true, true, false, false, false, false,
  ]);
});

test("the label is translated, and the dialog, preview and PDF all use it", () => {
  const messages = readFileSync(new URL("./i18n/messages/catalog.ts", import.meta.url), "utf8");
  for (const label of ["Alış Fiyatınız", "Your Purchase Price", "سعر الشراء الخاص بك"]) {
    assert.match(messages, new RegExp(`ownGroup: "${label}"`), label);
  }
  const dialog = readFileSync(new URL("../components/catalog/PriceCatalogExport.tsx", import.meta.url), "utf8");
  assert.match(dialog, /g === own \? t\.ownGroup : t\.groupPrices\(g\)/);
  assert.match(dialog, /new Set\(\[own\]\)/); // its own price ticked at the start
  assert.match(dialog, /storeCatalogRequest\(\{[^}]*\bown\b/); // handed to the preview
  const page = readFileSync(new URL("../components/catalog/PriceCatalogPage.tsx", import.meta.url), "utf8");
  assert.match(page, /catalogGroupName\(g, own, m\.groupLabel, m\.ownGroup\)/); // the plates, on screen and in the PDF
  assert.match(page, /request\?\.admin \? null/); // an admin's names every group
});
