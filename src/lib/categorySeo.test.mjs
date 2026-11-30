// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { CATEGORY_SEO, CATEGORY_SEO_INTL, categorySeo } from "./categorySeo.ts";

const all = [
  ...Object.entries(CATEGORY_SEO).map(([slug, seo]) => ["tr", slug, seo]),
  ...Object.entries(CATEGORY_SEO_INTL).flatMap(([locale, map]) => Object.entries(map).map(([slug, seo]) => [locale, slug, seo])),
];

test("every own title fits a search result and every description a snippet", () => {
  for (const [locale, slug, seo] of all) {
    assert.ok(seo.title.length <= 60, `${locale}/${slug} title is ${seo.title.length} characters`);
    assert.ok(seo.description.length <= 160, `${locale}/${slug} description is ${seo.description.length} characters`);
    assert.ok(!seo.h1 || seo.h1.length <= 70, `${locale}/${slug} h1`);
  }
});

test("the 2026-11-19 rollback shelves stay on their generated titles", () => {
  for (const slug of ["celik-takimlar", "kozlukler", "klasik-takimlar", "bitkisel-urunler"]) {
    for (const locale of ["tr", "en", "ar"]) assert.equal(categorySeo(slug, locale), undefined, `${locale}/${slug}`);
  }
});

test("a language's page takes only its own entry", () => {
  assert.equal(categorySeo("panada", "tr").title, CATEGORY_SEO.panada.title);
  assert.equal(categorySeo("panada", "en").title, CATEGORY_SEO_INTL.en.panada.title);
  assert.equal(categorySeo("panada", "ar"), undefined);
  assert.equal(categorySeo("luleler", "en"), undefined);
  assert.equal(categorySeo("luleler", "ar").title, CATEGORY_SEO_INTL.ar.luleler.title);
});

test("no title or description claims Oduman is the Turkish distributor", () => {
  for (const [, , seo] of all) assert.doesNotMatch(`${seo.title} ${seo.description}`, /distribüt/i);
});
