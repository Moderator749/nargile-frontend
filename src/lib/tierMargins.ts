/**
 * "Fiyat Grubu Marjları": how a cell is read and said. Pure (no "@/" imports),
 * so `npm test` reads it as it is.
 *
 * The figures come from the backend (app.services.havale — the rule checkout
 * charges): a group's list price, after and before VAT, its net profit per
 * unit (before VAT, always), its margin on the price ("Brüt Marj") and on the
 * cost ("Maliyet Üzeri", the Cetvel's), and every havale price it can be paid
 * at — Perakende 5% and, from ₺30,000, 7%; Kafe / Toptan / Bayi a fixed 5%
 * only where the product's switch for that group is on.
 */

export type Segment = "RETAIL" | "CAFE" | "WHOLESALE" | "DEALER";
export type PriceMode = "incl" | "excl";
export type RatioMode = "margin" | "markup";
export type MarginStatus = "loss" | "low" | "ok";

export const SEGMENTS: readonly { segment: Segment; label: string }[] = [
  { segment: "RETAIL", label: "Perakende" },
  { segment: "CAFE", label: "Kafe" },
  { segment: "WHOLESALE", label: "Toptan" },
  { segment: "DEALER", label: "Bayi" },
];

/** Each group's minimum margin by default (the backend's DEFAULT_MIN_MARGINS). */
export const DEFAULT_MINIMUMS: Record<Segment, number> = { RETAIL: 20, CAFE: 15, WHOLESALE: 10, DEALER: 5 };

export const STATUS_LABEL: Record<MarginStatus, string> = { loss: "Zararda", low: "Düşük Marj", ok: "Uygun" };

export const PRICE_MODE_LABEL: Record<PriceMode, string> = { incl: "KDV Dahil (ERP)", excl: "KDV Hariç" };
export const RATIO_MODE_LABEL: Record<RatioMode, string> = { margin: "Brüt Marj", markup: "Maliyet Üzeri" };

type Num = string | number | null | undefined;

export interface Scenario {
  rate_percent: string;
  from_subtotal: string;
  below_subtotal: string | null;
  discount_incl_vat: string;
  discount_excl_vat: string;
  price_incl_vat: string;
  price_excl_vat: string;
  profit: string;
  margin_percent: string | null;
  markup_percent: string | null;
}

export interface Cell {
  price_incl_vat: string | null;
  price_excl_vat: string | null;
  profit: string | null;
  margin_percent: string | null;
  markup_percent: string | null;
  havale: Scenario[];
  status: MarginStatus | null;
}

const ONE = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const WHOLE = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });
const KURUS = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const MINUS = "−";
const DASH = "—";

const isNone = (v: Num) => v === null || v === undefined || v === "";

/** "%13,6"; a margin under 0 "−%4,2". */
export function percent(value: Num): string {
  if (isNone(value)) return DASH;
  const n = Number(value);
  return n < 0 ? `${MINUS}%${ONE.format(-n)}` : `%${ONE.format(n)}`;
}

/** A markup on cost, signed as the Cetvel writes it: "+%21,9". */
export function signedPercent(value: Num): string {
  if (isNone(value)) return DASH;
  const n = Number(value);
  return `${n < 0 ? MINUS : "+"}%${ONE.format(Math.abs(n))}`;
}

/**
 * Net profit per unit, whole lira and signed: "+631 TL", "−12 TL"; from
 * ₺10,000 in thousands ("+12,3 bin TL") so a cell keeps its width. The
 * working (ⓘ) has the figure to the kuruş.
 */
export function signedLira(value: Num): string {
  if (isNone(value)) return DASH;
  const n = Math.round(Number(value));
  const sign = n < 0 ? MINUS : "+";
  const abs = Math.abs(n);
  return abs >= 10_000 ? `${sign}${ONE.format(abs / 1000)} bin TL` : `${sign}${WHOLE.format(abs)} TL`;
}

/** To the kuruş: "4.631,25 TL". */
export function lira(value: Num): string {
  if (isNone(value)) return DASH;
  const n = Number(value);
  return `${n < 0 ? MINUS : ""}${KURUS.format(Math.abs(n))} TL`;
}

/** The ratio the bar's switch asks for: margin on the price, or markup on the cost. */
export function ratioOf(figures: { margin_percent: string | null; markup_percent: string | null }, mode: RatioMode): string {
  return mode === "margin" ? percent(figures.margin_percent) : signedPercent(figures.markup_percent);
}

/** The price the bar's switch asks for: after VAT (as the ERP keeps it) or before. */
export function priceOf(figures: { price_incl_vat: string | null; price_excl_vat: string | null }, mode: PriceMode): string {
  return lira(mode === "incl" ? figures.price_incl_vat : figures.price_excl_vat);
}

/** "Havale (%5)", "≥30.000 TL (%7)": which discount a badge has taken off. */
export function havaleLabel(s: Scenario, retailStep: boolean): string {
  const rate = `%${WHOLE.format(Number(s.rate_percent))}`;
  return retailStep ? `≥${WHOLE.format(Number(s.from_subtotal))} TL (${rate})` : `Havale (${rate})`;
}

/**
 * The cell's working, line by line: cost → price → (havale) → net profit →
 * margin and markup. With a scenario, the price paid by havale; without, the
 * list price.
 */
export function breakdown(cost: Num, cell: Cell, scenario?: Scenario): { label: string; value: string }[] {
  const rows = [
    { label: "Maliyet (KDV hariç)", value: lira(cost) },
    { label: "Satış (KDV hariç)", value: lira(cell.price_excl_vat) },
  ];
  if (scenario) {
    rows.push({
      label: `Havale İndirimi (${MINUS}%${WHOLE.format(Number(scenario.rate_percent))})`,
      value: `${MINUS}${lira(scenario.discount_excl_vat)}`,
    });
    rows.push({ label: "Havale ile Satış (KDV hariç)", value: lira(scenario.price_excl_vat) });
  }
  const figures = scenario ?? cell;
  rows.push(
    { label: "Net Kâr", value: lira(figures.profit) },
    { label: "Brüt Marj", value: percent(figures.margin_percent) },
    { label: "Maliyet Üzeri", value: signedPercent(figures.markup_percent) },
  );
  return rows;
}

/** The query the bar's minimums make (only those changed from the default). */
export function minimumParams(minimums: Record<Segment, number>): Record<string, number> {
  const key: Record<Segment, string> = { RETAIL: "min_retail", CAFE: "min_cafe", WHOLESALE: "min_wholesale", DEALER: "min_dealer" };
  return Object.fromEntries(
    SEGMENTS.filter(({ segment }) => minimums[segment] !== DEFAULT_MINIMUMS[segment]).map(({ segment }) => [key[segment], minimums[segment]]),
  );
}
