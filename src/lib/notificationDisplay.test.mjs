// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { badgeText, ctaText, isInternalLink, notificationHref, priceMove, savingPercent, textIn } from "./notificationDisplay.ts";

test("the badge hides at zero and caps at 99+", () => {
  assert.equal(badgeText(0), null);
  assert.equal(badgeText(-3), null);
  assert.equal(badgeText(1), "1");
  assert.equal(badgeText(99), "99");
  assert.equal(badgeText(100), "99+");
  assert.equal(badgeText(Number.NaN), null);
});

test("the saving is the drop in percent, only for a drop", () => {
  assert.equal(savingPercent("1850.00", "1690.00"), 9);
  assert.equal(savingPercent("100", "50"), 50);
  assert.equal(savingPercent("100", "120"), null);
  assert.equal(savingPercent(null, "50"), null);
  assert.equal(savingPercent("0", "0"), null);
  assert.equal(savingPercent("1000", "999"), null); // no "%0 avantaj"
});

test("a pair of prices is a drop or a rise, however small", () => {
  assert.equal(priceMove("1000.00", "999.99"), "drop");
  assert.equal(priceMove("1000.00", "1000.01"), "rise");
  assert.equal(priceMove("1000.00", "1000"), null);
  assert.equal(priceMove(null, "10"), null);
});

test("a notification reads in the page's language, or as the shop wrote it", () => {
  const n = { title: "Fiyat güncellendi: Lüle", body: "tr", translations: { en: { title: "Price updated: Bowl", body: "" } } };
  assert.deepEqual(textIn(n, "en"), { title: "Price updated: Bowl", body: "" });
  assert.equal(textIn(n, "tr").title, n.title);
  assert.equal(textIn(n, "ar").title, n.title); // none in Arabic
  assert.equal(textIn({ ...n, translations: null }, "en").title, n.title);
});

test("only site paths are followed in place", () => {
  assert.equal(isInternalLink("/product/kozluk"), true);
  assert.equal(isInternalLink("//evil.example"), false);
  assert.equal(isInternalLink("https://example.com"), false);
  assert.equal(isInternalLink(null), false);
});

test("a product's notification leads straight to its page", () => {
  assert.equal(notificationHref("/product/moon-killer-lule-11.5-cm"), "/moon-killer-lule-11.5-cm");
  assert.equal(notificationHref("/product/kozluk?renk=2#yorumlar"), "/kozluk?renk=2#yorumlar");
  // An id is looked up by the server; everything else is where it says.
  const byId = "/product/0b7f3a52-9d1c-4e55-8a37-5f0c2d9e1b64";
  assert.equal(notificationHref(byId), byId);
  for (const url of ["/product", "/product/", "/products/x", "/kozlukler", "/bilgi/product/x"]) assert.equal(notificationHref(url), url);
});

test("the button speaks the reader's language, unless the shop typed its own words", () => {
  const en = { productCta: "Go to product", defaultCta: "View" };
  assert.equal(ctaText("Ürüne Git", en), "Go to product");
  assert.equal(ctaText("İncele", en), "View");
  assert.equal(ctaText(null, en), "View");
  assert.equal(ctaText("Fırsatı İncele", en), "Fırsatı İncele");
});

test("a typed lira amount reads the Turkish way", async () => {
  const { parseTlInput } = await import("./notificationDisplay.ts");
  assert.equal(parseTlInput("1.850"), "1850.00");
  assert.equal(parseTlInput("1.850,50"), "1850.50");
  assert.equal(parseTlInput("1850.5"), "1850.50");
  assert.equal(parseTlInput("1690 ₺"), "1690.00");
  assert.equal(parseTlInput(""), null);
  assert.equal(parseTlInput("abc"), "invalid");
  assert.equal(parseTlInput("0"), "invalid");
});
