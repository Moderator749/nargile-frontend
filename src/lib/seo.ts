import type { Metadata } from "next";

import { DEFAULT_LOCALE, LOCALES, OG_LOCALE, localePath, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { htmlToText } from "@/lib/richText";
import { collectionPageJsonLd } from "@/lib/collectionJsonLd";
import { DEFAULT_OG_IMAGE, INDEXING_ALLOWED, SITE_NAME, SITE_URL } from "@/lib/site";
import { returnPolicyJsonLd } from "@/lib/productJsonLd";
import { fitPageTitle } from "@/lib/titleFit";
import { publishedStores, storeHref } from "@/lib/stores";
import type { Brand, CatalogProduct, Category, HomeFooter } from "@/types";

export { priceValidUntil, productImages, productJsonLd, returnPolicyJsonLd, type ProductTerms } from "@/lib/productJsonLd";

export interface Breadcrumb {
  name: string;
  href: string;
}

/** A site path as a full URL, in a language: ("/catalog", "en") → "https://…/en/catalog". */
const absolute = (href: string, locale: Locale = DEFAULT_LOCALE) => `${SITE_URL}${localePath(locale, href)}`;

/** schema.org's `inLanguage` for each language (BCP 47). */
const IN_LANGUAGE: Record<Locale, string> = { tr: "tr-TR", en: "en", ar: "ar" };

/**
 * The product detail page, by slug, at the root: /<slug>, as the old store
 * addressed its products. A caller that only has the id (an old cart line)
 * still gets a working link: /product/<id> answers with a permanent redirect
 * to the slug (see src/proxy.ts).
 */
export const productHref = (product: { id: string; slug?: string | null }) =>
  product.slug ? `/${product.slug}` : `/product/${product.id}`;

/**
 * A category's page, at the root too: /<slug>. Products and categories share
 * the one namespace, which the backend keeps free of clashes between them
 * (app/services/root_slugs.py); /catalog/<slug>, where categories were until
 * 2026-10-29, answers with a 301 here (src/proxy.ts).
 */
export const categoryHref = (slug: string) => `/${slug}`;

/**
 * A product photo's alt text: "<Ürün> - <Kategori> | Nargile Malzemesi". The
 * name says what is in the picture; the category and the shop are what an
 * image search ranks it under.
 */
export function productImageAlt(product: { name: string }, category?: { name: string } | null): string {
  // What the photo shows, not the shop's name on every image (2026-12-10).
  return `${product.name}${category?.name ? ` - ${category.name}` : ""}`;
}

/**
 * A brand's page, at the root too: /<slug>, beside categories and products
 * (the three share the one namespace, app/services/root_slugs.py in the
 * backend). Every product the brand makes, its sets first. /marka/<slug>,
 * where brand pages were until 2026-10-29, leads here.
 */
export const brandHref = (slug: string) => `/${slug}`;

// ── Page metadata ─────────────────────────────────────────────────────────────

export interface PageSeo {
  /** The page's own title; the layout's "%s | <shop>" template is applied unless `absoluteTitle`. */
  title: string;
  absoluteTitle?: boolean;
  description: string;
  /** Path of the canonical URL ("/luleler"): no query string, ever. */
  href: string;
  /** Photos to preview the link with, best first; the shop's own card when none. */
  images?: (string | null | undefined)[];
  imageAlt?: string;
  type?: "website" | "article";
  /** Extra <meta> tags (e.g. product:price:amount). */
  other?: Record<string, string>;
  noindex?: boolean;
  /** The language this copy of the page is in; Turkish when not given. */
  locale?: Locale;
  /**
   * The languages the page has real content in, Turkish always among them:
   * the hreflang set. "all" for a page whose words are the shop's own
   * (the homepage, the catalog); a product or category passes its
   * `locales` from the API. Not given: Turkish only.
   */
  locales?: "all" | readonly string[];
  /**
   * The page another one defers to (a twin category's primary,
   * lib/categoryTree TWIN_CANONICAL): the canonical names its copy in this
   * page's language, and the hreflang set is its set, so the two tags agree.
   * Ignored where the other page has no copy in this language.
   */
  canonical?: { href: string; locales?: "all" | readonly string[] };
}

/** The languages a page is really in, Turkish first. */
function pageLanguages(locales: PageSeo["locales"]): Locale[] {
  if (locales === "all") return [...LOCALES];
  return LOCALES.filter((l) => l === DEFAULT_LOCALE || locales?.includes(l));
}

/**
 * The full set of tags for an indexable page, in one place.
 *
 * Languages: each copy of a page is its own canonical (/catalog/x,
 * /en/catalog/x, /ar/catalog/x), and every copy lists the others as hreflang
 * alternates, Turkish as x-default — but only the languages the page has
 * real content in. An English or Arabic copy of a page that has no
 * translation (a product not yet translated, the Turkish-only info pages)
 * would be the Turkish text under another address: it is left out of the
 * set and kept out of the index (noindex, follow), so it never competes
 * with the Turkish page or reads as thin duplicate content.
 *
 * Metadata from the layout and the page is merged shallowly: a page that sets
 * `openGraph` at all replaces the layout's whole object, `siteName` and
 * `locale` included. So every page builds the complete object here rather
 * than adding to the layout's — and the Twitter card mirrors it, so a link
 * pasted into WhatsApp, Instagram or X shows the same title, text and photo.
 */
/** About as much of a title as a search result shows. */
const TITLE_MAX = 60;

export function pageMetadata(page: PageSeo): Metadata {
  const locale = page.locale ?? DEFAULT_LOCALE;
  const languages = pageLanguages(page.locales);
  const translated = languages.includes(locale);
  // The page this one defers to, where it has this language's copy: its
  // address is the canonical and its languages the hreflang set.
  const other = page.canonical && pageLanguages(page.canonical.locales).includes(locale) ? page.canonical : null;
  const target = other ? { href: other.href, languages: pageLanguages(other.locales) } : { href: page.href, languages };
  const href = localePath(locale, target.href);
  // The shop's name after the page's, unless that pushes the title past what
  // a search result shows (about 60 characters): then the page's own words
  // alone, which are what the search was for — shortened when even they run
  // past it, and a short written title still with the shop's name
  // (lib/titleFit).
  const fit = fitPageTitle(page.title, SITE_NAME, { written: page.absoluteTitle, max: TITLE_MAX });
  const bare = fit.absolute;
  const fullTitle = bare ? fit.title : `${fit.title} | ${SITE_NAME}`;
  const photos = (page.images ?? []).filter((src): src is string => !!src).slice(0, 4);
  // The shop's own card is drawn per language (app/[locale]/opengraph-image).
  const card = { ...DEFAULT_OG_IMAGE, url: localePath(locale, DEFAULT_OG_IMAGE.url) };
  const images = photos.length > 0 ? photos.map((url) => ({ url, alt: page.imageAlt ?? page.title })) : [card];
  return {
    title: bare ? { absolute: fit.title } : fit.title,
    description: page.description,
    alternates: {
      canonical: href,
      ...(translated && target.languages.length > 1
        ? {
            languages: {
              ...Object.fromEntries(target.languages.map((l) => [l, localePath(l, target.href)])),
              "x-default": target.href,
            },
          }
        : {}),
    },
    openGraph: {
      type: page.type ?? "website",
      locale: OG_LOCALE[locale],
      ...(translated && languages.length > 1
        ? { alternateLocale: languages.filter((l) => l !== locale).map((l) => OG_LOCALE[l]) }
        : {}),
      siteName: SITE_NAME,
      title: fullTitle,
      description: page.description,
      url: href,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: page.description,
      images: images.map((image) => image.url),
    },
    ...(page.other ? { other: page.other } : {}),
    ...(!INDEXING_ALLOWED
      ? { robots: { index: false, follow: false } }
      : page.noindex || !translated
        ? { robots: { index: false, follow: true } }
        : {}),
  };
}

/**
 * Text typed in capitals — much of the imported catalogue — in Turkish
 * sentence case, so a search result does not shout. Mixed-case text is left
 * as written; words with digits (model codes: LA92, NA45) stay upper case.
 */
function sentenceCase(text: string): string {
  const letters = text.replace(/[^\p{L}]/gu, "");
  const upper = letters.replace(/[^\p{Lu}]/gu, "").length;
  if (letters.length < 12 || upper / letters.length < 0.7) return text;
  const lowered = text
    .split(" ")
    .map((word) => {
      // Codes and abbreviations keep their capitals: LA92, XL, HMD.
      if (/\d/.test(word) || !/[AEIİOÖUÜ]/.test(word)) return word;
      // Turkish letters make it a Turkish word (I → ı); otherwise it may be a
      // brand or a borrowed word (IGNIS, PHUNNEL), where I is i.
      return /[ÇŞĞÜÖİ]/.test(word) ? word.toLocaleLowerCase("tr") : word.toLowerCase();
    })
    .join(" ");
  return lowered.replace(/(^|[.!?]\s+)(\p{Ll})/gu, (_, lead: string, letter: string) => lead + letter.toLocaleUpperCase("tr"));
}

/**
 * Text fit for a meta description: markup and whitespace gone, cut at a word
 * boundary near `max` (Google shows about 155 characters).
 */
export function metaDescription(text: string | null | undefined, max = 158): string {
  // Rich text (the editor's HTML) as its words, entities decoded.
  const clean = sentenceCase(
    htmlToText(text)
      .replace(/[#*_`>]+/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  );
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.;:–-]+$/, "")}…`;
}

/**
 * An introduction's opening paragraph, where it says enough on its own: the
 * category copy is written so that its first paragraph is the search result's
 * snippet, which would otherwise end on the first words of the second.
 */
export function leadParagraph(html: string): string {
  const first = /<p\b[^>]*>([\s\S]*?)<\/p>/i.exec(html)?.[1];
  return first && htmlToText(first).trim().length >= 80 ? first : html;
}

/** The brands most of these products carry, most frequent first. */
export function leadingBrands(products: CatalogProduct[] | null | undefined, limit = 3): string[] {
  const counts = new Map<string, number>();
  for (const p of products ?? []) if (p.brand) counts.set(p.brand, (counts.get(p.brand) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([name]) => name);
}

/** A category's description when it has no copy of its own: its name, its brands, the shop's offer. */
export function categoryDescription(
  category: Category,
  products: CatalogProduct[] | null | undefined,
  locale: Locale = DEFAULT_LOCALE,
): string {
  const { meta } = getDictionary(locale);
  return metaDescription(`${meta.categoryLead(category.name, leadingBrands(products))} ${meta.genuine} ${meta.shopPromise}`);
}

export function brandDescription(brand: Brand, products: CatalogProduct[] | null | undefined, locale: Locale = DEFAULT_LOCALE): string {
  const { meta } = getDictionary(locale);
  const sample = (products ?? []).slice(0, 2).map((p) => p.name);
  const lead = meta.brandLead(brand.name, sample, products?.length ?? 0);
  return metaDescription(`${lead} ${meta.brandGenuine(brand.name)} ${meta.shopPromise}`);
}

// ── Site-wide structured data ─────────────────────────────────────────────────

/** The shop as an OnlineStore, with what the footer says about reaching it. */
export function organizationJsonLd(footer: HomeFooter | undefined, locale: Locale = DEFAULT_LOCALE) {
  const phone = footer?.phone?.trim();
  const email = footer?.email?.trim();
  const sameAs = (footer?.social ?? []).map((s) => s.href).filter((href) => /^https?:\/\//.test(href));
  return {
    "@context": "https://schema.org",
    // An online shop that also sells wholesale, to cafés and dealers.
    "@type": ["OnlineStore", "WholesaleStore"],
    "@id": `${SITE_URL}/#organization`,
    name: SITE_NAME,
    url: absolute("/", locale),
    logo: `${SITE_URL}/logo.png`,
    image: `${SITE_URL}/opengraph-image`,
    ...(phone ? { telephone: phone } : {}),
    ...(email ? { email } : {}),
    ...(phone || email
      ? {
          contactPoint: {
            "@type": "ContactPoint",
            contactType: "customer service",
            areaServed: "TR",
            availableLanguage: ["Turkish", "English", "Arabic"],
            ...(phone ? { telephone: phone } : {}),
            ...(email ? { email } : {}),
          },
        }
      : {}),
    ...((footer?.branches ?? []).length > 0
      ? {
          address: footer!.branches.map((b) => ({
            "@type": "PostalAddress",
            name: b.name,
            streetAddress: b.address,
            addressCountry: "TR",
          })),
        }
      : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
    // Its stores, each described on its own page (lib/stores storeJsonLd).
    ...(publishedStores().length > 0
      ? { department: publishedStores().map((s) => ({ "@id": `${SITE_URL}${storeHref(s)}#store` })) }
      : {}),
    hasMerchantReturnPolicy: returnPolicyJsonLd(locale),
  };
}

/**
 * The site, and its search box: Google may show it under the result as a
 * sitelinks search box. Each language's homepage describes its own copy of
 * the site, searched in its own language.
 */
export function websiteJsonLd(locale: Locale = DEFAULT_LOCALE) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${absolute("/", locale)}#website`,
    name: SITE_NAME,
    url: absolute("/", locale),
    inLanguage: IN_LANGUAGE[locale],
    publisher: { "@id": `${SITE_URL}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${absolute("/catalog", locale)}?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
}

/** Breadcrumbs by their site paths (unprefixed), put in the page's language. */
export function breadcrumbJsonLd(crumbs: Breadcrumb[], locale: Locale = DEFAULT_LOCALE) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: absolute(c.href, locale),
    })),
  };
}

/**
 * The products a listing page shows (a category, the deals, the homepage), as
 * Google's "summary page": each item only the address of the product's own
 * page, in the order shown. The full Product — price, stock, returns,
 * shipping — is stated once, on that page (productJsonLd). A Product per card
 * here would be read as a merchant listing of its own, short of what the
 * product page says, and reported as an error on every listing it is in.
 */
export function productListJsonLd(products: CatalogProduct[], pageHref: string, locale: Locale = DEFAULT_LOCALE) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    url: absolute(pageHref, locale),
    numberOfItems: products.length,
    itemListElement: products.map((product, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: absolute(productHref(product), locale),
    })),
  };
}

/**
 * A listing page (category, brand, deals, catalogue) as one graph:
 * CollectionPage + BreadcrumbList + ItemList (lib/collectionJsonLd), the
 * page's canonical address (no query string) as its URL.
 */
export function listingJsonLd(
  {
    name,
    description,
    breadcrumbs,
    products,
  }: { name: string; description?: string | null; breadcrumbs: Breadcrumb[]; products: CatalogProduct[] | null },
  locale: Locale = DEFAULT_LOCALE,
) {
  const pageHref = breadcrumbs[breadcrumbs.length - 1].href;
  return collectionPageJsonLd({
    url: absolute(pageHref, locale),
    name,
    description,
    inLanguage: IN_LANGUAGE[locale],
    websiteId: `${absolute("/", locale)}#website`,
    crumbs: breadcrumbs.map((c) => ({ name: c.name, url: absolute(c.href, locale) })),
    items: (products ?? []).map((p) => absolute(productHref(p), locale)),
  });
}
