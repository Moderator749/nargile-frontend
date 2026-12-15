/** Aroma Kiosk tab: the pure filtering behind src/components/admin/AdminAromaKioskView.tsx. */

export type KioskFilter = "all" | "out-bahcelievler" | "out-esenyurt" | "partial";

type Row = Record<string, boolean> | undefined;

interface FlavorLike {
  code: string;
  name_tr: string;
  notes_tr: string;
  brand_id: number;
  stock: Record<string, Record<string, boolean>>;
}

/** Turkish-aware lower case without accents: "İzmir Çift" → "izmir cift". */
export function foldTr(s: string): string {
  const map: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };
  return s.replace(/İ/g, "i").replace(/I/g, "ı").toLowerCase().replace(/[çğıöşü]/g, (c) => map[c] ?? c);
}

/** Any size in stock at this branch. */
export const anyIn = (row: Row): boolean => !!row && Object.values(row).some(Boolean);
/** Every size in stock at this branch. */
export const allIn = (row: Row): boolean => !!row && Object.values(row).every(Boolean);

export function matchesFilter(f: FlavorLike, filter: KioskFilter): boolean {
  if (filter === "out-bahcelievler") return !anyIn(f.stock.bahcelievler);
  if (filter === "out-esenyurt") return !anyIn(f.stock.esenyurt);
  if (filter === "partial") return !(allIn(f.stock.bahcelievler) && allIn(f.stock.esenyurt));
  return true;
}

/** Every word of the query, in the code (spaces optional: "adl01"), name, notes or brand. */
export function matchesQuery(f: FlavorLike, query: string, brandName = ""): boolean {
  const terms = foldTr(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return true;
  const hay = foldTr(`${f.code} ${f.name_tr} ${f.notes_tr} ${brandName}`);
  const compact = hay.replace(/\s+/g, "");
  return terms.every((t) => hay.includes(t) || compact.includes(t));
}
