/**
 * A product page's structured data — the `Product` / `ProductGroup` Google
 * reads for merchant listings and product snippets — and the shop's terms as
 * every offer states them (returns, delivery). Relative imports only, so
 * `npm test` reads it as is (productJsonLd.test.mjs); lib/seo re-exports it.
 *
 * What Search Console's "Satıcı girişleri" report asked for (2026-12-21) and
 * where each is answered:
 * - `sku` / `mpn` / `productGroupID`: plain ASCII codes, unique on the page
 *   (lib/schemaSku);
 * - `category`: a Google Product Taxonomy path, in English whatever the page's
 *   language (googleProductCategory) — Google checks the field against its
 *   taxonomy, and the shop's own shelf names were "geçersiz" in every form
 *   (a bare leaf until 2026-12-21, then the TR/EN/AR trail);
 * - `validFrom`: on every offer and struck-through price, beside `priceValidUntil`;
 * - `shippingDetails`: every offer that ships free — at or above the free
 *   shipping limit, or by its own "Kargo Bedava" switch from one unit — with
 *   a 0 TRY rate. Below the limit the buyer pays the carrier on delivery at
 *   the carrier's own rate, which no fixed figure here could honestly state:
 *   those offers carry none (the owner's decision, 2026-12-21);
 * - `brand`: the product's own, else the maker its name begins with
 *   (BRANDS_IN_NAMES) — never a guess for a generic part or a replica;
 * - `description`: never empty — the product's text, else its name, maker,
 *   shelf and colours in a sentence.
 * - `gtin`: none — no variant has a barcode in the database (0 of 1,231).
 */

import { DEFAULT_LOCALE, localePath, type Locale } from "./i18n/config.ts";
import { colorLabel } from "./i18n/colors.ts";
import { freeShippingFrom } from "./freeShippingBadge.ts";
import { fit, wholeSentences } from "./productSeo.ts";
import { htmlToText } from "./richText.ts";
import { ratingJsonLd, type RatingInput } from "./reviewJsonLd.ts";
import { schemaGroupId, schemaSku, uniqueSkus } from "./schemaSku.ts";
import { SITE_URL, canonicalMedia } from "./site.ts";
import { displayVariant, soldOut } from "./variants.ts";
import type { CatalogProduct, Category } from "@/types";

/** A site path as a full URL, in a language: ("/catalog", "en") → "https://…/en/catalog". */
const absolute = (href: string, locale: Locale = DEFAULT_LOCALE) => `${SITE_URL}${localePath(locale, href)}`;

const productPath = (product: { id: string; slug?: string | null }) =>
  product.slug ? `/${product.slug}` : `/product/${product.id}`;

// ── The shop's terms, as search engines read them ─────────────────────────────

/**
 * The returns the "Mesafeli Satış Sözleşmesi" (section 6) grants: 14 days from
 * delivery, by mail, the carriage paid by the shop when the parcel goes back
 * with its contracted carrier. Stated on the organization and on every offer,
 * which is where Google's merchant listings read it ("Ücretsiz iade · 14 gün"
 * under a result). The sözleşme's hygiene exceptions (an opened lüle, a
 * marpuç) are the law's own and stay on that page.
 */
export function returnPolicyJsonLd(locale: Locale = DEFAULT_LOCALE) {
  return {
    "@type": "MerchantReturnPolicy",
    applicableCountry: "TR",
    returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
    merchantReturnDays: 14,
    returnMethod: "https://schema.org/ReturnByMail",
    returnFees: "https://schema.org/FreeReturn",
    // The return page Merchant Center is given (lib/content/iade, RETURNS_HREF
    // in lib/legalPages) — as a path, not an import: those modules carry every
    // document's text, and this one is in the product cards' bundle.
    merchantReturnLink: absolute("/bilgi/iptal-ve-iade-kosullari", locale),
  };
}

/**
 * How long a parcel takes: "Kargo ve Teslimat Şartları" gives it to the
 * carrier within 2 business days, and the carrier brings it anywhere in
 * Turkey in 1–3 more.
 */
const DELIVERY_TIME = {
  "@type": "ShippingDeliveryTime",
  handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 2, unitCode: "DAY" },
  transitTime: { "@type": "QuantitativeValue", minValue: 1, maxValue: 3, unitCode: "DAY" },
};

/**
 * Delivery in Turkey, on an offer that ships free: one unit at or above
 * `freeFrom` (the panel's "ücretsiz kargo limiti"), or a product whose
 * "Kargo Bedava" switch frees one unit (`shipsFreeAlone`). Null otherwise —
 * see the module's note: a block without an honest rate is no use to Google.
 */
