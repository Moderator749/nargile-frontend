"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { CalendarRange, Download, Search } from "lucide-react";

import { panelClass } from "@/components/admin/AdminShell";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import type { CariSegment, CariStatus } from "@/lib/cariAccess";
import {
  adminListCariPayments,
  downloadCariPayments,
  type AdminCariFilters,
  type AdminCariList,
  type AdminCariPayment,
} from "@/lib/cariPaymentsApi";
import { getApiErrorMessage } from "@/lib/errors";
import { SEEN_IS_PERSONAL, cariIsNewForMe } from "@/lib/adminSeen";
import { formatDate, formatMoney } from "@/lib/format";
import { segmentPill } from "@/lib/orderSegment";

const STATUS_FILTERS: { value: CariStatus | null; label: string }[] = [
  { value: null, label: "Tümü" },
  { value: "paid", label: "Başarılı" },
  { value: "pending", label: "Bekliyor" },
  { value: "failed", label: "Başarısız" },
];
const SEGMENT_FILTERS: { value: CariSegment | null; label: string }[] = [
  { value: null, label: "Tüm gruplar" },
  { value: "WHOLESALE", label: "Toptan" },
  { value: "DEALER", label: "Bayi" },
];
const STATUS_BADGE: Record<CariStatus, { label: string; tone: string }> = {
  paid: { label: "Başarılı", tone: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30" },
  pending: { label: "Bekliyor", tone: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-200 dark:ring-amber-500/30" },
  failed: { label: "Başarısız", tone: "bg-red-50 text-red-700 ring-red-200 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/30" },
};

function StatusPill({ p }: { p: AdminCariPayment }) {
  const b = STATUS_BADGE[p.status];
  return (
    <div className="flex flex-col items-start gap-1">
      <span className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${b.tone}`}>{b.label}</span>
      {p.test_mode && (
        <span className="inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800 dark:bg-amber-500/15 dark:text-amber-200" title="PayTR test modu: para çekilmedi, toplamlara girmez">
          Test
        </span>
      )}
      {cariIsNewForMe(p) && (
        <span title={SEEN_IS_PERSONAL} className="inline-flex rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">Yeni</span>
      )}
      {p.status === "failed" && p.failure_reason && (
        <p className="line-clamp-2 max-w-full break-words text-[11px] leading-4 text-slate-500" title={p.failure_reason}>{p.failure_reason}</p>
      )}
    </div>
  );
}

function SegmentPill({ code }: { code: CariSegment }) {
  const pill = segmentPill(code);
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ${pill.tone}`}>{pill.label}</span>;
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-white/10 dark:bg-zinc-900">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-500">{label}</p>
      <p className="mt-1 truncate text-lg font-bold tabular-nums">{value}</p>
      {sub && <p className="truncate text-xs text-slate-500 dark:text-zinc-400">{sub}</p>}
    </div>
  );
}

interface State {
  key: string;
  data: AdminCariList | null;
  error: string | null;
}

/**
 * The "Cari Ödemeler" tab of /admin/orders: Toptan and Bayi card payments
 * towards their accounts (not orders: no goods, stock or cargo). Totals count
 * paid, non-test payments only.
 */
export function AdminCariPayments({ refreshKey, onLoaded }: { refreshKey: number; onLoaded: () => void }) {
  const [status, setStatus] = useState<CariStatus | null>(null);
  const [segment, setSegment] = useState<CariSegment | null>(null);
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [state, setState] = useState<State | null>(null);
  const [more, setMore] = useState(false);
  const [exporting, setExporting] = useState<"xlsx" | "csv" | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  // The search box waits for a pause in typing.
  useEffect(() => {
    const t = setTimeout(() => setQuery(q), 350);
    return () => clearTimeout(t);
  }, [q]);

  const filters: AdminCariFilters = { status, segment, q: query, dateFrom, dateTo };
  const key = JSON.stringify([filters, refreshKey]);

  useEffect(() => {
    const controller = new AbortController();
    adminListCariPayments({ status, segment, q: query, dateFrom, dateTo }, 0, controller.signal)
      .then((data) => {
        setState({ key, data, error: null });
        // Shown with their "Yeni" marks first; only then are they marked seen.
        onLoaded();
      })
      .catch((err: unknown) => {
        if (axios.isCancel(err)) return;
        setState({ key, data: null, error: getApiErrorMessage(err, "Cari ödemeler yüklenemedi.") });
      });
    return () => controller.abort();
  }, [key, status, segment, query, dateFrom, dateTo, onLoaded]);

  const current = state?.key === key ? state : null;
  const data = current?.data ?? null;
  const hasMore = !!data && data.items.length < data.total;

  async function loadMore() {
    if (!data || more) return;
    setMore(true);
    try {
      const next = await adminListCariPayments(filters, data.items.length);
      setState((prev) => (prev && prev.key === key && prev.data ? { ...prev, data: { ...next, items: [...prev.data.items, ...next.items] } } : prev));
    } catch (err) {
      setState((prev) => (prev ? { ...prev, error: getApiErrorMessage(err, "Cari ödemeler yüklenemedi.") } : prev));
    } finally {
      setMore(false);
    }
  }

  async function exportAs(format: "xlsx" | "csv") {
    setExporting(format);
    setExportError(null);
    try {
      await downloadCariPayments(filters, format);
    } catch (err) {
      setExportError(getApiErrorMessage(err, "Dosya indirilemedi."));
    } finally {
      setExporting(null);
    }
  }

  const s = data?.summary;
  const filtered = !!(status || segment || query || dateFrom || dateTo);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label="Toplam başarılı tahsilat" value={s ? formatMoney(s.paid_total) : "—"} sub={s ? `${s.paid_count} işlem` : undefined} />
        <Stat label="Bu ay" value={s ? formatMoney(s.month_paid_total) : "—"} sub={s ? `${s.month_paid_count} başarılı tahsilat` : undefined} />
        <Stat
          label={filtered ? "Filtredeki başarılı" : "Listelenen"}
          value={s ? formatMoney(s.filtered_paid_total) : "—"}
          sub={s ? `${s.filtered_count} kayıt` : undefined}
        />
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 lg:flex-row lg:flex-wrap lg:items-center dark:border-white/10 dark:bg-zinc-900">
        <div role="group" aria-label="Durum" className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.label}
              type="button"
              aria-pressed={f.value === status}
              onClick={() => setStatus(f.value)}
              className={`h-8 shrink-0 whitespace-nowrap rounded-full px-3 text-xs font-semibold transition-colors duration-200 ${
                f.value === status
                  ? "bg-slate-900 text-white dark:bg-white dark:text-zinc-900"
                  : "text-slate-600 hover:bg-slate-100 dark:text-zinc-400 dark:hover:bg-white/5"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <select
          value={segment ?? ""}
          onChange={(e) => setSegment((e.target.value || null) as CariSegment | null)}
          aria-label="Müşteri grubu"
          className="h-9 rounded-full border border-slate-300 bg-white px-3 text-sm dark:border-white/15 dark:bg-zinc-900"
        >
          {SEGMENT_FILTERS.map((f) => (
            <option key={f.label} value={f.value ?? ""}>{f.label}</option>
          ))}
        </select>
        <label className="relative min-w-0 flex-1 lg:max-w-xs">
          <span className="sr-only">Ara</span>
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Referans, müşteri, e-posta, açıklama…"
            className="h-9 w-full rounded-full border border-slate-300 bg-white ps-9 pe-3 text-sm dark:border-white/15 dark:bg-zinc-900"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <CalendarRange className="h-4 w-4 text-slate-400" aria-hidden />
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} aria-label="Başlangıç tarihi" className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm dark:border-white/15 dark:bg-zinc-900" />
          <span className="text-slate-400">–</span>
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} aria-label="Bitiş tarihi" className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm dark:border-white/15 dark:bg-zinc-900" />
        </div>
        <div className="flex gap-2 lg:ms-auto">
          <button
            type="button"
            onClick={() => exportAs("xlsx")}
            disabled={!!exporting}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-sm font-semibold text-white transition-colors duration-200 hover:bg-emerald-500 disabled:opacity-60"
          >
            <Download className="h-4 w-4" aria-hidden /> {exporting === "xlsx" ? "Hazırlanıyor…" : "Excel İndir"}
          </button>
          <button
            type="button"
            onClick={() => exportAs("csv")}
            disabled={!!exporting}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700 transition-colors duration-200 hover:bg-slate-100 disabled:opacity-60 dark:border-white/15 dark:text-zinc-200 dark:hover:bg-white/5"
          >
            {exporting === "csv" ? "Hazırlanıyor…" : "CSV İndir"}
          </button>
        </div>
      </div>
      {exportError && <Alert variant="error">{exportError}</Alert>}

      <div className={panelClass}>
        {!current ? (
          <div className="space-y-2 p-4" aria-busy>
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="h-14 rounded-lg bg-slate-100 motion-safe:animate-pulse dark:bg-white/5" />
            ))}
          </div>
        ) : !data ? (
          <div className="p-4">
            <Alert variant="error">{current.error}</Alert>
          </div>
        ) : data.items.length === 0 ? (
          <p className="px-4 py-16 text-center text-sm text-slate-500 dark:text-zinc-400">
            {filtered ? "Bu filtrelerle cari ödeme yok." : "Henüz cari ödeme yok."}
          </p>
        ) : (
          <>
            <div className="hidden md:block">
              <table className="w-full table-fixed text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-white/10 dark:text-zinc-500">
                    <th scope="col" className="w-[12%] px-3 py-3">Tarih</th>
                    <th scope="col" className="w-[17%] px-3 py-3">Referans No</th>
                    <th scope="col" className="w-[19%] px-3 py-3">Müşteri</th>
                    <th scope="col" className="w-[11%] px-3 py-3 text-right">Tutar</th>
                    <th scope="col" className="px-3 py-3">Açıklama</th>
                    <th scope="col" className="hidden w-[14%] px-3 py-3 xl:table-cell">POS İşlem No</th>
                    <th scope="col" className="w-[13%] px-3 py-3">Durum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {data.items.map((p) => (
                    <tr key={p.id} className={`align-top transition-colors hover:bg-slate-50/80 dark:hover:bg-white/[0.02] ${cariIsNewForMe(p) ? "bg-emerald-50/40 dark:bg-emerald-500/[0.04]" : ""}`}>
                      <td className="px-3 py-3 text-xs text-slate-600 dark:text-zinc-400">
                        {formatDate(p.created_at)}
                        {p.paid_at && <p className="mt-0.5 text-[11px] text-emerald-700 dark:text-emerald-400">Ödendi {formatDate(p.paid_at)}</p>}
                      </td>
                      <td className="break-all px-3 py-3 font-mono text-[11px] font-semibold leading-4">{p.reference_code}</td>
                      <td className="px-3 py-3">
                        <p className="truncate font-medium" title={p.customer_name ?? undefined}>{p.customer_name || "—"}</p>
                        <p className="truncate text-xs text-slate-500 dark:text-zinc-500" title={p.customer_email}>{p.customer_email}</p>
                        <div className="mt-1"><SegmentPill code={p.segment_code} /></div>
                      </td>
                      <td className="px-3 py-3 text-right font-semibold tabular-nums">{formatMoney(p.amount)}</td>
                      <td className="px-3 py-3 text-slate-600 dark:text-zinc-400" title={p.description ?? undefined}>
                        <p className="line-clamp-2 break-words">{p.description || "—"}</p>
                      </td>
                      <td className="hidden break-all px-3 py-3 font-mono text-[10px] leading-4 text-slate-500 xl:table-cell">
                        {p.pos_transaction_id || p.merchant_oid}
                      </td>
                      <td className="px-3 py-3"><StatusPill p={p} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile: red-framed cards, as the order list's. */}
            <ul className="space-y-4 p-3 md:hidden">
              {data.items.map((p) => (
                <li key={p.id} className="overflow-hidden rounded-xl border-[1.5px] border-red-500 bg-white p-4 shadow-sm shadow-red-600/10 dark:border-red-500/80 dark:bg-zinc-900">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-all font-mono text-xs font-semibold">{p.reference_code}</p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-500">{formatDate(p.created_at)}</p>
                    </div>
                    <StatusPill p={p} />
                  </div>
                  <div className="mt-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{p.customer_name || p.customer_email}</p>
                      <div className="mt-1"><SegmentPill code={p.segment_code} /></div>
                    </div>
                    <p className="shrink-0 text-base font-bold tabular-nums">{formatMoney(p.amount)}</p>
                  </div>
                  {p.description && <p className="mt-2 break-words text-sm text-slate-600 dark:text-zinc-400">{p.description}</p>}
                  <p className="mt-2 break-all font-mono text-[11px] text-slate-500">POS: {p.pos_transaction_id || p.merchant_oid}</p>
                </li>
              ))}
            </ul>

            {current.error && (
              <div className="border-t border-slate-200 p-4 dark:border-white/10">
                <Alert variant="error">{current.error}</Alert>
              </div>
            )}
            {hasMore && (
              <div className="border-t border-slate-200 p-4 dark:border-white/10">
                <Button type="button" variant="secondary" onClick={loadMore} loading={more} className="sm:mx-auto sm:w-60!">
                  Daha fazla yükle ({data.items.length}/{data.total})
                </Button>
              </div>
            )}
          </>
        )}
      </div>
      <p className="text-xs text-slate-500 dark:text-zinc-400">
        Toptan ve Bayi hesaplarının sitedeki “Cari Ödeme” ekranından yaptığı tek çekim kart tahsilatları. Sipariş değildir: stok, kargo
        veya sepet içermez. Toplamlar yalnızca başarılı ve test modu dışındaki ödemeleri sayar. {SEEN_IS_PERSONAL} Başka bir
        yöneticinin bakması sizin “Yeni” işaretlerinizi ve rozetinizi değiştirmez.
      </p>
    </div>
  );
}
