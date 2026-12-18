"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import axios from "axios";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, ShieldCheck } from "lucide-react";

import { useLocale, useMessages } from "@/components/i18n/LocaleProvider";
import Link from "@/components/i18n/Link";
import { useLocalePath } from "@/components/i18n/navigation";
import { CariFrame } from "@/components/cari/CariFrame";
import { CariHistory } from "@/components/cari/CariHistory";
import { CariPaymentForm } from "@/components/cari/CariPaymentForm";
import { CariResultBanner } from "@/components/cari/CariResultBanner";
import { canUseCari, returnOutcome } from "@/lib/cariAccess";
import { fetchMyCariPayments, type CariPage, type CariPayment } from "@/lib/cariPaymentsApi";
import { getApiErrorMessage } from "@/lib/errors";
import { cariPaymentMessages } from "@/lib/i18n/messages/cariPayment";
import { useAuthStore } from "@/store/useAuthStore";
import { useAuthHydrated } from "@/store/useHasHydrated";

const noSubscription = () => () => {};
/** Inside PayTR's frame: where PayTR sends the customer back to. */
const isFramed = () => window.top !== window.self;

/**
 * "Cari Ödeme" (/account/cari-payment): a Toptan or Bayi account pays towards
 * its balance by card — one amount, a single charge, through PayTR's 3D Secure
 * page — and sees its own payments. Any other account is told the page is not
 * theirs (the server refuses them too).
 *
 * PayTR sends the browser back here with `?payment=ok|failed&ref=CARI-…`,
 * inside the payment frame: the page steps out of it first.
 */
export function CariPaymentView() {
  const m = useMessages(cariPaymentMessages);
  const locale = useLocale();
  const router = useRouter();
  const toLocale = useLocalePath();
  const params = useSearchParams();
  const hydrated = useAuthHydrated();
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const [page, setPage] = useState<CariPage | null>(null);
  const [items, setItems] = useState<CariPayment[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refused, setRefused] = useState(false);
  const [reload, setReload] = useState(0);
  // A browser fact, false while rendering on the server.
  const framed = useSyncExternalStore(noSubscription, isFramed, () => false);
  const result = returnOutcome(params);

  // Back from PayTR inside its frame: show the outcome on the whole page.
  useEffect(() => {
    if (framed && window.top) window.top.location.href = window.location.href;
  }, [framed]);

  const allowed = canUseCari(user);
  useEffect(() => {
    if (!hydrated || !token || !allowed || framed) return;
    const controller = new AbortController();
    fetchMyCariPayments(controller.signal)
      .then((list) => {
        setItems(list.items);
        setError(null);
      })
      .catch((err: unknown) => {
        if (axios.isCancel(err)) return;
        if (axios.isAxiosError(err) && err.response?.status === 403) setRefused(true);
        else setError(getApiErrorMessage(err, m.historyFailed, locale));
      });
    return () => controller.abort();
  }, [hydrated, token, allowed, framed, reload, m.historyFailed, locale]);

  const refresh = useCallback(() => setReload((n) => n + 1), []);
  const here = toLocale("/account/cari-payment");
  const dismiss = useCallback(() => router.replace(here, { scroll: false }), [router, here]);

  if (!hydrated || framed) return <main className="flex-1" aria-busy />;

  if (!user) {
    return (
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-16 text-center">
        <h1 className="text-xl font-semibold">{m.title}</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400">{m.signInToContinue}</p>
        <Link href="/login?next=/account/cari-payment" className="mt-6 inline-flex h-11 items-center rounded-lg bg-red-600 px-6 text-sm font-semibold text-white transition-colors duration-200 hover:bg-red-500">
          {m.signIn}
        </Link>
      </main>
    );
  }

  if (!allowed || refused) {
    return (
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-16 text-center">
        <Lock className="mx-auto h-8 w-8 text-slate-400" aria-hidden />
        <h1 className="mt-4 text-xl font-semibold">{m.notAllowedTitle}</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400">{m.notAllowed}</p>
        <Link href="/account" className="mt-6 inline-flex h-11 items-center rounded-lg bg-slate-900 px-6 text-sm font-semibold text-white transition-colors duration-200 hover:bg-slate-700 dark:bg-white dark:text-zinc-900">
          {m.toAccount}
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{m.title}</h1>
      <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3.5 dark:border-emerald-500/25 dark:bg-emerald-500/[0.07]">
        <p className="flex items-start gap-2 text-sm font-medium text-emerald-900 dark:text-emerald-100">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {m.lead}
        </p>
        <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 ps-6 text-xs text-emerald-800/90 dark:text-emerald-200/80">
          {m.trust.map((line) => (
            <li key={line} className="list-disc">{line}</li>
          ))}
        </ul>
      </div>

      {result && (
        <div className="mt-6">
          <CariResultBanner key={result.ref} reference={result.ref} onSettled={refresh} onDismiss={dismiss} />
        </div>
      )}

      <div className="mt-6">
        {page ? (
          <CariFrame
            page={page}
            onBack={() => {
              setPage(null);
              refresh();
            }}
          />
        ) : (
          <CariPaymentForm
            onOpened={(opened) => {
              if (result) dismiss();
              setPage(opened);
            }}
          />
        )}
      </div>

      <CariHistory items={items} error={error} />
    </main>
  );
}
