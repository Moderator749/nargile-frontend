// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { TITLE_LIMIT, fitPageTitle, shortenTitle } from "./titleFit.ts";

const SITE = "Nargile Malzemesi";
const full = (t) => (t.absolute ? t.title : `${t.title} | ${SITE}`);

test("a title that fits with the shop's name gets it; one that does not keeps its own words", () => {
  assert.deepEqual(fitPageTitle("Nargile Şişeleri", SITE), { title: "Nargile Şişeleri", absolute: false });
  const long = fitPageTitle("Toptan Nargile Malzemeleri ve Bayi Başvurusu", SITE);
  assert.deepEqual(long, { title: "Toptan Nargile Malzemeleri ve Bayi Başvurusu", absolute: true });
});

test("2026-12-21 audit: the 81–87 character Turkish titles fit in 60", () => {
  const cases = [
    ["Mr.Wood Nargile Takımı - Classic Adonis Kristal Şişe (Marpuç Dahil)", "Mr.Wood Nargile Takımı - Classic Adonis Kristal Şişe"],
    ["Legend Hookah Yer Tipi Nargile Takımları Modelleri ve Fiyatları", "Legend Hookah Yer Tipi Nargile Takımları Fiyatları"],
    ["Legend Hookah Köz tavaları ve Maşaları Modelleri ve Fiyatları", "Legend Hookah Köz tavaları ve Maşaları Fiyatları"],
  ];
  for (const [own, want] of cases) {
    const t = fitPageTitle(own, SITE);
    assert.equal(t.title, want);
    assert.ok(full(t).length <= TITLE_LIMIT, full(t));
  }
});

test("English titles past 60 are cut at a clause or before the variant, never into the code", () => {
  assert.equal(shortenTitle("Hookah Foil Poker Needle 12 cm with Plastic Handle (MLZ-162-1)"), "Hookah Foil Poker Needle 12 cm (MLZ-162-1)");
  assert.equal(shortenTitle("Legend Hookah Bowls and Heat Management Devices — Models & Prices"), "Legend Hookah Bowls and Heat Management Devices — Prices");
  // The colour tells siblings apart: the model's words go first.
  const a = shortenTitle("Oduman Infinity Replacement Hookah Base - White Base, Gold Collar");
  const b = shortenTitle("Oduman Infinity Replacement Hookah Base - White Base, Steel Collar");
  assert.ok(a.endsWith("- White Base, Gold Collar") && b.endsWith("- White Base, Steel Collar"), `${a} / ${b}`);
  for (const t of [a, b]) assert.ok(t.length <= TITLE_LIMIT, t);
});

test("a short written title (most Arabic product titles) gets the shop's name", () => {
  const t = fitPageTitle("سبسي كهرماني مع علّاقة رقبة", SITE, { written: true });
  assert.equal(full(t), "سبسي كهرماني مع علّاقة رقبة | Nargile Malzemesi");
  // A written title of a fair length stays as written, without it.
  assert.deepEqual(fitPageTitle("Oduman Nargile Fiyatları | O Duman Infinity, Cosmo, N2", SITE, { written: true }), {
    title: "Oduman Nargile Fiyatları | O Duman Infinity, Cosmo, N2",
    absolute: true,
  });
});

test("a title never ends on a conjunction or a comma", () => {
  for (const own of ["Kalın ve dayanıklı nargile folyosu, kesik model ve rulo, kafe tipi, uzun ömürlü ve", "A very long English title about hookah charcoal and the best coconut cubes for"]) {
    const t = shortenTitle(own);
    assert.ok(t.length <= TITLE_LIMIT && !/(?:\s(?:ve|and|for|with)|[,;:-])$/.test(t), t);
  }
});
