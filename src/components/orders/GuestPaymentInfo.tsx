"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { CheckCircle2, Clock, Loader2, XCircle } from "lucide-react";

import { useMessages } from "@/components/i18n/LocaleProvider";
import { BankAccountList, CopyButton } from "@/components/payment/BankAccounts";
import { api } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import { ordersMessages } from "@/lib/i18n/messages/orders";
import type { BankAccount } from "@/types";

/** GET /orders/payment-info: payment facts only, never who ordered or where it goes. */
interface PaymentInfo {
  order_number: string;
  state: "awaiting" | "paid" | "cancelled" | "other";
  amount: string;
  deadline: string | null;
  banks: Omit<BankAccount, "is_active" | "sort_order">[];
}

type Load = { kind: "loading" } | { kind: "invalid" } | { kind: "error" } | { kind: "ok"; info: PaymentInfo };

/**
 * A guest's havale summary, from the signed link in the reminder SMS / e-mail
 * (backend app.services.payment_info): the order number, the amount, the
 * accounts with a copy button, the status and the time left — no sign-in.
 */
export function GuestPaymentInfo({ token }: { token: string }) {
  const t = useMessages(ordersMessages);
  const p = t.paymentInfo;
  const [load, setLoad] = useState<Load>(token ? { kind: "loading" } : { kind: "invalid" });
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    api
      .get<PaymentInfo>("/orders/payment-info", { params: { token }, signal: controller.signal })
      .then(({ data }) => setLoad({ kind: "ok", info: data }))
      .catch((err: unknown) => {
        if (axios.isCancel(err)) return;
        const code = axios.isAxiosError(err) ? err.response?.status : undefined;
        setLoad({ kind: code === 404 || code === 422 ? "invalid" : "error" });
      });
    return () => controller.abort();
  }, [token]);

  // The countdown, by the minute.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  if (load.kind === "loading") {
    return (
      <div className="flex min-h-48 items-center justify-center text-zinc-400" role="status">
        <Loader2 className="h-6 w-6 motion-safe:animate-spin" aria-hidden />
      </div>
    );
  }
  if (load.kind !== "ok") {
    return <p className="rounded-xl bg-zinc-50 p-4 text-sm text-zinc-700 dark:bg-white/5 dark:text-zinc-300">{load.kind === "invalid" ? p.invalid : p.error}</p>;
  }

  const { info } = load;
  const left = info.deadline ? new Date(info.deadline).getTime() - now : null;
  const status =
    info.state === "awaiting" ? (
      <p className="flex items-start gap-2 text-sm font-medium text-amber-800 dark:text-amber-300">
        <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <span>
          {p.awaiting}
          {left !== null && (
            <span className="block font-normal">
              {left > 0 ? p.timeLeft(p.hours(Math.floor(left / 3_600_000), Math.floor((left % 3_600_000) / 60_000))) : p.expired}
            </span>
          )}
        </span>
      </p>
    ) : info.state === "paid" ? (
      <p className="flex items-start gap-2 text-sm font-medium text-emerald-700 dark:text-emerald-300">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {p.paid}
      </p>
    ) : (
      <p className="flex items-start gap-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">
        <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {info.state === "cancelled" ? p.cancelled : p.other}
      </p>
    );

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-zinc-50 p-4 ring-1 ring-inset ring-zinc-200 dark:bg-white/5 dark:ring-white/10">{status}</div>
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl p-4 ring-1 ring-inset ring-zinc-200 dark:ring-white/10">
          <dt className="text-xs text-zinc-500 dark:text-zinc-400">{p.orderNo}</dt>
          <dd className="mt-1 flex items-center justify-between gap-3">
            <span className="font-mono text-base font-semibold">{info.order_number}</span>
            <CopyButton text={info.order_number} label={p.orderNo} />
          </dd>
        </div>
        <div className="rounded-xl p-4 ring-1 ring-inset ring-zinc-200 dark:ring-white/10">
          <dt className="text-xs text-zinc-500 dark:text-zinc-400">{p.amount}</dt>
          <dd className="mt-1 font-mono text-base font-semibold">{formatMoney(info.amount)}</dd>
        </div>
      </dl>
      {info.state === "awaiting" && info.banks.length > 0 && (
        <section aria-labelledby="payment-info-accounts">
          <h2 id="payment-info-accounts" className="mb-3 text-sm font-semibold">
            {p.accounts}
          </h2>
          <BankAccountList accounts={info.banks.map((b) => ({ ...b, is_active: true, sort_order: 0 }))} />
          <p className="mt-3 text-[13px] text-zinc-600 dark:text-zinc-400">{p.note}</p>
        </section>
      )}
    </div>
  );
}
