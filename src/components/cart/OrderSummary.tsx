"use client";

import type { ReactNode } from "react";
import { Building2, Check, Lock, Send, Ship, ShieldCheck, TrendingUp, Truck, Zap } from "lucide-react";

import { LegalConsent, MarketingConsent, type Agreements } from "@/components/cart/LegalConsent";
import { useLocale, useMessages } from "@/components/i18n/LocaleProvider";
import { LoyaltyPointsInput } from "@/components/cart/LoyaltyPointsInput";
import { invoiceView } from "@/lib/cartInvoice";
import { PaymentMethodPicker } from "@/components/cart/PaymentMethodPicker";
import { DispatchNote } from "@/components/product/DispatchNote";
import { ShippingConsent } from "@/components/cart/ShippingConsent";
import { SultanPuanMark } from "@/components/icons/LoyaltyIcons";
import { TransferDetails } from "@/components/payment/TransferDetails";
import { PaymentBadges } from "@/components/payment/PaymentBadges";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { estimateCart } from "@/lib/cartEstimate";
import type { CartRules } from "@/lib/cartRules";
import { formatMoney } from "@/lib/format";
import { pointsEarnedOn } from "@/lib/sultanPuan";
import type { Locale } from "@/lib/i18n/config";
import { INTL_LOCALE } from "@/lib/i18n/messages";
import { cartMessages } from "@/lib/i18n/messages/cart";
import { shippingOption } from "@/lib/shipping";
import { formatRate, transferDiscountHint } from "@/lib/storeParameters";
import type { CheckoutProblem } from "@/lib/checkoutProblems";
import type { Cart, LegalDocument, LegalKey, PaymentMethod, ShippingMethod, StoreParameters } from "@/types";

interface OrderSummaryProps {
  isLoggedIn: boolean;
  /** A guest checkout: no Sultan Puan to spend, no account to keep a card in. */
  guest?: boolean;
  /**
   * Whether this account gets the retail promotions. False hides the points
   * box and the discount nudges rather than offering what will not be given;
   * the server decides the amounts either way.
   */
  perks: boolean;
  /** A Kurumsal account: its cart reads as an invoice even on Perakende (lib/cartInvoice). */
  corporate?: boolean;
  /**
   * Whether it has Sultan Puan — the points box and what the cart earns —
   * which goes by the price list alone (lib/perks `loyaltyPerks`): a Kurumsal
   * account on Perakende has it without the cart discounts. Defaults to `perks`.
   */
  loyaltyPerks?: boolean;
  /** An export account: no gateway, no points, and a request rather than an
      order. The server enforces all three (`is_quote_account`). */
  quoteOnly?: boolean;
  /** The chosen method, for the shipping line's label. */
  shippingMethod: ShippingMethod;
  /** Local subtotal from cart snapshots; used until the server quote arrives. */
  estimatedSubtotal: number;
  /** A visitor's lines by the products' cart rules (lib/cartRules), for the estimate. */
  guestRules?: CartRules;
  quote: Cart | null;
  quoteLoading: boolean;
  quoteError: string | null;
  balance: number;
  points: number;
  onPointsChange: (points: number) => void;
  paymentMethod: PaymentMethod;
  onPaymentMethodChange: (method: PaymentMethod) => void;
  onCheckout: () => void;
  /** "Karşı ödemeli" consent; required before checkout when the receiver pays. */
  shippingConsent: boolean;
  onShippingConsentChange: (checked: boolean) => void;
  /** "Kart bilgilerimi … güvenle kaydet", for the card payment section. */
  saveCard: boolean;
  onSaveCardChange: (checked: boolean) => void;
  /** The two agreements, and the texts behind them. */
  agreements: Agreements;
  onAgreementsChange: (patch: Partial<Agreements>) => void;
  legalDocuments: Partial<Record<LegalKey, LegalDocument>> | null;
  /** The optional campaign box: shown while the account lacks either consent. */
  showMarketingConsent: boolean;
  marketingConsent: boolean;
  onMarketingConsentChange: (value: boolean) => void;
  submitting: boolean;
  checkoutError: string | null;
  /**
   * Everything the order still waits for, in the page's order; empty = ready.
   * Listed beside the button, which stays tappable whatever is missing.
   */
  problems: CheckoutProblem[];
  /** A tap has asked for the order: the list turns red, as the fields do. */
  showErrors: boolean;
  /** An entry in the list was tapped: take the buyer to its field. */
  onProblemClick: (problem: CheckoutProblem) => void;
  /** The live store parameters: the havale hint, the guest note, Sultan Puan. */
  params: StoreParameters;
  /** Whether card payment (PayTR) is open. */
  cardAvailable: boolean;
}

