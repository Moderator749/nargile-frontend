"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import axios from "axios";
import { Package } from "lucide-react";

import Link from "@/components/i18n/Link";
import { useLocale, useMessages } from "@/components/i18n/LocaleProvider";
import { Alert } from "@/components/ui/Alert";
import { getApiErrorMessage } from "@/lib/errors";
import { formatMoney } from "@/lib/format";
import { canOptimiseImage } from "@/lib/home";
import { ordersMessages } from "@/lib/i18n/messages/orders";
import { lineHref } from "@/lib/orderDetail";
import { fetchOrderDetail } from "@/lib/ordersApi";
import type { OrderDetail, OrderDetailItem } from "@/types";

type State = { key: string; detail: OrderDetail | null; error: string | null };

const sectionCls = "rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-white/10 dark:bg-white/[0.03] sm:p-5";
const headingCls = "text-sm font-bold tracking-tight text-slate-900 dark:text-zinc-100";

/**
 * "Siparişlerim" › Detay: what the order bought — each line with its photo,
 * name (linked while the product is on sale), code, quantity × unit price and
 * line total. Loaded when first opened, in the page's language.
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
  const t = useMessages(ordersMessages).detail;
  return (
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
