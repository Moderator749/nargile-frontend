// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { categoryHead } from "./listingSeo.ts";

const own = { title: "Nargile Közlükleri: Modeller", description: "Közlük çeşitleri.", absolute: true, h1: "Nargile Közlükleri" };
const defaults = { title: "Közlükler Modelleri ve Fiyatları", description: "Üretilen açıklama." };

test("the panel's fields come first, its title standing whole", () => {
  const head = categoryHead({ meta_title: " Panel Başlığı ", meta_description: "Panel açıklaması.", h1: "Panel H1" }, own, defaults);
  assert.deepEqual(head, { title: "Panel Başlığı", absolute: true, description: "Panel açıklaması.", h1: "Panel H1" });
});

test("blank panel fields fall back to the written copy, then the defaults", () => {
  assert.deepEqual(categoryHead({ meta_title: " ", meta_description: null }, own, defaults), {
    title: own.title,
    absolute: true,
    description: own.description,
    h1: own.h1,
  });
  assert.deepEqual(categoryHead({}, null, defaults), { title: defaults.title, absolute: undefined, description: defaults.description, h1: undefined });
});
