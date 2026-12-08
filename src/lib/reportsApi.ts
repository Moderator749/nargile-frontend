import { api } from "@/lib/api";
import type { DecimalString, PaymentMethod, SegmentType } from "@/types";

/**
 * Raporlar (backend app/api/v1/admin_reports.py). Money is TRY as Decimal
 * strings; percents are one-decimal Decimal strings ("44.8"). Revenue is what
 * the goods sold for: after discounts, VAT included, shipping left out.
 * Profit and margin are before VAT, on the lines whose cost is known.
 */

export interface ReportKpis {
  revenue: DecimalString;
  orders: number;
  average_order_value: DecimalString;
  revenue_excl_vat: DecimalString;
  gross_profit: DecimalString | null;
  margin_percent: DecimalString | null;
  costed_share_percent: DecimalString | null;
  estimated_cost_lines: number;
  recovered_revenue: DecimalString;
  recovered_orders: number;
}

/** Paid "Şube / Test" orders in the period: left out of every figure, on purpose. */
export interface ExcludedOrders {
  orders: number;
  amount: DecimalString;
}

export interface ReportSummary {
  period: { date_from: string; date_to: string };
  excluded: ExcludedOrders;
  previous_period: { date_from: string; date_to: string };
  current: ReportKpis;
  previous: ReportKpis;
  /** Percent against the period before; the margin in points. Null: nothing to compare with. */
  changes: {
    revenue: DecimalString | null;
    orders: DecimalString | null;
    average_order_value: DecimalString | null;
    gross_profit: DecimalString | null;
    recovered_revenue: DecimalString | null;
    margin_points: DecimalString | null;
  };
}

export type Granularity = "hour" | "day" | "week";

export interface TrendPoint {
  /** Where the bucket begins, Turkey time (ISO with offset). */
  start: string;
  revenue: DecimalString;
  orders: number;
  average_order_value: DecimalString;
}

export interface ReportTrend {
  granularity: Granularity;
  points: TrendPoint[];
}

export interface SegmentRow {
  segment: SegmentType;
  label: string;
  revenue: DecimalString;
  orders: number;
  share_percent: DecimalString;
  gross_profit: DecimalString | null;
  margin_percent: DecimalString | null;
}

export type TopBy = "product" | "category" | "brand";
export type TopSort = "quantity" | "revenue";

export interface TopRow {
  key: string;
  name: string;
  code: string | null;
  quantity: number;
  revenue: DecimalString;
  orders: number;
}

export interface PaymentMethodRow {
  payment_method: Exclude<PaymentMethod, "QUOTE">;
  placed: number;
  paid: number;
  pending: number;
  cancelled: number;
  failed: number;
  returned: number;
  revenue: DecimalString;
  conversion_percent: DecimalString | null;
  cancellation_percent: DecimalString | null;
}

export interface SlowMoverRow {
  product_id: string;
  code: string;
  name: string;
  category: string | null;
  brand: string | null;
  is_published: boolean;
  stock: number;
  stock_value: DecimalString | null;
  last_sold_at: string | null;
}

export type ProfitBy = "product" | "category";
export type ProfitSort = "profit" | "margin" | "revenue";

export interface ProfitRow {
  key: string;
  name: string;
  code: string | null;
  quantity: number;
  revenue_excl_vat: DecimalString;
  cost: DecimalString | null;
  gross_profit: DecimalString | null;
  margin_percent: DecimalString | null;
  uncosted_quantity: number;
  estimated: boolean;
  below_threshold: boolean;
}

/** A group's price paid by havale/EFT at one rate it can get (backend app.services.havale). */
export interface HavaleScenario {
  rate_percent: DecimalString;
  from_subtotal: DecimalString;
  below_subtotal: DecimalString | null;
  discount_incl_vat: DecimalString;
  discount_excl_vat: DecimalString;
  price_incl_vat: DecimalString;
  price_excl_vat: DecimalString;
  /** Net profit per unit before VAT. */
  profit: DecimalString;
  margin_percent: DecimalString | null;
  markup_percent: DecimalString | null;
}

export type MarginStatus = "loss" | "low" | "ok";

export interface TierMargin {
  segment: SegmentType;
  price_incl_vat: DecimalString | null;
  price_excl_vat: DecimalString | null;
  vat_rate_percent: DecimalString | null;
  profit: DecimalString | null;
  margin_percent: DecimalString | null;
  markup_percent: DecimalString | null;
  /** Perakende: 5% and, from ₺30,000, 7%. Kafe/Toptan/Bayi: a fixed 5% where the product's switch is on; else empty. */
  havale: HavaleScenario[];
  havale_rate_percent: DecimalString | null;
  havale_price_excl_vat: DecimalString | null;
  havale_margin_percent: DecimalString | null;
  min_margin_percent: DecimalString;
  status: MarginStatus | null;
  below_threshold: boolean;
}

