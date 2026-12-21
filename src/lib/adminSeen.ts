/**
 * The panel's "Yeni" marks on "Ödeme başarısız" and "Cari Ödemeler": each
 * admin's own since 2026-12-21 (the server's `app.services.admin_seen`), so
 * another admin opening the tab never clears them for this one. Pure, so
 * `npm test` reads it as it is.
 */

/** Said wherever the marks and badges are, so nobody expects a colleague's look to count. */
export const SEEN_IS_PERSONAL = "Görüldü durumu yalnızca kendi hesabınız için geçerlidir.";

/**
 * A failed card payment the signed-in admin has not seen. `failed_seen_by_me`
 * is the server's answer; the shared stamp is read only when an older server
 * sends none.
 */
export function failedIsNewForMe(order: {
  status: string;
  failed_seen_by_me?: boolean | null;
  payment_failed_seen_at?: string | null;
}): boolean {
  if (order.status !== "PAYMENT_FAILED") return false;
  return typeof order.failed_seen_by_me === "boolean" ? !order.failed_seen_by_me : order.payment_failed_seen_at === null;
}

/** A paid cari payment the signed-in admin has not seen (same fallback as above). */
export function cariIsNewForMe(payment: { status: string; seen_by_me?: boolean | null; admin_seen_at?: string | null }): boolean {
  if (payment.status !== "paid") return false;
  return typeof payment.seen_by_me === "boolean" ? !payment.seen_by_me : !payment.admin_seen_at;
}
