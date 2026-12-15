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

// ── prices (₺) ───────────────────────────────────────────────────────────────

/** "both" = the same price at both branches; or one branch. */
/** Perakende (both = the same at both branches, or one branch) or a Toptan / Kafe tier. */
export type PriceScope = "both" | "bahcelievler" | "esenyurt" | "WHOLESALE" | "CAFE";
export const isTierScope = (s: PriceScope): s is "WHOLESALE" | "CAFE" => s === "WHOLESALE" || s === "CAFE";
export const SCOPE_LABEL: Record<PriceScope, string> = {
  both: "Perakende · ortak", bahcelievler: "Perakende · BHS", esenyurt: "Perakende · ESN", WHOLESALE: "Toptan", CAFE: "Kafe",
};

/** 1250 → "1.250 ₺", 122.5 → "122,50 ₺"; no price / 0 → "—" (never "0 ₺"). */
export function formatPrice(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value) || value <= 0) return "—";
  const whole = Number.isInteger(value);
  return `${value.toLocaleString("tr-TR", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })} ₺`;
}

/** "120", "122,50", "1.250" → 120 / 122.5 / 1250; empty → null (clear); invalid → undefined. */
export function parsePrice(raw: string): number | null | undefined {
  const t = raw.trim().replace(/\s|₺/g, "");
  if (!t) return null;
  const norm = /,\d{1,2}$/.test(t) ? t.replace(/\./g, "").replace(",", ".") : t.replace(/[.,](?=\d{3}(\D|$))/g, "");
  const n = Number(norm);
  return Number.isFinite(n) && n >= 0 && n <= 1_000_000 ? Math.round(n * 100) / 100 : undefined;
}

type PriceGrid = Record<string, Record<string, number | null> | undefined>;

/** The value in scope: one branch's; for "both", the shared price or "mixed" when they differ. */
export function scopedPrice(
  flavor: { prices?: PriceGrid; tiers?: PriceGrid }, scope: PriceScope, size: number,
): number | null | "mixed" {
  const k = String(size);
  if (isTierScope(scope)) return flavor.tiers?.[scope]?.[k] ?? null;
  const prices = flavor.prices ?? {};
  if (scope !== "both") return prices[scope]?.[k] ?? null;
  const a = prices.bahcelievler?.[k] ?? null;
  const b = prices.esenyurt?.[k] ?? null;
  return a === b ? a : "mixed";
}

// ── unsaved-changes guard for in-panel navigation ────────────────────────────

interface ClickLike {
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  defaultPrevented: boolean;
}

/**
 * The in-app path a click on this link would navigate to inside the same tab, or null when the
 * click needs no guard: a new tab / modified click, a download, another site (the browser's own
 * beforeunload prompt covers that), or the page we are already on.
 */
export function guardedHref(
  link: { href: string; target?: string; hasDownload?: boolean },
  click: ClickLike,
  here: { origin: string; pathname: string; search: string },
): string | null {
  if (click.defaultPrevented || click.button !== 0 || click.metaKey || click.ctrlKey || click.shiftKey || click.altKey) return null;
  if ((link.target && link.target !== "_self") || link.hasDownload) return null;
  let url: URL;
  try {
    url = new URL(link.href, here.origin);
  } catch {
    return null;
  }
  if (url.origin !== here.origin) return null;
  if (url.pathname === here.pathname && url.search === here.search) return null;
  return `${url.pathname}${url.search}${url.hash}`;
}
