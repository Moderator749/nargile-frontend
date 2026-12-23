/**
 * The product sheet's retail perk switches as checkout reads them (since
 * 2026-12-18): the Fırsat block's while the deal price is live, else "Genel
 * Kurallar". An older API without them reads as on. Mirrors
 * checkout_engine.ResolvedCartItem (takes_retail_havale, earns_points).
 *
 * No path aliases here: `npm test` imports this file as it is.
 */

export interface PerkFlags {
  has_havale_discount?: boolean;
  opp_has_havale_discount?: boolean;
  gives_points?: boolean;
  opp_gives_points?: boolean;
}

/** "Havale / EFT İndirimi": the havale price line may be shown. */
export function takesHavale(product: PerkFlags, dealLive: boolean): boolean {
  return (dealLive ? product.opp_has_havale_discount : product.has_havale_discount) ?? true;
}

/** "Sultan Puan Kazandırır": the Sultan Puan badge may be shown. */
export function earnsPoints(product: PerkFlags, dealLive: boolean): boolean {
  return (dealLive ? product.opp_gives_points : product.gives_points) ?? true;
}

/**
 * Whether the product page's perk row states `key` for this product. With
 * "Sultan Puan Kazandırır" off it earns no SultanPuan and does not count toward
 * Kumbara (checkout's `points_base` leaves its line out), so neither is said.
 */
export function statesPerk(key: string, earns: boolean): boolean {
  return earns || (key !== "sultanpuan" && key !== "kumbara");
}
