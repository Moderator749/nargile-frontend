/**
 * Aroma Fiyat Kataloğu — saf mantık (kiosk /yonetim › Katalog ve nargilemalzemesi.com/admin › Aroma Kiosk ›
 * Fiyat Kataloğu; iki repoda birebir aynı dosya). Yalnızca admin: müşteri kiosk ekranında yoktur.
 *
 * Seçilen markaların görünür aromaları, seçilen şubenin 25/50/250 GR fiyatlarıyla, marka başlıkları altında
 * A4 sayfalarına dizilir. Fiyatı girilmemiş gramaj "—". "Stokta olmayanları gizle" açıkken o şubede hiç
 * gramajı olmayan aroma çıkar, stokta olmayan tek gramajın fiyatı da "—" olur (satılamaz).
 */

export interface CatBranch {
  slug: string;
  name: string;
  code: string;
}

export interface CatBrand {
  id: number;
  name: string;
  logoUrl: string | null;
  active?: boolean;
}

export interface CatFlavor {
  id: number;
  brand_id: number;
  code: string;
  name_tr: string;
  notes_tr: string;
  visible?: boolean;
  stock: Record<string, Record<string, boolean> | undefined>;
  prices?: Record<string, Record<string, number | null> | undefined>;
}

export interface CatRow {
  id: number;
  code: string;
  name: string;
  notes: string;
  /** `sizes` sırasıyla; null = "—". */
  prices: (number | null)[];
}

export interface CatSection {
  brand: CatBrand;
  rows: CatRow[];
}

export interface CatOptions {
  brandIds: Iterable<number>;
  branch: string;
  sizes: number[];
  hideOutOfStock: boolean;
}

/** Kataloğa girebilecek markalar: aktif olanlar, verilen sırayla (panelin marka sırası). */
export const catalogBrands = (brands: CatBrand[]) => brands.filter((b) => b.active !== false);

export function buildCatalog(brands: CatBrand[], flavors: CatFlavor[], opts: CatOptions): CatSection[] {
  const picked = new Set(opts.brandIds);
  const byBrand = new Map<number, CatRow[]>();
  for (const f of flavors) {
    if (f.visible === false || !picked.has(f.brand_id)) continue;
    const stock = f.stock[opts.branch] ?? {};
    const inStock = (g: number) => !!stock[String(g)];
    if (opts.hideOutOfStock && !opts.sizes.some(inStock)) continue;
    const prices = opts.sizes.map((g) => {
      const p = f.prices?.[opts.branch]?.[String(g)] ?? null;
      if (opts.hideOutOfStock && !inStock(g)) return null;
      return p && p > 0 ? p : null;
    });
    const rows = byBrand.get(f.brand_id) ?? [];
    rows.push({ id: f.id, code: f.code, name: f.name_tr, notes: f.notes_tr, prices });
    byBrand.set(f.brand_id, rows);
  }
  return catalogBrands(brands)
    .filter((b) => picked.has(b.id) && byBrand.get(b.id)?.length)
    .map((brand) => ({ brand, rows: byBrand.get(brand.id)! }));
}

// ── A4 sayfalama ─────────────────────────────────────────────────────────────

/** Bir sayfadaki parça: bir markanın (bir kısım) satırları; önceki sayfadan sürüyorsa `continued`. */
export interface CatBlock {
  brand: CatBrand;
  rows: CatRow[];
  continued: boolean;
}

export interface CatPage {
  blocks: CatBlock[];
}

/** Milimetre: sayfa gövdesi (186 × 272 mm sayfa, başlık çıktıktan sonra), marka başlığı + sütun başlığı, satır. */
export const LAYOUT = { capacity: 236, head: 17, row: 10 } as const;

/**
 * Satırları sayfalara dizer. Bir marka başlığı sayfanın dibinde tek başına kalmaz (başlık + en az bir satır
 * sığmıyorsa yeni sayfa); sayfaya sığmayan marka bir sonraki sayfada "(devam)" başlığıyla sürer.
 */
export function paginate(sections: CatSection[], layout: { capacity: number; head: number; row: number } = LAYOUT): CatPage[] {
  const pages: CatPage[] = [];
  let page: CatPage = { blocks: [] };
  let used = 0;
  const flush = () => {
    if (page.blocks.length) pages.push(page);
    page = { blocks: [] };
    used = 0;
  };
  for (const s of sections) {
    let i = 0;
    let continued = false;
    while (i < s.rows.length) {
      if (used + layout.head + layout.row > layout.capacity) flush();
      const fit = Math.max(1, Math.floor((layout.capacity - used - layout.head) / layout.row));
      const rows = s.rows.slice(i, i + fit);
      page.blocks.push({ brand: s.brand, rows, continued });
      used += layout.head + rows.length * layout.row;
      i += rows.length;
      continued = true;
    }
  }
  flush();
  return pages;
}

// ── metin ───────────────────────────────────────────────────────────────────

/** 1250 → "1.250 ₺", 122.5 → "122,50 ₺"; yok / 0 → "—" (asla "0 ₺"). */
export function catPrice(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value) || value <= 0) return "—";
  const whole = Number.isInteger(value);
  return `${value.toLocaleString("tr-TR", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })} ₺`;
}

/** Kapak/sayfa başlığındaki koleksiyon adı: "Bahçelievler (BHS) · Adalya, Daim" ya da "… · Tüm Markalar". */
export function catalogTitle(branch: CatBranch | undefined, brands: CatBrand[], pickedIds: Iterable<number>): string {
  const picked = new Set(pickedIds);
  const all = catalogBrands(brands);
  const names = all.filter((b) => picked.has(b.id)).map((b) => b.name);
  const which = names.length === all.length ? "Tüm Markalar" : names.length > 4 ? `${names.length} Marka` : names.join(", ");
  return `${branch ? `${branch.name} (${branch.code})` : ""} · ${which}`;
}

/** "Aroma Fiyat Listesi - BHS - Adalya, Daim - 15.12.2026" (uzantısız; dosya adına giremeyenler ayıklanır). */
export function catalogFileTitle(branch: CatBranch | undefined, collection: string, date: string): string {
  const what = collection.split(" · ").slice(1).join(" · ");
  return `Aroma Fiyat Listesi - ${branch?.code ?? ""} - ${what} - ${date}`.replace(/[\\/:*?"<>|]+/g, "-");
}