function Row({ label, value, tone }: { label: ReactNode; value: string; tone?: "discount" }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <dt className="text-slate-600 dark:text-zinc-400">{label}</dt>
      {/* Left to right on an Arabic page too, so "−12,00 TL" keeps its minus in front. */}
      <dd dir="ltr" className={`tabular-nums ${tone === "discount" ? "text-emerald-600 dark:text-emerald-400" : "text-slate-900 dark:text-zinc-100"}`}>
        {value}
      </dd>
    </div>
  );
}

/**
 * Explains the shipping line: when the shop pays the carrier, and when the buyer
 * pays it on delivery ("karşı ödemeli") instead — the cart is never charged
 * carriage. Below the free shipping threshold, and once past it, that is the
 * same card the cart shows a visitor (`FreeShippingProgress`), so the cart and
 * the checkout step read alike. Every figure comes from the quote, i.e. from
 * the live parameters.
 */
function ShippingNote({ quote }: { quote: Cart }) {
  const t = useMessages(cartMessages).summary;
  const s = quote.shipping;
  if (s.reason === "freight" || s.reason === "international") {
    const note = s.reason === "freight" ? t.freightNote : t.internationalNote;
    const Icon = s.reason === "freight" ? Building2 : Ship;
    return (
      <div className="flex gap-2 rounded-xl bg-sky-50 px-3 py-2.5 text-xs leading-5 text-sky-800 ring-1 ring-inset ring-sky-200 dark:bg-sky-500/10 dark:text-sky-200 dark:ring-sky-500/30">
        <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
        <p>{note}</p>
      </div>
    );
  }
  if (s.reason === "cart_rule") {
    return <CartRuleNote minimum={s.cart_rule_min_quantity ?? null} quantity={s.cart_rule_quantity ?? 0} />;
  }
  const threshold = Number(s.free_threshold);
  if ((s.reason === "free" || s.reason === "below_threshold") && threshold > 0) {
    return (
      <FreeShippingProgress
        subtotal={Number(quote.subtotal)}
        threshold={threshold}
        done={s.reason === "free"}
        note={s.reason === "below_threshold" ? t.receiverPaysNote : undefined}
      />
    );
  }
  const message =
    s.reason === "free"
      ? null
      : s.reason === "tier_price"
        ? // Free shipping is a retail promotion: a tier price does not include
          // carriage, so there is no threshold to nudge towards.
          t.tierPrice
        : t.receiverPaysNote;
  if (!message) return null;

  return (
    <div className="flex gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-xs leading-5 text-slate-600 dark:bg-white/5 dark:text-zinc-300">
      <Truck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
      <p>{message}</p>
    </div>
  );
}

/**
 * The "%50 Kuralı" holds the cart back from free shipping: the products with an
 * "Adet şartı" are more than half of it and short of it, whatever the total.
 */
function CartRuleNote({ minimum, quantity }: { minimum: number | null; quantity: number }) {
  const t = useMessages(cartMessages).summary;
  return (
    <div className="flex gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-900 ring-1 ring-inset ring-amber-200 dark:bg-amber-500/10 dark:text-amber-100 dark:ring-amber-500/30">
      <Truck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
      <p>{t.cartRule(minimum, quantity)}</p>
    </div>
  );
}

/** "₺X more for the next volume tier", only when it's within reach — and only
 * for an account that would actually get it. */
/**
 * Said with the nudge to the first ciro tier: from there the discount is in
 * SultanPuan's place (checkout: `points_base` is 0), so a cart in the band is
 * not talked out of its points unawares. Not past the first tier, where the
 * points are gone already, nor while the programme is off.
 */
function replacesPoints(discountNow: number, params: StoreParameters): boolean {
  return params.loyalty.enabled && Number(params.loyalty.base_rate) > 0 && !(discountNow > 0);
}

function VolumeNudge({ quote, params }: { quote: Cart; params: StoreParameters }) {
  const t = useMessages(cartMessages).summary;
  const locale = useLocale();
  const next = quote.volume_next_tier;
  if (!next || !quote.perks_eligible) return null;
  // Judged on the "Sepet İndirimi" lines (`volume_base`), as checkout does.
  const remaining = Number(next.threshold) - Number(quote.volume_base ?? quote.subtotal);
  if (remaining > Number(next.threshold) / 3) return null; // too far to be a useful nudge
  return (
    <p className="flex gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-xs leading-5 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200">
      <TrendingUp className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
      <span>
        {t.volumeNudge(formatMoney(remaining), formatRate(next.rate, locale))}
        {replacesPoints(Number(quote.volume_discount_amount), params) && (
          <span className="mt-0.5 block font-medium">{t.volumeReplacesPoints(formatRate(next.rate, locale))}</span>
        )}
      </span>
    </p>
  );
}

