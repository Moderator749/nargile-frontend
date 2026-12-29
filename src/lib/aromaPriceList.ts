/**
 * Fiyat Listesi (/admin › Aroma Kiosk): the one-page price list a customer gets on WhatsApp — the pure
 * logic behind src/components/admin/aromaPriceList.
 *
 * One price per brand and size, read from the aromas: the prices the tablets and the İçerik Listesi
 * show, however they were entered. The purchase price is only in the worksheet's rules, and this
 * module has no way in for those.
 */
import { supplyDate } from "./aromaSupply.ts";
import { brandCaps } from "./brandCase.ts";

export type PriceGroupKey = "WHOLESALE" | "CAFE" | "RETAIL";

export interface PriceGroup {
  title: string;
  /** The heading over the prices. */
  column: string;
  /** Its part of the file name. */
  file: string;
}

export const PRICE_GROUPS: Readonly<Record<PriceGroupKey, PriceGroup>> = {
  WHOLESALE: { title: "Toptan Fiyat Listesi", column: "TOPTAN FİYAT", file: "toptan" },
  CAFE: { title: "Kafe Fiyat Listesi", column: "KAFE FİYATI", file: "kafe" },
  RETAIL: { title: "Satış Fiyat Listesi", column: "SATIŞ FİYATI", file: "satis" },
};
export const PRICE_GROUP_KEYS = Object.keys(PRICE_GROUPS) as PriceGroupKey[];

type Grid = Readonly<Record<string, Readonly<Record<string, number | null>> | undefined>>;

/** The kiosk's catalogue as this module sees it: no field of it holds a purchase price. */
export interface PriceSource {
  sizes: readonly number[];
  brands: readonly { id: number; slug: string; name: string; active: boolean }[];
  flavors: readonly {
    brand_id: number;
    visible: boolean;
    /** Perakende: branch → size → ₺ */
    prices: Grid;
    /** Toptan / Kafe → size → ₺ */
    tiers?: Grid;
  }[];
}

export interface PriceListBrand {
  name: string;
  rows: { size: number; price: number | null }[];
}

export interface PriceList {
  group: PriceGroupKey;
  normal: PriceListBrand[];
  dark: PriceListBrand[];
  /** Sizes whose aromas do not all cost the same: `price` is the one on the list. */
  mixed: { brand: string; size: number; price: number; others: number[] }[];
  /** Sizes without a price: "—", or left out. */
  unpriced: number;
}

/** The owner's own order; every other brand follows in the panel's. */
const FIRST = ["daim", "revoshi", "adalya", "rosanna", "manterra", "daim-dark", "revoshi-dark"];
const place = (slug: string): number => (FIRST.includes(slug) ? FIRST.indexOf(slug) : FIRST.length);

/** Dark leaf: "Dark" in the name, or a brand that is dark without saying so. */
const isDark = (brand: { slug: string; name: string }): boolean => brand.slug === "manterra" || /dark/i.test(brand.name);

/** "Daim" → "DAİM", "Şerbetli" → "ŞERBETLİ", but "Revoshi" → "REVOSHI": only a Turkish word takes the dotted capital. */
export const listName = (name: string): string =>
  name.replace(/\S+/g, (word) => (word.toLowerCase() === "daim" || /[çğıöşüÇĞÖŞÜ]/.test(word) ? word.toLocaleUpperCase("tr-TR") : brandCaps(word)));

/** An aroma's prices at one size: one for Toptan and Kafe, one per branch for Perakende. */
function pricesOf(flavor: PriceSource["flavors"][number], group: PriceGroupKey, size: number): number[] {
  const rows = group === "RETAIL" ? Object.values(flavor.prices) : [flavor.tiers?.[group]];
  return rows.map((row) => row?.[size] ?? 0).filter((price) => price > 0);
}

/** The different prices, the most used first; of two used alike, the higher. */
function byUse(prices: number[]): number[] {
  const uses = new Map<number, number>();
  for (const price of prices) uses.set(price, (uses.get(price) ?? 0) + 1);
  return [...uses].sort(([a, usesA], [b, usesB]) => usesB - usesA || b - a).map(([price]) => price);
}

/** One group's list: active brands that have an aroma on show, each with every size (or, `hideUnpriced`, the priced ones). */
export function buildPriceList(source: PriceSource, group: PriceGroupKey, hideUnpriced: boolean): PriceList {
  const list: PriceList = { group, normal: [], dark: [], mixed: [], unpriced: 0 };
  for (const brand of source.brands.filter((b) => b.active).sort((a, b) => place(a.slug) - place(b.slug))) {
    const aromas = source.flavors.filter((f) => f.brand_id === brand.id && f.visible);
    if (!aromas.length) continue;
    const name = listName(brand.name);
    const rows = source.sizes.map((size) => {
      const [price, ...others] = byUse(aromas.flatMap((f) => pricesOf(f, group, size)));
      if (others.length) list.mixed.push({ brand: name, size, price, others });
      return { size, price: price ?? null };
    });
    const priced = rows.filter((row) => row.price !== null);
    list.unpriced += rows.length - priced.length;
    const shown = hideUnpriced ? priced : rows;
    if (shown.length) (isDark(brand) ? list.dark : list.normal).push({ name, rows: shown });
  }
  return list;
}

/** A list of nothing but "—" is no list. */
export const hasPrices = (list: PriceList): boolean =>
  [...list.normal, ...list.dark].some((brand) => brand.rows.some((row) => row.price !== null));

/** "sultan-nargile-toptan-fiyat-listesi-20261229.pdf", the day by Turkish time. */
export const priceListFileName = (group: PriceGroupKey, at: number): string =>
  `sultan-nargile-${PRICE_GROUPS[group].file}-fiyat-listesi-${supplyDate(at).split(".").reverse().join("")}.pdf`;
