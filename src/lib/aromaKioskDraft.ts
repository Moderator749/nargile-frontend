/**
 * Panel taslağı (kiosk /yonetim ve nargilemalzemesi.com/admin › Aroma Kiosk — iki dosya birebir aynı mantık).
 *
 * Stok anahtarları ve ₺ kutuları artık anında kaydetmez: değişiklik önce burada tutulur, "Değişiklikleri
 * Kaydet" hepsini tek batch'te yollar. Kaydedilmiş değerine geri döndürülen hücre taslaktan düşer
 * (yanlışlıkla iki kez basılan anahtar "değişiklik" sayılmaz).
 */
export type DraftBranch = "bahcelievler" | "esenyurt";
export const DRAFT_BRANCHES: DraftBranch[] = ["bahcelievler", "esenyurt"];

export type DraftTier = "WHOLESALE" | "CAFE";

export interface DraftFlavor {
  id: number;
  stock: Record<string, Record<string, boolean> | undefined>;
  prices?: Record<string, Record<string, number | null> | undefined>;
  /** Toptan / Kafe (KDV dahil, iki şubede aynı). Perakende = prices. */
  tiers?: Record<string, Record<string, number | null> | undefined>;
}

/** Tütün Fiyat Cetveli kuralı, sunucunun beklediği biçimde (ondalık nokta). */
export interface DraftRule {
  cost: string;
  vat_mode: "EXCL" | "INCL";
  vat_rate: number;
  wholesale_pct: string;
  cafe_pct: string;
  retail_pct: string;
  /** Elle son fiyat (KDV dahil); null/yok = hesaplanan. */
  wholesale_price?: string | null;
  cafe_price?: string | null;
  retail_price?: string | null;
}

export interface SavedRule extends DraftRule {
  brand_id: number;
  size: number;
}

export type DraftEntry =
  | { kind: "stock"; flavorId: number; branch: DraftBranch; size: number; value: boolean }
  | { kind: "price"; flavorId: number; branch: DraftBranch; size: number; value: number | null }
  | { kind: "tier"; flavorId: number; tier: DraftTier; size: number; value: number | null }
  | { kind: "rule"; flavorId?: undefined; brandId: number; size: number; value: DraftRule | null };

export type Draft = Record<string, DraftEntry>;
export const EMPTY_DRAFT: Draft = {};

const stockKey = (id: number, branch: string, size: number) => `s:${id}:${branch}:${size}`;
const priceKey = (id: number, branch: string, size: number) => `p:${id}:${branch}:${size}`;
const tierKey = (id: number, tier: string, size: number) => `t:${id}:${tier}:${size}`;
const ruleKey = (brandId: number, size: number) => `r:${brandId}:${size}`;

const savedStock = (f: DraftFlavor, branch: string, size: number) => !!f.stock[branch]?.[String(size)];
const savedPrice = (f: DraftFlavor, branch: string, size: number) => f.prices?.[branch]?.[String(size)] ?? null;

/** Bir stok anahtarını taslağa yaz (kaydedilmiş değere eşitse taslaktan çıkar). */
export function draftStock(draft: Draft, f: DraftFlavor, branch: DraftBranch, size: number, value: boolean): Draft {
  const key = stockKey(f.id, branch, size);
  const next = { ...draft };
  if (savedStock(f, branch, size) === value) delete next[key];
  else next[key] = { kind: "stock", flavorId: f.id, branch, size, value };
  return next;
}

/** Bir gramaj fiyatını bir ya da iki şubeye taslak olarak yaz; 0 = fiyatı kaldır (null). */
export function draftPrice(draft: Draft, f: DraftFlavor, branches: DraftBranch[], size: number, value: number | null): Draft {
  const v = value === 0 ? null : value;
  const next = { ...draft };
  for (const branch of branches) {
    const key = priceKey(f.id, branch, size);
    if (savedPrice(f, branch, size) === v) delete next[key];
    else next[key] = { kind: "price", flavorId: f.id, branch, size, value: v };
  }
  return next;
}

/** Bir aromanın Toptan/Kafe fiyatını taslağa yaz; 0 = kaldır. */
export function draftTier(draft: Draft, f: DraftFlavor, tier: DraftTier, size: number, value: number | null): Draft {
  const v = value === 0 ? null : value;
  const key = tierKey(f.id, tier, size);
  const next = { ...draft };
  if ((f.tiers?.[tier]?.[String(size)] ?? null) === v) delete next[key];
  else next[key] = { kind: "tier", flavorId: f.id, tier, size, value: v };
  return next;
}

const ruleKeyOf = (r: DraftRule | null) => r && [r.cost, r.vat_mode, r.vat_rate, r.wholesale_pct, r.cafe_pct, r.retail_pct,
  r.wholesale_price ?? null, r.cafe_price ?? null, r.retail_price ?? null];
const sameRule = (a: DraftRule | null, b: DraftRule | null) => JSON.stringify(ruleKeyOf(a)) === JSON.stringify(ruleKeyOf(b));

/** Marka × gramaj cetvel kuralını taslağa yaz (null = sil); kayıtlıyla aynıysa taslaktan çıkar. */
export function draftRule(draft: Draft, saved: DraftRule | null, brandId: number, size: number, rule: DraftRule | null): Draft {
  const key = ruleKey(brandId, size);
  const next = { ...draft };
  if (sameRule(saved, rule)) delete next[key];
  else next[key] = { kind: "rule", brandId, size, value: rule };
  return next;
}

