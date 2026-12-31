/**
 * The worksheet as typed: an empty one, a saved row loaded back ("Cetvele
 * yükle"), and the day's rates going into it. Pure, so `npm test` reads it.
 */
import type { PricingRecord, PricingSegment } from "./pricing";
import type { PricingCurrency, VatMode } from "./pricingMath";

export type RateField = "usdRate" | "eurRate";

export interface ColumnDraft {
  key: number;
  label: string;
  segment: PricingSegment | "";
  percent: string;
  desired: string;
  /** "ERP fiyatı" (blue): a base price typed in place of the calculated one for the "uygulanacak fiyat". */
  erpPrice: string;
}

export interface SheetDraft {
  code: string;
  name: string;
  vatMode: VatMode;
  currency: PricingCurrency;
  cost: string;
  columns: ColumnDraft[];
  retailPercent: string;
  vatRate: string;
  retailDesired: string;
  retailErpPrice: string;
  /** "Uygulanacak oran (%)": added to the classes' base (ERP fiyatı, else calculated) for their price; not Mağaza Fiyatı's or retail's. */
  appliedPercent: string;
  /** Between the classes and retail, each a branch off the last class as retail is (after VAT); for reference, never sent to the site. */
  extras: ColumnDraft[];
  usdRate: string;
  eurRate: string;
  /** The rates the admin has typed into: the day's never go over them. */
  editedRates: RateField[];
  finalTry: string;
}

let nextKey = 0;
export const newColumn = (label = "", segment: PricingSegment | "" = ""): ColumnDraft => ({
  key: nextKey++,
  label,
  segment,
  percent: "",
  desired: "",
  erpPrice: "",
});

/** The price before retail every sheet starts with; renamed in its header. */
export const EXTRA_LABELS = ["Mağaza Fiyatı"];
export const defaultExtras = () => EXTRA_LABELS.map((label) => newColumn(label));

export const emptySheet = (vatMode: VatMode = "EXCL"): SheetDraft => ({
  code: "",
  name: "",
  vatMode,
  currency: "TRY",
  cost: "",
  columns: [newColumn("Bayi Fiyatı", "DEALER"), newColumn("Toptan Fiyatı", "WHOLESALE"), newColumn("Kafe Fiyatı", "CAFE")],
  retailPercent: "",
  vatRate: "20",
  retailDesired: "",
  retailErpPrice: "",
  appliedPercent: "",
  extras: defaultExtras(),
  usdRate: "",
  eurRate: "",
  editedRates: [],
  finalTry: "",
});

/** "1250.50" → "1250,5": a stored number back as the admin would type it. */
const typed = (v: string | null) => (v === null ? "" : String(Number(v)).replace(".", ","));

/**
 * A saved row back in the calculator. Product, cost and percents are the row's;
 * the rates are not: they start empty and the calculator fills in the day's
 * (`withDayRates`). The row's own stay readable beside it (lib/pricingOrigin).
 */
export function draftFrom(r: PricingRecord): SheetDraft {
  const s = r.sheet;
  return {
    code: r.product_code,
    name: r.product_name,
    vatMode: s.vat_mode,
    currency: s.currency,
    cost: typed(s.cost),
    columns: s.columns.map((c) => ({
      ...newColumn(c.label, (c.segment as PricingSegment | null) ?? ""),
      percent: typed(c.percent),
      desired: typed(c.desired),
      erpPrice: typed(c.erp_price ?? null),
    })),
    retailPercent: typed(s.retail.percent),
    vatRate: typed(s.retail.vat_rate),
    retailDesired: typed(s.retail.desired),
    retailErpPrice: typed(s.retail.erp_price ?? null),
    appliedPercent: typed(s.applied_percent ?? null),
    // A row keeps its extras; the ones it did not fill (or an older row's) start empty.
    extras: [
      ...(s.extras ?? []).map((c) => ({
        ...newColumn(c.label),
        percent: typed(c.percent),
        desired: typed(c.desired),
        erpPrice: typed(c.erp_price ?? null),
      })),
      ...defaultExtras().slice(s.extras?.length ?? 0),
    ],
    usdRate: "",
    eurRate: "",
    editedRates: [],
    finalTry: typed(s.final_try),
  };
}

/** 42.1234 → "42,1234". */
export const rateText = (v: string | number) => Number(v).toFixed(4).replace(".", ",");

/** The day's rates in the sheet, except where the admin has typed one meanwhile. */
export const withDayRates = (d: SheetDraft, day: Record<"USD" | "EUR", string | number>): SheetDraft => ({
  ...d,
  usdRate: d.editedRates.includes("usdRate") ? d.usdRate : rateText(day.USD),
  eurRate: d.editedRates.includes("eurRate") ? d.eurRate : rateText(day.EUR),
});

/** A rate typed by the admin. */
export const withTypedRate = (d: SheetDraft, field: RateField, value: string): SheetDraft => ({
  ...d,
  [field]: value,
  editedRates: d.editedRates.includes(field) ? d.editedRates : [...d.editedRates, field],
});
