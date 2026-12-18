/**
 * The product rules a retail cart is shipped and discounted by, for a visitor's
 * estimate and the product page's note. Mirrors app/services/checkout_engine
 * (ResolvedCartItem.ships_free, cart_rule_short, the "Sepet İndirimi" base);
 * the server quote has the last word.
 *
 * - "Kargo Bedava" → "Adet şartı": the cart holds that many units of the
 *   product, its colours counted together; then the whole parcel ships free.
 * - "Sepet Kuralı" → "Adet şartı" (the "%50 Kuralı"): while the products under
 *   it are MORE than half of the cart, it ships free only once it holds enough
 *   of them — each product counts as its units over its own minimum and the
 *   shares must add up to one. An empty minimum keeps a product out.
 * - "Sepet İndirimi": the ciro tiers are judged on, and taken off, the lines
 *   with it on.
 *
 * No path aliases here: `npm test` imports this file as it is.
 */

/** One cart line as the rules see it. */
export interface RuleLine {
  /** The product (colours of one product share it); the line's own key when unknown. */
  key: string;
  quantity: number;
  /** VAT-inclusive line total. */
  amount: number;
  /** "Kargo Bedava" from this many units of the product; null = off. */
  shipsFreeFrom: number | null;
  /** The "%50 Kuralı"'s "Adet şartı"; null = out of the rule. */
  cartRuleFrom: number | null;
  /** "Sepet İndirimi"; false = out of the ciro tiers. */
  volumeDiscount: boolean;
}

export interface CartRuleShortfall {
  /** The one "Adet şartı" when the products under the rule share it; null when they differ. */
  minimum: number | null;
  /** Units of them in the cart. */
  quantity: number;
}

export interface CartRules {
  /** A line meets its product's "Kargo Bedava": the whole retail parcel ships free. */
  shipsFree: boolean;
  /** The "%50 Kuralı" holds the cart back from free shipping; null when it does not. */
  cartRuleShort: CartRuleShortfall | null;
  /** What the ciro tiers are judged on. */
  volumeBase: number;
}

/** The "%50 Kuralı": more than this share of the cart. */
export const CART_RULE_SHARE = 0.5;

const cents = (n: number) => Math.round(n * 100) / 100;

function pooled(lines: readonly RuleLine[]): Map<string, number> {
  const units = new Map<string, number>();
  for (const l of lines) units.set(l.key, (units.get(l.key) ?? 0) + l.quantity);
  return units;
}

export function cartRules(lines: readonly RuleLine[]): CartRules {
  const units = pooled(lines);
  const subtotal = lines.reduce((sum, l) => sum + l.amount, 0);
  const shipsFree = lines.some((l) => l.shipsFreeFrom != null && (units.get(l.key) ?? 0) >= Math.max(1, l.shipsFreeFrom));
  const volumeBase = cents(lines.filter((l) => l.volumeDiscount).reduce((sum, l) => sum + l.amount, 0));

  let cartRuleShort: CartRuleShortfall | null = null;
  const ruled = lines.filter((l) => l.cartRuleFrom != null && l.cartRuleFrom > 0);
  const ruledAmount = ruled.reduce((sum, l) => sum + l.amount, 0);
  // In kuruş, so 1,500.01 of 3,000.01 is "more than half" as the server has it.
  if (ruled.length > 0 && subtotal > 0 && Math.round(ruledAmount * 100) > Math.round(subtotal * 100) * CART_RULE_SHARE) {
    const products = new Map<string, { quantity: number; minimum: number }>();
    for (const l of ruled) products.set(l.key, { quantity: units.get(l.key) ?? 0, minimum: l.cartRuleFrom as number });
    const filled = [...products.values()].reduce((sum, p) => sum + p.quantity / p.minimum, 0);
    // A hair of float slack: 1/3 + 2/3 is one.
    if (filled < 1 - 1e-9) {
      const minimums = new Set([...products.values()].map((p) => p.minimum));
      cartRuleShort = {
        minimum: minimums.size === 1 ? [...minimums][0] : null,
        quantity: [...products.values()].reduce((sum, p) => sum + p.quantity, 0),
      };
    }
  }
  return { shipsFree, cartRuleShort, volumeBase };
}

/** The live rules of a line where the server sent them, else its snapshot. */
export interface LineRuleSource {
  variant_id: string;
  quantity: number;
  product_id?: string;
  ships_free_from?: number | null;
  cart_rule_from?: number | null;
  volume_discount?: boolean;
}

export interface LiveLineRules {
  product_id: string;
  ships_free_from?: number | null;
  cart_rule_from?: number | null;
  volume_discount?: boolean;
}

/**
 * A cart line as `cartRules` reads it: `live` (GET /products/cart-lines) wins
 * over what the line kept when it was added, since the admin may have changed
 * the product since.
 */
export function ruleLine(line: LineRuleSource, amount: number, live?: LiveLineRules | null): RuleLine {
  const has = (k: keyof LiveLineRules) => live != null && live[k] !== undefined;
  return {
    key: live?.product_id ?? line.product_id ?? line.variant_id,
    quantity: line.quantity,
    amount,
    shipsFreeFrom: (has("ships_free_from") ? live!.ships_free_from : line.ships_free_from) ?? null,
    cartRuleFrom: (has("cart_rule_from") ? live!.cart_rule_from : line.cart_rule_from) ?? null,
    volumeDiscount: (has("volume_discount") ? live!.volume_discount : line.volume_discount) ?? true,
  };
}
