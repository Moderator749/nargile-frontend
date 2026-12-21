// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { blockBreaks, cleanCode, leadText, productDescription, productTitle, productType, tidyBrand, tidyName, DESCRIPTION_MAX, TITLE_MAX } from "./productSeo.ts";

test("a shouted name in title case, units and abbreviations kept sensible", () => {
  assert.equal(tidyName("COSMIC TURKISH MASTIC 200 GR"), "Cosmic Turkish Mastic 200 gr");
  assert.equal(tidyName("FALCON MILANO 250 GR"), "Falcon Milano 250 gr");
  assert.equal(tidyName("NFX DERİ MARPUÇ XL"), "NFX Deri Marpuç XL");
  assert.equal(tidyName("Alpha Hookah Echo Nargile Takımı"), "Alpha Hookah Echo Nargile Takımı");
  assert.equal(tidyBrand("alpha hookah"), "Alpha Hookah");
  assert.equal(tidyBrand("Mr.Wood"), "Mr.Wood");
  assert.equal(tidyBrand("PANADA HOOKAH"), "Panada Hookah");
  assert.equal(tidyBrand("ADYA COCO'S"), "Adya Coco's");
  // The dotted capital İ: "i", never "i" plus a combining dot (U+0307).
  assert.equal(tidyBrand("SULTAN NARGİLE"), "Sultan Nargile");
  assert.ok(!tidyBrand("SULTAN NARGİLE").includes("\u0307"));
  assert.equal(tidyBrand("QUASAR ARGUILE"), "Quasar Arguile");
});

test("only a clean model code is kept, and not when the name already has it", () => {
  for (const code of ["LL105", "RTK 60-03", "KM01", "LH031-V1", "CSM 05", "DNT11", "FLC 03", "RTK 29-1"]) {
    assert.equal(cleanCode(code, "Bir Ürün"), code, code);
  }
  assert.equal(cleanCode("NAİMİ MR03", "Naimi Woodking"), null);
  assert.equal(cleanCode("NA53-1 KLASIK", "Copper Balance - Klasik"), null);
  assert.equal(cleanCode("LH013", "LH013 Legend Hookah Çantalı"), null);
});

test("the type is added only where the name does not say it", () => {
  assert.equal(productType("kozlukler", "Copper Balance - Klasik"), "Közlük (HMD)");
  assert.equal(productType("bitkisel-urunler", "FALCON MILANO 250 GR"), "Bitkisel Nargile Aroması");
  assert.equal(productType("luleler", "Toprak Lüle - Büyük Erkek"), null);
  assert.equal(productType("malzemeler", "Köz Maşası"), null);
});

test("a part on a brand's shelf under the sets is never called a Nargile Takımı", () => {
  // 2026-11-30: 155 bottles, közlüks, lüles, hoses, bags… under "nargile-takimlari" had it.
  for (const name of [
    "Çelik Nargile Közlüğü", // LA90-3
    "Legend Hookah LH012 Nargile Şişesi",
    "Legend Hookah LH015 Yedek Şişe",
    "Oduman Gusto XS Yedek ŞİŞE",
    "Mr.Wood Siyah Kesme Nargile Şişesi",
    "Oduman Basic Mat Seramik lüle",
    "Oduman Silikon Hortum 9 x 12 mm",
    "Oduman Marpuç Başlığı",
    "Oduman Nargile Çantası",
    "Oduman Monster Nargile Tepsisi",
    "Oduman Monster Ser Seti",
    "Oduman N Serisi Tahliye Kapağı",
    "Oduman Susturucu Difüzör",
    "Steamulation HMS Közlük",
    "Quasar Led Base",
    "Quasar Tripod Ayak",
  ]) {
    assert.equal(productType("nargile-takimlari", name), null, name);
  }
});

