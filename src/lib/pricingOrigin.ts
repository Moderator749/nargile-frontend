/**
 * The calculator's tie to a saved row: which row "Kaydet" writes over, and
 * how a row's application to the site stands. Pure, so `npm test` reads it.
 */

/** The row a calculator was loaded from (or last saved to): its id and where it is. */
export interface PricingOrigin {
  id: string;
  code: string;
  name: string;
  /** Its old folder ("Dosya"), shown as a label; null for none. */
  fileId: number | null;
  fileName: string | null;
  /** The rates it was last saved at (a USD/EUR row), to be shown, never typed back in; null for none. */
  rates: { usd: string | null; eur: string | null; savedAt: string } | null;
}

interface SavedRow {
  id: string;
  product_code: string;
  product_name: string;
  file_id: number | null;
  file_name: string | null;
  updated_at: string;
  sheet: { usd_rate: string | null; eur_rate: string | null };
}

export const originOf = (r: SavedRow): PricingOrigin => ({
  id: r.id,
  code: r.product_code,
  name: r.product_name,
  fileId: r.file_id,
  fileName: r.file_name,
  rates:
    r.sheet.usd_rate || r.sheet.eur_rate
      ? { usd: r.sheet.usd_rate, eur: r.sheet.eur_rate, savedAt: r.updated_at }
      : null,
});

/**
 * Whether a row's prices are on the site:
 * - "none": never applied;
 * - "current": applied as it stands, and the product still has those prices;
 * - "earlier": applied, then saved over — the site has its earlier version's
 *   prices ("Sitede · önceki hali");
 * - "drift": applied as it stands, but the product's prices were changed since
 *   (in the product form, say) — `site_drift` names the groups;
 * - "superseded": a later record was applied to the same product, so this one
 *   is no longer the site's. Only one record per product is ever "current".
 */
export function appliedState(r: {
  applied_at: string | null;
  updated_at: string;
  superseded?: boolean;
  site_drift?: string[] | null;
}): "none" | "current" | "earlier" | "drift" | "superseded" {
  if (!r.applied_at) return "none";
  if (r.superseded) return "superseded";
  if (Date.parse(r.updated_at) > Date.parse(r.applied_at)) return "earlier";
  return r.site_drift && r.site_drift.length > 0 ? "drift" : "current";
}

/**
 * Whether "Kaydet" writes over the tied row without a question: the code is
 * still that row's (spaces and case aside), as the server decides it. A new
 * sheet, or a changed code, is a new row — asked about when the code is saved.
 */
export const savesOver = (origin: Pick<PricingOrigin, "code"> | null, code: string): boolean =>
  origin !== null && origin.code.trim().toLowerCase() === code.trim().toLowerCase();
