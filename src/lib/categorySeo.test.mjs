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
  for (const slug of ["celik-takimlar", "klasik-takimlar"]) {
    for (const locale of ["tr", "en", "ar"]) assert.equal(categorySeo(slug, locale), undefined, `${locale}/${slug}`);
  }
});

test("/bitkisel-urunler: its own Turkish title since 2026-12-10, within law 4207", () => {
  const seo = categorySeo("bitkisel-urunler", "tr");
  assert.equal(seo.title, "Bitkisel Nargile Ürünleri ve Tütünsüz Melas Çeşitleri");
  // "tütün" only as the manufacturer's composition statement; the 18+ rule said.
  const text = `${seo.title} ${seo.description} ${seo.h1}`;
  assert.equal((text.match(/tütün(?!süz)/gi) ?? []).length, 1);
  assert.match(seo.description, /üretici beyanı/);
  assert.match(seo.description, /18 yaş/);
  assert.doesNotMatch(text, /keyif|zevk|içim|duman|sağlıklı|zararsız/i);
  for (const locale of ["en", "ar"]) assert.equal(categorySeo("bitkisel-urunler", locale), undefined, locale);
});

test("/kozlukler: the 2026-12-07 'Nargile Közlükleri' test, Turkish only", () => {
  const seo = categorySeo("kozlukler", "tr");
  assert.equal(seo.title, "Nargile Közlükleri: Modeller ve Fiyatlar | Nargile Malzemesi");
  assert.equal(seo.h1, "Nargile Közlükleri");
  assert.equal(seo.absolute, true);
  for (const locale of ["en", "ar"]) assert.equal(categorySeo("kozlukler", locale), undefined, locale);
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

test("Turhan's 10 /komurler subcategories have their own page text in every language, with no free-shipping promise", () => {
  const slugs = [
    "black-cocos-nargile-komuru", "venookah-nargile-komuru", "one-nation-nargile-komuru", "coco-pearls-nargile-komuru",
    "bucoco-nargile-komuru", "25-er-nargile-komuru", "26-er-nargile-komuru", "27-er-nargile-komuru",
    "28-er-nargile-komuru", "yarim-ay-nargile-komuru",
  ];
  for (const slug of [...slugs, "komurler"]) {
    for (const locale of ["tr", "en", "ar"]) {
      const seo = categorySeo(slug, locale);
      if (slug === "komurler" && locale === "en") continue; // the parent's English page keeps its generated title
      assert.ok(seo, `${locale}/${slug}`);
      assert.doesNotMatch(`${seo.title} ${seo.description}`, /ücretsiz kargo|kargo bedava|free shipping|شحن مجاني/i, `${locale}/${slug}`);
    }
    if (slug !== "komurler") assert.ok(categorySeo(slug, "tr").h1, `tr/${slug} h1`);
  }
});

test("the 17 /luleler subcategories have their own page text in every language, with no free-shipping promise", () => {
  const slugs = ["yerli-nargile-lulesi", "cam-silikon-nargile-lulesi", "phunnel-nargile-lulesi", "killer-nargile-lulesi", "alpha-hookah-nargile-lulesi", "oduman-nargile-lulesi", "kong-nargile-lulesi", "oblako-nargile-lulesi", "werkbund-nargile-lulesi", "solaris-nargile-lulesi", "gt-terra-nargile-lulesi", "quasar-nargile-lulesi", "art-bowl-nargile-lulesi", "hype-nargile-lulesi", "kolos-nargile-lulesi", "nfx-nargile-lulesi", "samsaris-nargile-lulesi"];
  for (const slug of slugs) {
    for (const locale of ["tr", "en", "ar"]) {
      const seo = categorySeo(slug, locale);
      assert.ok(seo, `${locale}/${slug}`);
      assert.doesNotMatch(`${seo.title} ${seo.description}`, /ücretsiz kargo|kargo bedava|free shipping|شحن مجاني/i, `${locale}/${slug}`);
    }
    assert.ok(categorySeo(slug, "tr").h1, `tr/${slug} h1`);
  }
  // the parent keeps its own title and H1
  assert.equal(CATEGORY_SEO.luleler.title, "Nargile Lülesi Fiyatları: Phunnel, Killer, Toprak, Seramik");
  assert.equal(CATEGORY_SEO.luleler.h1, "Nargile Lülesi Çeşitleri");
});
