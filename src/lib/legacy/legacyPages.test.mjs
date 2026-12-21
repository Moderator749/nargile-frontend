import assert from "node:assert/strict";
import { test } from "node:test";

import { LEGACY_PAGES } from "./categories.ts";

// B7 (2026-12-07): the guessed addresses that 404'd go to the page meant, in one hop.
test("guessed contact, sign-up and payment addresses have a target", () => {
  assert.equal(LEGACY_PAGES.contact, "/magazalar");
  assert.equal(LEGACY_PAGES["contact-us"], "/magazalar");
  assert.equal(LEGACY_PAGES["kayit-ol"], "/register");
  assert.equal(LEGACY_PAGES.odeme, "/cart");
});

test("every legacy page target is a single local path", () => {
  for (const [from, to] of Object.entries(LEGACY_PAGES)) {
    assert.match(to, /^\/([a-z0-9-]+(\/[a-z0-9-]+)*)?$/, from);
    assert.ok(!(to.slice(1) in LEGACY_PAGES), `${from} → ${to} would chain`);
  }
});

// 2026-12-21: Search Console "Bulunamadı (404)" after the move.
import { readFileSync, readdirSync } from "node:fs";
import { LEGACY_CATEGORIES, RETIRED_CATEGORIES } from "./categories.ts";
import { LEAKED_SUFFIX, leakedTarget } from "./leakedSuffix.ts";
import { ROOT_ROUTES } from "../rootRoutes.ts";

test("the old shelf spellings Search Console reports go to live shelves, in every language", () => {
  assert.equal(RETIRED_CATEGORIES["nargile-luleleri"], "luleler");
  assert.equal(RETIRED_CATEGORIES["nargile-tutunleri"], "bitkisel-urunler");
  assert.equal(RETIRED_CATEGORIES["sarf-ve-tuketim-malzemeleri"], "malzemeler");
  assert.equal(RETIRED_CATEGORIES["temizlik-malzemeleri"], "temizlik-fircalari");
  assert.equal(RETIRED_CATEGORIES["sultan-aksesuarlar"], "sultan-aksesuarlari");
  assert.equal(RETIRED_CATEGORIES["klasik-nargile"], "klasik-takimlar");
  assert.equal(LEGACY_PAGES["uye-ol"], "/register");
  // The owner's call: the döküm shelf's signals go to the klasik (pirinç döküm) sets.
  assert.equal(LEGACY_CATEGORIES["dokum-nargile-takimlari"], "klasik-takimlar");
  // One hop: no target is itself an old address.
  for (const [from, to] of Object.entries(RETIRED_CATEGORIES)) assert.ok(!(to in RETIRED_CATEGORIES), `${from} → ${to} would chain`);
});

test("a leaked list index goes to the page meant, and only where it cannot be a real address", () => {
  const routes = new Set(ROOT_ROUTES);
  assert.deepEqual(leakedTarget("/toptan-satis-5", routes), { target: "/toptan-satis", guide: null });
  assert.deepEqual(leakedTarget("/rehber-6", routes), { target: "/rehber", guide: null });
  assert.deepEqual(leakedTarget("/sozlesmeler/cerez-politikasi-8", routes), { target: "/sozlesmeler/cerez-politikasi", guide: null });
  assert.deepEqual(leakedTarget("/sozlesmeler/kvkk-aydinlatma-metni-7", routes), { target: "/sozlesmeler/kvkk-aydinlatma-metni", guide: null });
  assert.deepEqual(leakedTarget("/bilgi/iptal-ve-iade-kosullari-4", routes), { target: "/bilgi/iptal-ve-iade-kosullari", guide: null });
  assert.deepEqual(leakedTarget("/blog/nargile-lulesi-nedir-0", routes), { target: "/blog/nargile-lulesi-nedir", guide: null });
  assert.deepEqual(leakedTarget("/rehber/nargile-komuru-nasil-secilir-2", routes), { target: "/rehber/nargile-komuru-nasil-secilir", guide: "nargile-komuru-nasil-secilir-2" });
  // Products and categories end in numbers of their own: never touched.
  assert.equal(leakedTarget("/bobby-robot-nargile-takimi-1", routes), null);
  assert.equal(leakedTarget("/steam-15-8-ultimate-gen-3-nargile-takimi", routes), null);
  assert.equal(leakedTarget("/kozlukler/sayfa/2", routes), null);
});

test("no document of the shop (bilgi, sözleşmeler, blog) has a slug ending in -<n>", () => {
  const dir = new URL("../", import.meta.url);
  const files = ["bilgi.ts", "blog.ts", "legalPages.ts", ...readdirSync(new URL("content/", dir)).map((f) => `content/${f}`)];
  let seen = 0;
  for (const file of files) {
    for (const m of readFileSync(new URL(file, dir), "utf8").matchAll(/\bslug:\s*"([^"]+)"/g)) {
      seen++;
      assert.ok(!LEAKED_SUFFIX.test(m[1]), `${file}: "${m[1]}" would be taken for a leaked list index`);
    }
  }
  assert.ok(seen >= 10, `only ${seen} slugs found`);
});