test("a set under the sets keeps its type, even when its name lists a part it comes with", () => {
  for (const name of [
    "Meduse Experience Royal Queen Black",
    "Quasar Arguile",
    "Alpha Hookah Model X",
    "MattPear Mini Slim",
    "Mr.Wood Classic Artemis Kristal Şişe (Marpuç Dahil)",
  ]) {
    assert.equal(productType("nargile-takimlari", name), "Nargile Takımı", name);
  }
  assert.equal(productType("nargile-takimlari", "Oduman N2 Nargile Takımı"), null); // says it already
  assert.equal(
    productTitle({ name: "Çelik Nargile Közlüğü", code: "LA90-3", brand: "LEGEND HOOKAH", type: productType("nargile-takimlari", "Çelik Nargile Közlüğü") }),
    "Çelik Nargile Közlüğü (LA90-3) — Legend Hookah",
  );
});

test("titles fit in 60, dropping the code, then the brand, then the type", () => {
  const cases = [
    { name: "Toprak Lüle - Büyük Erkek", code: "LL105", brand: null, type: null },
    { name: "Copper Balance - Klasik", code: null, brand: "Copper Balance", type: "Közlük (HMD)" },
    { name: "FALCON MILANO 250 GR", code: "FLC 03", brand: null, type: "Bitkisel Nargile Aroması" },
    { name: "Masaüstü Nargile Takımı", code: "LH031-V1", brand: "Legend Hookah", type: null },
    { name: "Steamulation Ultimate Black Gloss Gen 3 Nargile Takımı Graphite Metallic", code: "STEAM 16-1", brand: "Steamulation", type: null },
  ];
  const titles = cases.map(productTitle);
  for (const t of titles) assert.ok(t.length <= TITLE_MAX || !t.includes(" — "), t);
  assert.equal(titles[0], "Toprak Lüle - Büyük Erkek (LL105)");
  assert.equal(titles[1], "Copper Balance - Klasik Közlük (HMD)");
  assert.equal(titles[2], "Falcon Milano 250 gr Bitkisel Nargile Aroması (FLC 03)");
  assert.equal(titles[3], "Masaüstü Nargile Takımı (LH031-V1) — Legend Hookah");
  // A brand in capitals the name already says (dotless ı or not) is not repeated.
  assert.equal(productTitle({ name: "Samsaris Yedek Cam Lüle", code: "LL126", brand: "SAMSARIS", type: null }), "Samsaris Yedek Cam Lüle (LL126)");
  assert.equal(productTitle({ name: "Bobby Robot Nargile Takımı", code: null, brand: "PANADA HOOKAH", type: null }), "Bobby Robot Nargile Takımı — Panada Hookah");
  // Too long for anything more: the name alone.
  assert.equal(titles[4], "Steamulation Ultimate Black Gloss Gen 3 Nargile Takımı Graphite Metallic");
});

test("descriptions lead with the product, end with the promise and a call to action, fit in 155", () => {
  const set = productDescription({
    lead: "Alpha Hookah Echo, paslanmaz çelik kalitesini ve renkli eloksal alüminyum şıklığını, sadelik ve zarafet ile birleştiren üst segment bir nargile takımıdır. Detaylar sayfada.",
    name: "Alpha Hookah Echo Nargile Takımı", brand: "alpha hookah", type: null, shipping: "free", threshold: "3.000 TL",
  });
  assert.ok(set.length <= DESCRIPTION_MAX, `${set.length}: ${set}`);
  assert.ok(set.endsWith("ücretsiz kargo fırsatıyla hemen satın alın."), set);

  const coal = productDescription({ lead: "", name: "SultanCoco Nargile Kömürü", brand: "Sultan Nargile", type: null, shipping: "none", threshold: "3.000 TL" });
  assert.equal(coal, "SultanCoco Nargile Kömürü. Orijinal Sultan Nargile ürün güvencesi ve hızlı kargoyla hemen satın alın.");

  const bowl = productDescription({ lead: "Ürün Kodu: LL105", name: "Toprak Lüle - Büyük Erkek", brand: null, type: null, shipping: "threshold", threshold: "3.000 TL" });
  assert.equal(bowl, "Toprak Lüle - Büyük Erkek. Orijinal ürün güvencesi ve 3.000 TL üzeri ücretsiz kargo fırsatıyla hemen satın alın.");

  const quoted = productDescription({ lead: leadText("''NAİMİ WOODKING'' marpucu keçi derisinden, usta ellerde şekillendirilmiş.", "Naimi Woodking", "Naimi"), name: "Naimi Woodking", brand: "Naimi", type: null, shipping: "threshold", threshold: "3.000 TL" });
  assert.ok(!quoted.includes("'"), quoted);
});