const wholeLira = (n: number, locale: Locale) =>
  Math.floor(n).toLocaleString(INTL_LOCALE[locale], { maximumFractionDigits: 0 });

/**
 * How far the cart is from free shipping — one card for the cart and the
 * checkout step alike, a visitor's estimate or a buyer's quote. Before the
 * threshold: a truck, "Ücretsiz kargoya X kaldı", "950 / 3.000 TL" and a bar
 * in the shop's red that grows in from its start. Past it, the card turns
 * green with a tick: "Tebrikler! Kargonuz Ücretsiz".
 */
/**
 * The Sultan Puan this order earns, as a reward rather than a footnote: the
 * free-shipping card's shape (rounded, ringed, an icon in a disc) in warm gold
 * instead of green, so it stands apart from the green boxes above it without
 * shouting. The amount is the line's weight; what it is worth in lira, at the
 * shop's rate, beside it. Nothing at all for no points.
 */
/**
 * The SultanPuan this cart earns, as the server worked it out: on the goods
 * less the points spent (`pointsEarnedOn`; the havale and ciro discounts do
 * not reduce it), and with points spent the card says on how much.
 */
function LoyaltyEarnCard({ points, rate, quote }: { points: number | null | undefined; rate: number; quote: Cart }) {
  const t = useMessages(cartMessages).summary;
  const locale = useLocale();
  if (!points || !(points > 0)) return null;
  const worth = rate > 0 ? formatMoney(points * rate) : null;
  const spentPoints = Number(quote.points_discount) > 0;
  // Some lines earn nothing ("Sultan Puan Kazandırır" off): the base is below the goods less the points.
  const partial =
    quote.points_base !== undefined &&
    Number(quote.points_base) < Number(quote.subtotal) - Number(quote.points_discount) - 0.005;
  return (
    <div className="rounded-xl border border-amber-300/80 bg-gradient-to-br from-amber-50 via-amber-50 to-orange-50 px-3.5 py-3 text-amber-950 dark:border-amber-400/30 dark:from-amber-400/15 dark:via-amber-500/10 dark:to-orange-500/5 dark:text-amber-50">
      <div className="flex items-center gap-3">
        <SultanPuanMark className="h-10 w-10 shrink-0 drop-shadow-[0_1px_2px_rgb(180_83_9/0.35)]" />
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-amber-700 dark:text-amber-300">{t.pointsTitle}</p>
          {/* The amount and its worth on one line where there is room; the worth wraps under it where not. */}
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <p className="whitespace-nowrap leading-tight">
              <strong dir="ltr" className="text-lg font-extrabold tabular-nums">
                {points.toLocaleString(INTL_LOCALE[locale])}
              </strong>{" "}
              <span className="text-[13px] font-semibold">Sultan Puan</span>
            </p>
            {worth && (
              <span className="whitespace-nowrap rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-amber-800 ring-1 ring-inset ring-amber-200 dark:bg-white/10 dark:text-amber-200 dark:ring-amber-400/25">
                {t.pointsWorth(worth)}
              </span>
            )}
          </div>
        </div>
      </div>
      {(spentPoints || partial) && (
        <p className="mt-2 text-[11px] font-medium leading-4 text-amber-900 dark:text-amber-100">
          {partial
            ? t.pointsOnEarning(formatMoney(pointsEarnedOn(quote)))
            : t.pointsOnPaid(formatMoney(pointsEarnedOn(quote)))}
        </p>
      )}
      <p className="mt-2 text-[11px] leading-4 text-amber-800/85 dark:text-amber-200/80">{t.pointsWhen}</p>
    </div>
  );
}

