// `npm test` — Node's own runner; it reads the TypeScript modules as they are.
import assert from "node:assert/strict";
import { test } from "node:test";

import { CATEGORY_LABEL, CATEGORY_TONE, SOURCE_LABEL } from "../components/admin/notifications/labels.ts";
import { notificationsMessages } from "./i18n/messages/notifications.ts";

const KINDS = Object.keys(CATEGORY_LABEL).sort();

test("every kind of notification has its badge in all three languages", () => {
  for (const locale of ["tr", "en", "ar"]) {
    const { categories } = notificationsMessages[locale];
    assert.deepEqual(Object.keys(categories).sort(), KINDS, locale);
    assert.equal(new Set(Object.values(categories)).size, KINDS.length, `${locale}: two kinds with the same words`);
  }
  assert.deepEqual(Object.keys(CATEGORY_TONE).sort(), KINDS);
  // The panel and the Turkish customer read the same words.
  assert.deepEqual(notificationsMessages.tr.categories, CATEGORY_LABEL);
});

test("a price rise is named without a word of discount, in its own neutral badge", () => {
  const names = ["tr", "en", "ar"].map((l) => notificationsMessages[l].categories.price_rise);
  assert.deepEqual(names, ["Fiyat Güncellendi", "Price updated", "تم تحديث السعر"]);
  assert.notEqual(CATEGORY_TONE.price_rise, CATEGORY_TONE.price_drop);
  assert.ok(SOURCE_LABEL.auto_price_rise);
});

test("a new product, as the panel and the customers read it", () => {
  assert.equal(CATEGORY_LABEL.new_product, "Yeni Ürün");
  assert.equal(SOURCE_LABEL.auto_new_product, "Otomatik · yeni ürün");
  assert.deepEqual(
    ["tr", "en", "ar"].map((l) => notificationsMessages[l].categories.new_product),
    ["Yeni Ürün", "New product", "منتج جديد"],
  );
});
