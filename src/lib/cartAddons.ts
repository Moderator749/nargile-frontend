import type { CatalogPrice, CatalogProduct, CatalogVariant } from "@/types";

/**
 * The cart's "Sepetinizi Tamamlayın" strip (2026-12-02): small add-ons the
 * server picks (GET /products/cart-addons — folyo, delici, conta, sipsi,
 * tahliye bilyesi, elek, harbi; in stock, one colour, under 200 TL at the
 * viewer's price), one click each.
 *
 * Kept free of React so `npm test` reads it as is; the types are erased.
 */

/** How many the server is asked for: a phone scrolls through all of them, a desktop row shows four. */
export const CART_ADDON_LIMIT = 6;
/** How many a desktop row shows (the rest stay in the phone's scroll). */
export const CART_ADDON_DESKTOP = 4;
/** The server's "under 200 TL", checked again here: a cached answer never offers more. */
export const CART_ADDON_MAX_PRICE = 200;

/** What one click adds: the one colour, at its live deal price if it has one. */
export function addonChoice(
  product: Pick<CatalogProduct, "variants">,
): { variant: CatalogVariant; price: CatalogPrice; saleLive: boolean } | null {
  if (product.variants.length !== 1) return null;
  const variant = product.variants[0];
  const price = variant.flash_sale?.price ?? variant.price;
  if (!variant.in_stock || !price || price.currency !== "TRY") return null;
  if (!(Number(price.price_incl_tax) < CART_ADDON_MAX_PRICE)) return null;
  return { variant, price, saleLive: !!variant.flash_sale };
}

/**
 * The offers still worth showing for this cart: none of a product the cart
 * already holds (the strip's own add takes it out at once, before the server
 * answers again), none that is not one click, at most `limit`.
 */
export function addonsFor<P extends Pick<CatalogProduct, "variants">>(
  offers: readonly P[],
  cartVariantIds: Iterable<string>,
  limit = CART_ADDON_LIMIT,
): P[] {
  const inCart = new Set(cartVariantIds);
  return offers
    .filter((p) => !p.variants.some((v) => inCart.has(v.id)) && addonChoice(p) !== null)
    .slice(0, limit);
}

/** The cart's colours as the server's key: sorted, so a reorder asks nothing new. */
export const addonKey = (variantIds: readonly string[]): string => [...variantIds].sort().join(",");
