import type { Brand } from "@/types";

/** A brand on the ticker: its logo where "Markalar" has one, else its name; a link to its page where it has one (`href` overriding it). */
export type TickerBrand = Pick<Brand, "name"> & Partial<Pick<Brand, "slug" | "logo_url">> & { href?: string };

/**
 * Brands whose own page is empty while their products sit in a category of
 * their own: the ticker links there instead. BuCoco's coal is filed under the
 * brand Oduman (on purpose), so /bucoco lists nothing and /bucoco-nargile-komuru
 * lists it all.
 */
export const BRAND_TICKER_LINKS: Readonly<Record<string, string>> = {
  bucoco: "/bucoco-nargile-komuru",
};

/**
 * What the ticker shows: the active brands of "Markalar", in its order, less
 * those with nothing to buy (`product_count` 0: their page would be empty)
 * unless BRAND_TICKER_LINKS sends them elsewhere; a brand comes back by itself
 * once a product of it is published. An API that does not count keeps them
 * all. The homepage's own list of names stands in only when that list cannot be read.
 */
export function tickerBrands(brands: Brand[] | null | undefined, fallback: string[]): TickerBrand[] {
  if (!brands) return fallback.map((name) => ({ name }));
  return brands
    .filter((b) => b.is_active)
    .filter((b) => b.product_count == null || b.product_count > 0 || b.slug in BRAND_TICKER_LINKS)
    .map((b) => (b.slug in BRAND_TICKER_LINKS ? { ...b, href: BRAND_TICKER_LINKS[b.slug] } : b));
}
