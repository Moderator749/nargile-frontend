import type { Order } from "@/types";

/** Hours after it was placed that a failed card order's page offers havale (the server's TRANSFER_AFTER_FAILURE_HOURS). */
export const TRANSFER_AFTER_FAILURE_HOURS = 72;

/** The havale rate the server falls back on when no rung of the ladder is reached (order_lifecycle.RECOVERY_DISCOUNT_RATE). */
const FALLBACK_RATE = 0.05;

type OfferOrder = Pick<
  Order,
  "status" | "payment_method" | "segment_code" | "is_quote" | "created_at" | "total_amount" | "shipping_cost" | "discount_amount"
>;

/**
 * What finishing a failed card order by havale/EFT would cost, as the server
 * works it (order_lifecycle.recover_to_transfer): the store's havale rate for
 * the order's goods subtotal (`transferRate`, lib/storeParameters
 * transferRateFor; 5% when no rung is reached) off what it was to pay, in
 * kuruş, rounded half up once. Null when the page should not offer it: not a
 * failed card order, a quote, a firm's order, or older than the window.
 */
export function transferOffer(
  order: OfferOrder,
  transferRate: number,
  now: number,
): { percent: number; before: number; after: number; discount: number } | null {
  if (order.status !== "PAYMENT_FAILED" || order.payment_method !== "CREDIT_CARD" || order.is_quote) return null;
  if (order.segment_code && order.segment_code !== "RETAIL") return null;
  if (now - Date.parse(order.created_at) > TRANSFER_AFTER_FAILURE_HOURS * 3_600_000) return null;
  const rate = transferRate > 0 ? transferRate : FALLBACK_RATE;
  const kurus = Math.round((Number(order.total_amount) + Number(order.shipping_cost) - Number(order.discount_amount)) * 100);
  // Half up, as Decimal ROUND_HALF_UP: the discount in kuruş, rounded once.
  const off = Math.floor(kurus * rate + 0.5 + 1e-9);
  return { percent: Math.round(rate * 10000) / 100, before: kurus / 100, after: (kurus - off) / 100, discount: off / 100 };
}
