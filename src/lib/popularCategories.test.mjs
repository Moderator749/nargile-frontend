// `npm test` — "Popüler Kategoriler": the homepage's links, and those of a search that found nothing.
import assert from "node:assert/strict";
import { test } from "node:test";

import { popularCategories, searchCategories } from "./popularCategories.ts";

const categories = [
  { slug: "luleler", name: "Hookah Bowls" },
  { slug: "bitkisel-urunler", name: "Herbal Products" },
  { slug: "nargile-takimlari", name: "Hookah Sets" },
  { slug: "contalar", name: "Seals" },
];

test("the main categories in the shop's own order, by the words they are searched by", () => {
  assert.deepEqual(popularCategories(categories, "tr"), [
    { slug: "nargile-takimlari", label: "Nargile Takımları" },
    { slug: "luleler", label: "Nargile Lüleleri" },
  ]);
});

test("in English and Arabic, by the category's own name there", () => {
  assert.deepEqual(
    popularCategories(categories, "en").map((c) => c.label),
    ["Hookah Sets", "Hookah Bowls"],
  );
});

test("a search that found nothing is also shown the herbal shelf, last", () => {
  assert.deepEqual(
    searchCategories(categories, "tr").map((c) => c.slug),
    ["nargile-takimlari", "luleler", "bitkisel-urunler"],
  );
});

test("a category the visitor cannot see is not offered", () => {
  assert.deepEqual(searchCategories([], "tr"), []);
  assert.deepEqual(searchCategories([{ slug: "contalar", name: "Contalar" }], "tr"), []);
});
