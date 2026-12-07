import type { DecimalString } from "@/types";

/**
 * Raporlar's numbers as the shop writes them: the percent sign first, a
 * decimal comma ("%44,8"), and a change signed and named ("+%12,3",
 * "−2,1 puan"). An absent figure is a dash, never 0.
 */

const ONE_DECIMAL = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const WHOLE = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });
/** U+2212: a minus that is as wide as the plus. */
const MINUS = "−";
export const DASH = "—";

export function formatPercent(value: DecimalString | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return DASH;
  const n = Number(value);
  return n < 0 ? `${MINUS}%${ONE_DECIMAL.format(-n)}` : `%${ONE_DECIMAL.format(n)}`;
}

export function formatCount(value: number): string {
  return WHOLE.format(value);
}

export type Trend = "up" | "down" | "flat";

export function trendOf(value: DecimalString | number | null | undefined): Trend | null {
  if (value === null || value === undefined) return null;
  const n = Number(value);
  return n > 0 ? "up" : n < 0 ? "down" : "flat";
}

/** "+%12,3" against the period before; null when there was nothing to compare with. */
export function formatChange(value: DecimalString | number | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  const n = Number(value);
  const sign = n > 0 ? "+" : n < 0 ? MINUS : "±";
  return `${sign}%${ONE_DECIMAL.format(Math.abs(n))}`;
}

/** "+2,1 puan": a margin moves in percentage points, not percent. */
export function formatPoints(value: DecimalString | number | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  const n = Number(value);
  const sign = n > 0 ? "+" : n < 0 ? MINUS : "±";
  return `${sign}${ONE_DECIMAL.format(Math.abs(n))} puan`;
}

export type MarginLevel = "low" | "near" | "ok";

/** Under the threshold, within five points above it, or comfortably over. */
export function marginLevel(value: DecimalString | number | null | undefined, threshold: number): MarginLevel | null {
  if (value === null || value === undefined) return null;
  const n = Number(value);
  if (n < threshold) return "low";
  return n < threshold + 5 ? "near" : "ok";
}

/**
 * Why a period's figures may be low or 0, said in so many words: the paid
 * "Şube / Test" orders the reports leave out on purpose (Order.counts_as_sale),
 * or no paid order at all. A real 0 must never look like a report that failed
 * to load. `money` formats the amount (lib/format formatMoney).
 */
export function summaryNotice(
  paidOrders: number,
  excluded: { orders: number; amount: DecimalString },
  money: (amount: DecimalString) => string,
): string | null {
  if (excluded.orders > 0) {
    const left = `${formatCount(excluded.orders)} Şube / Test veya yönetici hesabı siparişi (${money(excluded.amount)}) bilerek raporlara dahil edilmedi`;
    return paidOrders === 0
      ? `Bu dönemde sayılan ödenmiş sipariş yok: dönemdeki ${left}.`
      : `Bu dönemdeki ${left}.`;
  }
  if (paidOrders === 0) return "Bu dönemde ödenmiş sipariş yok. Daha uzun bir dönem seçerek karşılaştırabilirsiniz.";
  return null;
}

const dotted = (day: string) => `${day.slice(8, 10)}.${day.slice(5, 7)}.${day.slice(0, 4)}`;

/**
 * The view reports' caveat: the shop's own counter started on a given day
 * (`trackingSince`, YYYY-MM-DD; null before its first view), so a period
 * reaching back before it has no views to show there — an empty table is
 * then the counter's age, not a broken report.
 */
export function viewsNotice(trackingSince: string | null, periodFrom: string): string | null {
  if (trackingSince === null) {
    return "Görüntülenme sayacı yeni kuruldu: ziyaretçiler ürün ve sayfaları açtıkça burada listelenir. Önceki günler için veri yok.";
  }
  if (periodFrom < trackingSince) {
    return `Görüntülenme sayacı ${dotted(trackingSince)} tarihinden beri sayıyor; seçilen dönemin öncesi için veri yok.`;
  }
  return null;
}
