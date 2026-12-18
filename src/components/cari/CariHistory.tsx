"use client";

import { useLocale, useMessages } from "@/components/i18n/LocaleProvider";
import { CariStatusBadge } from "@/components/cari/CariStatusBadge";
import { Alert } from "@/components/ui/Alert";
import type { CariPayment } from "@/lib/cariPaymentsApi";
import { formatDate, formatMoney } from "@/lib/format";
import { INTL_LOCALE } from "@/lib/i18n/messages";
import { cariPaymentMessages } from "@/lib/i18n/messages/cariPayment";

/** The account's own cari payments: a table on wide screens, cards on a phone. */
export function CariHistory({ items, error }: { items: CariPayment[] | null; error: string | null }) {
  const m = useMessages(cariPaymentMessages);
  const intl = INTL_LOCALE[useLocale()];

  return (
    <section aria-labelledby="cari-history-heading" className="mt-10">
      <h2 id="cari-history-heading" className="text-lg font-bold tracking-tight">{m.history}</h2>
      <div className="mt-4">
        {error ? (
          <Alert variant="error">{error}</Alert>
        ) : items === null ? (
          <div className="h-40 rounded-2xl bg-slate-100 motion-safe:animate-pulse dark:bg-white/5" aria-busy />
        ) : items.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 px-4 py-10 text-center text-sm text-slate-500 dark:border-white/15 dark:text-zinc-400">
            {m.historyEmpty}
          </p>
        ) : (
          <>
            <div className="hidden overflow-hidden rounded-2xl border border-slate-200 sm:block dark:border-white/10">
              <table className="w-full table-fixed text-sm">
                <thead className="bg-slate-50 text-start text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-white/[0.03] dark:text-zinc-500">
                  <tr>
                    <th scope="col" className="w-[20%] px-4 py-3 text-start">{m.columns.date}</th>
                    <th scope="col" className="w-[28%] px-4 py-3 text-start">{m.columns.reference}</th>
                    <th scope="col" className="px-4 py-3 text-start">{m.columns.description}</th>
                    <th scope="col" className="w-[17%] px-4 py-3 text-end">{m.columns.amount}</th>
                    <th scope="col" className="w-[14%] px-4 py-3 text-start">{m.columns.status}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {items.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-zinc-400">{formatDate(p.created_at, intl)}</td>
                      <td className="truncate px-4 py-3 font-mono text-xs font-semibold" title={p.reference_code}>{p.reference_code}</td>
                      <td className="truncate px-4 py-3 text-slate-600 dark:text-zinc-400" title={p.description ?? undefined}>{p.description || "—"}</td>
                      <td className="px-4 py-3 text-end font-semibold tabular-nums">{formatMoney(p.amount)}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          <CariStatusBadge status={p.status} />
                          {p.test_mode && <CariStatusBadge status="pending" label={m.test} />}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="space-y-3 sm:hidden">
              {items.map((p) => (
                <li key={p.id} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-zinc-900">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-all font-mono text-xs font-semibold">{p.reference_code}</p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-500">{formatDate(p.created_at, intl)}</p>
                    </div>
                    <CariStatusBadge status={p.status} />
                  </div>
                  <div className="mt-3 flex items-end justify-between gap-3">
                    <p className="min-w-0 break-words text-sm text-slate-600 dark:text-zinc-400">{p.description || "—"}</p>
                    <p className="shrink-0 font-semibold tabular-nums">{formatMoney(p.amount)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
