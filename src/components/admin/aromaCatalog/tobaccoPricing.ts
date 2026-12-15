/**
 * Tütün Fiyat Cetveli — ön yüz hesabı (kiosk ve nargilemalzemesi.com'da birebir aynı dosya; sunucuda
 * kiosk backend/app/tobacco_pricing.py). nargilemalzemesi "Fiyat Hesaplama Cetveli"nin zinciri:
 * Alış → +Toptan % → +Kafe % → +Perakende %, KDV bir kez. Kademe fiyatları KDV dahil; Toptan/Kafe kuruşu
 * yarım kuruş yukarı, Perakende tam liraya yukarı yuvarlanır. Kayan nokta yok: BigInt kesirlerle kesin hesap.
 *
 * Elle son fiyat (override): bir kademeye elle yazılan fiyat o kademenin sonucu olur; boşsa hesaplanan geçerli.
 * Elle fiyat zinciri BESLEMEZ (nargilemalzemesi cetvelindeki "uygulanacak fiyat" gibi). Perakende elle de
 * girilse tam liraya yukarı yuvarlanır.
 */

export type VatMode = "EXCL" | "INCL";
export const VAT_RATES = [0, 1, 10, 20] as const;
export const TIER_KEYS = ["WHOLESALE", "CAFE"] as const;
export type TierKey = (typeof TIER_KEYS)[number];
export const TIER_NAMES: Record<TierKey | "RETAIL", string> = { WHOLESALE: "Toptan", CAFE: "Kafe", RETAIL: "Perakende" };

/** Cetvel satırı (ondalıklar metin: "57,5" da "57.5" de olur). */
export interface PriceRule {
  cost: string;
  vat_mode: VatMode;
  vat_rate: number;
  wholesale_pct: string;
  cafe_pct: string;
  retail_pct: string;
  /** Elle son fiyat (KDV dahil); "" = hesaplanan geçerli. */
  wholesale_price: string;
  cafe_price: string;
  retail_price: string;
}

export const OVERRIDE_FIELD = { WHOLESALE: "wholesale_price", CAFE: "cafe_price", RETAIL: "retail_price" } as const;

export interface RuleFigures {
  WHOLESALE: number;
  CAFE: number;
  RETAIL: number;
}

