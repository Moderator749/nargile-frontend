"use client";

import { useState } from "react";
import axios from "axios";
import { BellRing, Check, Loader2 } from "lucide-react";

import { useLocale, useMessages } from "@/components/i18n/LocaleProvider";
import { api } from "@/lib/api";
import { trackStockAlertSignup } from "@/lib/gaEvents";
import { productMessages } from "@/lib/i18n/messages/product";
import { parseStockAlertContact, stockAlertOutcome, stockAlertPayload, type StockAlertOutcome } from "@/lib/stockAlert";

type Status = "idle" | "busy" | StockAlertOutcome | "consent";

/**
 * "Gelince Haber Ver" under a sold-out colour: an e-mail or a mobile, an
 * explicit consent tick, and one POST /stock-alerts. The shop sends one
 * "back in stock" notice when the colour returns (app.services.stock_alerts),
 * nothing else. Keyed by the colour where it is used, so switching colour
 * starts a fresh form.
 */
export function StockAlertForm({
  variantId,
  productId,
  productName,
}: {
  variantId: string;
  productId: string;
  productName: string;
}) {
  const t = useMessages(productMessages);
  const locale = useLocale();
  const [contact, setContact] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<Status>("idle");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = parseStockAlertContact(contact);
    if (!parsed) return setStatus("invalid");
    if (!consent) return setStatus("consent");
    setStatus("busy");
    try {
      const { data, status: code } = await api.post<{ created: boolean; channel: "email" | "sms" }>(
        "/stock-alerts",
        stockAlertPayload(variantId, contact, locale),
      );
      const outcome = stockAlertOutcome(code, data.created);
      setStatus(outcome);
      if (outcome === "done") trackStockAlertSignup(productId, productName, data.channel);
    } catch (err) {
      const code = axios.isAxiosError(err) ? err.response?.status : undefined;
      const detail = axios.isAxiosError(err) ? String(err.response?.data?.detail ?? "") : "";
      // 422 for a colour that came back meanwhile names the stock; any other 422 is the contact.
      setStatus(code === 422 && /stokta/i.test(detail) ? "in_stock" : code ? stockAlertOutcome(code) : "error");
    }
  };

  const finished = status === "done" || status === "already";
  const notice: Partial<Record<Status, string>> = {
    done: t.stockAlertDone,
    already: t.stockAlertAlready,
    invalid: t.stockAlertInvalid,
    consent: t.stockAlertConsentNeeded,
    in_stock: t.stockAlertInStock,
    error: t.stockAlertError,
  };

  return (
    <section
      aria-labelledby="stock-alert-heading"
      className="mt-5 rounded-xl border border-zinc-200 bg-zinc-50/60 p-4 dark:border-white/10 dark:bg-white/[0.03]"
    >
      <h2 id="stock-alert-heading" className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
        <BellRing className="h-4 w-4 shrink-0 text-accent" aria-hidden /> {t.stockAlertTitle}
      </h2>
      {finished ? (
        <p role="status" className="mt-2 flex items-start gap-2 text-sm text-emerald-700 dark:text-emerald-300">
          <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {notice[status]}
        </p>
      ) : (
        <form onSubmit={submit} noValidate className="mt-1">
          <p className="text-[13px] leading-5 text-zinc-600 dark:text-zinc-400">{t.stockAlertBody}</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <label htmlFor="stock-alert-contact" className="sr-only">
              {t.stockAlertField}
            </label>
            <input
              id="stock-alert-contact"
              type="text"
              inputMode="email"
              autoComplete="email"
              maxLength={254}
              value={contact}
              onChange={(e) => {
                setContact(e.target.value);
                if (status === "invalid") setStatus("idle");
              }}
              placeholder={t.stockAlertPlaceholder}
              aria-invalid={status === "invalid"}
              className="h-11 min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-900 outline-none transition-colors duration-150 placeholder:text-zinc-400 focus:border-zinc-500 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-100"
            />
            <button
              type="submit"
              disabled={status === "busy"}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-zinc-900 px-5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-zinc-700 disabled:opacity-60 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              {status === "busy" && <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden />}
              {status === "busy" ? t.stockAlertBusy : t.stockAlertSubmit}
            </button>
          </div>
          <label className="mt-3 flex cursor-pointer items-start gap-2 text-[13px] leading-5 text-zinc-700 dark:text-zinc-300">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => {
                setConsent(e.target.checked);
                if (status === "consent") setStatus("idle");
              }}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-zinc-300 accent-zinc-900 dark:accent-white"
            />
            <span>{t.stockAlertConsent}</span>
          </label>
          {notice[status] && (
            <p role="alert" className="mt-2 text-[13px] text-red-700 dark:text-red-400">
              {notice[status]}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
