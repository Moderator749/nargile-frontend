// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { guideJsonLd } from "./guideJsonLd.ts";

const base = {
  url: "https://www.nargilemalzemesi.com/rehber/nargile-komuru-nasil-secilir",
  title: "Nargile Kömürü Nasıl Seçilir?",
  description: "Küp ölçüsü ve paket karşılaştırması.",
  published: "2026-12-08T10:00:00Z",
  updated: "2026-12-08T10:00:00Z",
  siteName: "Nargile Malzemesi",
  siteUrl: "https://www.nargilemalzemesi.com",
  logo: "https://www.nargilemalzemesi.com/icon.png",
  crumbs: [
    { name: "Ana Sayfa", url: "https://www.nargilemalzemesi.com/" },
    { name: "Rehber", url: "https://www.nargilemalzemesi.com/rehber" },
    { name: "Nargile Kömürü Nasıl Seçilir?", url: "https://www.nargilemalzemesi.com/rehber/nargile-komuru-nasil-secilir" },
  ],
  faq: [{ q: "26'lık ile 27'lik farkı nedir?", a: "Küp kenar ölçüsü." }],
};

test("Article, BreadcrumbList and FAQPage in one graph", () => {
  const data = guideJsonLd(base);
  assert.deepEqual(data["@graph"].map((n) => n["@type"]), ["Article", "BreadcrumbList", "FAQPage"]);
  const faq = data["@graph"][2];
  assert.equal(faq.mainEntity[0]["@type"], "Question");
  assert.equal(faq.mainEntity[0].acceptedAnswer.text, "Küp kenar ölçüsü.");
  assert.equal(data["@graph"][1].itemListElement.length, 3);
});

test("no questions, no FAQPage", () => {
  assert.deepEqual(guideJsonLd({ ...base, faq: [] })["@graph"].map((n) => n["@type"]), ["Article", "BreadcrumbList"]);
});
