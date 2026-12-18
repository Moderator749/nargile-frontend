"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import axios from "axios";
import { ExternalLink, Package } from "lucide-react";

import Link from "@/components/i18n/Link";
import { useLocale, useMessages } from "@/components/i18n/LocaleProvider";
import { Alert } from "@/components/ui/Alert";
import { countryName } from "@/lib/countries";
import { getApiErrorMessage } from "@/lib/errors";
import { formatDate, formatMoney } from "@/lib/format";
import { canOptimiseImage } from "@/lib/home";
import { INTL_LOCALE } from "@/lib/i18n/messages";
import { ordersMessages } from "@/lib/i18n/messages/orders";
import { breakdownRows, lineHref } from "@/lib/orderDetail";
import { fetchOrderDetail } from "@/lib/ordersApi";
import { shippingOption } from "@/lib/shipping";
import { carrierName, trackingHref } from "@/lib/tracking";
import type { OrderDetail, OrderDetailItem } from "@/types";

type State = { key: string; detail: OrderDetail | null; error: string | null };

const sectionCls = "rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-white/10 dark:bg-white/[0.03] sm:p-5";
const headingCls = "text-sm font-bold tracking-tight text-slate-900 dark:text-zinc-100";
const labelCls = "text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400";

/**
 * "Siparişlerim" › Detay: one order in full — what was bought, the amounts as
 * the order recorded them, and where it went, how it was paid and where the
 * parcel is. Loaded when first opened, in the page's language.
 */
export function OrderDetailPanel({ orderId, id }: { orderId: string; id: string }) {
  const locale = useLocale();
  const t = useMessages(ordersMessages).detail;
  const [state, setState] = useState<State | null>(null);
  const [attempt, setAttempt] = useState(0);
  const key = `${orderId}:${locale}:${attempt}`;

  useEffect(() => {
    const controller = new AbortController();
    fetchOrderDetail(orderId, locale, controller.signal)
      .then((detail) => setState({ key, detail, error: null }))
      .catch((err: unknown) => {
        if (axios.isCancel(err)) return;
        setState({ key, detail: null, error: getApiErrorMessage(err, t.loadFailed) });
      });
    return () => controller.abort();
  }, [orderId, locale, key, t.loadFailed]);

  const current = state?.key === key ? state : null;

  return (
    <div id={id} className="mt-4 border-t border-slate-200 pt-4 dark:border-white/10">
      {!current ? (
        <div role="status" aria-live="polite" className="space-y-3">
          <span className="sr-only">{t.loading}</span>
          {[0, 1].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="h-14 w-14 shrink-0 animate-pulse rounded-lg bg-slate-100 dark:bg-white/5" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-2/3 animate-pulse rounded bg-slate-100 dark:bg-white/5" />
                <div className="h-3 w-1/3 animate-pulse rounded bg-slate-100 dark:bg-white/5" />
              </div>
            </div>
          ))}
          <div className="h-24 animate-pulse rounded-xl bg-slate-100 dark:bg-white/5" />
        </div>
      ) : current.error || !current.detail ? (
        <div className="space-y-3">
          <Alert variant="error">{current.error ?? t.loadFailed}</Alert>
          <button
            type="button"
            onClick={() => setAttempt((n) => n + 1)}
            className="inline-flex h-10 items-center rounded-lg px-4 text-sm font-semibold text-slate-700 ring-1 ring-slate-300 transition-colors hover:bg-slate-50 dark:text-zinc-300 dark:ring-white/15 dark:hover:bg-white/5"
          >
            {t.retry}
          </button>
        </div>
      ) : (
        <Detail order={current.detail} />
      )}
    </div>
  );
}

