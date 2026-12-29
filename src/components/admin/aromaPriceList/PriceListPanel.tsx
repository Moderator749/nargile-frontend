"use client";

import { type ReactNode, useEffect, useMemo, useState } from "react";
import { FileDown, Files, Loader2 } from "lucide-react";

import { PriceListPage } from "@/components/admin/aromaPriceList/PriceListPage";
import { PriceListPdfs } from "@/components/admin/aromaPriceList/PriceListPdfs";
import { formatPrice } from "@/lib/aromaKiosk";
import { buildPriceList, hasPrices, PRICE_GROUP_KEYS, PRICE_GROUPS, type PriceGroupKey, type PriceList, type PriceSource } from "@/lib/aromaPriceList";
import { getApiErrorMessage } from "@/lib/errors";

const TONE: Record<PriceGroupKey, { solid: string; dot: string }> = {
  WHOLESALE: { solid: "border-transparent bg-red-600 text-white hover:bg-red-700", dot: "bg-red-600" },
  CAFE: { solid: "border-transparent bg-amber-400 text-amber-950 hover:bg-amber-300", dot: "bg-amber-400" },
  RETAIL: { solid: "border-transparent bg-emerald-700 text-white hover:bg-emerald-800", dot: "bg-emerald-600" },
};
const button = "inline-flex min-h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg border px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none";
const NO_PRICES = "Bu grupta fiyatı girilmiş gramaj yok.";
const plain = "border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-white/5";

/**
 * "Fiyat Listesi": a one-page price list per customer group, to send on WhatsApp. It shows the saved
 * prices (they are changed on the first tab), read again when it opens and before every PDF: a panel
 * left open since yesterday must not send yesterday's prices.
 */
