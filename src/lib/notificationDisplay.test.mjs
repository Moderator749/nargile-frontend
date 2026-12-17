// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { badgeText, isInternalLink, savingPercent } from "./notificationDisplay.ts";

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
});

test("only site paths are followed in place", () => {
  assert.equal(isInternalLink("/product/kozluk"), true);
  assert.equal(isInternalLink("//evil.example"), false);
  assert.equal(isInternalLink("https://example.com"), false);
  assert.equal(isInternalLink(null), false);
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
