"use client";

import { useEffect, useState } from "react";
import { BadgeCheck, Loader2 } from "lucide-react";

import { useMessages } from "@/components/i18n/LocaleProvider";
import { api } from "@/lib/api";
import { reviewMessages } from "@/lib/i18n/messages/reviews";

import { ReviewForm } from "./ReviewForm";

interface OrderInfo {
  order_number: string;
  author_name: string;
  products: { product_id: string; name: string; slug: string; image_url: string | null; reviewed: boolean }[];
}

type Load = { kind: "loading" } | { kind: "invalid" } | { kind: "ok"; info: OrderInfo };

/**
 * The signed link's page (/yorum?token=…): the delivered order's products,
 * each with its own review form until reviewed. No sign-in: the token names
 * the order (backend app.services.reviews), and its reviews are verified.
 */
export function OrderReviews({ token }: { token: string }) {
  return (
    // One height for every state (loading, invalid, the forms' first view), so the footer never moves.
    <div className="min-h-[32rem]">
      <OrderReviewsBody token={token} />
    </div>
  );
}

function OrderReviewsBody({ token }: { token: string }) {
  const m = useMessages(reviewMessages);
  const [load, setLoad] = useState<Load>(token ? { kind: "loading" } : { kind: "invalid" });
  const [done, setDone] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    api
      .get<OrderInfo>("/reviews/order", { params: { token }, signal: controller.signal })
      .then(({ data }) => setLoad({ kind: "ok", info: data }))
      .catch(() => {
        if (!controller.signal.aborted) setLoad({ kind: "invalid" });
      });
    return () => controller.abort();
  }, [token]);

  if (load.kind === "loading") {
    return (
      <div className="flex min-h-48 items-center justify-center text-zinc-400" role="status">
        <Loader2 className="h-6 w-6 motion-safe:animate-spin" aria-hidden />
      </div>
    );
  }
  if (load.kind === "invalid") {
    return <p className="rounded-xl bg-zinc-50 p-4 text-sm text-zinc-700 dark:bg-white/5 dark:text-zinc-300">{m.link.invalid}</p>;
  }
  const { info } = load;
  const open = info.products.filter((p) => !p.reviewed && !done.has(p.product_id));
  return (
    <div className="space-y-6">
      <p className="text-sm leading-6 text-slate-700 dark:text-zinc-300">{m.link.intro(info.order_number)}</p>
      {open.length === 0 && (
        <p role="status" className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
          {m.link.allDone}
        </p>
      )}
      <ul className="space-y-6">
        {info.products.map((p) => {
          const reviewed = p.reviewed || done.has(p.product_id);
          return (
            <li key={p.product_id} className="rounded-2xl border border-border p-4 sm:p-5">
              <div className="mb-4 flex items-center gap-3">
                {p.image_url && (
                  // eslint-disable-next-line @next/next/no-img-element -- a small thumbnail from the API's media
                  <img src={p.image_url} alt="" width={56} height={56} className="h-14 w-14 shrink-0 rounded-lg object-cover" />
                )}
                <p className="font-semibold text-foreground">{p.name}</p>
                {reviewed && (
                  <span className="ms-auto inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    <BadgeCheck className="h-4 w-4" aria-hidden /> {m.link.reviewed}
                  </span>
                )}
              </div>
              {!reviewed && (
                <ReviewForm
                  productId={p.product_id}
                  endpoint={`/reviews/order?token=${encodeURIComponent(token)}`}
                  onDone={() => setDone((s) => new Set(s).add(p.product_id))}
                />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