export function PriceListPanel({ open, catalog, saving, onRefresh, note }: {
  /** On another tab it draws nothing, but finishes the PDFs it has begun. */
  open: boolean;
  /** As saved. */
  catalog: PriceSource;
  /** The first tab's changes are on their way to the kiosk: a list made now could miss them. */
  saving: boolean;
  onRefresh: () => Promise<PriceSource>;
  note?: ReactNode;
}) {
  const [group, setGroup] = useState<PriceGroupKey>("WHOLESALE");
  /** On from the start: fewer rows, so larger type on the customer's phone. */
  const [hideUnpriced, setHideUnpriced] = useState(true);
  const [busy, setBusy] = useState<"one" | "all" | null>(null);
  const [job, setJob] = useState<{ lists: PriceList[]; at: number } | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  /** When the prices on screen were read. */
  const [at, setAt] = useState(() => Date.now());
  const list = useMemo(() => buildPriceList(catalog, group, hideUnpriced), [catalog, group, hideUnpriced]);
  const empty = !hasPrices(list);
  const allEmpty = useMemo(() => PRICE_GROUP_KEYS.every((g) => !hasPrices(buildPriceList(catalog, g, true))), [catalog]);

  useEffect(() => {
    if (!open) return;
    onRefresh().then(
      () => {
        setAt(Date.now());
        setMessage((now) => (now?.tone === "error" ? null : now));
      },
      (err: unknown) => setMessage({ tone: "error", text: getApiErrorMessage(err, "Güncel fiyatlar alınamadı; sayfa açıldığındaki fiyatlar görünüyor.") }),
    );
  }, [open, onRefresh]);

  async function download(groups: PriceGroupKey[]) {
    setMessage(null);
    setBusy(groups.length > 1 ? "all" : "one");
    try {
      const fresh = await onRefresh();
      const now = Date.now();
      setAt(now);
      const lists = groups.map((g) => buildPriceList(fresh, g, hideUnpriced)).filter(hasPrices);
      if (lists.length) return setJob({ lists, at: now });
      setBusy(null);
      setMessage({ tone: "error", text: NO_PRICES });
    } catch (err) {
      setBusy(null);
      setMessage({ tone: "error", text: getApiErrorMessage(err, "Güncel fiyatlar alınamadı, PDF hazırlanmadı. Tekrar deneyin.") });
    }
  }

  function finished(ok: boolean) {
    setMessage(!ok ? { tone: "error", text: "PDF hazırlanamadı. Tekrar deneyin." }
      : { tone: "ok", text: job && job.lists.length > 1
        ? `${job.lists.length} liste ayrı ayrı indirildi. Tarayıcı birden fazla dosya için izin isterse izin verin.`
        : `${PRICE_GROUPS[job?.lists[0].group ?? group].title} indirildi.` });
    setJob(null);
    setBusy(null);
  }

  return (
    <>
      {open && (
        <div data-testid="price-list-panel">
          {note}
          <div role="tablist" aria-label="Fiyat grubu" className="mb-3 grid grid-cols-3 gap-2 lg:inline-grid">
            {PRICE_GROUP_KEYS.map((key) => {
              const [name, ...rest] = PRICE_GROUPS[key].title.split(" ");
              const on = key === group;
              return (
                <button key={key} type="button" role="tab" aria-selected={on} onClick={() => setGroup(key)}
                  className={`flex min-h-12 items-center justify-center gap-2.5 rounded-xl border px-2 py-2 text-sm font-bold leading-tight transition-colors sm:px-5 ${on ? TONE[key].solid : plain}`}>
                  <span aria-hidden className={`hidden h-3 w-3 shrink-0 rounded-full sm:block ${on ? "bg-current" : TONE[key].dot}`} />
                  <span><span className="block lg:inline">{name}</span> <span className="text-xs font-semibold lg:text-sm lg:font-bold">{rest.join(" ")}{key === "RETAIL" && " (Perakende)"}</span></span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium text-slate-700 dark:text-zinc-200">
              <button type="button" role="switch" aria-checked={hideUnpriced} aria-label="Fiyatsız satırları gizle" onClick={() => setHideUnpriced(!hideUnpriced)}
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${hideUnpriced ? "bg-slate-900 dark:bg-white" : "bg-slate-300 dark:bg-white/20"}`}>
                <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform motion-reduce:transition-none dark:bg-zinc-900 ${hideUnpriced ? "translate-x-5" : ""}`} />
              </button>
              <span>Fiyatsız satırları gizle <span className="tabular-nums text-slate-500 dark:text-zinc-400">({list.unpriced})</span></span>
            </label>
            <div className="flex w-full gap-2 sm:w-auto">
              <button type="button" onClick={() => void download([group])} disabled={empty || saving || busy !== null} aria-busy={busy === "one"} className={`${button} ${TONE[group].solid}`}>
                {busy === "one" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <FileDown className="h-4 w-4" aria-hidden />}
                {busy === "one" ? "Hazırlanıyor…" : "PDF İndir"}
              </button>
              <button type="button" onClick={() => void download(PRICE_GROUP_KEYS)} disabled={allEmpty || saving || busy !== null} aria-busy={busy === "all"} className={`${button} ${plain}`}>
                {busy === "all" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Files className="h-4 w-4" aria-hidden />}
                {busy === "all" ? "Hazırlanıyor…" : "3 Listeyi İndir"}
              </button>
            </div>
          </div>

          <p aria-live="polite" className={`my-2 min-h-5 text-sm font-medium sm:text-end ${message?.tone === "error" ? "text-red-700 dark:text-red-300" : "text-emerald-800 dark:text-emerald-300"}`}>
            {message?.text}
          </p>
          {list.mixed.length > 0 && (
            <p role="status" className="mb-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
              Bu gramajlarda her aromanın fiyatı aynı değil; listede en çok kullanılan fiyat yazıyor:{" "}
              {list.mixed.map((m) => `${m.brand} ${m.size} GR ${formatPrice(m.price)} (${m.others.map(formatPrice).join(", ")} olan da var)`).join(" · ")}
            </p>
          )}

          {empty ? (
            <p className="rounded-2xl border border-dashed border-slate-300 px-4 py-14 text-center text-sm text-slate-500 dark:border-white/15 dark:text-zinc-400">{NO_PRICES}</p>
          ) : (
            <div className="rounded-2xl sm:bg-slate-200 sm:p-6 sm:dark:bg-white/10">
              <div className="mx-auto max-w-[210mm] rounded-sm bg-white p-2.5 shadow-sm [color-scheme:light] sm:p-[5.7%]">
                <div className="[container-type:inline-size]"><PriceListPage list={list} at={at} unit="calc(100cqw / 186)" /></div>
              </div>
            </div>
          )}
        </div>
      )}
      {job && <PriceListPdfs lists={job.lists} at={job.at} onDone={finished} />}
    </>
  );
}
