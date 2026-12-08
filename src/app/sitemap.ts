import type { MetadataRoute } from "next";

import { BILGI_HREF } from "@/lib/bilgi";
import { ARTICLES, BLOG_HREF, articleHref } from "@/lib/blog";
import { FAQ_HREF } from "@/lib/faq";
import { WHOLESALE_HREF } from "@/lib/i18n/messages/wholesale";
import { GUIDES_HREF, guideHref } from "@/lib/guides";
import { DEALS_HREF } from "@/lib/flashSale";
import { INFO_LINKS } from "@/lib/footer";
import { DEFAULT_LOCALE, LOCALES, localePath, type Locale } from "@/lib/i18n/config";
import { sitemapCategories } from "@/lib/categoryTree";
import { brandHref, productHref, categoryHref } from "@/lib/seo";
import { getBrandProducts, getBrands, getCategories, getPublicProducts, getGuides } from "@/lib/server/catalog";
import { MEDIA_PATH, SITE_URL, canonicalMedia } from "@/lib/site";
import { STORES_HREF, publishedStores, storeHref } from "@/lib/stores";
import type { CatalogProduct } from "@/types";

export const revalidate = 3600;

/** Every public product, page by page (the API caps a page at 100). */
async function allProducts(): Promise<CatalogProduct[]> {
  const products: CatalogProduct[] = [];
  for (let skip = 0; skip < 10000; skip += 100) {
    const page = await getPublicProducts(undefined, 100, skip);
    if (!page) break;
    products.push(...page);
    if (page.length < 100) break;
  }
  return products;
}

type Entry = MetadataRoute.Sitemap[number];

/** A product's photos as absolute addresses, cover first; at most the 10 a page shows. */
function productPhotos(product: CatalogProduct): string[] {
  const photos = product.image_urls?.length ? product.image_urls : product.image_url ? [product.image_url] : [];
  return photos
    .slice(0, 10)
    .map((src) => (src.startsWith("/") && !src.startsWith(MEDIA_PATH) ? `${SITE_URL}${src}` : canonicalMedia(src)))
    .filter((src) => /^https?:\/\//.test(src));
}

/**
 * One page in every language it is really in: an entry per language, each
 * listing all of them (x-default the Turkish) — the sitemap form of the
 * pages' own hreflang tags (lib/seo pageMetadata), which it agrees with.
 * `languages` "all" for the shop's own pages; else an item's `locales`.
 */
function inLanguages(href: string, languages: "all" | readonly string[] | undefined, entry: Omit<Entry, "url">): Entry[] {
  const set: Locale[] = LOCALES.filter((l) => l === DEFAULT_LOCALE || languages === "all" || languages?.includes(l));
  const alternates =
    set.length > 1
      ? {
          languages: {
            ...Object.fromEntries(set.map((l) => [l, `${SITE_URL}${localePath(l, href)}`])),
            "x-default": `${SITE_URL}${href}`,
          },
        }
      : undefined;
  return set.map((l) => ({ url: `${SITE_URL}${localePath(l, href)}`, ...entry, ...(alternates ? { alternates } : {}) }));
}

const latest = (dates: (string | null | undefined)[]): Date | undefined => {
  const times = dates.map((d) => (d ? Date.parse(d) : NaN)).filter((t) => !Number.isNaN(t));
  return times.length > 0 ? new Date(Math.max(...times)) : undefined;
};

/**
 * The storefront's indexable pages, and nothing else: the homepage, the
 * catalog, the deals page, every category and every published product (with its
 * photos), the brands that have a page of their own, and the information pages.
 *
 * `lastModified` is only given where it is known — a product's last edit, a
 * category's or brand's newest product — because a date that is always "now"
 * teaches search engines to ignore the field.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, brands, products, guides] = await Promise.all([getCategories(), getBrands(), allProducts(), getGuides()]);
  const newest = latest(products.map((p) => p.updated_at));

  // Each category as its page sees it (subcategories and second categories
  // included), counted and dated by the API: a thin one (fewer than three
  // products, lib/categoryTree THIN_LISTING) says noindex, so it is not listed either.
  const categoryPages = sitemapCategories(categories ?? []);
  // A brand page is listed when it has something on sale, and once: a brand
  // whose category still has its slug is that category's page meanwhile.
  const brandPages = await Promise.all(
    (brands ?? [])
      // A brand whose category still has its slug is that page, listed with the categories.
      .filter((b) => b.is_active && !(categories ?? []).some((c) => c.slug === b.slug))
      .map(async (b) => ({ brand: b, products: (await getBrandProducts(b)).products ?? [] })),
  );

  return [
    ...inLanguages("/", "all", { lastModified: newest, changeFrequency: "daily", priority: 1 }),
    ...inLanguages("/catalog", "all", { lastModified: newest, changeFrequency: "daily", priority: 0.9 }),
    // Undated: its list changes as deals open and close, which no date here records.
    ...inLanguages(DEALS_HREF, "all", { changeFrequency: "daily", priority: 0.8 }),
    ...categoryPages.flatMap((category) =>
      inLanguages(categoryHref(category.slug), category.locales, {
        lastModified: latest([category.updated_at]),
        changeFrequency: "daily",
        priority: category.parent_id === null ? 0.8 : 0.7,
      }),
    ),
    ...brandPages
      .filter(({ products }) => products.length > 0)
      .flatMap(({ brand, products }) =>
        // In a language when its products are (as the page itself says).
        inLanguages(brandHref(brand.slug), LOCALES.filter((l) => products.some((p) => p.locales?.includes(l))), {
          lastModified: latest(products.map((p) => p.updated_at)),
          changeFrequency: "weekly",
          priority: 0.7,
        }),
      ),
    ...products.flatMap((p) =>
      inLanguages(productHref(p), p.locales, {
        lastModified: latest([p.updated_at]),
        changeFrequency: "weekly",
        priority: 0.6,
        // Its gallery, so the photos are found for image search as well
        // (<image:image>), the shop's own address in front of a bare path.
        ...(productPhotos(p).length > 0 ? { images: productPhotos(p) } : {}),
      }),
    ),
    // The stores the shop has confirmed (a draft is noindex), and their list.
    ...(publishedStores().length > 0 ? [STORES_HREF, ...publishedStores().map(storeHref)] : []).flatMap((href) =>
      inLanguages(href, "all", { changeFrequency: "monthly", priority: 0.6 }),
    ),
    // The buying guides (Turkish only), dated by their last edit.
    ...inLanguages(GUIDES_HREF, ["tr"], { changeFrequency: "weekly", priority: 0.6 }),
    ...(guides ?? []).flatMap((g) =>
      inLanguages(guideHref(g.slug), ["tr"], { lastModified: new Date(g.updated_at), changeFrequency: "monthly", priority: 0.6 }),
    ),
    // Toptan Satış, the trade-supply page and its application form.
    ...inLanguages(WHOLESALE_HREF, "all", { changeFrequency: "monthly", priority: 0.7 }),
    // The Bilgi Sayfaları, the FAQ and the blog, in every language (each has
    // its English and Arabic, lib/content).
    ...[BILGI_HREF, ...INFO_LINKS.map((l) => l.href), FAQ_HREF, BLOG_HREF, ...ARTICLES.map(articleHref)].flatMap((href) =>
      inLanguages(href, "all", { changeFrequency: "monthly", priority: 0.4 }),
    ),
  ];
}