export function shippingJsonLd(price: number, freeFrom: number | null, shipsFreeAlone = false) {
  const free = shipsFreeAlone || (freeFrom !== null && price >= freeFrom);
  if (!free) return null;
  return {
    "@type": "OfferShippingDetails",
    shippingDestination: { "@type": "DefinedRegion", addressCountry: "TR" },
    shippingRate: { "@type": "MonetaryAmount", value: 0, currency: "TRY" },
    deliveryTime: DELIVERY_TIME,
  };
}

/** Every photo of the product, cover first — what the gallery shows — on the shop's own domain. */
export function productImages(product: { image_url: string | null; image_urls?: string[] }): string[] {
  const gallery = product.image_urls ?? [];
  return (gallery.length > 0 ? gallery : product.image_url ? [product.image_url] : []).map(canonicalMedia);
}

/** An offer's price is stated as good for 90 days from today (YYYY-MM-DD, UTC); `now` for tests. */
export function priceValidUntil(now: Date = new Date()): string {
  return new Date(now.getTime() + 90 * 86_400_000).toISOString().slice(0, 10);
}

/** The day the stated price holds from: today (YYYY-MM-DD, UTC) — the page is drawn again at least daily. */
export function priceValidFrom(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/**
 * Makers whose products came over from the old store without a brand row but
 * whose name begins with the maker (2026-12-21: 63 of the 296 unbranded
 * products). Matched on the name's start, letter case aside; a replica is
 * never given its original's brand.
 */
const BRANDS_IN_NAMES: readonly [prefix: string, brand: string][] = [
  ["falcon ", "Falcon"],
  ["cosmic ", "Cosmic"],
  ["mocamp ", "MoCamp"],
  ["woh ", "WOH"],
  ["a-l-t ", "A-L-T Foil"],
  ["myt ", "MYT"],
  ["hookus ", "Hookus"],
  ["hoob ", "Hoob Hookah"],
  ["coco nero ", "Coco Nero"],
  ["cocoal ", "Cocoal"],
];

const REPLICA = /replika|muadil|imitasyon|replica/i;

/** The brand structured data states: the product's own, else the maker its name begins with; null for a generic part. */
export function schemaBrand(product: { name: string; brand?: string | null }): string | null {
  const own = product.brand?.trim();
  if (own) return own;
  if (REPLICA.test(product.name)) return null;
  const name = `${product.name.replace(/\s+/g, " ").trim().toLocaleLowerCase("tr")} `;
  return BRANDS_IN_NAMES.find(([prefix]) => name.startsWith(prefix))?.[1] ?? null;
}

/**
 * Google Product Taxonomy entries the shop's shelves fall under, word for word
 * as Google's own list has them (taxonomy-with-ids.en-US.txt, 2026-12-21).
 * The taxonomy has no hookah branch: hookahs, bowls, heat management
 * devices, hoses, mouthpieces, bases, coal and their parts are 600 "Smoking
 * Accessories"; the games shelf has its own entries.
 */
export const GOOGLE_PRODUCT_CATEGORY = {
  smokingAccessories: "Home & Garden > Smoking Accessories", // 600
  boardGames: "Toys & Games > Games > Board Games", // 1246: okey, tavla
  cardGames: "Toys & Games > Games > Card Games", // 1247: iskambil
} as const;

/**
 * A product's Google Product Taxonomy path, from its shelf's slugs (root
 * first). The same string on its Turkish, English and Arabic pages: a value
 * Google can match, never the shop's translated shelf names. None for the
 * herbal products — the only entry that would fit is "Tobacco Products",
 * which they are not (law 4207) — nor for a product without a shelf.
 */
export function googleProductCategory(slugs: readonly string[] | undefined): string | undefined {
  if (!slugs || slugs.length === 0) return undefined;
  const [root] = slugs;
  if (root === "bitkisel-urunler") return undefined;
  if (root === "oyun-eglence") {
    if (slugs.some((s) => s.includes("iskambil"))) return GOOGLE_PRODUCT_CATEGORY.cardGames;
    return GOOGLE_PRODUCT_CATEGORY.boardGames;
  }
  return GOOGLE_PRODUCT_CATEGORY.smokingAccessories;
}

/** "Ana > Alt": the shelf's trail as one string (the description's wording); undefined without a shelf. */
export function schemaCategory(trail: readonly string[] | undefined, category?: { name: string } | null): string | undefined {
  const names = (trail && trail.length > 0 ? trail : category ? [category.name] : []).map((n) => n.replace(/\s+/g, " ").trim()).filter(Boolean);
  return names.length > 0 ? names.join(" > ") : undefined;
}

/** The words of the derived description, per language. */
const DESCRIBED: Record<Locale, { by: (brand: string) => string; in: (shelf: string) => string; colours: (list: string) => string; promise: string }> = {
  tr: {
    by: (brand) => `, ${brand} ürünü`,
    in: (shelf) => `; ${shelf} kategorisinde`,
    colours: (list) => `. Renk seçenekleri: ${list}`,
    promise: ". Orijinal ürün, Türkiye geneline hızlı kargo.",
  },
  en: {
    by: (brand) => ` by ${brand}`,
    in: (shelf) => `, in ${shelf}`,
    colours: (list) => `. Colours: ${list}`,
    promise: ". Genuine product, fast shipping across Turkey.",
  },
  ar: {
    by: (brand) => ` من ${brand}`,
    in: (shelf) => `، ضمن ${shelf}`,
    colours: (list) => `. الألوان المتوفرة: ${list}`,
    promise: ". منتج أصلي، وشحن سريع إلى جميع أنحاء تركيا.",
  },
};

/** The fewest characters of the product's own text that stand as its description. */
const OWN_TEXT_MIN = 50;

/**
 * The product's text as plain words; when it is missing or too short to say
 * anything, a sentence of what is known: its name, maker, shelf and colours.
 */
export function schemaDescription(
  product: { name: string; description?: string | null; color_names?: string[] | null },
  { brand, shelf, locale = DEFAULT_LOCALE }: { brand: string | null; shelf?: string; locale?: Locale },
): string {
  const own = htmlToText(product.description).replace(/\s+/g, " ").trim();
  if (own.length >= OWN_TEXT_MIN) return own;
  const words = DESCRIBED[locale];
  const name = product.name.replace(/\s+/g, " ").trim();
  const colours = (product.color_names ?? []).map((c) => colorLabel(c, locale)).filter(Boolean);
  const said =
    name +
    (brand && !name.toLocaleLowerCase("tr").includes(brand.toLocaleLowerCase("tr")) ? words.by(brand) : "") +
    (shelf ? words.in(shelf) : "") +
    (colours.length > 1 ? words.colours(colours.join(", ")) : "") +
    words.promise;
  return own && !said.toLocaleLowerCase("tr").includes(own.toLocaleLowerCase("tr")) ? `${own.replace(/[.\s]+$/, "")}. ${said}` : said;
}

/** How long a variant's own description may be: its name and a summary of the model's text. */
const VARIANT_DESCRIPTION_MAX = 320;

/** The words a variant's description adds after its name, per language. */
const VARIANT_WORDS: Record<Locale, { colour: (c: string) => string }> = {
  tr: { colour: (c) => `${c} renk` },
  en: { colour: (c) => `in ${c}` },
  ar: { colour: (c) => `باللون ${c}` },
};

/**
 * A colour of a ProductGroup as its own description (Search Console reads
 * every `hasVariant` Product as a merchant listing of its own and rejected the
 * ones without one, 2026-12-21: "description alanı eksik"): the variant's
 * name and colour, then the model's text in whole sentences — never empty,
 * and never the same for two colours.
 */
export function variantDescription(variantName: string, colour: string | null, modelText: string, locale: Locale = DEFAULT_LOCALE): string {
  const name = variantName.replace(/\s+/g, " ").trim();
  const lead = colour && !name.toLocaleLowerCase("tr").includes(colour.toLocaleLowerCase("tr")) ? `${name}, ${VARIANT_WORDS[locale].colour(colour)}.` : `${name}.`;
  const text = modelText.replace(/\s+/g, " ").trim();
  const room = VARIANT_DESCRIPTION_MAX - lead.length - 1;
  const summary = text && room >= 40 ? wholeSentences(text, room) || fit(text, room) : "";
  return summary ? `${lead} ${summary}` : lead;
}

/** What the product page's markup needs to know about the shop's terms. */
export interface ProductTerms {
  /** The retail free-shipping limit in TRY; null when it is not known. */
  freeShippingFrom: number | null;
  /** Approved customer reviews (lib/reviewJsonLd): stars only from at least one. */
  reviews?: RatingInput | null;
  /** The shelf's trail by slug, root first: what `category` (Google's taxonomy) is chosen by. */
  categorySlugs?: string[];
  /** For tests: the day the offer is stated on. */
  now?: Date;
}

/**
 * A product detail page. The offer is the public price an anonymous visitor
 * (and crawler) sees: a live flash sale's price until it ends, else RETAIL —
 * never a Bayi / Toptan / Kafe price, which only a signed-in firm sees. The
 * stock is the shop's one stock, the same for everyone, so a colour's
 * availability is the page's.
 *
 * One colour (or none): a `Product` with its `Offer`. Several: a
 * `ProductGroup` varying by colour, each colour a `Product` with its own SKU,
 * colour and offer — Google's form for variants, which lets a result show the
 * colours and a sold-out colour be told apart. Every variant is on this one
 * page (the picker chooses between them), so they share its address. Google
 * penalises markup that disagrees with the page, and the page says exactly this.
 */
export function productJsonLd(
  product: CatalogProduct,
  category: Category | undefined,
  locale: Locale = DEFAULT_LOCALE,
  terms: ProductTerms = { freeShippingFrom: null },
) {
  const now = terms.now ?? new Date();
  const lead = displayVariant(product);
  const sale = lead?.flash_sale;
  // Every colour carries the sheet's one price matrix, so the lead colour's
  // price is the product's; `priceValidUntil` likewise comes from its sale.
  const price = sale?.price ?? lead?.list_price;
  const url = absolute(productPath(product), locale);
  const images = productImages(product);
  const availability = (inStock: boolean) =>
    inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock";
  const shipping = price
    ? shippingJsonLd(Number(price.price_incl_tax), terms.freeShippingFrom, freeShippingFrom(product, !!sale) === 1)
    : undefined;
  const returns = returnPolicyJsonLd(locale);
  // A sale (flash or "Fırsat") below the list price: the list price as the
  // struck-through one, so Google can show the reduction (merchant listings).
  const was = sale && lead?.list_price && Number(lead.list_price.price_incl_tax) > Number(sale.price.price_incl_tax)
    ? lead.list_price
    : null;
  // Until the sale ends where it has an end; otherwise 90 days on (the page is
  // re-rendered daily, so the date always lies ahead of the crawl).
  const validUntil = sale?.ends_at ? sale.ends_at.slice(0, 10) : priceValidUntil(now);
  const validFrom = priceValidFrom(now);
  const skus = uniqueSkus(product.variants.map((v) => v.sku));
  const brand = schemaBrand(product);
  const shelf = googleProductCategory(terms.categorySlugs ?? (category ? [category.slug] : undefined));

  const offer = (inStock: boolean, sku: string | undefined) => ({
    "@type": "Offer",
    price: price!.price_incl_tax,
    priceCurrency: price!.currency,
    url,
    ...(sku ? { sku } : {}),
    availability: availability(inStock),
    itemCondition: "https://schema.org/NewCondition",
    seller: { "@id": `${SITE_URL}/#organization` },
    validFrom,
    priceValidUntil: validUntil,
    ...(was
      ? {
          priceSpecification: {
            "@type": "UnitPriceSpecification",
            priceType: "https://schema.org/StrikethroughPrice",
            price: was.price_incl_tax,
            priceCurrency: was.currency,
            validFrom,
          },
        }
      : {}),
    ...(shipping ? { shippingDetails: shipping } : {}),
    hasMerchantReturnPolicy: returns,
  });

  const description = schemaDescription(product, { brand, shelf: category?.name, locale });
  const common = {
    "@context": "https://schema.org",
    name: product.name,
    url,
    ...(images.length > 0 ? { image: images } : {}),
    description,
    ...(brand ? { brand: { "@type": "Brand", name: brand } } : {}),
    ...(shelf ? { category: shelf } : {}),
    ...ratingJsonLd(terms.reviews),
  };

  if (product.variants.length > 1) {
    return {
      ...common,
      "@type": "ProductGroup",
      productGroupID: schemaGroupId(product.base_code, product.id),
      variesBy: ["https://schema.org/color"],
      hasVariant: product.variants.map((variant, i) => {
        const colour = variant.color_name ? colorLabel(variant.color_name, locale) : null;
        const name = colour ? `${product.name} - ${colour}` : product.name;
        return {
          "@type": "Product",
          name,
          description: variantDescription(name, colour, description, locale),
          sku: skus[i],
          mpn: skus[i],
          url,
          ...(images.length > 0 ? { image: images } : {}),
          ...(colour ? { color: colour } : {}),
          ...(price ? { offers: offer(variant.in_stock !== false, skus[i]) } : {}),
        };
      }),
    };
  }

  // One colour (or none): a lone Product and offer, as before.
  const sku = skus[0] ?? schemaSku(lead?.sku);
  return {
    ...common,
    "@type": "Product",
    mpn: schemaSku(product.base_code) ?? sku,
    ...(sku ? { sku } : {}),
    ...(product.color_names && product.color_names.length > 0 ? { color: product.color_names.map((c) => colorLabel(c, locale)) } : {}),
    ...(price ? { offers: offer(!soldOut(product), sku) } : {}),
  };
}
