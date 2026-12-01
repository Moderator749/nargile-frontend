import type { CartLineItem, StoreParameters } from "@/types";

/**
 * A visitor's cart summed up before they sign in, by the same rules checkout
 * applies to a bireysel order (`rate_for` and the shipping rule in
 * app/services): the ciro discount of the highest tier the subtotal has
 * reached, and free shipping from the threshold up — or at any total when a
 * line meets its product's "Kargo Bedava" switch — unless the "%50 Kuralı"
 * holds it back: coal over `coal_max_ratio` of the subtotal and short of the
 * coal minimum (checkout_engine.shipping_quote). An estimate — the server
 * prices the order, and a firm's account gets its own list's prices instead.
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
  shippingThreshold: number;
  /** What is left to add for free shipping; 0 once it is, and 0 while coal holds it back (money will not free it). */
  toFreeShipping: number;
  /**
   * The "%50 Kuralı" stops free shipping on a cart that has reached the
   * threshold: the coal it is short of, by the rule's basis. Null otherwise.
   */
  coalHeld: { basis: "kg" | "quantity"; minimum: number; have: number; weightUnknown: boolean } | null;
}

/** The cart's coal (lines with "Sepet Kuralı" on), as the "%50 Kuralı" weighs it. */
export interface CoalInCart {
  /** What the coal lines come to, at the prices the subtotal is summed at. */
  amount: number;
  /** Their known weight; a line without one counts 0 kg, as on the server. */
  kg: number;
  quantity: number;
  /** Some coal line has no weight on record. */
  weightUnknown: boolean;
}

const lineAmount = (line: CartLineItem) => Number(line.segment_price ?? line.price) * line.quantity;

/**
 * The coal in these lines. A line that does not say (added before the cart
 * kept the flag) is read as coal, as the shipping markup reads it: promise nothing.
 */
export function coalInCart(lines: readonly CartLineItem[]): CoalInCart {
  const coal = lines.filter((l) => l.coal !== false);
  const weight = (l: CartLineItem) => (l.weight_kg == null || l.weight_kg === "" ? null : Number(l.weight_kg));
  return {
    amount: coal.reduce((sum, l) => sum + lineAmount(l), 0),
    kg: coal.reduce((sum, l) => sum + (weight(l) ?? 0) * l.quantity, 0),
    quantity: coal.reduce((sum, l) => sum + l.quantity, 0),
    weightUnknown: coal.some((l) => weight(l) === null),
  };
}

type CoalParams = Pick<StoreParameters, "coal_max_ratio" | "coal_rule_basis" | "coal_min_kg" | "coal_min_quantity">;

const cents = (n: number) => Math.round(n * 100) / 100;

export function estimateCart(
  subtotal: number,
  params: Pick<StoreParameters, "volume_tiers" | "free_shipping_threshold"> & Partial<CoalParams>,
  /**
   * `shipsFree`: a line meets its product's "Kargo Bedava" switch
   * (lib/cartLine.lineShipsFree), free at any total, coal or not.
   * `coal`: the cart's coal (coalInCart), for the "%50 Kuralı".
   */
  opts: { shipsFree?: boolean; coal?: CoalInCart } = {},
): CartEstimate {
  const tiers = params.volume_tiers
    .map((t) => ({ threshold: Number(t.threshold), rate: Number(t.rate) }))
    .filter((t) => t.rate > 0)
    .sort((a, b) => a.threshold - b.threshold);
  const reached = tiers.filter((t) => subtotal >= t.threshold);
  const volumeRate = reached.length > 0 ? reached[reached.length - 1].rate : 0;
  const volumeDiscount = cents(subtotal * volumeRate);
  const next = tiers.find((t) => subtotal < t.threshold) ?? null;
  const shippingThreshold = Number(params.free_shipping_threshold);
  const coalHeld = opts.shipsFree || subtotal < shippingThreshold ? null : coalShortfall(subtotal, params, opts.coal);
  const freeShipping = !!opts.shipsFree || (subtotal >= shippingThreshold && coalHeld === null);
  return {
    subtotal,
    volumeRate,
    volumeDiscount,
    total: cents(subtotal - volumeDiscount),
    nextTier: next ? { ...next, remaining: cents(next.threshold - subtotal) } : null,
    freeShipping,
    shippingThreshold,
    toFreeShipping: freeShipping || coalHeld ? 0 : cents(shippingThreshold - subtotal),
    coalHeld,
  };
}

/**
 * The server's "%50 Kuralı" on a cart past the threshold: coal worth more than
 * `coal_max_ratio` of the subtotal ships free only from `coal_min_kg` of it
 * (or `coal_min_quantity` units when the basis is "quantity") — one or the
 * other. Null when it does not hold the cart back (or no coal was given).
 */
function coalShortfall(subtotal: number, params: Partial<CoalParams>, coal?: CoalInCart): CartEstimate["coalHeld"] {
  if (!coal || subtotal <= 0 || params.coal_max_ratio == null) return null;
  if (coal.amount / subtotal <= Number(params.coal_max_ratio)) return null;
  if (params.coal_rule_basis === "quantity") {
    const minimum = Number(params.coal_min_quantity ?? 0);
    return coal.quantity < minimum ? { basis: "quantity", minimum, have: coal.quantity, weightUnknown: false } : null;
  }
  const minimum = Number(params.coal_min_kg ?? 0);
  const have = Math.round(coal.kg * 1000) / 1000;
  return have < minimum ? { basis: "kg", minimum, have, weightUnknown: coal.weightUnknown } : null;
}
