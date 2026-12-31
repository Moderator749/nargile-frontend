/**
 * "Bildirimler": the pure parts of showing one — the badge text, the saving
 * as a percentage, whether a link stays on the site. Kept apart from the
 * components so `npm test` reads them as they are.
 */

/** The header's red counter: nothing at 0, "99+" past 99. */
export function badgeText(count: number): string | null {
  if (!Number.isFinite(count) || count <= 0) return null;
  return count > 99 ? "99+" : String(Math.floor(count));
}

/** "%9 avantaj": the drop from `oldPrice` to `newPrice`, rounded; null when it is not one, or under half a percent. */
export function savingPercent(oldPrice: string | null, newPrice: string | null): number | null {
  const before = Number(oldPrice);
  const after = Number(newPrice);
  if (!oldPrice || !newPrice || !(before > 0) || !(after > 0) || after >= before) return null;
  // Under half a percent there is no figure worth a badge.
  return Math.round((1 - after / before) * 100) || null;
}

/** Whether the price went down or up between the two; null when there is no pair to show. */
export function priceMove(oldPrice: string | null, newPrice: string | null): "drop" | "rise" | null {
  const before = Number(oldPrice);
  const after = Number(newPrice);
  if (!oldPrice || !newPrice || !(before > 0) || !(after > 0) || after === before) return null;
  return after < before ? "drop" : "rise";
}

interface Texts {
  title: string;
  body: string;
  translations?: Partial<Record<"en" | "ar", { title: string; body: string } | null>> | null;
}

/** A notification's words on this language's page; the Turkish where it has no others. */
export function textIn(n: Texts, locale: string): { title: string; body: string } {
  const own = locale === "en" || locale === "ar" ? n.translations?.[locale] : null;
  return own ? { title: own.title, body: own.body } : { title: n.title, body: n.body };
}

/** A path on this site ("/product/…") is followed in place; anything else opens in a new tab. */
export function isInternalLink(url: string | null | undefined): url is string {
  return !!url && url.startsWith("/") && !url.startsWith("//");
}

/**
 * Where a notification leads. A product's link is kept as "/product/<slug>",
 * but its page is at "/<slug>": going straight there spares the customer a
 * redirect. "/product/<id>" is left as it is, for the server to look up.
 */
export function notificationHref(url: string): string {
  return url.replace(/^\/product\/(?![0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$)(?=[^/?#])/i, "/");
}

/** The button's words: the two the shop's system puts there by itself in the reader's language, any other as typed in the panel. */
export function ctaText(label: string | null, own: { productCta: string; defaultCta: string }): string {
  if (label === "Ürüne Git") return own.productCta;
  return !label || label === "İncele" ? own.defaultCta : label;
}

/** "1.850,50" or "1850.5" → "1850.50"; "" stays "". */
export function parseTlInput(raw: string): string | null {
  const t = raw.trim().replace(/\s|₺|TL/gi, "");
  if (!t) return null;
  // A comma is the decimal mark; dots in "1.850" group thousands.
  const normal = t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : /^\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, "") : t;
  const n = Number(normal);
  return Number.isFinite(n) && n > 0 ? n.toFixed(2) : "invalid";
}