function FreeShippingProgress({
  subtotal,
  threshold,
  done = subtotal >= threshold,
  note,
}: {
  subtotal: number;
  threshold: number;
  /** Free already, by the quote's word; by the amount where there is no quote. */
  done?: boolean;
  /** A line under the bar (who pays the carrier meanwhile). */
  note?: string;
}) {
  const t = useMessages(cartMessages).summary;
  const locale = useLocale();
  if (!(threshold > 0)) return null;
  const percent = done ? 100 : Math.min(100, Math.max(0, (subtotal / threshold) * 100));
  const text = done ? t.freeShippingReached : t.toFreeShipping(formatMoney(threshold - subtotal));
  return (
    <div
      className={`rounded-xl border px-3.5 py-3 transition-colors duration-300 ${
        done
          ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-200"
          : "border-slate-200 bg-white text-slate-800 dark:border-white/10 dark:bg-white/5 dark:text-zinc-100"
      }`}
    >
      <div className="flex items-center gap-2.5">
        <span
          aria-hidden
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
            done ? "bg-emerald-600 text-white dark:bg-emerald-500" : "bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400"
          }`}
        >
          {done ? <Check className="h-4 w-4" strokeWidth={3} /> : <Truck className="h-4 w-4" strokeWidth={2} />}
        </span>
        <p className="min-w-0 flex-1 text-[13px] font-semibold leading-snug">{text}</p>
        {!done && (
          <span dir="ltr" className="shrink-0 font-mono text-[11px] tabular-nums text-slate-500 dark:text-zinc-400">
            {t.freeShippingOf(wholeLira(subtotal, locale), wholeLira(threshold, locale))}
          </span>
        )}
      </div>
      <div
        role="progressbar"
        aria-label={text}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
        className={`mt-2.5 h-2 overflow-hidden rounded-full ${done ? "bg-emerald-200/70 dark:bg-emerald-500/20" : "bg-slate-100 dark:bg-white/10"}`}
      >
        <div
          className={`h-full origin-left rounded-full transition-[width,background-color] duration-500 ease-out motion-safe:animate-[bar-in_700ms_ease-out] rtl:origin-right ${
            done ? "bg-emerald-500" : "bg-gradient-to-r from-red-500 to-red-600"
          }`}
          style={{ width: `${percent}%` }}
        />
      </div>
      {note && <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-zinc-400">{note}</p>}
    </div>
  );
}

/**
 * A visitor's summary, before there is a quote (it needs an account): the
 * subtotal, the basket discount it has reached, shipping, and the estimated
 * total, by the rules checkout applies to a bireysel order (`estimateCart`).
 * The server prices the order once they have signed in.
 */
function GuestEstimate({ subtotal, params, rules }: { subtotal: number; params: StoreParameters; rules?: CartRules }) {
  const t = useMessages(cartMessages).summary;
  const locale = useLocale();
  // "Kargo Bedava" frees the whole cart and the "%50 Kuralı" can hold it back, as checkout has it.
  const e = estimateCart(subtotal, params, rules ?? {});
  // Within reach only, as for a signed-in cart (VolumeNudge).
  const nudge = e.nextTier && e.nextTier.remaining <= e.nextTier.threshold / 3 ? e.nextTier : null;
  return (
    <>
      <Row label={t.subtotal} value={formatMoney(e.subtotal)} />
      {e.volumeDiscount > 0 && (
        <Row label={t.volumeDiscount(formatRate(e.volumeRate, locale))} value={`−${formatMoney(e.volumeDiscount)}`} tone="discount" />
      )}
      <Row label={t.shipping} value={e.freeShipping ? t.free : t.receiverPays} />
      <div className="flex justify-between gap-4 border-t border-slate-200 pt-3 text-base font-bold dark:border-white/10">
        <dt>{t.estimatedTotal}</dt>
        <dd dir="ltr" className="whitespace-nowrap tabular-nums">
          {formatMoney(e.total)}
        </dd>
      </div>
      <div className="space-y-2 pt-1">
        {e.cartRuleShort ? (
          <CartRuleNote minimum={e.cartRuleShort.minimum} quantity={e.cartRuleShort.quantity} />
        ) : (
          <FreeShippingProgress subtotal={e.subtotal} threshold={e.shippingThreshold} done={e.freeShipping} />
        )}
        {nudge && (
          <p className="flex gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-xs leading-5 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200">
            <TrendingUp className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            <span>
              {t.toNextTier(formatMoney(nudge.remaining), formatRate(nudge.rate, locale))}
              {replacesPoints(e.volumeDiscount, params) && (
                <span className="mt-0.5 block font-medium">{t.volumeReplacesPoints(formatRate(nudge.rate, locale))}</span>
              )}
            </span>
          </p>
        )}
      </div>
      <p className="text-[13px] leading-relaxed text-slate-500 dark:text-zinc-400">{t.guestEstimate}</p>
    </>
  );
}

/** The server's word on Sultan Puan once the quote is in; until then, the account's. Never a guest's. */
function hasLoyalty(props: Pick<OrderSummaryProps, "quote" | "loyaltyPerks" | "perks" | "params" | "guest">): boolean {
  return (props.quote?.loyalty_eligible ?? props.loyaltyPerks ?? props.perks) && props.params.loyalty.enabled && !props.guest;
}

export type SummaryTotalsProps = Pick<
  OrderSummaryProps,
  | "isLoggedIn"
  | "guest"
  | "perks"
  | "corporate"
  | "loyaltyPerks"
  | "quoteOnly"
  | "shippingMethod"
  | "estimatedSubtotal"
  | "guestRules"
  | "quote"
  | "quoteLoading"
  | "params"
>;

/** What the order comes to, line by line: goods, discounts, shipping, points, total, and the notes on them. */
export function SummaryTotals(props: SummaryTotalsProps) {
  const { isLoggedIn, quote, quoteLoading, params } = props;
  const locale = useLocale();
  const t = useMessages(cartMessages).summary;
  const rate = (value: string | number) => formatRate(value, locale);
  const shippingTitle = shippingOption(props.shippingMethod, locale).title;
  // A Bayi / Toptan / Kafe account sees its cart as an invoice: before VAT, the
  // VAT, after VAT. Retail keeps the consumer view, VAT-inclusive throughout.
  // A firm's cart reads as an invoice: Kafe, Toptan, Bayi — and a Kurumsal account
  // on Perakende, which gets the promotions but keeps this view (lib/cartInvoice).
  const b2bInvoice =
    !!quote &&
    invoiceView({
      perksEligible: quote.perks_eligible,
      corporate: !!props.corporate,
      quoteOnly: !!props.quoteOnly,
      hasVat: quote.subtotal_excl_tax != null && quote.vat_total != null,
    });
  // Its promotions, each before VAT, in place of the line havale of a B2B list.
  const retailInvoice = b2bInvoice && !!quote?.perks_eligible;
  const loyalty = hasLoyalty(props);
  // A B2B cart with products that give its list the havale discount ("Bayide / Toptanda / Kafede …").
  const b2bHavale = !!quote?.items.some((i) => i.havale_eligible);

  return (
    <dl
        className={`mt-5 space-y-2.5 border-t border-slate-200 dark:border-white/10 pt-5 transition-opacity ${quoteLoading ? "opacity-50" : ""}`}
        aria-busy={quoteLoading}
      >
        {quote && b2bInvoice ? (
          // Bayi / Toptan / Kafe: invoice lines, before VAT, the VAT, and the total.
          <>
            <Row
              label={
                <span>
                  {t.subtotal} <span className="text-xs opacity-75">{t.exclVat}</span>
                </span>
              }
              value={formatMoney(quote.subtotal_excl_tax!)}
            />
            {retailInvoice ? (
              <>
                {Number(quote.volume_discount_amount) > 0 && (
                  <Row
                    label={
                      <span>
                        {t.volumeDiscount(rate(quote.volume_discount_rate))} <span className="text-xs opacity-75">{t.exclVat}</span>
                      </span>
                    }
                    value={`−${formatMoney(quote.volume_discount_excl_tax ?? quote.volume_discount_amount)}`}
                    tone="discount"
                  />
                )}
                {Number(quote.discount_amount) > 0 && (
                  <Row
                    label={
                      <>
                        {t.havaleDiscount(rate(quote.discount_rate))} <span className="text-xs opacity-75">{t.exclVat}</span>
                        {Number(quote.volume_discount_amount) > 0 && (
                          <span className="block text-xs opacity-75">{t.afterVolume}</span>
                        )}
                      </>
                    }
                    value={`−${formatMoney(quote.discount_excl_tax ?? quote.discount_amount)}`}
                    tone="discount"
                  />
                )}
                {Number(quote.points_discount) > 0 && (
                  <Row
                    label={
                      <span>
                        Sultan Puan <span className="text-xs opacity-75">{t.exclVat}</span>
                      </span>
                    }
                    value={`−${formatMoney(quote.points_discount_excl_tax ?? quote.points_discount)}`}
                    tone="discount"
                  />
                )}
              </>
            ) : (
              Number(quote.discount_amount) > 0 && (
                <Row
                  label={
                    <>
                      {t.havaleDiscount(rate(quote.discount_rate))} <span className="text-xs opacity-75">{t.exclVat}</span>
                      <span className="block text-xs opacity-75">{t.markedOnly}</span>
                    </>
                  }
                  value={`−${formatMoney(quote.line_discount_excl_tax ?? quote.discount_amount)}`}
                  tone="discount"
                />
              )
            )}
            <Row
              label={t.vat((quote.vat_rates ?? []).map((r) => rate(Number(r) / 100)).join(" / ") || rate(0))}
              value={formatMoney(quote.vat_total!)}
            />
            <Row
              label={shippingTitle}
              value={
                quote.shipping.free
                  ? t.free
                  : quote.shipping.reason === "international"
                    ? t.afterOrder
                    : t.receiverPays
              }
            />
            <div className="flex items-baseline justify-between gap-4 border-t border-slate-200 pt-3 dark:border-white/10">
              <dt className="text-base font-bold">
                {t.grandTotal} <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">{t.inclVat}</span>
              </dt>
              <dd className="font-mono text-base font-bold tabular-nums">{formatMoney(quote.net_total)}</dd>
            </div>
            {!props.quoteOnly && (
              <div className="space-y-2 pt-1">
                <ShippingNote quote={quote} />
                {retailInvoice && <VolumeNudge quote={quote} params={params} />}
              </div>
            )}
            {retailInvoice ? (
              loyalty && <LoyaltyEarnCard points={quote.loyalty_points_to_earn} rate={Number(params.loyalty.conversion_rate)} quote={quote} />
            ) : (
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                {b2bHavale ? t.b2bHavaleNote : t.b2bNote}
              </p>
            )}
          </>
        ) : quote ? (
          <>
            <Row label={t.subtotal} value={formatMoney(quote.subtotal)} />
            {Number(quote.volume_discount_amount) > 0 && (
              <Row
                label={t.volumeDiscount(rate(quote.volume_discount_rate))}
                value={`−${formatMoney(quote.volume_discount_amount)}`}
                tone="discount"
              />
            )}
            {Number(quote.discount_amount) > 0 && (
              <Row
                label={
                  <>
                    {t.havaleDiscount(rate(quote.discount_rate))}
                    {Number(quote.volume_discount_amount) > 0 && (
                      <span className="block text-xs opacity-75">{t.afterVolume}</span>
                    )}
                  </>
                }
                value={`−${formatMoney(quote.discount_amount)}`}
                tone="discount"
              />
            )}
            {/* Never a charge: either the shop covers it or the buyer pays on delivery. */}
            <Row
              label={shippingTitle}
              value={
                quote.shipping.free
                  ? t.free
                  : quote.shipping.reason === "international"
                    ? t.afterOrder
                    : t.receiverPays
              }
            />
            {Number(quote.points_discount) > 0 && (
              <Row label="Sultan Puan" value={`−${formatMoney(quote.points_discount)}`} tone="discount" />
            )}
            <div className="flex justify-between gap-4 border-t border-slate-200 dark:border-white/10 pt-3 text-base font-bold">
              <dt>{t.total}</dt>
              <dd className="tabular-nums">{formatMoney(quote.net_total)}</dd>
            </div>
            {!props.quoteOnly && (
              <div className="space-y-2 pt-1">
                <ShippingNote quote={quote} />
                <VolumeNudge quote={quote} params={params} />
              </div>
            )}
            {!props.quoteOnly && loyalty && (
              <LoyaltyEarnCard points={quote.loyalty_points_to_earn} rate={Number(params.loyalty.conversion_rate)} quote={quote} />
            )}
            {!props.quoteOnly && !quote.perks_eligible && (
              <p className="text-xs text-slate-500 dark:text-zinc-400">{t.b2bNote}</p>
            )}
          </>
        ) : isLoggedIn ? (
          <>
            <Row label={t.estimatedSubtotal} value={formatMoney(props.estimatedSubtotal)} />
            <p className="text-xs text-slate-500 dark:text-zinc-400">{t.calculating}</p>
          </>
        ) : (
          <GuestEstimate subtotal={props.estimatedSubtotal} params={params} rules={props.guestRules} />
        )}
      </dl>
  );
}

export function OrderSummary(props: OrderSummaryProps) {
  const { isLoggedIn, quote, quoteError, submitting, checkoutError } = props;
  const locale = useLocale();
  const m = useMessages(cartMessages);
  const t = m.summary;
  const rate = (value: string | number) => formatRate(value, locale);
  const needsConsent = !!quote?.shipping.receiver_pays;
  const { params } = props;
  // The total being worked out is a moment, not a task for the buyer, and a
  // failed one has its own alert above: the list leaves both out.
  const listed = props.problems.filter((p) => p.field !== "quote");
  // Sultan Puan is a retail promotion and can be switched off in the panel.
  // The server's word once the quote is in; until then, the account's.
  const loyalty = hasLoyalty(props);
  // A B2B cart with products that give its list the havale discount ("Bayide / Toptanda / Kafede …").
  const b2bHavale = !!quote?.items.some((i) => i.havale_eligible);
  const transferHint = transferDiscountHint(params, locale);

  return (
    <section
      aria-labelledby="summary-heading"
      className={`rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-900 p-5 shadow-sm sm:p-6 lg:sticky lg:top-24 ${isLoggedIn ? "" : "max-md:group-data-phone-checkout/co:hidden"}`}
    >
      <h2 id="summary-heading" className="text-lg font-bold tracking-tight">
        <span className="max-md:group-data-phone-checkout/co:hidden">{t.heading}</span>
        <span className="hidden max-md:group-data-phone-checkout/co:inline">{props.quoteOnly ? t.heading : t.phonePayment}</span>
      </h2>

      {/* An export account has no payment step at all: no gateway, no havale,
          no card to save, and no Sultan Puan to spend. What it gets instead is a
          line saying what happens after the request. */}
      {isLoggedIn && props.quoteOnly && (
        <p className="mt-5 rounded-xl bg-amber-50 px-3.5 py-3 text-[13px] leading-relaxed text-amber-950 dark:bg-amber-500/10 dark:text-amber-100">
          {m.export.noPayment}
        </p>
      )}

      {isLoggedIn && !props.quoteOnly && (
        <div className="mt-5 space-y-5">
          <PaymentMethodPicker
            value={props.paymentMethod}
            onChange={props.onPaymentMethodChange}
            /* The havale discount is a retail promotion: a B2B account pays its
               tier price whichever way it pays — except on the products that
               give its list the discount. */
            transferDiscount={props.perks ? transferHint : b2bHavale && transferHint ? t.markedProducts(transferHint) : null}
            transferTotal={
              // A firm's line havale has no single rate: it keeps the hint below.
              quote?.transfer_net_total && Number(quote.transfer_discount_rate) > 0
                ? m.payment.transferTotal(formatMoney(quote.transfer_net_total), rate(quote.transfer_discount_rate ?? 0))
                : null
            }
            transferRate={
              Number(quote?.transfer_discount_rate ?? 0) > 0
                ? rate(quote!.transfer_discount_rate!)
                : props.paymentMethod === "BANK_TRANSFER" && Number(quote?.discount_rate ?? 0) > 0
                  ? rate(quote!.discount_rate)
                  : null
            }
            cardAvailable={props.cardAvailable}
            saveCard={props.saveCard}
            onSaveCardChange={props.guest ? undefined : props.onSaveCardChange}
          />
          {props.paymentMethod === "BANK_TRANSFER" && <TransferDetails quote={quote} />}
          {/* Sultan Puan is a retail promotion too, so it is not offered to an
              account that cannot spend it, nor to anyone while it is off. */}
          {loyalty && (
            // With none to spend, a phone at /checkout is not told so.
            <div className={props.balance > 0 ? "" : "max-md:group-data-phone-checkout/co:hidden"}>
              <LoyaltyPointsInput
                balance={props.balance}
                value={props.points}
                onChange={props.onPointsChange}
                conversionRate={params.loyalty.conversion_rate}
              />
            </div>
          )}
          {/* Fewer points taken than asked: only "Sultan Puan ile Alınabilir" lines take them. */}
          {loyalty &&
            quote?.points_spend_cap !== undefined &&
            // The switches limit it, not the cart's size.
            Number(quote.points_spend_cap) <
              Number(quote.subtotal) - Number(quote.volume_discount_amount) - Number(quote.discount_amount) - 0.005 &&
            props.points * Number(params.loyalty.conversion_rate) > Number(quote.points_spend_cap) + 0.005 && (
              <p className="text-xs leading-5 text-amber-800 dark:text-amber-200">
                {t.pointsCapped(formatMoney(quote.points_spend_cap))}
              </p>
            )}
        </div>
      )}

      {/* A phone at /checkout has them at the top of the page, in the order's own line (PhoneSummaryToggle). */}
      <div className="max-md:group-data-phone-checkout/co:hidden">
        <SummaryTotals {...props} />
      </div>

      <div className="mt-5 space-y-3">
        {quoteError && <Alert variant="error">{quoteError}</Alert>}
        {checkoutError && (
          <div className="max-md:group-data-phone-checkout/co:hidden">
            <Alert variant="error">{checkoutError}</Alert>
          </div>
        )}

        {/* A request consents to nothing: no carriage price has been named, and
            the agreements belong to the sale that may follow it. The server
            agrees — see `is_quote_account` in the checkout engine. */}
        {isLoggedIn && needsConsent && !props.quoteOnly && (
          <ShippingConsent checked={props.shippingConsent} onChange={props.onShippingConsentChange} />
        )}

        {/* Both agreements, or no order — the server refuses one without them.
            A request is not an order, and is not asked. */}
        {isLoggedIn && !props.quoteOnly && (
          <LegalConsent
            value={props.agreements}
            onChange={props.onAgreementsChange}
            documents={props.legalDocuments}
          />
        )}

        {/* Optional and unticked: an order never depends on it. */}
        {isLoggedIn && props.showMarketingConsent && (
          <MarketingConsent checked={props.marketingConsent} onChange={props.onMarketingConsentChange} />
        )}

        {/* What the order still waits for, every item of it, right by the button
            — not only the first. Each entry takes the buyer to its field. */}
        {isLoggedIn && listed.length > 0 && (
          // A phone at /checkout has the pay button, and what holds it up, in its bar (PhonePayBar).
          <div className="max-md:group-data-phone-checkout/co:hidden">
            <CheckoutChecklist
              title={m.view.checklistTitle}
              problems={listed}
              urgent={props.showErrors}
              onPick={props.onProblemClick}
            />
          </div>
        )}

        {/* Never disabled for something missing: a tap then shows what and where
            (CartView.handleCheckout) instead of doing nothing. */}
        <Button type="button" onClick={props.onCheckout} loading={submitting} className="max-md:group-data-phone-checkout/co:hidden">
          {!isLoggedIn ? (
            props.quoteOnly ? (
              m.export.signIn
            ) : (
              t.signIn
            )
          ) : props.quoteOnly ? (
            submitting ? (
              m.export.submitting
            ) : (
              <>
                <Send className="h-4 w-4 rtl:-scale-x-100" aria-hidden /> {m.export.submit}
              </>
            )
          ) : submitting ? (
            props.paymentMethod === "CREDIT_CARD" ? t.openingPayment : t.placingOrder
          ) : (
            <>
              <Lock className="h-4 w-4" aria-hidden />{" "}
              {props.paymentMethod === "CREDIT_CARD" ? t.payByCard : t.placeOrder}
            </>
          )}
        </Button>
        {/* When it leaves: same day before the cutoff (16:00, Saturday 12:00), else the next dispatch. */}
        {!props.quoteOnly && (
          <p className="flex items-center justify-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
            <Zap className="h-3.5 w-3.5" aria-hidden />
            <DispatchNote />
          </p>
        )}
        {/* Next to the pay button, where a large order is decided: how the card is
            kept safe. Only what holds: TLS on every page, 3D Secure on every
            PayTR payment, and the card form is PayTR's, never stored here. */}
        {!props.quoteOnly && (
          <div className="space-y-2 rounded-xl bg-slate-50 px-3 py-2.5 text-center dark:bg-white/5">
            <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-medium text-slate-700 dark:text-zinc-300">
              <span className="inline-flex items-center gap-1">
                <Lock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden />
                {t.secureConnection}
              </span>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden />
                {t.secure3d}
              </span>
            </p>
            <PaymentBadges label={t.acceptedCards} compact />
            <p className="text-[11px] leading-4 text-slate-500 dark:text-zinc-400">{t.cardsNotStored}</p>
          </div>
        )}
        {!props.quoteOnly && (
          <p className="text-center text-xs text-slate-500 dark:text-zinc-400">
            {t.vatIncluded}
          </p>
        )}
      </div>
    </section>
  );
}

/** The list beside the pay button: grey while the form is being filled, red once a tap asked for the order. */
function CheckoutChecklist({
  title,
  problems,
  urgent,
  onPick,
}: {
  title: string;
  problems: CheckoutProblem[];
  urgent: boolean;
  onPick: (problem: CheckoutProblem) => void;
}) {
  return (
    <div
      aria-live="polite"
      className={`rounded-xl px-3 py-2.5 text-xs leading-5 transition-colors duration-200 ${
        urgent
          ? "bg-red-50 text-red-800 ring-1 ring-red-500/30 dark:bg-red-500/10 dark:text-red-200 dark:ring-red-400/30"
          : "bg-slate-50 text-slate-600 dark:bg-white/5 dark:text-zinc-300"
      }`}
    >
      <p className="font-semibold">{title}</p>
      <ul className="mt-1 space-y-0.5">
        {problems.map((problem) => (
          <li key={problem.field} className="flex items-start gap-1.5">
            <span aria-hidden className="mt-[0.5rem] h-1 w-1 shrink-0 rounded-full bg-current opacity-70" />
            <button
              type="button"
              onClick={() => onPick(problem)}
              className="text-start underline-offset-2 hover:underline focus-visible:underline focus-visible:outline-none"
            >
              {problem.message}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
