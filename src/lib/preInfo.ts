/**
 * The "Ön Bilgilendirme Formu" of the order on screen, put together from the
 * server's quote and what the buyer has filled in — so what they confirm is
 * this order, not a template (Mesafeli Sözleşmeler Yönetmeliği md. 5: the
 * seller, the goods, the total with every charge, delivery, payment, the right
 * of withdrawal and its carrier, where it does not apply, where to complain).
 *
 * Only data and words: components/cart/PreInfoForm draws it.
 */

import { companyLines } from "./company.ts";
import { formatMoney, formatMoneyCompact } from "./format.ts";
import { colorLabel } from "./i18n/colors.ts";
import type { Locale } from "./i18n/config";
import { preInfoMessages, type PreInfoWords } from "./i18n/messages/preInfo.ts";
import type { Cart, PaymentMethod, ShippingBreakdown } from "@/types";

/**
 * Who pays the carrier, in the shop's words. A retail order below the free
 * limit is told the rule from both sides; one the limit does not decide (the
 * "%50 Kuralı", a firm's price list) only what holds for it. The limit is the
 * panel's (`free_threshold`), never written into the text.
 */
export function shippingFeeLines(
  words: PreInfoWords["fee"],
  reason: ShippingBreakdown["reason"],
  threshold: string | number,
): string[] {
  switch (reason) {
    case "below_threshold": {
      const limit = formatMoneyCompact(threshold);
      return [words.freeFrom(limit), words.below(limit)];
    }
    case "cart_rule":
    case "tier_price":
      return [words.always];
    case "freight":
      return [words.freight];
    case "free":
      return [words.free];
    case "international":
      // Quoted after a request: nothing is sold yet, and no form is shown.
      return [];
  }
}

export interface PreInfoOrder {
  /** The server's word on the lines and the amounts; null while it is worked out. */
  quote: Cart | null;
  /** What the cart calls each line, by variant: the quote's names are Turkish on every page. */
  names: Record<string, string>;
  payment: PaymentMethod;
  /** "Yurtiçi Kargo (Adrese Teslim)": the chosen delivery, in the page's language. */
  methodTitle: string;
  name: string;
  phone: string;
  email: string | null;
  /** The delivery address on one line; empty until there is one. */
  address: string;
  /** "Başka biri teslim alacak": who signs for the parcel, when not the buyer. */
  receiver: string | null;
  /** The firm the invoice is made out to; null for a personal one. */
  invoice: string | null;
}

export interface LabelledLine {
  label: string;
  value: string;
}

export interface PreInfoGood {
  key: string;
  name: string;
  detail: string;
  quantity: string;
  unitPrice: string;
  total: string;
}

export interface PreInfo {
  title: string;
  intro: string;
  seller: { heading: string; lines: LabelledLine[] };
  buyer: { heading: string; lines: LabelledLine[] };
  goods: {
    heading: string;
    items: PreInfoGood[];
    /** Null while the quote is on its way; `pending` stands in then. */
    totals: (LabelledLine & { strong?: boolean })[] | null;
    pending: string;
    note: string;
  };
  /** The rest, each a heading over its paragraphs. */
  sections: { heading: string; lines?: LabelledLine[]; paragraphs?: string[] }[];
}

export function preInfo(order: PreInfoOrder, locale: Locale): PreInfo {
  const words = preInfoMessages[locale];
  const m = words.form;
  const { quote } = order;
  const given = (value: string) => value.trim() || m.missing;
  const discount = (label: string, amount: string) =>
    Number(amount) > 0 ? [{ label, value: `−${formatMoney(amount)}` }] : [];

  return {
    title: m.title,
    intro: m.intro,
    seller: { heading: m.seller, lines: companyLines(locale).map(({ label, value }) => ({ label, value })) },
    buyer: {
      heading: m.buyer,
      lines: [
        { label: m.name, value: given(order.name) },
        { label: m.phone, value: given(order.phone) },
        ...(order.email ? [{ label: m.email, value: order.email }] : []),
        { label: m.address, value: given(order.address) },
        ...(order.receiver ? [{ label: m.receiver, value: order.receiver }] : []),
        ...(order.invoice ? [{ label: m.invoice, value: order.invoice }] : []),
      ],
    },
    goods: {
      heading: m.goods,
      items: (quote?.items ?? []).map((item) => ({
        key: item.variant_id,
        name: [order.names[item.variant_id] ?? item.product_name, item.color_name && colorLabel(item.color_name, locale)]
          .filter(Boolean)
          .join(" · "),
        detail: m.code(item.sku),
        quantity: m.quantity(item.quantity),
        unitPrice: formatMoney(item.unit_price),
        total: formatMoney(item.line_total),
      })),
      totals: quote && [
        { label: m.subtotal, value: formatMoney(quote.subtotal) },
        ...discount(m.volumeDiscount, quote.volume_discount_amount),
        ...discount(m.transferDiscount, quote.discount_amount),
        ...discount(m.points, quote.points_discount),
        { label: m.shipping, value: quote.shipping.receiver_pays ? m.shippingByReceiver : m.shippingFree },
        { label: m.total, value: formatMoney(quote.net_total), strong: true },
      ],
      pending: m.pricesPending,
      note: m.goodsNote,
    },
    sections: [
      {
        heading: m.fee,
        paragraphs: quote
          ? shippingFeeLines(words.fee, quote.shipping.reason, quote.shipping.free_threshold)
          : [m.pricesPending],
      },
      {
        heading: m.delivery,
        lines: [
          { label: m.method, value: order.methodTitle },
          { label: m.time, value: m.timeText },
          { label: m.payment, value: order.payment === "CREDIT_CARD" ? m.card : m.transfer },
        ],
      },
      { heading: m.withdrawal, paragraphs: m.withdrawalText },
      { heading: m.exceptions, paragraphs: m.exceptionsText },
      { heading: m.complaints, paragraphs: m.complaintsText },
      {
        heading: m.obligation,
        paragraphs: [m.obligationText(quote ? formatMoney(quote.net_total) : null), m.ageText],
      },
    ],
  };
}
