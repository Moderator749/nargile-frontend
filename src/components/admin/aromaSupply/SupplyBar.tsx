import type { ReactNode } from "react";
import { FileDown, Loader2, MessageCircle, Save, X } from "lucide-react";

import type { BoxTotals } from "@/lib/aromaSupply";

export interface SupplyMessage {
  tone: "ok" | "error";
  text: string;
  /** What can be done about it: "Geri al", "Yeni liste". */
  action?: { label: string; run: () => void };
}

const n = (value: number) => value.toLocaleString("tr-TR");
const button = "inline-flex min-h-11 flex-auto items-center justify-center gap-2 rounded-lg px-2.5 py-1.5 text-center text-xs font-semibold leading-tight transition-colors disabled:cursor-not-allowed disabled:opacity-45 sm:flex-none sm:px-4 sm:text-sm";
/** On the narrowest phones the words need the room. */
const icon = "hidden h-4 w-4 shrink-0 min-[390px]:block";

/** The bar fixed to the foot of the tab: the live total, the last action's outcome and the three ways out. */
export function SupplyBar({ what, scope, aromas, totals, state, problem, message, busy, canExport, canSave, onDismiss, onPdf, onCopy, onSave }: {
  /** The brand the PDF is for, or how many. */
  what: string;
  /** The choice of brands, when there is one to make. */
  scope: ReactNode;
  aromas: number;
  totals: BoxTotals;
  /** "Kaydedilmedi", "Taslak kayıtlı · …", "TDR-… kaydedildi" */
  state: string;
  /** What stops the list from going out: shown until it is put right. */
  problem: string | null;
  message: SupplyMessage | null;
  busy: "pdf" | "draft" | null;
  canExport: boolean;
  canSave: boolean;
  onDismiss: () => void;
  onPdf: () => void;
  onCopy: () => void;
  onSave: () => void;
}) {
  const shown: SupplyMessage | null = problem ? { tone: "error", text: problem } : message;
  return (
    <section aria-label="Tedarik listesi özeti"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] shadow-[0_-12px_30px_-12px_rgba(15,23,42,0.25)] backdrop-blur dark:border-white/10 dark:bg-zinc-900/95">
      <div className="mx-auto max-w-7xl">
        <div aria-live="polite">
          {shown && (
            <p role={shown.tone === "error" ? "alert" : undefined} className={`mb-2 flex items-start gap-2 text-sm font-medium ${
              shown.tone === "error" ? "text-red-700 dark:text-red-300" : "text-emerald-800 dark:text-emerald-300"}`}>
              <span className="min-w-0 flex-1">{shown.text}</span>
              {!problem && message?.action && (
                <button type="button" onClick={message.action.run} className="shrink-0 whitespace-nowrap font-bold underline underline-offset-2">{message.action.label}</button>
              )}
              {!problem && (
                <button type="button" onClick={onDismiss} aria-label="Mesajı kapat" className="shrink-0 text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200"><X className="h-5 w-5" aria-hidden /></button>
              )}
            </p>
          )}
        </div>
        {scope}
        {/* The team chat's button floats over the screen's bottom right corner: the padding keeps the words and the buttons clear of it. */}
        <div className="flex flex-col-reverse gap-2 xl:flex-row xl:items-center xl:justify-between xl:gap-6 xl:pr-14">
          <p data-testid="supply-summary" className="min-h-12 pr-16 text-sm text-slate-600 xl:min-h-0 xl:pr-0 dark:text-zinc-400">
            <b className="text-slate-900 dark:text-white">{what}</b> · <b className="tabular-nums text-slate-900 dark:text-white">{n(aromas)}</b> aroma · Toplam{" "}
            <b className="tabular-nums text-slate-900 dark:text-white">{n(totals.total)}</b> koli{" "}
            <span className="whitespace-nowrap tabular-nums">(25GR: {n(totals[25])} · 50GR: {n(totals[50])} · 250GR: {n(totals[250])})</span>{" "}
            {state && <span className="inline-block whitespace-nowrap text-xs">{state}</span>}
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={onPdf} disabled={!canExport || busy !== null} aria-busy={busy === "pdf"} className={`${button} bg-red-600 text-white hover:bg-red-700`}>
              {busy === "pdf" ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden /> : <FileDown className={icon} aria-hidden />}
              {busy === "pdf" ? "Hazırlanıyor…" : <span className="whitespace-nowrap">PDF İndir{canExport && <span className="block font-normal sm:inline"><span className="hidden sm:inline"> ·</span> {what}</span>}</span>}
            </button>
            <button type="button" onClick={onCopy} disabled={!canExport} className={`${button} bg-emerald-700 text-white hover:bg-emerald-800`}>
              <MessageCircle className={icon} aria-hidden /> WhatsApp Metni Kopyala
            </button>
            <button type="button" onClick={onSave} disabled={!canSave || busy !== null} aria-busy={busy === "draft"}
              className={`${button} border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-white/15 dark:bg-transparent dark:text-zinc-100 dark:hover:bg-white/5`}>
              {busy === "draft" ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden /> : <Save className={icon} aria-hidden />}
              Taslak Kaydet
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