export interface TierMarginRow {
  product_id: string;
  code: string;
  name: string;
  category: string | null;
  brand: string | null;
  cost: DecimalString;
  tiers: TierMargin[];
  lowest_margin_percent: DecimalString | null;
  status: MarginStatus | null;
  alert: boolean;
}

export interface MissingCostRow {
  product_id: string;
  code: string;
  name: string;
  category: string | null;
  brand: string | null;
  is_published: boolean;
  stock: number;
  sold_quantity_90d: number;
  revenue_90d: DecimalString;
}

export interface OutOfStockRow {
  product_id: string;
  variant_id: string;
  code: string;
  sku: string;
  name: string;
  /** The colour; null for a product's single "Standart" variant. */
  variant: string | null;
  category: string | null;
  brand: string | null;
  slug: string;
  /** The central stock: 0, or below 0 when oversold. */
  stock: number;
  sold_30d: number;
  sold_90d: number;
  orders_90d: number;
  last_sold_at: string | null;
}

export interface OutOfStockReport {
  /** Every match; `rows` stops at the limit. */
  total: number;
  rows: OutOfStockRow[];
}

export interface ViewedProductRow {
  product_id: string;
  code: string;
  name: string;
  slug: string;
  category: string | null;
  brand: string | null;
  is_published: boolean;
  stock: number;
  views: number;
  orders: number;
  quantity: number;
  conversion_percent: DecimalString | null;
}

export interface ViewedPageRow {
  kind: "category" | "brand" | "page";
  path: string;
  title: string;
  views: number;
}

interface ViewsMeta {
  /** The first day the shop's counter counted anything; null until the first view. */
  tracking_since: string | null;
  total_views: number;
}

export interface ViewedProductsReport extends ViewsMeta {
  rows: ViewedProductRow[];
}

export interface ViewedPagesReport extends ViewsMeta {
  rows: ViewedPageRow[];
}

export type ReportName =
  | "trend"
  | "segments"
  | "top"
  | "slow-movers"
  | "payment-methods"
  | "profitability"
  | "tier-margins"
  | "missing-costs"
  | "out-of-stock"
  | "viewed-products"
  | "viewed-pages";

type Params = Record<string, string | number | boolean>;

/** Reports can take a while on a long period; the default 15 s is the storefront's. */
const REPORT_TIMEOUT = 60_000;

async function get<T>(path: string, params: Params, signal?: AbortSignal): Promise<T> {
  const { data } = await api.get<T>(`/admin/reports/${path}`, { params, signal, timeout: REPORT_TIMEOUT });
  return data;
}

export const reportSummary = (params: Params, signal?: AbortSignal) => get<ReportSummary>("summary", params, signal);
export const reportTrend = (params: Params, signal?: AbortSignal) => get<ReportTrend>("trend", params, signal);
export const reportSegments = (params: Params, signal?: AbortSignal) => get<SegmentRow[]>("segments", params, signal);
export const reportTop = (params: Params, signal?: AbortSignal) => get<TopRow[]>("top", params, signal);
export const reportPaymentMethods = (params: Params, signal?: AbortSignal) =>
  get<PaymentMethodRow[]>("payment-methods", params, signal);
export const reportSlowMovers = (params: Params, signal?: AbortSignal) => get<SlowMoverRow[]>("slow-movers", params, signal);
export const reportProfitability = (params: Params, signal?: AbortSignal) => get<ProfitRow[]>("profitability", params, signal);
export const reportTierMargins = (params: Params, signal?: AbortSignal) => get<TierMarginRow[]>("tier-margins", params, signal);
export const reportMissingCosts = (params: Params, signal?: AbortSignal) => get<MissingCostRow[]>("missing-costs", params, signal);

export const reportOutOfStock = (params: Params, signal?: AbortSignal) =>
  get<OutOfStockReport>("out-of-stock", params, signal);
export const reportViewedProducts = (params: Params, signal?: AbortSignal) =>
  get<ViewedProductsReport>("viewed-products", params, signal);
export const reportViewedPages = (params: Params, signal?: AbortSignal) =>
  get<ViewedPagesReport>("viewed-pages", params, signal);

/** The file name the server gave, from Content-Disposition. */
function fileName(disposition: string | undefined, fallback: string): string {
  const match = disposition?.match(/filename="?([^";]+)"?/i);
  return match ? match[1] : fallback;
}

/** "Excel'e Aktar": the report as an .xlsx, saved by the browser. */
export async function downloadReport(report: ReportName, params: Params): Promise<void> {
  const response = await api.get<Blob>(`/admin/reports/export/${report}`, {
    params,
    responseType: "blob",
    timeout: REPORT_TIMEOUT,
  });
  const url = URL.createObjectURL(response.data);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName(response.headers["content-disposition"] as string | undefined, `rapor-${report}.xlsx`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  // After the click has handed the file over.
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
