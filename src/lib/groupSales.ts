import type { AdminDashboardData, DashboardPeriod, GroupSalesRow } from "@/types";

import { formatMoney } from "./format.ts";
import { formatCount } from "./reportFormat.ts";

/*
 * Genel Bakış's "Müşteri Grubu Bazlı Satış Özeti": its columns, its rows and
 * what a cell says. Every figure is the server's, Toplam included; nothing is
 * added up here.
 */

export const SALES_PERIODS: readonly { key: DashboardPeriod; label: string; hint: string }[] = [
  { key: "daily", label: "Günlük", hint: "Bugün 00:00'dan bu yana" },
  { key: "weekly", label: "Haftalık", hint: "Pazartesiden bu yana" },
  { key: "monthly", label: "Aylık", hint: "Ayın 1'inden bu yana" },
  { key: "yearly", label: "Yıllık", hint: "1 Ocak'tan bu yana" },
];

export const SALES_GROUPS: readonly { group: GroupSalesRow["group"]; label: string }[] = [
  { group: "DEALER", label: "Bayi" },
  { group: "WHOLESALE", label: "Toptan" },
  { group: "CAFE", label: "Kafe" },
  { group: "RETAIL", label: "Perakende" },
  { group: "TOTAL", label: "Toplam" },
];

/** A cell's amount ("3.236,50 TL") and number of orders ("2"); "…" and null until the figures are here. */
export function salesCell(
  sales: AdminDashboardData["group_sales"] | null | undefined,
  period: DashboardPeriod,
  group: GroupSalesRow["group"],
): { amount: string; count: string | null; idle: boolean } {
  const row = sales?.[period].find((r) => r.group === group);
  if (!row) return { amount: "…", count: null, idle: true };
  return {
    amount: formatMoney(row.net_total),
    count: formatCount(row.order_count),
    // No order and no money: drawn paler, so the rows that sold stand out.
    idle: row.order_count === 0 && Number(row.net_total) === 0,
  };
}
