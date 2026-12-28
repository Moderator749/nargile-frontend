import { api } from "@/lib/api";
import { collectAllPages } from "@/lib/catalogParts";
import { CATALOG_PAGE_SIZE } from "@/lib/config";
import { soldOut } from "@/lib/variants";
import type { CartLineInfo, CatalogProduct, CatalogSummary, CatalogProductDetail, Category, SearchSuggestions, StockCheckLine } from "@/types";

export { CATALOG_PAGE_SIZE };

export interface CatalogQuery {
  skip?: number;
  limit?: number;
  /** Category slug; omit for all products. */
  category?: string | null;
  /** Free-text search over name, brand and product code. */
  q?: string;
  /** Brand slug: that brand's products (its page, /<brand-slug>). */
  brand?: string | null;
}

export async function fetchProducts(
  { skip = 0, limit = CATALOG_PAGE_SIZE, category, q, brand }: CatalogQuery = {},
  signal?: AbortSignal,
): Promise<CatalogProduct[]> {
  const { data } = await api.get<CatalogProduct[]>("/products", {
    params: { skip, limit, category: category || undefined, q: q || undefined, brand: brand || undefined },
    signal,
  });
  return data;
}

/** The most products `GET /products` serves at once (the server's limit). */
const LISTING_PAGE_MAX = 100;

/**
 * Every product of a listing (a category, a brand, a search), priced for the
 * caller and in the listing's own order: counted first, then its pages fetched
 * together. For a price catalogue, which takes the listing whole however much
 * of it the grid has loaded.
 */
export async function fetchAllProducts(
  { category, q, brand }: Pick<CatalogQuery, "category" | "q" | "brand">,
  signal?: AbortSignal,
): Promise<CatalogProduct[]> {
  // Without a count the pages are followed one by one, as far as they go.
  const total = await fetchCatalogSummary({ category, q, brand }, signal).then(
    (summary) => summary.total,
    () => null,
  );
  signal?.throwIfAborted();
  return collectAllPages((skip, limit) => fetchProducts({ category, q, brand, skip, limit }, signal), total, LISTING_PAGE_MAX);
}

/**
 * A listing as a whole, where the grid has it a page at a time: how many
 * products it has, and its cheapest and dearest as the cards price them for
 * the caller.
 */
export async function fetchCatalogSummary(
  { category, q, brand }: Pick<CatalogQuery, "category" | "q" | "brand">,
  signal?: AbortSignal,
): Promise<CatalogSummary> {
  const { data } = await api.get<CatalogSummary>("/products/summary", {
    params: { category: category || undefined, q: q || undefined, brand: brand || undefined },
    signal,
  });
  return data;
}

/**
 * These products, priced for the caller — a set the page already chose, in no
 * particular order (the caller keeps its own).
 */
export async function fetchProductsByIds(ids: string[], signal?: AbortSignal): Promise<CatalogProduct[]> {
  const params = new URLSearchParams({ limit: String(Math.min(ids.length, 100)) });
  for (const id of ids) params.append("ids", id);
  const { data } = await api.get<CatalogProduct[]>(`/products?${params}`, { signal });
  return data;
}

/**
 * What a search that found nothing offers instead, priced for the caller: the
 * shop's own picks that can be bought (`picks`, the homepage's "Sizin İçin
 * Seçtiklerimiz"), in its order, and the best sellers where those are short.
 */
export async function fetchSuggestedProducts(picks: string[], limit: number, signal?: AbortSignal): Promise<CatalogProduct[]> {
  const byId = new Map((picks.length > 0 ? await fetchProductsByIds(picks, signal) : []).map((p) => [p.id, p]));
  const chosen = picks.flatMap((id) => byId.get(id) ?? []).filter((p) => !soldOut(p));
  if (chosen.length >= limit) return chosen.slice(0, limit);
  const { data: sold } = await api.get<CatalogProduct[]>("/products/bestsellers", { params: { limit: limit * 2 }, signal });
  return [...chosen, ...sold.filter((p) => !byId.has(p.id))].slice(0, limit);
}

/**
 * A cart's colours as the cart page shows them before there is a quote: page,
 * code and whether the shop's stock has any, asked for live.
 */
export async function fetchCartLines(variantIds: string[], signal?: AbortSignal): Promise<CartLineInfo[]> {
  const params = new URLSearchParams();
  for (const id of variantIds.slice(0, 100)) params.append("ids", id);
  const { data } = await api.get<CartLineInfo[]>(`/products/cart-lines?${params}`, { signal });
  return data;
}

/**
 * The cart's "Sepetinizi Tamamlayın" offers (lib/cartAddons), priced for the
 * caller and in the page's language, none of a product these colours belong to.
 */
export async function fetchCartAddons(variantIds: string[], limit: number, signal?: AbortSignal): Promise<CatalogProduct[]> {
  const params = new URLSearchParams({ limit: String(limit) });
  for (const id of variantIds.slice(0, 100)) params.append("variants", id);
  const { data } = await api.get<CatalogProduct[]>(`/products/cart-addons?${params}`, { signal });
  return data;
}

/**
 * Quantities held to the caller's stock: each as asked, or the most there is.
 * The count itself is never sent, only the quantity a line is taken down to.
 */
export async function checkStock(items: { variant_id: string; quantity: number }[]): Promise<StockCheckLine[]> {
  const { data } = await api.post<StockCheckLine[]>("/products/stock-check", { items: items.slice(0, 100) });
  return data;
}

/** The header search's suggestions for what has been typed so far (two letters or more). */
export async function fetchSuggestions(q: string, signal?: AbortSignal): Promise<SearchSuggestions> {
  const { data } = await api.get<SearchSuggestions>("/products/suggest", { params: { q }, signal });
  return data;
}

export async function fetchCategories(signal?: AbortSignal): Promise<Category[]> {
  const { data } = await api.get<Category[]>("/categories", { signal });
  return data;
}

/** Products with a live flash sale, priced for the caller (segment-aware when logged in). */
export async function fetchFlashSaleProducts(signal?: AbortSignal): Promise<CatalogProduct[]> {
  // Matches the server-rendered list: every live deal, for the grid.
  const { data } = await api.get<CatalogProduct[]>("/products/flash-sales", { params: { limit: 50 }, signal });
  return data;
}

/** One product, priced for the caller (segment-aware when logged in). */
export async function fetchProduct(id: string, signal?: AbortSignal): Promise<CatalogProductDetail> {
  const { data } = await api.get<CatalogProductDetail>(`/products/${id}`, { signal });
  return data;
}
