/**
 * The address an order is sent to, out of all the cart knows: always the one
 * the page shows as picked.
 *
 * The previous order's address only fills in a form that would open empty. It
 * used to win over the picked card, so a returning customer saw their
 * registered address selected and the order carried the last order's
 * (2026-12-23).
 */
export function deliveryPlace<T>({
  typed,
  picked,
  last,
  blank,
  savedCount,
  formShown,
}: {
  /** What the buyer has typed for this order. */
  typed: T | null;
  /** The picked card's own address: a saved one, or the invoice's firm. */
  picked: T | null;
  /** The previous order's address. */
  last: T | null;
  blank: T;
  /** Addresses on file; null while they load, when nothing may be assumed. */
  savedCount: number | null;
  /** The address on file cannot be sent to as it stands, so its fields are on screen. */
  formShown: boolean;
}): T {
  if (typed) return typed;
  if (savedCount === null) return blank;
  if (last && (savedCount === 0 || formShown)) return last;
  return picked ?? blank;
}