/** "1.250,5" / "1250.5" / "12,5" → BigInt (×10^places); geçersizse null. */
function scaled(raw: string, places: number): bigint | null {
  let t = String(raw ?? "").trim().replace(/\s|₺|%/g, "");
  if (!t) return null;
  if (/,\d+$/.test(t)) t = t.replace(/\./g, "").replace(",", ".");
  // "1.130" Türkçe binlik: yalnızca en çok 2 ondalıklı alanlarda (fiyat, yüzde) — orada 3 haneli ondalık zaten
  // geçersiz. Alış 4 ondalık alır: "0.375" ondalık kalır.
  else if (places <= 2 && /^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  else t = t.replace(/,/g, "");
  const m = /^(-)?(\d+)(?:\.(\d+))?$/.exec(t);
  if (!m || (m[3] && m[3].length > places)) return null;
  const frac = (m[3] ?? "").padEnd(places, "0");
  const v = BigInt(m[2]) * BigInt(10) ** BigInt(places) + BigInt(frac || "0");
  return m[1] ? -v : v;
}

const toNumber = (n: bigint, places: number) => Number(n) / 10 ** places;

/** num/den, yarım yukarı `places` haneye (pozitif değerler). */
function roundHalfUp(num: bigint, den: bigint, places: number): bigint {
  const s = BigInt(10) ** BigInt(places);
  return (num * s * BigInt(2) + den) / (den * BigInt(2));
}

function ceilDiv(num: bigint, den: bigint): bigint {
  return (num + den - BigInt(1)) / den;
}

/** Kuralın geçersiz alanı varsa açıklaması, yoksa null (sunucunun 422'siyle aynı sınırlar). */
export function ruleProblem(rule: PriceRule): string | null {
  const cost = scaled(rule.cost, 4);
  if (cost === null || cost <= BigInt(0) || cost > BigInt(1000000) * BigInt(10000)) return "Alış fiyatı 0'dan büyük, en çok 4 ondalık olmalı";
  if (!(VAT_RATES as readonly number[]).includes(rule.vat_rate)) return "KDV 0, 1, 10 ya da 20 olmalı";
  for (const [label, v] of [["Toptan", rule.wholesale_pct], ["Kafe", rule.cafe_pct], ["Perakende", rule.retail_pct]] as const) {
    const p = scaled(v || "0", 2);
    if (p === null || p <= -BigInt(10000) || p > BigInt(1000000)) return `${label} % -100'den büyük, en çok 2 ondalık olmalı`;
  }
  for (const [label, v] of [["Toptan", rule.wholesale_price], ["Kafe", rule.cafe_price], ["Perakende", rule.retail_price]] as const) {
    if (!v || !v.trim()) continue;
    const p = scaled(v, 2);
    if (p === null || p <= BigInt(0) || p > BigInt(100000000)) return `${label} elle fiyatı 0'dan büyük, en çok 2 ondalık olmalı`;
  }
  return null;
}

/** KDV dahil Toptan / Kafe / Perakende; kural geçersizse null. */
export function computeRule(rule: PriceRule): RuleFigures | null {
  if (ruleProblem(rule)) return null;
  const cost = scaled(rule.cost, 4)!;
  const pct = (v: string) => BigInt(10000) + scaled(v || "0", 2)!;          // (1 + p/100) × 10 000
  let num = cost * (rule.vat_mode === "EXCL" ? BigInt(100 + rule.vat_rate) : BigInt(100));
  let den = BigInt(10000) * BigInt(100);
  num *= pct(rule.wholesale_pct); den *= BigInt(10000);
  const wholesale = roundHalfUp(num, den, 2);
  num *= pct(rule.cafe_pct); den *= BigInt(10000);
  const cafe = roundHalfUp(num, den, 2);
  num *= pct(rule.retail_pct); den *= BigInt(10000);
  const retail = ceilDiv(num, den);
  return { WHOLESALE: toNumber(wholesale, 2), CAFE: toNumber(cafe, 2), RETAIL: Number(retail) };
}

/** Elle girilmiş (boş olmayan) kademeler. */
export function overriddenTiers(rule: PriceRule): Set<keyof RuleFigures> {
  return new Set((Object.keys(OVERRIDE_FIELD) as (keyof RuleFigures)[]).filter((t) => (rule[OVERRIDE_FIELD[t]] ?? "").trim() !== ""));
}

/** Geçerli son fiyatlar: elle girilen varsa o (Perakende tam liraya yukarı), yoksa hesaplanan. Geçersizse null. */
export function finalRule(rule: PriceRule): RuleFigures | null {
  const auto = computeRule(rule);
  if (!auto) return null;
  const out = { ...auto };
  for (const t of overriddenTiers(rule)) {
    const v = scaled(rule[OVERRIDE_FIELD[t]], 2)!;
    out[t] = t === "RETAIL" ? Number(ceilDiv(v, BigInt(100))) : toNumber(v, 2);
  }
  return out;
}

export const EMPTY_RULE: PriceRule = {
  cost: "", vat_mode: "EXCL", vat_rate: 20, wholesale_pct: "", cafe_pct: "", retail_pct: "",
  wholesale_price: "", cafe_price: "", retail_price: "",
};

/** Sunucuya giden biçim: ondalık nokta, boş yüzde = "0". */
export function ruleForServer(rule: PriceRule) {
  const norm = (v: string, places: number) => {
    const n = scaled(v || "0", places);
    if (n === null) return "0";
    const neg = n < BigInt(0);
    const abs = neg ? -n : n;
    const s = BigInt(10) ** BigInt(places);
    const frac = (abs % s).toString().padStart(places, "0").replace(/0+$/, "");
    return `${neg ? "-" : ""}${abs / s}${frac ? `.${frac}` : ""}`;
  };
  const manual = (v: string | undefined) => (v && v.trim() ? norm(v, 2) : null);
  return {
    cost: norm(rule.cost, 4), vat_mode: rule.vat_mode, vat_rate: rule.vat_rate,
    wholesale_pct: norm(rule.wholesale_pct, 2), cafe_pct: norm(rule.cafe_pct, 2), retail_pct: norm(rule.retail_pct, 2),
    wholesale_price: manual(rule.wholesale_price), cafe_price: manual(rule.cafe_price), retail_price: manual(rule.retail_price),
  };
}
