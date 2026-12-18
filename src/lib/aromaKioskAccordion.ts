// SHARED IDENTICAL FILE: kiosk_app frontend/src/lib/brandAccordion.ts
//                    == saas_frontend src/lib/aromaKioskAccordion.ts — change both together.
//
// Stok & Fiyat listesinde marka marka açılır/kapanır kutular (akordeon). Açık/kapalı yalnızca
// görünümdür: taslak (kaydedilmemiş stok/fiyat) üst bileşende yaşar, kutu kapanınca kaybolmaz.
import { useState } from "react";

export interface GroupFlavor {
  id: number;
  brand_id: number;
}

export interface BrandGroup<F extends GroupFlavor> {
  brandId: number;
  flavors: F[];
}

/** Listeyi markalara böler; markalar listede ilk göründükleri sırada kalır. */
export function groupByBrand<F extends GroupFlavor>(list: F[]): BrandGroup<F>[] {
  const groups = new Map<number, F[]>();
  for (const f of list) {
    const g = groups.get(f.brand_id);
    if (g) g.push(f);
    else groups.set(f.brand_id, [f]);
  }
  return [...groups].map(([brandId, flavors]) => ({ brandId, flavors }));
}

/** Taslak kaydının yapısal hâli (draft.ts DraftEntry ile uyumlu, ona bağımlı değil). */
export interface CountableEntry {
  kind: string;
  flavorId?: number;
  brandId?: number;
  size: number;
}

/**
 * Marka başına kaydedilmemiş değişiklik — changeCount ile aynı sayım: stok anahtarı, kademe
 * fiyatı ve cetvel kuralı 1'er; bir fiyat kutusu (aroma × gramaj) iki şubeye yazılsa da 1.
 * Kural kaydı kendi markasına, diğerleri aromanın markasına yazılır.
 */
export function brandChangeCounts(
  entries: Iterable<CountableEntry>,
  brandOf: (flavorId: number) => number | undefined,
): Map<number, number> {
  const out = new Map<number, number>();
  const priceCells = new Set<string>();
  for (const e of entries) {
    const brand = e.kind === "rule" ? e.brandId : e.flavorId === undefined ? undefined : brandOf(e.flavorId);
    if (brand === undefined) continue;
    if (e.kind === "price") {
      const cell = `${e.flavorId}:${e.size}`;
      if (priceCells.has(cell)) continue;
      priceCells.add(cell);
    }
    out.set(brand, (out.get(brand) ?? 0) + 1);
  }
  return out;
}

/** Listeyi daraltan her şey: arama metni, durum filtresi, tek marka seçimi. */
export interface AccordionFilter {
  query: string;
  filter: string;
  brand: number | "all";
}

export const isNarrowed = (f: AccordionFilter) => f.query.trim() !== "" || f.filter !== "all" || f.brand !== "all";
export const filterKey = (f: AccordionFilter) => [f.query.trim(), f.filter, String(f.brand)].join("\u0000");

export interface SearchOpen {
  key: string;
  open: ReadonlySet<number>;
}

/**
 * Hangi markalar açık: daraltma yokken kullanıcının kendi seçimi (ilk açılışta hepsi kapalı);
 * arama/filtre/tek marka varken eşleşen markaların hepsi açık başlar — o aramada kullanıcı
 * kapattıysa kapalı kalır, arama değişince yeniden hepsi açılır. Arama temizlenince eski
 * (elle) seçim geri gelir.
 */
export function openBrands(
  narrowed: boolean, key: string, manual: ReadonlySet<number>, search: SearchOpen | null, visibleIds: number[],
): ReadonlySet<number> {
  if (!narrowed) return manual;
  return search && search.key === key ? search.open : new Set(visibleIds);
}

/** Elle açılan markalar; liste bileşeni yeniden kurulsa da (sekme değişimi) korunsun diye üstte tutulabilir. */
export type AccordionMemory = [ReadonlySet<number>, (next: ReadonlySet<number>) => void];

export function useBrandAccordion(visibleIds: number[], f: AccordionFilter, memory?: AccordionMemory) {
  const local = useState<ReadonlySet<number>>(() => new Set());
  const [manual, setManual] = memory ?? local;
  const [search, setSearch] = useState<SearchOpen | null>(null);
  const narrowed = isNarrowed(f);
  const key = filterKey(f);
  const open = openBrands(narrowed, key, manual, search, visibleIds);
  const write = (next: ReadonlySet<number>) => (narrowed ? setSearch({ key, open: next }) : setManual(next));
  const allOpen = visibleIds.length > 0 && visibleIds.every((id) => open.has(id));
  return {
    isOpen: (id: number) => open.has(id),
    toggle: (id: number) => {
      const next = new Set(open);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      write(next);
    },
    allOpen,
    toggleAll: () => write(allOpen ? new Set() : new Set(visibleIds)),
  };
}
