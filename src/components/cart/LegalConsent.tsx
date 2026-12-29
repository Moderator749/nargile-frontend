"use client";

import { useState } from "react";
import { FileText } from "lucide-react";

import { FieldError, useFieldError } from "@/components/cart/CheckoutErrors";
import { AgreementOrder, PreInfoForm } from "@/components/cart/PreInfoForm";
import Link from "@/components/i18n/Link";
import { useLocale, useMessages } from "@/components/i18n/LocaleProvider";
import { RichText } from "@/components/ui/RichText";
import { Dialog } from "@/components/ui/Dialog";
import { formatMoney } from "@/lib/format";
import { DEFAULT_LOCALE } from "@/lib/i18n/config";
import { cartMessages } from "@/lib/i18n/messages/cart";
import { preInfoMessages } from "@/lib/i18n/messages/preInfo";
import { DISTANCE_SALES_HREF } from "@/lib/legalPages";
import type { PreInfoOrder } from "@/lib/preInfo";
import type { LegalDocument, LegalKey } from "@/types";

export interface Agreements {
  /** The "Ön Bilgilendirme Formu" and the distance sales agreement: one box for the two. */
  distanceSales: boolean;
  terms: boolean;
}

export const NO_AGREEMENTS: Agreements = { distanceSales: false, terms: false };

/** What a box is about, each one a text to open. */
type Text = "PRE_INFO" | "DISTANCE_SALES" | "TERMS";

/** Which box stands for which texts; the sentence beside it is in `cartMessages.legal`. */
const ITEMS: { field: keyof Agreements; texts: Text[] }[] = [
  { field: "distanceSales", texts: ["PRE_INFO", "DISTANCE_SALES"] },
  { field: "terms", texts: ["TERMS"] },
];

/**
 * What an order cannot be placed without, in two boxes: the "Ön Bilgilendirme
 * Formu" with the distance sales agreement, and the terms. The server refuses a
 * checkout that does not carry them, so this is the same gate on both sides
 * rather than a courtesy.
 *
 * Each text opens over the page. The form and the order above the agreement are
 * drawn from this very order (`order`); the agreement and the terms are read
 * live from the panel: what the shop last saved is what the buyer accepts.
 *
 * Under the boxes, right before the pay button, what the law wants said there
 * once more: that ordering means having to pay, and the right of withdrawal
 * (Mesafeli Sözleşmeler Yönetmeliği md. 6/2-a and 8).
 */
