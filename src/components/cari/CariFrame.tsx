"use client";

import { useEffect, useRef } from "react";
import Script from "next/script";
import { ArrowLeft, Lock } from "lucide-react";

import { useMessages } from "@/components/i18n/LocaleProvider";
import type { CariPage } from "@/lib/cariPaymentsApi";
import { formatMoney } from "@/lib/format";
import { cariPaymentMessages } from "@/lib/i18n/messages/cariPayment";

/**
 * PayTR's 3D Secure page for a cari payment, sized by PayTR's own
 * iframeResizer (as checkout's PaytrFrame). When the customer finishes, PayTR
 * sends the frame back to /account/cari-payment, which steps out of the frame
 * and shows what PayTR's notification decided.
 */
export function CariFrame({ page, onBack }: { page: CariPage; onBack: () => void }) {
  const m = useMessages(cariPaymentMessages);
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (window.iFrameResize && frame.current) window.iFrameResize({}, frame.current);
  }, [page.token]);

  return (
    <section aria-labelledby="cari-frame-heading" className="w-full">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id="cari-frame-heading" className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <Lock className="h-5 w-5 text-emerald-600" aria-hidden /> {m.frameHeading}
          </h2>
          <p className="mt-1 break-all text-sm text-slate-600 dark:text-zinc-400">
            {m.reference} <span className="font-mono font-semibold">{page.reference_code}</span> · {m.amountDue}{" "}
            <strong className="font-mono">{formatMoney(page.amount)}</strong>
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-slate-600 ring-1 ring-inset ring-slate-300 transition-colors duration-200 hover:bg-slate-50 dark:text-zinc-300 dark:ring-white/15 dark:hover:bg-white/5"
        >
          <ArrowLeft className="h-4 w-4 rtl:-scale-x-100" aria-hidden /> {m.back}
        </button>
      </div>

      {page.test_mode && (
        <p className="mt-4 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 ring-1 ring-inset ring-amber-200 dark:bg-amber-500/10 dark:text-amber-100 dark:ring-amber-500/30">
          {m.testMode}
        </p>
      )}

      <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-white/10">
        <iframe
          ref={frame}
          id="paytriframe"
          title={m.frameTitle}
          src={page.iframe_url}
          className="block min-h-[640px] w-full border-0"
          scrolling="no"
          allow="payment"
        />
      </div>
      <p className="mt-3 text-center text-xs text-slate-500 dark:text-zinc-400">{m.secureNote}</p>

      <Script
        src="https://www.paytr.com/js/iframeResizer.min.js"
        strategy="afterInteractive"
        onReady={() => {
          if (window.iFrameResize && frame.current) window.iFrameResize({}, frame.current);
        }}
      />
    </section>
  );
}
