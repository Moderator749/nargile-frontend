import type { StoreParameters } from "@/types";

import type { CartRuleShortfall } from "./cartRules";

/**
 * A visitor's cart summed up before they sign in, by the same rules checkout
 * applies to a bireysel order (`rate_for` and the shipping rule in
 * app/services): the ciro discount of the highest tier the "Sepet İndirimi"
 * lines have reached, and free shipping from the threshold up — or at any
 * total when a line meets its product's "Kargo Bedava" switch, and never while
 * the "%50 Kuralı" holds the cart back (lib/cartRules). An estimate — the
 * server prices the order, and a firm's account gets its own list's prices
 * instead.
 */
export interface CartEstimate {
  subtotal: number;
  /** The ciro discount's rate (0.05) and amount; 0 below the first tier. */
  volumeRate: number;
  volumeDiscount: number;
  total: number;
  /** The next tier the cart has not reached, and how far off it is. */
  nextTier: { threshold: number; rate: number; remaining: number } | null;
  freeShipping: boolean;
  /** The "%50 Kuralı" holds the cart back from free shipping, whatever its total. */
  cartRuleShort: CartRuleShortfall | null;
  shippingThreshold: number;
  /** What is left to add for free shipping; 0 once it is. */
  toFreeShipping: number;
}

const cents = (n: number) => Math.round(n * 100) / 100;

export function estimateCart(
  subtotal: number,
  params: Pick<StoreParameters, "volume_tiers" | "free_shipping_threshold">,
  /**
   * `shipsFree`: a line meets its product's "Kargo Bedava" switch, free at
   * any total. `cartRuleShort`: the "%50 Kuralı" is not met. `volumeBase`:
   * the "Sepet İndirimi" lines' total (the subtotal when absent). All from
   * lib/cartRules.
   */
  opts: { shipsFree?: boolean; cartRuleShort?: CartRuleShortfall | null; volumeBase?: number } = {},
): CartEstimate {
  const tiers = params.volume_tiers
    .map((t) => ({ threshold: Number(t.threshold), rate: Number(t.rate) }))
    .filter((t) => t.rate > 0)
    .sort((a, b) => a.threshold - b.threshold);
  const base = opts.volumeBase ?? subtotal;
  const reached = tiers.filter((t) => base >= t.threshold);
  const volumeRate = reached.length > 0 ? reached[reached.length - 1].rate : 0;
  const volumeDiscount = cents(base * volumeRate);
  const next = tiers.find((t) => base < t.threshold) ?? null;
  const shippingThreshold = Number(params.free_shipping_threshold);
  // checkout_engine.quote_shipping's order: Kargo Bedava, the "%50 Kuralı", the threshold.
  const cartRuleShort = opts.shipsFree ? null : (opts.cartRuleShort ?? null);
  const freeShipping = !!opts.shipsFree || (!cartRuleShort && subtotal >= shippingThreshold);
  return {
    subtotal,
    volumeRate,
    volumeDiscount,
    total: cents(subtotal - volumeDiscount),
    nextTier: next ? { ...next, remaining: cents(next.threshold - base) } : null,
    freeShipping,
    cartRuleShort,
    shippingThreshold,
    toFreeShipping: freeShipping ? 0 : Math.max(0, cents(shippingThreshold - subtotal)),
  };
}