/** Taslak uygulanmış kural listesi (silinen düşer, yeni eklenir). */
export function applyDraftRules<R extends SavedRule>(rules: R[], draft: Draft): SavedRule[] {
  const out = new Map<string, SavedRule>(rules.map((r) => [ruleKey(r.brand_id, r.size), r]));
  for (const e of Object.values(draft)) {
    if (e.kind !== "rule") continue;
    if (e.value === null) out.delete(ruleKey(e.brandId, e.size));
    else out.set(ruleKey(e.brandId, e.size), { ...e.value, brand_id: e.brandId, size: e.size });
  }
  return [...out.values()];
}

export const isDirtyRule = (draft: Draft, brandId: number, size: number) => ruleKey(brandId, size) in draft;
export const isDirtyTier = (draft: Draft, id: number, tier: string, size: number) => tierKey(id, tier, size) in draft;

/** Taslak uygulanmış aroma (ekranda görünen hâl; kaydedince de veri bu olur). */
export function applyDraft<F extends DraftFlavor>(f: F, draft: Draft): F {
  let stock: DraftFlavor["stock"] | null = null;
  let prices: NonNullable<DraftFlavor["prices"]> | null = null;
  let tiers: NonNullable<DraftFlavor["tiers"]> | null = null;
  for (const e of Object.values(draft)) {
    if (e.kind === "rule" || e.flavorId !== f.id) continue;
    if (e.kind === "stock") {
      stock ??= { ...f.stock };
      stock[e.branch] = { ...(stock[e.branch] ?? {}), [String(e.size)]: e.value };
    } else if (e.kind === "price") {
      prices ??= { ...(f.prices ?? {}) };
      prices[e.branch] = { ...(prices[e.branch] ?? {}), [String(e.size)]: e.value };
    } else {
      tiers ??= { ...(f.tiers ?? {}) };
      tiers[e.tier] = { ...(tiers[e.tier] ?? {}), [String(e.size)]: e.value };
    }
  }
  return stock || prices || tiers
    ? { ...f, ...(stock ? { stock } : {}), ...(prices ? { prices } : {}), ...(tiers ? { tiers } : {}) }
    : f;
}

export function applyDraftAll<F extends DraftFlavor>(flavors: F[], draft: Draft): F[] {
  if (!Object.keys(draft).length) return flavors;
  const touched = dirtyFlavorIds(draft);
  return flavors.map((f) => (touched.has(f.id) ? applyDraft(f, draft) : f));
}

/**
 * Personelin gördüğü değişiklik sayısı: her stok anahtarı 1; bir fiyat kutusu (aroma × gramaj) 1 —
 * "Ortak" modda iki şubeye yazılan aynı fiyat iki değil tek değişikliktir.
 */
export function changeCount(draft: Draft): number {
  const priceCells = new Set<string>();
  let n = 0;
  for (const e of Object.values(draft)) {
    if (e.kind === "price") priceCells.add(`${e.flavorId}:${e.size}`);
    else n += 1;                                     // stok anahtarı, kademe fiyatı, cetvel kuralı
  }
  return n + priceCells.size;
}

export const isDirtyStock = (draft: Draft, id: number, branch: string, size: number) => stockKey(id, branch, size) in draft;
export const isDirtyPrice = (draft: Draft, id: number, branches: string[], size: number) =>
  branches.some((b) => priceKey(id, b, size) in draft);
export const dirtyFlavorIds = (draft: Draft) =>
  new Set(Object.values(draft).flatMap((e) => (e.kind === "rule" ? [] : [e.flavorId])));

/** POST …/batch gövdesi. */
export function toBatch(draft: Draft) {
  const entries = Object.values(draft);
  return {
    stock: entries.flatMap((e) => e.kind === "stock"
      ? [{ flavor_id: e.flavorId, branch: e.branch, size: e.size, in_stock: e.value }] : []),
    prices: entries.flatMap((e) => e.kind === "price"
      ? [{ flavor_id: e.flavorId, branch: e.branch, size: e.size, price: e.value }] : []),
    tiers: entries.flatMap((e) => e.kind === "tier"
      ? [{ flavor_id: e.flavorId, tier: e.tier, size: e.size, price: e.value }] : []),
    rules: entries.flatMap((e) => e.kind === "rule"
      ? [{ brand_id: e.brandId, size: e.size, rule: e.value }] : []),
  };
}

/** Kaydedilmemiş değişiklik varken sekme kapatma/yenileme uyarısı. */
export function beforeUnloadGuard(dirty: () => boolean) {
  return (event: BeforeUnloadEvent) => {
    if (!dirty()) return;
    event.preventDefault();
    event.returnValue = "Kaydedilmemiş değişiklikleriniz var.";   // eski tarayıcılar için
    return event.returnValue;
  };
}

export const UNSAVED_TITLE = "Kaydedilmemiş değişiklikleriniz var";
export const UNSAVED_BODY = "Kaydedilmemiş değişiklikleriniz var. Kaydetmeden çıkmak istediğinize emin misiniz?";
