"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { CheckCircle2, Clock, X, XCircle } from "lucide-react";

import { useMessages } from "@/components/i18n/LocaleProvider";
import { fetchMyCariPayment, type CariPayment } from "@/lib/cariPaymentsApi";
import { formatMoney } from "@/lib/format";
import { cariPaymentMessages } from "@/lib/i18n/messages/cariPayment";

/** How often, and how many times, a pending result is asked for again (PayTR's notice usually lands within seconds). */
const POLL_MS = 2_500;
const POLL_TRIES = 12;

/**
 * The outcome of the payment PayTR has just sent the customer back from. The
 * address only says where the browser went; the row — which PayTR's signed
 * notification alone decides — is what is shown, re-read until it settles.
 */
export function CariResultBanner({
  reference,
  onSettled,
  onDismiss,
}: {
  reference: string;
  onSettled: () => void;
  onDismiss: () => void;
}) {
  const m = useMessages(cariPaymentMessages).result;
  const [payment, setPayment] = useState<CariPayment | null>(null);
  const [missing, setMissing] = useState(false);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (payment && payment.status !== "pending") return;
    if (tries >= POLL_TRIES) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetchMyCariPayment(reference, controller.signal)
        .then((p) => {
          setPayment(p);
          if (p.status !== "pending") onSettled();
          else setTries((n) => n + 1);
        })
        .catch((err: unknown) => {
          if (axios.isCancel(err)) return;
          if (axios.isAxiosError(err) && err.response?.status === 404) setMissing(true);
          else setTries((n) => n + 1);
        });
    }, tries === 0 ? 0 : POLL_MS);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [reference, payment, tries, onSettled]);

  if (missing) return <Banner tone="failed" text={m.notFound} onDismiss={onDismiss} dismiss={m.dismiss} />;
  if (!payment || payment.status === "pending") {
    return (
      <Banner
        tone="pending"
        text={m.pending(reference)}
        sub={tries >= POLL_TRIES ? m.pendingLong : undefined}
        onDismiss={onDismiss}
        dismiss={m.dismiss}
      />
    );
  }
  const amount = formatMoney(payment.amount);
  return payment.status === "paid" ? (
    <Banner tone="paid" text={m.paid(reference, amount)} onDismiss={onDismiss} dismiss={m.dismiss} />
  ) : (
    <Banner
      tone="failed"
      text={m.failed(reference, amount)}
      sub={payment.failure_reason ?? undefined}
      onDismiss={onDismiss}
      dismiss={m.dismiss}
    />
  );
}

const TONES = {
  paid: { icon: CheckCircle2, cls: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200" },
  failed: { icon: XCircle, cls: "border-red-200 bg-red-50 text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200" },
  pending: { icon: Clock, cls: "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100" },
} as const;

function Banner({
  tone,
  text,
  sub,
  onDismiss,
  dismiss,
}: {
  tone: keyof typeof TONES;
  text: string;
  sub?: string;
  onDismiss: () => void;
  dismiss: string;
}) {
  const { icon: Icon, cls } = TONES[tone];
  return (
    <div role={tone === "failed" ? "alert" : "status"} className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 ${cls}`}>
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${tone === "pending" ? "motion-safe:animate-pulse" : ""}`} aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-semibold">{text}</p>
        {sub && <p className="mt-1 break-words text-xs opacity-80">{sub}</p>}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label={dismiss}
        className="-m-1 rounded-md p-1 opacity-70 transition-opacity duration-200 hover:opacity-100"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}