// htmlToText's job, for the test: the tags gone, entities left alone.
const plain = (html) => blockBreaks(html).replace(/<[^>]+>/g, " ");

test("the lead: headings end sentences, shouting is calmed the Turkish way, names keep their casing", () => {
  assert.equal(
    leadText(plain("<p>MASTİK SAKIZ AROMALI ÇAY YAPRAKLARINDAN ÜRETİLMİŞTİR.</p>"), "COSMIC TURKISH MASTIC 200 GR", null),
    "Mastik sakız aromalı çay yapraklarından üretilmiştir.",
  );
  assert.equal(
    leadText(plain("<h2>Copper Balance Klasik</h2><p>Bu közlük (HMD), alüminyum ya da çelik yerine bakırdan.</p>"), "Copper Balance - Klasik", "COPPER BALANCE"),
    "Copper Balance Klasik. Bu közlük (HMD), alüminyum ya da çelik yerine bakırdan.",
  );
  assert.equal(
    leadText(plain("<p>NARGİLE TAKIMINIZIN EN ASİL PARÇASI NAİMİ WOODKING NARGİLE MARPUCU</p><p>Kaliteli keçi derisi.</p>"), "Naimi Woodking Ahşap Nargile Marpucu", "Naimi"),
    "Nargile takımınızın en asil parçası Naimi Woodking nargile marpucu. Kaliteli keçi derisi.",
  );
  // A lone abbreviation or a short run in mixed text is left as written.
  assert.equal(leadText(plain("<p>LED ışıklı, HMD uyumlu.</p>"), "Bir Takım", null), "LED ışıklı, HMD uyumlu.");
  assert.equal(leadText(plain("<p>''NAİMİ'' marpuç. Ürün Kodu: MR03</p>"), "Naimi", "Naimi"), "NAİMİ marpuç.");
});

test("a heading that repeats the name is dropped; a long first sentence is cut at a whole word, never with …", () => {
  const lead = leadText(plain("<h2>Copper Balance Klasik</h2><p>Bu közlük (HMD), nargile sektöründe alüminyum ya da çelik yerine saf bakırdan üretilmiştir ve ısıyı kömürün her yanına eşit dağıtır, böylece yanık tat olmadan uzun bir içim sunar.</p>"), "Copper Balance - Klasik", "COPPER BALANCE");
  const d = productDescription({ lead, name: "Copper Balance - Klasik", brand: "COPPER BALANCE", type: "Közlük (HMD)", shipping: "threshold", threshold: "3.000 TL" });
  assert.ok(d.startsWith("Bu közlük (HMD), nargile sektöründe"), d);
  assert.ok(d.length <= DESCRIPTION_MAX && !d.includes("…") && /\S\. Orijinal .* hemen satın alın\.$/.test(d), d);
  // Never ended on a word that leads on ("ya da", "ile").
  assert.ok(!/\s(?:ya da|ya|ile|ve)\. /.test(d), d);
  assert.equal(leadText(plain("<p>BOL DUMANLI ÜRÜNDÜR,</p>"), "X", null), "Bol dumanlı üründür.");
});

test("brand and name headings are both dropped; comma-joined capitals are calmed", () => {
  const lead = leadText(plain("<h3>Panada Hookah</h3><h2>Bobby Robot Nargile Takımı</h2><p>Sıradışı robot tasarımı ve yenilikçi özellikleri.</p>"), "Bobby Robot Nargile Takımı", "PANADA HOOKAH");
  const d = productDescription({ lead, name: "Bobby Robot Nargile Takımı", brand: "PANADA HOOKAH", type: null, shipping: "free", threshold: "3.000 TL" });
  assert.equal(d, "Sıradışı robot tasarımı ve yenilikçi özellikleri. Orijinal Panada Hookah ürün güvencesi ve ücretsiz kargo fırsatıyla hemen satın alın.");
  assert.equal(leadText(plain("<p>ŞEFTALİ, ANANAS, AHUDUDU,BÖĞÜRTLEN,YABAN MERSİNİ,BUZ AROMALI</p>"), "Falcon Milano", null), "Şeftali, ananas, ahududu, böğürtlen, yaban mersini, buz aromalı.");
});

