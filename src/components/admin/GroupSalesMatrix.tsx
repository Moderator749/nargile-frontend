import { SALES_GROUPS, SALES_PERIODS, salesCell } from "@/lib/groupSales";
import type { AdminDashboardData } from "@/types";

const PAD = "px-3 py-3 xl:px-5";
/**
 * The group names stay put while the periods scroll under them, so every cell
 * has a solid background and its own borders (a collapsed table's lines are
 * painted below a sticky cell). 6rem wide on a phone: the scroller's `scroll-pl-24`.
 */
const STICKY = "sticky left-0 z-10 w-24 border-r text-left";
const HEAD = "bg-white dark:bg-zinc-900";
const ROW = "border-t border-slate-100 bg-white dark:border-white/5 dark:bg-zinc-900";
const TOTAL_ROW = "border-t-2 border-emerald-300 bg-emerald-50 dark:border-emerald-500/50 dark:bg-emerald-950";
/** "X sipariş", 1–2 px under the amount at every width. Same line height sold or not, so a row's lines stay level. */
const COUNT = "mt-0.5 block text-[13px]/5";
const COUNT_SOLD = "text-slate-700 xl:text-sm dark:text-zinc-200";
const COUNT_IDLE = "text-slate-500 dark:text-zinc-400";

/**
 * "Müşteri Grubu Bazlı Satış Özeti": the paid orders of each period, one row
 * per customer group and Toplam under them. On a phone the periods scroll
 * sideways and stop at a column's edge, so no amount is left cut in half.
 */
export function GroupSalesMatrix({ sales }: { sales: AdminDashboardData["group_sales"] | null | undefined }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm dark:border-emerald-500/25 dark:bg-zinc-900 dark:shadow-none">
      <h2
        id="group-sales-heading"
        className="border-b border-emerald-200 bg-emerald-100/70 px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-emerald-900 xl:px-5 dark:border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-100"
      >
        Müşteri Grubu Bazlı Satış Özeti
      </h2>
      <div className="snap-x scroll-pl-24 overflow-x-auto">
        <table aria-labelledby="group-sales-heading" className="w-full border-separate border-spacing-0">
          <thead>
            <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400">
              <th scope="col" className={`${PAD} ${STICKY} ${HEAD} border-r-slate-200 dark:border-r-white/10`}>
                Müşteri Grubu
              </th>
              {SALES_PERIODS.map((p) => (
                <th key={p.key} scope="col" title={p.hint} className={`${PAD} ${HEAD} w-29 snap-start text-right xl:w-1/5`}>
                  {p.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SALES_GROUPS.map(({ group, label }) => {
              const total = group === "TOTAL";
              const row = total ? TOTAL_ROW : ROW;
              return (
                <tr key={group}>
                  <th
                    scope="row"
                    className={`${PAD} ${STICKY} ${row} text-sm ${
                      total
                        ? "border-r-emerald-200 font-bold text-emerald-950 dark:border-r-emerald-500/25 dark:text-emerald-50"
                        : "border-r-slate-200 font-semibold dark:border-r-white/10"
                    }`}
                  >
                    {label}
                  </th>
                  {SALES_PERIODS.map((p) => {
                    const cell = salesCell(sales, p.key, group);
                    const strong = cell.idle ? "" : total ? "font-bold" : "font-semibold";
                    return (
                      <td
                        key={p.key}
                        className={`${PAD} ${row} whitespace-nowrap text-right tabular-nums ${cell.idle ? "text-slate-400 dark:text-zinc-500" : ""}`}
                      >
                        <span className={`block font-mono text-sm xl:text-base ${strong}`}>{cell.amount}</span>
                        <span className={`${COUNT} ${cell.idle ? COUNT_IDLE : `${COUNT_SOLD} ${total ? "font-semibold" : "font-medium"}`}`}>
                          {cell.count === null ? "…" : <><span className={strong}>{cell.count}</span> sipariş</>}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
