// Server-only catalog reads for SEO rendering. Uses fetch (not axios) so results
// participate in Next.js caching. Always anonymous: public RETAIL prices only.

import { fillCompany } from "@/lib/company";
import { API_TIMEOUT_MS, API_URL, CATALOG_PAGE_SIZE } from "@/lib/config";
import { DEFAULT_LOCALE } from "@/lib/i18n/config";
import { getLocale } from "@/lib/i18n/server";
import { BUILT_IN_HOME_MEMORY } from "@/lib/homeSectionCopy";
import { translateTexts, type HomeTranslations } from "@/lib/homeTranslations";
import { DEFAULT_STORE_PARAMETERS } from "@/lib/storeParameters";
import type {
  Brand,
  CatalogProduct,
  CatalogProductDetail,
  Category,
  HomeContent,
  LegalDocument,
  StoreParameters,
  SultanPuanShowcase,
} from "@/types";

/**
 * Seconds a cached catalog response is served before revalidating: a day.
 *
 * Every admin edit drops the "catalog" tag (`refreshStorefront`), so edits show
 * on the next request whatever this says; the timer only catches what changes
 * without one (stock sold, bestsellers). It is also the floor for every page
 * that reads the catalog — a route regenerates on its shortest fetch window,
 * not its own `revalidate` — and each regeneration is an ISR write on Vercel,
 * where the free tier allows 200,000. At five minutes, crawlers walking the
 * product pages used them all up (October 2026).
 */
export const CATALOG_REVALIDATE = 86400;

/**
 * A product or category read in the page's language: the API answers with the
 * translated text (?lang=, backend app/services/localize.py) and caches it per
 * language. Turkish, and every other read, as it is.
 */
async function inLanguage(path: string): Promise<string> {
  if (!/^\/(?:products|categories)(?:[/?]|$)/.test(path)) return path;
  const locale = await getLocale();
  return locale === DEFAULT_LOCALE ? path : `${path}${path.includes("?") ? "&" : "?"}lang=${locale}`;
}

/**
 * A product in a list (a grid, a rail, a showcase) without its description:
 * no card shows it, and the list reaches client components, so each one's
 * HTML rode along in every listing page's payload (~130 KB on a 48-product
 * category page, 2026-12-08). A product's own page reads it whole (getProduct).
 */
function leanList<T>(path: string, data: T): T {
  if (!Array.isArray(data) || !/^\/products(?:[/?]|$)/.test(path)) return data;
  return data.map((p) => (p && typeof p === "object" && "description" in p ? { ...p, description: null } : p)) as T;
}

async function getJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_URL}${await inLanguage(path)}`, {
      next: { revalidate: CATALOG_REVALIDATE, tags: ["catalog"] },
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    return res.ok ? leanList(path, (await res.json()) as T) : null;
  } catch {
    // Backend unreachable, hanging, or not JSON (e.g. during a build): the
    // client fetches on mount instead.
    return null;
  }
}

/**
 * The API could not answer — unreachable, timed out, or a 5xx — which is not
 * the same as "there is no such thing". Thrown rather than read as a 404: on a
 * background regeneration the last good copy of the page stays in the cache
 * (a 404 would replace it for a day), and an uncached page answers with a 500
 * and app/(storefront)/error.tsx, which search engines treat as temporary.
 */
export class BackendUnavailableError extends Error {
  constructor(what: string, options?: ErrorOptions) {
    super(`Catalog API unavailable: ${what}`, options);
    this.name = "BackendUnavailableError";
  }
}

/**
 * A read a page decides a 404 on: the body, null only when the API says 404,
 * and BackendUnavailableError for anything else that is not an answer.
 */
async function getJsonOrNotFound<T>(path: string): Promise<T | null> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${await inLanguage(path)}`, {
      next: { revalidate: CATALOG_REVALIDATE, tags: ["catalog"] },
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
  } catch (cause) {
    throw new BackendUnavailableError(path, { cause });
  }
  if (res.status === 404) return null;
  if (!res.ok) throw new BackendUnavailableError(`${path} answered ${res.status}`);
  try {
    return (await res.json()) as T;
  } catch (cause) {
    // A 200 that is not JSON (a proxy's error page in the API's place) is no answer either.
    throw new BackendUnavailableError(`${path} answered with no JSON`, { cause });
  }
}

/**
 * A list a page decides a 404 on (the category or brand it names is not in
 * it). Lists never 404, so null from `getJson` means the API did not answer.
 */
export function required<T>(list: T | null, what: string): T {
  if (list === null) throw new BackendUnavailableError(what);
  return list;
}

