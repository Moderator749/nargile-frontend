// `npm test` — Node's own runner; it reads the TypeScript module as is.
// The fields Search Console's "Satıcı girişleri" report flagged (2026-12-21).
import assert from "node:assert/strict";
import { test } from "node:test";

import { GOOGLE_PRODUCT_CATEGORY, googleProductCategory, productJsonLd, schemaBrand, schemaCategory, schemaDescription } from "./productJsonLd.ts";

const NOW = new Date("2026-12-21T09:00:00Z");
const price = (amount) => ({ currency: "TRY", price_excl_tax: String(amount / 1.2), price_incl_tax: String(amount), vat_rate: "20.00" });
const variant = (sku, colour, inStock = true, amount = 4500) => ({
  id: sku,
  sku,
  color_name: colour,
  attributes: null,
  weight_kg: null,
  price: price(amount),
  origin_price: price(amount),
  list_price: price(amount),
  flash_sale: null,
  in_stock: inStock,
});
const product = (over = {}) => ({
  id: "11111111-2222-3333-4444-555555555555",
  slug: "rtk-60-alpha-hookah-echo-nargile-takimi",
  base_code: "RTK 60",
  name: "Alpha Hookah Echo Nargile Takımı",
  brand: "ALPHA HOOKAH",
  description: "<p>Paslanmaz çelik gövde, renkli eloksal alüminyum ve zarif bir tasarım bir arada.</p>",
  image_url: "https://www.nargilemalzemesi.com/api/backend/media/a.webp",
  image_urls: [],
  color_names: ["Gold Noir", "Silver Noir"],
  variants: [variant("RTK 60-06-GOLD-NOIR", "Gold Noir"), variant("RTK 60-01-SILVER-NOIR", "Silver Noir", false)],
  ...over,
});
const terms = (over = {}) => ({ freeShippingFrom: 3000, now: NOW, categorySlugs: ["nargile-takimlari", "rus-takimlar"], ...over });
const category = { id: 264, name: "Rus Nargile Takımları", slug: "rus-takimlar" };
const VALID_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,49}$/;

test("ProductGroup: valid productGroupID, unique valid SKUs, Google category, every offer complete", () => {
  const ld = productJsonLd(product(), category, "tr", terms());
  assert.equal(ld["@type"], "ProductGroup");
  assert.match(ld.productGroupID, VALID_ID);
  assert.equal(ld.productGroupID, "RTK-60");
  assert.equal(ld.category, "Home & Garden > Smoking Accessories");
  assert.equal(ld.brand.name, "ALPHA HOOKAH");
  assert.ok(ld.description.length > 50);
  const skus = ld.hasVariant.map((v) => v.sku);
  assert.equal(new Set(skus).size, skus.length);
  for (const v of ld.hasVariant) {
    assert.match(v.sku, VALID_ID);
    assert.equal(v.offers.sku, v.sku);
    assert.equal(v.offers.validFrom, "2026-12-21");
    assert.match(v.offers.priceValidUntil, /^\d{4}-\d{2}-\d{2}$/);
    // At or above the free-shipping limit: a 0 TRY rate, a destination and a delivery time on every variant's offer.
    const ship = v.offers.shippingDetails;
    assert.equal(ship["@type"], "OfferShippingDetails");
    assert.deepEqual(ship.shippingRate, { "@type": "MonetaryAmount", value: 0, currency: "TRY" });
    assert.equal(ship.shippingDestination.addressCountry, "TR");
    assert.equal(ship.deliveryTime["@type"], "ShippingDeliveryTime");
    assert.equal(v.offers.hasMerchantReturnPolicy["@type"], "MerchantReturnPolicy");
  }
  assert.equal(ld.hasVariant[1].offers.availability, "https://schema.org/OutOfStock");
});

test("below the limit no rate is invented (owner, 2026-12-21); the Kargo Bedava switch ships free at any price", () => {
  const cheap = product({ variants: [variant("LL105", null, true, 250)], color_names: [] });
  const ld = productJsonLd(cheap, category, "tr", terms());
  assert.equal(ld["@type"], "Product");
  assert.equal(ld.offers.shippingDetails, undefined);
  assert.equal(ld.offers.validFrom, "2026-12-21");
  const switched = productJsonLd({ ...cheap, is_free_shipping: true, free_shipping_min_quantity: 1 }, category, "tr", terms());
  assert.equal(switched.offers.shippingDetails.shippingRate.value, 0);
  // A switch that needs two units does not make one unit free.
  const two = productJsonLd({ ...cheap, is_free_shipping: true, free_shipping_min_quantity: 2 }, category, "tr", terms());
  assert.equal(two.offers.shippingDetails, undefined);
});

test("a struck-through price carries validFrom too", () => {
  const onSale = product({
    variants: [{ ...variant("LH013", null), flash_sale: { price: price(3500), ends_at: "2026-12-31T21:00:00Z" } }],
    color_names: [],
  });
  const ld = productJsonLd(onSale, category, "tr", terms());
  assert.equal(ld.offers.price, "3500");
  assert.equal(ld.offers.priceValidUntil, "2026-12-31");
  assert.equal(ld.offers.priceSpecification.priceType, "https://schema.org/StrikethroughPrice");
  assert.equal(ld.offers.priceSpecification.validFrom, "2026-12-21");
});

test("a lone Product: sku and mpn valid, no empty description, no missing category", () => {
  const bare = product({ base_code: "MLZ 165-2", description: "", brand: null, name: "Bez Bant Renkli", color_names: [], variants: [variant("MLZ 165-2", null, true, 80)] });
  const ld = productJsonLd(bare, { id: 1, name: "Bez Bantlar", slug: "bez-bantlar" }, "tr", { freeShippingFrom: 3000, now: NOW });
  assert.match(ld.sku, VALID_ID);
  assert.match(ld.mpn, VALID_ID);
  assert.equal(ld.category, "Home & Garden > Smoking Accessories");
  assert.ok(ld.description.startsWith("Bez Bant Renkli"), ld.description);
  assert.equal(ld.brand, undefined); // a generic part: no brand made up
});