test("a replica is never promised as an original; a heading of name and trade words is dropped", () => {
  const d = productDescription({ lead: "Quasar Raas 2 Nargile Lülesi. Fransa'da geliştirilen bir lüle tasarımının replikasıdır.", name: "Quasar Raas 2 (Replika) Nargile Lülesi", brand: "Quasar", type: null, shipping: "threshold", threshold: "3.000 TL" });
  assert.ok(!/orijinal/i.test(d), d);
  assert.equal(d, "Fransa'da geliştirilen bir lüle tasarımının replikasıdır. Replika model, 3.000 TL üzeri ücretsiz kargo fırsatıyla hemen satın alın.");
  const caos = productDescription({ lead: "Caos Lüle Seti. Yenilikçi tasarımı ve pratik kullanımı bir araya getirir.", name: "Caos Cam Lüle Seti", brand: "caos", type: null, shipping: "threshold", threshold: "3.000 TL" });
  assert.ok(caos.startsWith("Yenilikçi tasarımı"), caos);
});

test("a long text fills 140–155 characters; the closing line shortens before the product's own words", () => {
  const lead = "Alpha Hookah Echo, paslanmaz çelik kalitesini ve renkli eloksal alüminyum şıklığını, sadelik ve zarafet ile birleştiren üst segment bir nargile takımıdır. Detaylar sayfada.";
  for (const shipping of ["free", "threshold", "none"]) {
    const d = productDescription({ lead, name: "Alpha Hookah Echo Nargile Takımı", brand: "alpha hookah", type: null, shipping, threshold: "3.000 TL" });
    assert.ok(d.length >= 140 && d.length <= DESCRIPTION_MAX, `${d.length}: ${d}`);
    assert.ok(/hemen satın alın\.$/i.test(d), d);
    // About BODY_MIN (50) characters of the product's own text kept (cut back to a whole word) before the closing line.
    assert.ok(d.indexOf(" Orijinal") >= 45 && !d.includes("…"), d);
  }
});

test("a Sultan Nargile product's title carries the brand without a combining dot", () => {
  const title = productTitle({ name: "Delrin Susturucu (difüzör) 18 mm", code: null, brand: "SULTAN NARGİLE", type: null });
  assert.ok(title.includes("Sultan Nargile"), title);
  assert.ok(!title.includes("\u0307"), title);
});

test("a variant named like another keeps its code, the brand going first", async () => {
  const { productTitle, sharesName, withCode } = await import("./productSeo.ts");
  const a = { id: "a", name: "Midi Cafe Çantalı Çelik Nargile Takımı" };
  const b = { id: "b", name: "MIDI CAFE ÇANTALI ÇELİK NARGİLE TAKIMI " };
  assert.equal(sharesName(a, [a, b]), true);
  assert.equal(sharesName(a, [a, { id: "c", name: "Midi Cafe Gold" }]), false);
  const coded = productTitle({ name: a.name, code: "MTS 06-1", brand: "Metsan Nargile", type: null, keepCode: true });
  assert.match(coded, /\(MTS 06-1\)/);
  // Not a twin: as before (code dropped first when long).
  const plain = productTitle({ name: a.name, code: "MTS 06-1", brand: "Metsan Nargile", type: null });
  assert.doesNotMatch(plain, /MTS 06-1/);
  assert.equal(withCode("Oduman Cosmo Hookah Set", "COS 01 BK"), "Oduman Cosmo Hookah Set (COS 01 BK)");
  assert.equal(withCode("Cosmo (COS 01 BK) set", "COS 01 BK"), "Cosmo (COS 01 BK) set");
  assert.equal(withCode("Cosmo | Nargile Malzemesi", "COS 01 C", "Nargile Malzemesi"), "Cosmo (COS 01 C) | Nargile Malzemesi");
});

test("a product code in a title is printed in capitals", async () => {
  const { cleanCode } = await import("./productSeo.ts");
  assert.equal(cleanCode("mlz 240", "Conta - Şişe Contası"), "MLZ 240");
  assert.equal(cleanCode("LL115", "Killer Nargile Lülesi"), "LL115");
});