/**
 * A brand's products for its page (/<brand-slug>), all of them (no brand has
 * a hundred), its sets first: by the brand they belong to (`brand_slug` in
 * every answer says the API knows the relation), else — an API from before
 * the relation — by the brand's search term, as brand pages always did.
 * `byRelation` tells the page which, so its client-side reads ask the same.
 */
export async function getBrandProducts(
  brand: { slug: string; search_term: string },
): Promise<{ products: CatalogProduct[] | null; byRelation: boolean }> {
  const params = new URLSearchParams({ brand: brand.slug, skip: "0", limit: "100" });
  const products = await getJson<CatalogProduct[]>(`/products?${params}`);
  if (products && products.every((p) => p.brand_slug === brand.slug)) return { products, byRelation: true };
  return { products: await getPublicProducts(undefined, 100, 0, brand.search_term), byRelation: false };
}

/**
 * The passage closing a brand's page (heading, HTML), kept out of the brand
 * list every page's menu reads. Null when it has none or the API is down.
 */
export function getBrandSeo(slug: string): Promise<{ seo_title: string | null; seo_text: string | null } | null> {
  return getJson(`/brands/${encodeURIComponent(slug)}/seo`);
}

/**
 * Every visible category, light: what menus, trails, chips and the sitemap
 * need (id, name, slug, parent, order, tile photo, languages, product count,
 * last edit). The list reaches every page's client components (the category
 * column, the catalog's filters), so the long fields — description, closing
 * passage, SEO overrides, banner — are left out: on 2026-12-08 they made each
 * page's HTML ~1 MB. A category page reads its own in full (getCategoryBySlug).
 */
export async function getCategories(): Promise<Category[] | null> {
  const list = await getJson<Category[]>("/categories");
  return list ? list.map(leanCategory) : null;
}

export function leanCategory(c: Category): Category {
  return {
    id: c.id,
    name: c.name,
    slug: c.slug,
    parent_id: c.parent_id,
    sort_order: c.sort_order,
    image_url: c.image_url,
    locales: c.locales,
    product_count: c.product_count,
    updated_at: c.updated_at,
  };
}

/**
 * The visible category a slug names now — its own, or one the admin has since
 * replaced (then the answer carries the new slug). Null when there is none;
 * throws BackendUnavailableError when the API cannot say.
 */
export function getCategoryBySlug(slug: string): Promise<Category | null> {
  if (slug.length > 180 || !/^[a-z0-9-]+$/i.test(slug)) return Promise.resolve(null);
  return getJsonOrNotFound<Category>(`/categories/by-slug/${encodeURIComponent(slug)}`);
}

/**
 * These products, in the order given (the admin's): those not on the
 * storefront — unpublished, deleted, never existed — are simply missing.
 */
