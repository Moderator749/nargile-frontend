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

/** "%9 avantaj": the drop from `oldPrice` to `newPrice`, rounded; null when it is not a drop. */
export function savingPercent(oldPrice: string | null, newPrice: string | null): number | null {
  const before = Number(oldPrice);
  const after = Number(newPrice);
  if (!oldPrice || !newPrice || !(before > 0) || !(after > 0) || after >= before) return null;
  return Math.round((1 - after / before) * 100);
}

/** A path on this site ("/product/…") is followed in place; anything else opens in a new tab. */
export function isInternalLink(url: string | null | undefined): url is string {
  return !!url && url.startsWith("/") && !url.startsWith("//");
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