// 2026-12-21: 506 TR / 243 EN / 234 AR product pages shared a description; 102 broke off mid-sentence on "…".
test("siblings' descriptions differ: each led by its full name, colour or code", async () => {
  const { productLabel } = await import("./productSeo.ts");
  const text = "Nargile takımınızın hava tahliye mekanizmasının sorunsuz ve sızdırmaz çalışmasını sağlayan yedek bilye.";
  const names = ["Nargile Tahliye Bilyesi 10 mm-Cam", "Nargile Tahliye Bilyesi 10 mm-Plastik", "Nargile Tahliye Bilyesi 5 mm-Plastik"];
  const out = names.map((name) =>
    productDescription({ lead: text, name, brand: null, type: null, shipping: "threshold", threshold: "3.000 TL", label: productLabel({ name }) }),
  );
  assert.equal(new Set(out).size, out.length, out.join("\n"));
  for (const [i, d] of out.entries()) {
    // Led by the name; its own text only where a whole sentence fits beside it, never a fragment.
    assert.ok((d.startsWith(`${names[i]}: `) || d.startsWith(`${names[i]}. `)) && d.length <= DESCRIPTION_MAX && !d.includes("…"), d);
  }
  const short = productDescription({ lead: "Cam bilye; uzun ömürlü, sızdırmaz ve kolay takılır.", name: names[0], brand: null, type: null, shipping: "threshold", threshold: "3.000 TL", label: names[0] });
  assert.equal(short, `${names[0]}: Cam bilye; uzun ömürlü, sızdırmaz ve kolay takılır. Orijinal ürün, 3.000 TL üzeri ücretsiz kargo. Hemen satın alın.`);
  {
  }
  // A twin by name: its colour, else its code.
  assert.equal(productLabel({ name: "Bobby Robot Nargile Takımı", colour: "gold pembe" }), "Bobby Robot Nargile Takımı - Gold pembe");
  assert.equal(productLabel({ name: "Alpha Wave Phunnel Nargile Lülesi", code: "LL289-4" }), "Alpha Wave Phunnel Nargile Lülesi (LL289-4)");
  assert.equal(productLabel({ name: "Ultimate Gen 3 Nargile Takımı - Siyah", colour: "siyah" }), "Ultimate Gen 3 Nargile Takımı - Siyah");
});

test("an English or Arabic description shared by a model's colours is named, within 155", async () => {
  const { distinctDescription } = await import("./productSeo.ts");
  const shared = "Oduman Infinity replacement hookah base with pre-fitted connector ring. Thick, durable glass, airtight fit and stable wide bottom. Ships from Istanbul.";
  const a = distinctDescription(shared, "Oduman Infinity Replacement Hookah Base - White Base, Gold Collar");
  const b = distinctDescription(shared, "Oduman Infinity Replacement Hookah Base - Black Base, Steel Collar");
  assert.notEqual(a, b);
  for (const d of [a, b]) assert.ok(d.length <= DESCRIPTION_MAX && !d.includes("…") && /\.$/.test(d), d);
  // A text that names the product already stays as it is.
  assert.equal(distinctDescription("Kaloud Lotus 1 for Killer bowls.", "Kaloud Lotus 1"), "Kaloud Lotus 1 for Killer bowls.");
});

test("a cut never leaves what a product is free of standing alone (law 4207)", async () => {
  const { fit } = await import("./productSeo.ts");
  const en = "Falcon RedBlue herbal shisha 250 g, blueberry and energy drink flavour, tobacco and nicotine free according to the maker, sold to adults only.";
  const d = fit(en, 100);
  assert.ok(!/tobacco\.?$/i.test(d) && !/tobacco\./i.test(d), d);
  const tr = "Falcon bitkisel nargile karışımı 250 gr, yaban mersini aromalı, tütün ve nikotin içermez, üretici beyanına göre, 18 yaş altına satılmaz.";
  const t = fit(tr, 80);
  assert.ok(!/tütün\.$/i.test(t) && !t.includes("…"), t);
});