test("brand: the product's own, else the maker its name begins with — never for a replica", () => {
  assert.equal(schemaBrand({ name: "Falcon Arizona 250 gr", brand: null }), "Falcon");
  assert.equal(schemaBrand({ name: "MoCamp Gazlı Ocak", brand: "" }), "MoCamp");
  assert.equal(schemaBrand({ name: "A-L-T  Foil Kesik Nargile Folyosu 1 Kg", brand: null }), "A-L-T Foil");
  assert.equal(schemaBrand({ name: "Alpha FNX Çelik Közlük (replika)", brand: null }), null);
  assert.equal(schemaBrand({ name: "Damla Model Geçme Nargile Şişesi", brand: null }), null);
  assert.equal(schemaBrand({ name: "Cosmo Lüle", brand: "COSMO BOWL" }), "COSMO BOWL");
});

test("category trail and derived descriptions in each language", () => {
  assert.equal(schemaCategory(["Nargile Kömürleri", "26'er"]), "Nargile Kömürleri > 26'er");
  assert.equal(schemaCategory(undefined, { name: "Folyolar" }), "Folyolar");
  assert.equal(schemaCategory(undefined, null), undefined);
  for (const locale of ["tr", "en", "ar"]) {
    const d = schemaDescription({ name: "WOH Çelik Nargile Takımı", description: null, color_names: ["gold", "bronz"] }, { brand: "WOH", shelf: "Çelik", locale });
    assert.ok(d.startsWith("WOH Çelik Nargile Takımı") && d.length > 40, `${locale}: ${d}`);
  }
});

// 2026-12-21: Search Console "description alanı eksik" on hasVariant items (Tradi Lacivert-Gold, NFX Deluxe Kahverengi).
test("every hasVariant Product has its own, non-empty description — in every language, with or without the model's text", () => {
  for (const locale of ["tr", "en", "ar"]) {
    for (const description of [product().description, "", null]) {
      const ld = productJsonLd(product({ description }), category, locale, terms());
      assert.equal(ld["@type"], "ProductGroup");
      const ds = ld.hasVariant.map((v) => v.description);
      for (const [i, d] of ds.entries()) {
        assert.equal(typeof d, "string", `${locale} #${i}`);
        assert.ok(d.trim().length >= 20, `${locale} #${i}: "${d}"`);
        assert.ok(d.startsWith(ld.hasVariant[i].name), `${locale} #${i} names its variant: "${d}"`);
        assert.ok(d.length <= 320 && !d.includes("…"), `${locale} #${i}: ${d.length}`);
      }
      assert.equal(new Set(ds).size, ds.length, `${locale}: colours differ`);
    }
  }
  const tr = productJsonLd(product(), category, "tr", terms()).hasVariant[0].description;
  assert.match(tr, /^Alpha Hookah Echo Nargile Takımı - Gold Noir\. Paslanmaz çelik gövde/);
});

// 2026-12-21: Search Console "category alanındaki değer geçersiz" (/ar/mlz223…, /ar/sp03-4…, /ar/dnt03-1…):
// the shop's own shelf names, in any language, are no Google Product Taxonomy value.
test("category is a Google Product Taxonomy path — the same on TR, EN and AR pages", () => {
  // Word for word as Google's taxonomy-with-ids.en-US.txt has them (600, 1246, 1247).
  assert.deepEqual(GOOGLE_PRODUCT_CATEGORY, {
    smokingAccessories: "Home & Garden > Smoking Accessories",
    boardGames: "Toys & Games > Games > Board Games",
    cardGames: "Toys & Games > Games > Card Games",
  });
  const shelves = [
    ["kozlukler", "elekli-kozlukler"], // MLZ223 lüle üstü elek
    ["malzemeler", "silikon-ve-plastik-sipsiler"], // SP03-4 silikon sipsi
    ["nargile-takimlari", "klasik-takimlar"], // DNT03-1 döküm takım
    ["komurler", "26-er-nargile-komuru"],
    ["luleler", "phunnel-nargile-lulesi"],
  ];
  for (const slugs of shelves) {
    const seen = new Set(["tr", "en", "ar"].map((l) => productJsonLd(product(), category, l, terms({ categorySlugs: slugs })).category));
    assert.deepEqual([...seen], ["Home & Garden > Smoking Accessories"], slugs.join("/"));
  }
  const ar = productJsonLd(product(), category, "ar", terms({ categorySlugs: shelves[0] })).category;
  assert.ok(!/[\u0600-\u06FF\u200E\u200F\u202A-\u202E]/.test(ar), "no Arabic or bidi characters");
  assert.equal(googleProductCategory(["oyun-eglence", "okey-takimlari"]), "Toys & Games > Games > Board Games");
  assert.equal(googleProductCategory(["oyun-eglence", "tavlalar"]), "Toys & Games > Games > Board Games");
  assert.equal(googleProductCategory(["oyun-eglence", "iskambil-kartlari"]), "Toys & Games > Games > Card Games");
  // Herbal products: no entry fits but "Tobacco Products", which they are not — left out.
  assert.equal(googleProductCategory(["bitkisel-urunler"]), undefined);
  assert.equal(productJsonLd(product(), category, "tr", terms({ categorySlugs: ["bitkisel-urunler"] })).category, undefined);
  assert.equal(googleProductCategory(undefined), undefined);
});
