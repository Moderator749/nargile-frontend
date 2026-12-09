"use client";

import { useState } from "react";
import { ArrowDown, Building2, CircleCheck, Loader2, XCircle } from "lucide-react";

import { B2B_SEGMENT_LABELS } from "@/components/auth/B2BApplicationFields";
import { SEGMENT_LABELS } from "@/components/admin/customers/CustomerLabels";
import { Alert } from "@/components/ui/Alert";
import { adminApproveB2B, adminRejectB2B } from "@/lib/adminApi";
import { APPLICATION_ANCHOR } from "@/lib/b2bGrant";
import { getApiErrorMessage } from "@/lib/errors";
import { formatDate } from "@/lib/format";
import type { B2BApplication, B2BSegment } from "@/types";

const B2B_SEGMENTS = Object.keys(B2B_SEGMENT_LABELS) as B2BSegment[];

/** The customer page's top band while an application waits: what is asked, and a jump to the decision. */
export function PendingApplicationBand({ application }: { application: B2BApplication }) {
  return (
    <div
      role="status"
      className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100"
    >
      <Building2 className="h-4 w-4 shrink-0" aria-hidden />
      <p className="min-w-0 flex-1">
        <strong className="font-semibold">Bekleyen işletme başvurusu:</strong>{" "}
        <strong className="font-semibold">{SEGMENT_LABELS[application.requested_segment]}</strong> fiyat grubu talep
        ediliyor · {application.company_title} · {formatDate(application.created_at)}
      </p>
      <a
        href={`#${APPLICATION_ANCHOR}`}
        onClick={(e) => {
          const target = document.getElementById(APPLICATION_ANCHOR);
          if (!target) return;
          e.preventDefault();
          target.scrollIntoView({ behavior: "smooth", block: "start" });
          target.querySelector<HTMLElement>("select, button")?.focus({ preventScroll: true });
        }}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-amber-600 px-3 text-sm font-semibold text-white transition-colors duration-200 hover:bg-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
      >
        <ArrowDown className="h-4 w-4" aria-hidden /> Başvuruyu incele
      </a>
    </div>
  );
}

/**
 * The pending application, decided on the customer's own page: the firm it
 * names, the requested price list (pre-selected, or the one chosen in the
 * queue), Onayla / Reddet. It calls the same endpoints as the queue, so a
 * decision here takes the application off the Müşteriler list and its count.
 */
export function ApplicationDecision({
  application,
  initialGrant,
  onDecided,
}: {
  application: B2BApplication;
  initialGrant: B2BSegment | null;
  onDecided: (decided: B2BApplication, message: string) => void;
}) {
  const requested = application.requested_segment as B2BSegment;
  const [grant, setGrant] = useState<B2BSegment>(initialGrant ?? requested);
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"approve" | "reject" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function approve() {
    if (busy) return;
    setBusy("approve");
    setError(null);
    try {
      const decided = await adminApproveB2B(application.id, grant);
      onDecided(decided, `Başvuru onaylandı: ${SEGMENT_LABELS[grant]} fiyatları tanımlandı.`);
    } catch (err) {
      setError(getApiErrorMessage(err, "Başvuru onaylanamadı."));
    } finally {
      setBusy(null);
    }
  }

  async function reject() {
    if (busy || note.trim().length < 3) return;
    setBusy("reject");
    setError(null);
    try {
      const decided = await adminRejectB2B(application.id, note.trim());
      onDecided(decided, "Başvuru reddedildi; müşteri Perakende fiyatlarında kalır.");
    } catch (err) {
      setError(getApiErrorMessage(err, "Başvuru reddedilemedi."));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div
      id={APPLICATION_ANCHOR}
      className="scroll-mt-24 space-y-4 rounded-xl border border-amber-300 bg-amber-50/60 p-4 dark:border-amber-500/30 dark:bg-amber-500/5"
    >
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-200">
          Bekleyen işletme başvurusu
        </p>
        <p className="mt-1 text-sm text-slate-900 dark:text-zinc-100">
          Talep edilen grup: <strong className="font-semibold">{SEGMENT_LABELS[requested]}</strong>
        </p>
        <p className="mt-1 text-xs text-slate-600 dark:text-zinc-400">
          {application.company_title}
          {application.tax_number ? ` · VKN/TCKN ${application.tax_number}` : ""}
          {application.tax_office ? ` · ${application.tax_office}` : ""} · {formatDate(application.created_at)}
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <label className="text-xs font-medium text-slate-600 dark:text-zinc-400">
          <span className="mb-1 block">Tanımlanacak fiyat grubu</span>
          <select
            value={grant}
            onChange={(e) => setGrant(e.target.value as B2BSegment)}
            disabled={!!busy}
            className="h-10 rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-900 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-100"
          >
            {B2B_SEGMENTS.map((s) => (
              <option key={s} value={s}>
                {B2B_SEGMENT_LABELS[s]}
                {s === requested ? " (talep)" : ""}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={() => void approve()}
          disabled={!!busy}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors duration-200 hover:bg-emerald-500 disabled:opacity-50"
        >
          {busy === "approve" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <CircleCheck className="h-4 w-4" aria-hidden />}
          Onayla
        </button>
        <button
          type="button"
          onClick={() => setRejecting((r) => !r)}
          disabled={!!busy}
          aria-expanded={rejecting}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 transition-colors duration-200 hover:bg-slate-50 disabled:opacity-50 dark:border-white/15 dark:bg-transparent dark:text-zinc-300 dark:hover:bg-white/5"
        >
          <XCircle className="h-4 w-4" aria-hidden /> Reddet
        </button>
      </div>
      {grant !== requested && (
        <p className="text-xs text-amber-800 dark:text-amber-200">
          Talep edilenden farklı bir grupla onaylanacak ({SEGMENT_LABELS[grant]}); başvuruya not düşülür.
        </p>
      )}

      {rejecting && (
        <div className="space-y-2">
          <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400">
            <span className="mb-1 block">Ret gerekçesi (müşteri görür)</span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={300}
              rows={2}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </label>
          <button
            type="button"
            onClick={() => void reject()}
            disabled={!!busy || note.trim().length < 3}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-red-600 px-3 text-sm font-semibold text-white transition-colors duration-200 hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy === "reject" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            Başvuruyu reddet
          </button>
        </div>
      )}

      {error && <Alert variant="error">{error}</Alert>}
    </div>
  );
}