export async function getProductsByIds(ids: readonly string[]): Promise<CatalogProduct[] | null> {
  if (ids.length === 0) return [];
  const params = new URLSearchParams({ limit: String(Math.min(ids.length, 100)) });
  for (const id of ids.slice(0, 100)) params.append("ids", id);
  const found = await getJson<CatalogProduct[]>(`/products?${params}`);
  if (!found) return null;
  const byId = new Map(found.map((p) => [p.id, p]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

export function getPublicProducts(
  category?: string,
  limit: number = CATALOG_PAGE_SIZE,
  skip = 0,
  q?: string,
): Promise<CatalogProduct[] | null> {
  const params = new URLSearchParams({ skip: String(skip), limit: String(limit) });
  if (category) params.set("category", category);
  if (q) params.set("q", q);
  return getJson<CatalogProduct[]>(`/products?${params}`);
}

/**
 * How many products a category lists for an anonymous visitor, for its
 * numbered pages (lib/catalogPager); null when the API cannot say.
 */
export async function getCategoryTotal(category: string): Promise<number | null> {
  const summary = await getJson<{ total: number }>(`/products/summary?category=${encodeURIComponent(category)}`);
  return typeof summary?.total === "number" ? summary.total : null;
}

/**
 * "Yeni Gelenler": the latest products added, newest first. A product saved in
 * the admin drops the catalog cache (`refreshStorefront`), so it shows at once.
 */
export function getNewestProducts(limit: number): Promise<CatalogProduct[] | null> {
  return getJson<CatalogProduct[]>(`/products?sort=newest&limit=${limit}`);
}

/**
 * "Çok Satanlar": the products sold most (approved and shipped orders), the
 * most first — only those that have sold, so it may be short. An approval does
 * not drop the cache: a sale moves the list within the cache window.
 */
export function getBestsellers(limit: number): Promise<CatalogProduct[] | null> {
  return getJson<CatalogProduct[]>(`/products/bestsellers?limit=${limit}`);
}

/**
 * The Sultan Puan row: the earning rule and the products priced inside its
 * band. Saving "Parametreler" drops the catalog cache, so a new band shows at once.
 */
export function getSultanPuanShowcase(): Promise<SultanPuanShowcase | null> {
  return getJson<SultanPuanShowcase>("/products/sultanpuan");
}

/**
 * A category's whole public list (subcategories included), page by page —
 * the product page picks its "Benzer Ürünler" from it. Cached like any
 * catalog read, so every product of a category shares the same requests.
 */
export async function getCategoryProducts(slug: string, max = 300): Promise<CatalogProduct[]> {
  const products: CatalogProduct[] = [];
  for (let skip = 0; skip < max; skip += 100) {
    const page = await getPublicProducts(slug, 100, skip);
    if (!page) break;
    products.push(...page);
    if (page.length < 100) break;
  }
  return products;
}

/** The server's ceiling for one page of deals. */
export const FLASH_SALE_LIMIT = 50;

/** Live flash sales, read per request (never cached): a sale must show the moment it starts. */
export async function getFlashSaleProducts(): Promise<CatalogProduct[] | null> {
  try {
    // The section is a grid now: ask for every live deal, not a rail's worth.
    // Cached for a minute (and dropped at once by any panel save, "catalog"):
    // the homepage is ISR on the same minute. A sale's end needs no fetch — the
    // cards turn to "missed" in the browser when their countdown runs out.
    const res = await fetch(`${API_URL}${await inLanguage(`/products/flash-sales?limit=${FLASH_SALE_LIMIT}`)}`, {
      next: { revalidate: 60, tags: ["catalog"] },
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    return res.ok ? leanList("/products/flash-sales", (await res.json()) as CatalogProduct[]) : null;
  } catch {
    return null;
  }
}

/**
 * The shop's legal texts as edited in "Yasal Metinler" (or as first written),
 * for /sozlesmeler, their "[…]" marks filled in with the official details.
 */
export async function getLegalDocuments(): Promise<LegalDocument[] | null> {
  const documents = await getJson<LegalDocument[]>("/settings/legal");
  return documents?.map((doc) => ({ ...doc, body: fillCompany(doc.body) })) ?? null;
}

/** Active brands (menu + marquee); cached with the catalog, refreshed by admin saves. */
export function getBrands(): Promise<Brand[] | null> {
  return getJson<Brand[]>("/brands");
}

/**
 * The homepage's translation memory (lib/homeTranslations): its texts in
 * English and Arabic. Cached with the catalog; saving it in the panel drops
 * the tag like every other homepage save.
 */
export function getHomeTranslations(): Promise<HomeTranslations | null> {
  return getJson<HomeTranslations>("/home/translations");
}

/** A homepage value (settings, slides) in the page's language: as it is in Turkish. */
export async function inPageLanguage<T>(value: T): Promise<T> {
  const locale = await getLocale();
  if (locale === DEFAULT_LOCALE) return value;
  const memory = await getHomeTranslations();
  const lang = locale as "en" | "ar";
  // The default sections' copy reads in its old translations unless the admin saved others.
  return translateTexts(value, { ...BUILT_IN_HOME_MEMORY[lang], ...memory?.[lang] });
}

/** Homepage CMS content (slides, the promo box), in the page's language; refreshed by admin saves. */
export async function getHomeContent(): Promise<HomeContent | null> {
  const content = await getJson<HomeContent>("/home/content");
  return content ? inPageLanguage(content) : null;
}

/**
 * One product's photo from a corner of the catalog, for a showcase tile's
 * artwork. Null when that corner is empty — a category the shop has not stocked
 * yet — and the tile then falls back to its icon.
 *
 * Cached like every other catalog read (a day, `catalog` tag), so the
 * twelve tiles cost twelve requests per window rather than per visitor.
 */
export async function getTileArtwork(tile: { slug?: string | null; search?: string | null }): Promise<string | null> {
  // Nothing to look in: no photo, rather than the catalog's first product.
  if (!tile.slug && !tile.search) return null;
  const params = new URLSearchParams({ limit: "1" });
  if (tile.slug) params.set("category", tile.slug);
  else if (tile.search) params.set("q", tile.search);
  const rows = await getJson<CatalogProduct[]>(`/products?${params}`);
  return rows?.[0]?.image_url ?? null;
}

/** A product's address segment: its slug (the old store's dotted spellings included) or its id. */
const PRODUCT_REF = /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[a-z0-9]+(?:[.-][a-z0-9]+)*)$/i;

/**
 * One product (anonymous RETAIL view) for its detail page, by slug or id; null
 * when the API says there is none, BackendUnavailableError when it cannot say.
 */
export function getProduct(ref: string): Promise<CatalogProductDetail | null> {
  // Nothing that could not be a slug or an id goes to the API.
  if (ref.length > 255 || !PRODUCT_REF.test(ref)) return Promise.resolve(null);
  return getJsonOrNotFound<CatalogProductDetail>(`/products/${encodeURIComponent(ref)}`);
}

/**
 * Where a product the shop no longer shows (unpublished, or deleted in the
 * panel) sends its visitors: its category, one a shopper can open. Null for a
 * product on sale, one with nowhere to go, and an address no product ever had
 * (GET /products/{ref}/shelf).
 */
export async function getProductShelf(ref: string): Promise<string | null> {
  if (ref.length > 255 || !PRODUCT_REF.test(ref)) return null;
  const shelf = await getJsonOrNotFound<{ category_slug: string }>(`/products/${encodeURIComponent(ref)}/shelf`);
  return shelf?.category_slug ?? null;
}

/**
 * "Parametreler" — free shipping, the coal rule, the discount ladders, Sultan
 * Puan — as checkout applies them, for pages that state the rules. Read fresh
 * every time (no-store), not from the catalog's day-long cache: a page quoting
 * the rules must never quote yesterday's, whether or not the change was made
 * through the panel. If the API cannot be reached, the server's own defaults.
 */
export async function getStoreParameters(): Promise<StoreParameters> {
  return getLiveStoreParameters();
}

/**
 * The retail free-shipping limit (TRY) for the product pages' structured data,
 * from the catalog's cache rather than live: a product page stays cached
 * (ISR), and the panel's save of the parameters refreshes the cache anyway
 * (`refreshStorefront`). Null when the API cannot say — then no free-shipping
 * claim is made at all.
 */
export async function getFreeShippingFrom(): Promise<number | null> {
  const params = await getJson<StoreParameters>("/settings/parameters");
  const limit = Number(params?.free_shipping_threshold);
  return params && Number.isFinite(limit) && limit >= 0 ? limit : null;
}

/**
 * "Parametreler" for a cached page (/bilgi/ayricaliklar-ve-avantajlar): read
 * at most five minutes old and dropped by any panel save (tag "catalog"); the
 * server's own defaults when the API cannot say.
 */
export async function getStoreParametersCached(): Promise<StoreParameters> {
  try {
    const res = await fetch(`${API_URL}/settings/parameters`, {
      next: { revalidate: 300, tags: ["catalog"] },
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    return res.ok ? ((await res.json()) as StoreParameters) : DEFAULT_STORE_PARAMETERS;
  } catch {
    return DEFAULT_STORE_PARAMETERS;
  }
}

async function getLiveStoreParameters(): Promise<StoreParameters> {
  try {
    const res = await fetch(`${API_URL}/settings/parameters`, {
      cache: "no-store",
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    return res.ok ? ((await res.json()) as StoreParameters) : DEFAULT_STORE_PARAMETERS;
  } catch {
    return DEFAULT_STORE_PARAMETERS;
  }
}

// ── Reviews and guides ──────────────────────────────────────────────────────

export interface PublicReview {
  id: number;
  author_name: string;
  rating: number;
  comment: string;
  is_verified_purchase: boolean;
  admin_reply: string | null;
  created_at: string;
}

export interface ReviewSummary {
  product_id: string;
  average: string | null;
  count: number;
  reviews: PublicReview[];
}

/** A product's approved reviews and their summary (cached as the catalog; a panel decision drops it). */
export function getProductReviews(productId: string): Promise<ReviewSummary | null> {
  return getJson<ReviewSummary>(`/reviews/product/${encodeURIComponent(productId)}`);
}

export interface GuideListItem {
  slug: string;
  title: string;
  excerpt: string | null;
  target_category_slug: string | null;
  published_at: string | null;
  updated_at: string;
}

export interface Guide extends GuideListItem {
  meta_title: string | null;
  meta_description: string | null;
  body_html: string;
  faq: { q: string; a: string }[];
  featured_product_ids: string[];
}

/** The published buying guides (/rehber), newest first. */
export function getGuides(): Promise<GuideListItem[] | null> {
  return getJson<GuideListItem[]>("/guides");
}

/** A published guide; null when there is none by that address. */
export function getGuide(slug: string): Promise<Guide | null> {
  if (!/^[a-z0-9-]{3,160}$/.test(slug)) return Promise.resolve(null);
  return getJsonOrNotFound<Guide>(`/guides/${slug}`);
}
