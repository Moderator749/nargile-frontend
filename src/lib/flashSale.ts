// "Fırsat Ürünleri" state for a product/variant at a given moment.

import { countdownParts } from "./banner.ts";
import type { CatalogPrice, CatalogProduct, CatalogVariant } from "@/types";

/** The page listing every live deal; the homepage funnel's "Fırsatları Gör" leads there. */
export const DEALS_HREF = "/firsat-urunleri";

export type SaleState =
  /** Claimable. `endsAt` is null for an offer with no deadline: no countdown. */
  | { kind: "live"; price: CatalogPrice; endsAt: number | null }
  /**
   * "Fırsat Kaçtı": the product is still on the Fırsat list, but the deal is
   * over — its deadline passed (possibly while this page was open) or its deal
   * stock ran out. Checkout charges the regular price.
   */
  | { kind: "missed" }
  | { kind: "none" };

/**
 * `now` is null before hydration: a live sale is then shown as live (server
 * truth), so the server and the first client render agree.
 */
export function saleState(
  product: Pick<CatalogProduct, "is_opportunity">,
  variant: CatalogVariant | undefined,
  now: number | null,
): SaleState {
  const sale = variant?.flash_sale;
  // No claimable price, but still an opportunity product: the deal was missed.
  if (!sale) return product.is_opportunity ? { kind: "missed" } : { kind: "none" };
  if (!sale.ends_at) return { kind: "live", price: sale.price, endsAt: null };
  const endsAt = Date.parse(sale.ends_at);
  if (Number.isNaN(endsAt)) return { kind: "live", price: sale.price, endsAt: null };
  if (now !== null && now >= endsAt) return { kind: "missed" };
  return { kind: "live", price: sale.price, endsAt };
}

/**
 * "Stoklarla sınırlıdır": how long an offer without a deadline lasts, where one
 * with a deadline shows its clock. Said while there is any stock left to sell.
 */
export const whileStocksLast = (sale: SaleState, soldOut: boolean): boolean =>
  sale.kind === "live" && sale.endsAt === null && !soldOut;

/**
 * A live deal's clock, the same on its card and its product page: "2g
 * 14:03:22" / "14:03:22", the days in the page's language (`day`: "2g ",
 * "2d "). Shown in a monospaced face, so it never changes width as it ticks.
 */
export function formatCountdown(ms: number, day: (n: number) => string): string {
  const { days, hours, minutes, seconds } = countdownParts(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${days > 0 ? day(days) : ""}${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}