function Detail({ order }: { order: OrderDetail }) {
  const locale = useLocale();
  const t = useMessages(ordersMessages).detail;
  const list = useMessages(ordersMessages).list;
  const intl = INTL_LOCALE[locale];
  const a = order.shipping_address;
  const shipping = shippingOption(order.shipping_method, locale);
  const carrier = carrierName(order, locale);
  const track = trackingHref(order);
  const rows = breakdownRows(order);
  const rowLabel = { subtotal: t.subtotal, discount: t.discount, recovery: t.recovery, points: t.points, shipping: t.shipping };
  const inv = order.invoice_address;

  return (
    <div className="space-y-4">
      {/* 1 · Alınan Ürünler */}
      <section aria-labelledby={`${order.id}-items`} className={sectionCls}>
        <h3 id={`${order.id}-items`} className={headingCls}>
          {t.itemsHeading}
        </h3>
        <ul className="mt-3 divide-y divide-slate-200 dark:divide-white/10">
          {order.items.map((item) => (
            <Line key={item.id} item={item} />
          ))}
        </ul>
      </section>

      <div className="grid gap-4 md:grid-cols-5">
        {/* 2 · Tutar Dökümü */}
        <section aria-labelledby={`${order.id}-amounts`} className={`${sectionCls} md:col-span-2`}>
          <h3 id={`${order.id}-amounts`} className={headingCls}>
            {t.amountsHeading}
          </h3>
          <dl className="mt-3 space-y-2 text-sm">
            {rows.map((r) => (
              <div key={r.key} className="flex items-baseline justify-between gap-3">
                <dt className="text-slate-600 dark:text-zinc-400">{rowLabel[r.key]}</dt>
                <dd
                  className={`text-end tabular-nums ${r.discount ? "text-emerald-700 dark:text-emerald-400" : "text-slate-900 dark:text-zinc-100"}`}
                >
                  {r.shippingNote === "receiver" ? (
                    <span className="text-xs text-amber-800 dark:text-amber-200">{t.shippingReceiver}</span>
                  ) : r.shippingNote === "free" ? (
                    <span className="font-medium text-emerald-700 dark:text-emerald-400">{t.shippingFree}</span>
                  ) : (
                    <>
                      {r.discount && "−"}
                      {formatMoney(r.amount)}
                    </>
                  )}
                </dd>
              </div>
            ))}
            <div className="flex items-baseline justify-between gap-3 border-t border-slate-200 pt-2.5 dark:border-white/10">
              <dt className="font-bold text-slate-900 dark:text-zinc-100">{t.grandTotal}</dt>
              <dd className="text-base font-bold tabular-nums text-slate-900 dark:text-zinc-100">{formatMoney(order.grand_total)}</dd>
            </div>
          </dl>
        </section>

        {/* 3 · Teslimat, Ödeme & Kargo */}
        <section aria-labelledby={`${order.id}-delivery`} className={`${sectionCls} md:col-span-3`}>
          <h3 id={`${order.id}-delivery`} className={headingCls}>
            {t.deliveryHeading}
          </h3>
          <div className="mt-3 grid gap-4 text-sm sm:grid-cols-2">
            <div className="min-w-0">
              <p className={labelCls}>{t.delivery}</p>
              <p className="mt-1 font-medium text-slate-900 dark:text-zinc-100">{shipping.title}</p>
              {order.shipping_branch_name && (
                <p className="mt-1 font-semibold text-slate-900 dark:text-zinc-100">{order.shipping_branch_name}</p>
              )}
              {a && (
                <address className="mt-1 break-words not-italic leading-6 text-slate-700 dark:text-zinc-300">
                  {a.full_name} · <span dir="ltr">{a.phone}</span>
                  <br />
                  {a.line}
                  <br />
                  {[a.district, a.city].filter(Boolean).join(" / ")}
                  {a.country !== "TR" && <> · {countryName(a.country, locale)}</>}
                </address>
              )}
              {order.receiver_name && (
                <p className="mt-2 text-xs text-slate-600 dark:text-zinc-400">
                  {t.receiver}: <span className="font-medium text-slate-800 dark:text-zinc-200">{order.receiver_name}</span>
                  {order.receiver_phone && (
                    <>
                      {" · "}
                      <span dir="ltr">{order.receiver_phone}</span>
                    </>
                  )}
                </p>
              )}
              {order.freight_company_name && (
                <p className="mt-2 text-xs text-slate-600 dark:text-zinc-400">
                  {t.freight}: {order.freight_company_name}
                  {order.freight_phone && (
                    <>
                      {" · "}
                      <span dir="ltr">{order.freight_phone}</span>
                    </>
                  )}
                </p>
              )}
              {order.shipping_contract_no && (
                <p className="mt-2 text-xs text-slate-600 dark:text-zinc-400">
                  {t.contractNo}: <span className="font-mono">{order.shipping_contract_no}</span>
                </p>
              )}
            </div>

            <div className="min-w-0 space-y-4">
              <div>
                <p className={labelCls}>{t.payment}</p>
                <p className="mt-1 font-medium text-slate-900 dark:text-zinc-100">
                  {order.payment_method === "BANK_TRANSFER" ? list.bankTransfer : list.creditCard}
                </p>
                {order.paid_at && <p className="mt-0.5 text-xs text-slate-600 dark:text-zinc-400">{t.paidAt(formatDate(order.paid_at, intl))}</p>}
              </div>
              <div>
                <p className={labelCls}>{t.cargo}</p>
                {order.status === "SHIPPED" || order.status === "DELIVERED" || order.tracking_code ? (
                  <>
                    {carrier && <p className="mt-1 font-medium text-slate-900 dark:text-zinc-100">{carrier}</p>}
                    {order.tracking_code && (
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-zinc-400">
                        {t.trackingNo}: <span className="font-mono text-slate-800 dark:text-zinc-200">{order.tracking_code}</span>
                      </p>
                    )}
                    {order.carrier_status_text && (
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-zinc-400">{order.carrier_status_text}</p>
                    )}
                    {order.shipped_at && <p className="mt-0.5 text-xs text-slate-600 dark:text-zinc-400">{t.shippedAt(formatDate(order.shipped_at, intl))}</p>}
                    {order.delivered_at && (
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-zinc-400">{t.deliveredAt(formatDate(order.delivered_at, intl))}</p>
                    )}
                    {track && (
                      <a
                        href={track}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white transition-colors hover:bg-slate-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
                      >
                        {t.track} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                      </a>
                    )}
                  </>
                ) : (
                  <p className="mt-1 text-slate-600 dark:text-zinc-400">{t.notShipped}</p>
                )}
              </div>
            </div>

            {order.invoice_to_company && (
              <div className="min-w-0 sm:col-span-2">
                <p className={labelCls}>{t.invoice}</p>
                <p className="mt-1 break-words font-medium text-slate-900 dark:text-zinc-100">
                  {order.invoice_company_title}
                  {order.invoice_trade_name && <span className="font-normal text-slate-600 dark:text-zinc-400"> · {order.invoice_trade_name}</span>}
                </p>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-zinc-400">
                  {order.invoice_tax_office && <>{t.taxOffice}: {order.invoice_tax_office} · </>}
                  {order.invoice_tax_number && (
                    <>
                      {t.taxNo}: <span dir="ltr" className="font-mono">{order.invoice_tax_number}</span>
                    </>
                  )}
                </p>
                {inv && (
                  <p className="mt-0.5 break-words text-xs text-slate-600 dark:text-zinc-400">
                    {inv.line} · {[inv.district, inv.city].filter(Boolean).join(" / ")}
                  </p>
                )}
              </div>
            )}

            {order.order_note && (
              <div className="min-w-0 sm:col-span-2">
                <p className={labelCls}>{t.note}</p>
                <p className="mt-1 whitespace-pre-line break-words text-slate-700 dark:text-zinc-300">{order.order_note}</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function Line({ item }: { item: OrderDetailItem }) {
  const t = useMessages(ordersMessages).detail;
  const name = item.product_name ?? t.unknownProduct;
  const href = lineHref(item);
  const unit = Number(item.unit_price);

  const photo = (
    <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white text-slate-400 ring-1 ring-black/5 dark:bg-zinc-100 sm:h-16 sm:w-16">
      {item.image_url ? (
        <Image
          src={item.image_url}
          alt=""
          fill
          sizes="64px"
          unoptimized={!canOptimiseImage(item.image_url)}
          className="object-contain p-1 mix-blend-multiply"
        />
      ) : (
        <Package className="h-6 w-6" strokeWidth={1.25} aria-hidden />
      )}
    </div>
  );

  return (
    <li className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
      {href ? (
        <Link href={href} tabIndex={-1} aria-hidden className="shrink-0">
          {photo}
        </Link>
      ) : (
        photo
      )}
      <div className="min-w-0 flex-1">
        {href ? (
          <Link
            href={href}
            className="line-clamp-2 break-words text-sm font-semibold text-slate-900 transition-colors hover:text-red-700 dark:text-zinc-100 dark:hover:text-red-400"
          >
            {name}
          </Link>
        ) : (
          <p className="line-clamp-2 break-words text-sm font-semibold text-slate-900 dark:text-zinc-100">{name}</p>
        )}
        <p className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-slate-500 dark:text-zinc-400">
          {item.color_name && (
            <span>
              {t.colour}: {item.color_name}
            </span>
          )}
          {item.sku && (
            <span>
              {t.code}: <span dir="ltr" className="font-mono">{item.sku}</span>
            </span>
          )}
          {!href && item.product_name && <span className="italic">{t.notOnSale}</span>}
        </p>
        <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm">
          <span className="tabular-nums text-slate-600 dark:text-zinc-400">
            <span dir="ltr">
              {item.quantity} × {formatMoney(unit)}
            </span>
          </span>
          <span className="font-semibold tabular-nums text-slate-900 dark:text-zinc-100">{formatMoney(item.line_total)}</span>
        </div>
      </div>
    </li>
  );
}
