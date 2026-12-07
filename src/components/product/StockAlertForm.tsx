"use client";

import { useId, useState } from "react";
import axios from "axios";
import { BellRing, Check, Loader2 } from "lucide-react";

import { useLocale, useMessages } from "@/components/i18n/LocaleProvider";
import { api } from "@/lib/api";
import { trackStockAlertSignup } from "@/lib/gaEvents";
import { productMessages } from "@/lib/i18n/messages/product";
import {
  parseStockAlertContact,
  prefillStockAlertContact,
  stockAlertOutcome,
  stockAlertPayload,
  type StockAlertOutcome,
} from "@/lib/stockAlert";
import { useAuthStore } from "@/store/useAuthStore";

type Status = "idle" | "busy" | StockAlertOutcome | "consent";

export interface StockAlertColour {
  id: string;
  label: string;
}

/**
 * "Gelince Haber Ver": an e-mail or a mobile (a signed-in visitor's own,
 * filled in), an explicit consent tick, and one POST /stock-alerts. The shop
 * sends one "back in stock" notice when the colour returns
 * (app.services.stock_alerts), nothing else.
 *
 * `framed`: the product page's card, in place of the buy row (a heading of
 * its own); unframed in the catalog's dialog, whose title is the heading.
 * `colours`: more than one sold-out colour to choose from (the dialog); the
 * page passes the colour its picker has chosen as `variantId`.
 */
export function StockAlertForm({
  variantId,
  colours,
  productId,
  productName,
  framed = true,
  onDone,
  className = "",
}: {
  variantId: string;
  colours?: StockAlertColour[];
  productId: string;
  productName: string;
  framed?: boolean;
  onDone?: () => void;
  className?: string;
}) {
  const t = useMessages(productMessages);
  const locale = useLocale();
  const id = useId();
  const user = useAuthStore((s) => s.user);
  // null until the visitor types: until then the field shows their own contact.
  const [typed, setTyped] = useState<string | null>(null);
  const contact = typed ?? prefillStockAlertContact(user);
  const [consent, setConsent] = useState(false);
  const [colour, setColour] = useState(variantId);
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
        stockAlertPayload(colours ? colour : variantId, contact, locale),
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

  const body = finished ? (
    <div className={framed ? "mt-2" : ""}>
      <p role="status" className="flex items-start gap-2 text-sm text-emerald-700 dark:text-emerald-300">
        <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {notice[status]}
      </p>
      {onDone && (
        <button
          type="button"
          onClick={onDone}
          className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-lg bg-zinc-900 px-5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {t.stockAlertClose}
        </button>
      )}
    </div>
  ) : (
    <form onSubmit={submit} noValidate className={framed ? "mt-1" : ""}>
      <p className="text-[13px] leading-5 text-zinc-600 dark:text-zinc-400">{t.stockAlertBody}</p>
      {colours && colours.length > 1 && (
        <label className="mt-3 block text-[13px] font-medium text-zinc-700 dark:text-zinc-300">
          {t.stockAlertColour}
          <select
            value={colour}
            onChange={(e) => setColour(e.target.value)}
            className="mt-1 h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-base text-zinc-900 sm:text-sm outline-none focus:border-zinc-500 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-100"
          >
            {colours.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <label htmlFor={`${id}-contact`} className="sr-only">
          {t.stockAlertField}
        </label>
        <input
          id={`${id}-contact`}
          type="text"
          inputMode="email"
          autoComplete="email"
          maxLength={254}
          value={contact}
          onChange={(e) => {
            setTyped(e.target.value);
            if (status === "invalid") setStatus("idle");
          }}
          placeholder={t.stockAlertPlaceholder}
          aria-invalid={status === "invalid"}
          className="h-11 w-full min-w-0 rounded-lg border border-zinc-300 bg-white px-3 text-base text-zinc-900 sm:w-auto sm:flex-1 sm:text-sm outline-none transition-colors duration-150 placeholder:text-zinc-400 focus:border-zinc-500 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-100"
        />
        <button
          type="submit"
          disabled={status === "busy"}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-accent px-5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-accent/90 disabled:opacity-60"
        >
          {status === "busy" ? (
            <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden />
          ) : (
            <BellRing className="h-4 w-4" aria-hidden />
          )}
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
  );

  if (!framed) return <div className={className}>{body}</div>;
  return (
    <section
      aria-labelledby={`${id}-heading`}
      className={`rounded-xl border border-zinc-200 bg-zinc-50/60 p-4 dark:border-white/10 dark:bg-white/[0.03] ${className}`}
    >
      <h2 id={`${id}-heading`} className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
        <BellRing className="h-4 w-4 shrink-0 text-accent" aria-hidden /> {t.stockAlertTitle}
      </h2>
      {body}
    </section>
  );
}
