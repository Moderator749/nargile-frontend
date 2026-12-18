// "Siparişlerim" › Detay: what the order detail shows, worked out apart from the
// component so `npm test` can read it as is (no "@/" imports here).

import type { OrderDetail, OrderDetailItem } from "@/types";

export type BreakdownKey = "subtotal" | "discount" | "recovery" | "points" | "shipping";

export interface BreakdownRow {
  key: BreakdownKey;
  /** Positive; a discount row is shown with a minus. */
  amount: number;
  discount: boolean;
  /** The carriage row: "free" when the shop paid it, "receiver" when the buyer pays the carrier on delivery. */
  shippingNote?: "free" | "receiver";
}

type Amounts = Pick<
  OrderDetail,
  "subtotal" | "other_discount" | "recovery_discount" | "points_discount" | "shipping_cost" | "shipping_payer" | "grand_total"
>;

/**
 * The amount rows under "Tutar Dökümü", as the order recorded them: the goods,
 * each discount it actually had (none is listed at zero), then the carriage.
 * The bold "Genel Toplam" is `grand_total` itself, never re-added here.
 */
export function breakdownRows(order: Amounts): BreakdownRow[] {
  const rows: BreakdownRow[] = [{ key: "subtotal", amount: Number(order.subtotal), discount: false }];
  const discounts: [BreakdownKey, number][] = [
    ["discount", Number(order.other_discount)],
    ["recovery", Number(order.recovery_discount ?? 0)],
    ["points", Number(order.points_discount)],
  ];
  for (const [key, amount] of discounts) if (amount > 0) rows.push({ key, amount, discount: true });
  const shipping = Number(order.shipping_cost);
  rows.push({
    key: "shipping",
    amount: shipping,
    discount: false,
    shippingNote: order.shipping_payer === "RECEIVER" ? "receiver" : shipping === 0 ? "free" : undefined,
  });
  return rows;
}

/** The product's page (root slug, as `lib/seo.productHref`), or null when it is no longer on the storefront. */
export function lineHref(item: Pick<OrderDetailItem, "product_slug">): string | null {
  return item.product_slug ? `/${item.product_slug}` : null;
}

/** Pieces in the order: the sum of the quantities. */
export const pieceCount = (items: { quantity: number }[]) => items.reduce((n, i) => n + i.quantity, 0);
