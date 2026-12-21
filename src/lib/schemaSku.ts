/**
 * A product code as structured data may carry it. The shop's codes have
 * spaces ("STEAM 91-1", "CSM 13"), the odd Turkish letter or slash, and
 * Search Console rejects those in `sku` / `mpn` / `productGroupID`
 * ("Geçersiz değer", merchant listings, 2026-11 and 2026-12): Turkish letters
 * become their ASCII bases, anything but letters, digits, ".", "_" and "-"
 * becomes a hyphen (runs of them one), and the code is kept within 50
 * characters. The page itself still shows the code as is.
 */

export const SKU_MAX = 50;

const ASCII: Record<string, string> = { ç: "c", Ç: "C", ğ: "g", Ğ: "G", ı: "i", İ: "I", ö: "o", Ö: "O", ş: "s", Ş: "S", ü: "u", Ü: "U", â: "a", Â: "A", î: "i", Î: "I", û: "u", Û: "U" };

export function schemaSku(code: string | null | undefined): string | undefined {
  const clean = (code ?? "")
    .trim()
    .replace(/[çÇğĞıİöÖşŞüÜâÂîÎûÛ]/g, (c) => ASCII[c] ?? c)
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "")
    .slice(0, SKU_MAX)
    .replace(/[-.]+$/, "");
  return clean || undefined;
}

/**
 * The variants' codes on one page, each unique: two colours whose codes read
 * the same once cleaned ("SPS 01-MR" and "SPS-01-MR") get "-2", "-3"… so no
 * offer repeats another's `sku`. Undefined where a variant has no code.
 */
export function uniqueSkus(codes: readonly (string | null | undefined)[]): (string | undefined)[] {
  const seen = new Set<string>();
  return codes.map((code) => {
    const base = schemaSku(code);
    if (!base) return undefined;
    let sku = base;
    for (let n = 2; seen.has(sku); n++) sku = `${base.slice(0, SKU_MAX - String(n).length - 1)}-${n}`;
    seen.add(sku);
    return sku;
  });
}

/** A ProductGroup's id: its model code, cleaned like a SKU; the product's own id when it has none. */
export function schemaGroupId(code: string | null | undefined, fallback: string): string {
  return schemaSku(code) ?? schemaSku(fallback) ?? fallback;
}
