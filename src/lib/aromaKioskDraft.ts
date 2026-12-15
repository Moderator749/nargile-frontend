/**
 * Panel taslağı (kiosk /yonetim ve nargilemalzemesi.com/admin › Aroma Kiosk — iki dosya birebir aynı mantık).
 *
 * Stok anahtarları ve ₺ kutuları artık anında kaydetmez: değişiklik önce burada tutulur, "Değişiklikleri
 * Kaydet" hepsini tek batch'te yollar. Kaydedilmiş değerine geri döndürülen hücre taslaktan düşer
 * (yanlışlıkla iki kez basılan anahtar "değişiklik" sayılmaz).
 */
export type DraftBranch = "bahcelievler" | "esenyurt";
export const DRAFT_BRANCHES: DraftBranch[] = ["bahcelievler", "esenyurt"];

export interface DraftFlavor {
  id: number;
  stock: Record<string, Record<string, boolean> | undefined>;
  prices?: Record<string, Record<string, number | null> | undefined>;
}

export type DraftEntry =
  | { kind: "stock"; flavorId: number; branch: DraftBranch; size: number; value: boolean }
  | { kind: "price"; flavorId: number; branch: DraftBranch; size: number; value: number | null };

export type Draft = Record<string, DraftEntry>;
export const EMPTY_DRAFT: Draft = {};

const stockKey = (id: number, branch: string, size: number) => `s:${id}:${branch}:${size}`;
const priceKey = (id: number, branch: string, size: number) => `p:${id}:${branch}:${size}`;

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

/** Taslak uygulanmış aroma (ekranda görünen hâl; kaydedince de veri bu olur). */
export function applyDraft<F extends DraftFlavor>(f: F, draft: Draft): F {
  let stock: DraftFlavor["stock"] | null = null;
  let prices: NonNullable<DraftFlavor["prices"]> | null = null;
  for (const e of Object.values(draft)) {
    if (e.flavorId !== f.id) continue;
    if (e.kind === "stock") {
      stock ??= { ...f.stock };
      stock[e.branch] = { ...(stock[e.branch] ?? {}), [String(e.size)]: e.value };
    } else {
      prices ??= { ...(f.prices ?? {}) };
      prices[e.branch] = { ...(prices[e.branch] ?? {}), [String(e.size)]: e.value };
    }
  }
  return stock || prices ? { ...f, ...(stock ? { stock } : {}), ...(prices ? { prices } : {}) } : f;
}

export function applyDraftAll<F extends DraftFlavor>(flavors: F[], draft: Draft): F[] {
  if (!Object.keys(draft).length) return flavors;
  const touched = new Set(Object.values(draft).map((e) => e.flavorId));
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
    if (e.kind === "stock") n += 1;
    else priceCells.add(`${e.flavorId}:${e.size}`);
  }
  return n + priceCells.size;
}

export const isDirtyStock = (draft: Draft, id: number, branch: string, size: number) => stockKey(id, branch, size) in draft;
export const isDirtyPrice = (draft: Draft, id: number, branches: string[], size: number) =>
  branches.some((b) => priceKey(id, b, size) in draft);
export const dirtyFlavorIds = (draft: Draft) => new Set(Object.values(draft).map((e) => e.flavorId));

/** POST …/batch gövdesi. */
export function toBatch(draft: Draft) {
  const entries = Object.values(draft);
  return {
    stock: entries.flatMap((e) => e.kind === "stock"
      ? [{ flavor_id: e.flavorId, branch: e.branch, size: e.size, in_stock: e.value }] : []),
    prices: entries.flatMap((e) => e.kind === "price"
      ? [{ flavor_id: e.flavorId, branch: e.branch, size: e.size, price: e.value }] : []),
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