export function LegalConsent({
  value,
  onChange,
  documents,
  order,
}: {
  value: Agreements;
  onChange: (patch: Partial<Agreements>) => void;
  documents: Partial<Record<LegalKey, LegalDocument>> | null;
  order: PreInfoOrder;
}) {
  const t = useMessages(cartMessages).legal;
  const form = useMessages(preInfoMessages).form;
  const locale = useLocale();
  const [open, setOpen] = useState<Text | null>(null);
  // The panel's own title once it is in; the form's is not the panel's.
  const titleOf = (text: Text) =>
    text === "PRE_INFO"
      ? form.title
      : (locale === DEFAULT_LOCALE && documents?.[text]?.title) ||
        (text === "DISTANCE_SALES" ? t.distanceSalesTitle : t.termsTitle);
  // Red once a "Siparişi Tamamla" tap found them unticked.
  const errors: Record<keyof Agreements, string | undefined> = {
    distanceSales: useFieldError("distanceSales"),
    terms: useFieldError("terms"),
  };
  const shown = open && open !== "PRE_INFO" ? documents?.[open] : undefined;

  return (
    <>
      <div
        className={`space-y-3 rounded-xl px-3 py-3 transition-colors duration-200 ${
          errors.distanceSales || errors.terms
            ? "bg-red-50 ring-1 ring-red-500/40 dark:bg-red-500/10"
            : "bg-slate-50 dark:bg-white/5"
        }`}
      >
        {ITEMS.map(({ field, texts }) => (
          <div key={field} className="flex items-start gap-2.5 text-[13px] leading-5">
            <input
              id={`agreement-${field}`}
              type="checkbox"
              required
              checked={value[field]}
              onChange={(e) => onChange({ [field]: e.target.checked } as Partial<Agreements>)}
              aria-invalid={errors[field] ? true : undefined}
              aria-describedby={errors[field] ? `agreement-${field}-error` : undefined}
              className="mt-0.5 h-4 w-4 shrink-0 accent-red-600"
            />
            <div className="min-w-0 flex-1">
              <label htmlFor={`agreement-${field}`} className="cursor-pointer text-slate-700 dark:text-zinc-200">
                {t[field]}
              </label>
              {/* The texts, a row a finger can hit on a phone. */}
              <div className="mt-1 flex flex-wrap gap-x-4">
                {texts.map((text) => (
                  <button
                    key={text}
                    type="button"
                    onClick={() => setOpen(text)}
                    aria-label={t.readAria(titleOf(text))}
                    aria-haspopup="dialog"
                    className="inline-flex min-h-9 items-center gap-1 rounded-lg text-start text-xs font-medium text-red-700 underline-offset-2 transition-colors duration-200 hover:text-red-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 md:min-h-6 dark:text-red-400 dark:hover:text-red-300"
                  >
                    <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    {titleOf(text)}
                  </button>
                ))}
              </div>
              <FieldError id={`agreement-${field}-error`} message={errors[field]} />
            </div>
          </div>
        ))}

        <div className="space-y-1 border-t border-slate-200 pt-3 text-[13px] leading-5 text-slate-600 dark:border-white/10 dark:text-zinc-300">
          <p className="font-semibold text-slate-900 dark:text-zinc-100">
            {form.obligationText(order.quote ? formatMoney(order.quote.net_total) : null)}
          </p>
          <p>{form.short}</p>
        </div>
      </div>

      <Dialog open={open !== null} onClose={() => setOpen(null)} title={open ? titleOf(open) : t.dialogFallback}>
        {open === "PRE_INFO" ? (
          <PreInfoForm order={order} />
        ) : (
          // 16px, like the form: at least 12 points (6502 sayılı Kanun md. 4).
          <div className="space-y-5 text-base text-slate-700 dark:text-zinc-300">
            {open === "DISTANCE_SALES" && <AgreementOrder order={order} heading={form.orderFor} />}
            {open === "DISTANCE_SALES" && form.translation && (
              <p role="note" className="rounded-e-lg border-s-4 border-red-600 bg-slate-50 px-4 py-3 dark:bg-white/5">
                {form.translation}{" "}
                {/* A tab of its own: the checkout stays as it was filled in. */}
                <Link
                  href={DISTANCE_SALES_HREF}
                  target="_blank"
                  className="font-medium text-red-700 underline underline-offset-2 transition-colors duration-200 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                >
                  {form.translationLink}
                </Link>
              </p>
            )}
            {shown ? (
              <div lang={DEFAULT_LOCALE} dir="ltr">
                <RichText html={shown.body} nested />
              </div>
            ) : (
              <p>{t.loadFailed}</p>
            )}
          </div>
        )}
      </Dialog>
    </>
  );
}

/**
 * "Kampanya ve fırsatlardan haberdar olmak istiyorum": ticari elektronik ileti
 * onayı, asked beside the agreements but apart from them — it is optional,
 * starts unticked, and an order never waits on it. Ticked, the order records
 * both consents on the account; unticked, nothing changes.
 */
export function MarketingConsent({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) {
  const t = useMessages(cartMessages).legal;
  return (
    <div className="flex items-start gap-2.5 px-3 text-xs leading-5">
      <input
        id="marketing-consent"
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-describedby="marketing-consent-hint"
        className="mt-0.5 h-4 w-4 shrink-0 accent-red-600"
      />
      <div>
        <label htmlFor="marketing-consent" className="cursor-pointer text-slate-600 dark:text-zinc-300">
          {t.marketing}
        </label>
        <p id="marketing-consent-hint" className="text-[11px] text-slate-400 dark:text-zinc-500">
          {t.marketingHint}
        </p>
      </div>
    </div>
  );
}
