import { BadgeCheck } from "lucide-react";

import { SmoothAnchor } from "@/components/home/SmoothAnchor";
import { getI18n, getMessages } from "@/lib/i18n/server";
import { reviewMessages } from "@/lib/i18n/messages/reviews";
import { PAGE_CONTAINER } from "@/lib/layout";
import type { ReviewSummary } from "@/lib/server/catalog";

import { MemberReviewForm } from "./MemberReviewForm";
import { Stars, ratingText } from "./Stars";

const INTL = { tr: "tr-TR", en: "en-GB", ar: "ar" } as const;

/**
 * "Müşteri Yorumları" (#yorumlar): the approved reviews, newest first, each
 * with its verified-buyer mark and the shop's reply, then "Yorum Yaz". All
 * in the server's HTML; the section is drawn whether or not there are reviews.
 */
export async function ProductReviews({ productId, summary }: { productId: string; summary: ReviewSummary | null }) {
  const [m, { locale }] = await Promise.all([getMessages(reviewMessages), getI18n()]);
  const date = new Intl.DateTimeFormat(INTL[locale], { day: "numeric", month: "long", year: "numeric" });
  const reviews = summary?.reviews ?? [];
  const average = summary?.average && summary.count > 0 ? ratingText(summary.average, INTL[locale]) : null;
  return (
    <section id="yorumlar" aria-labelledby="yorumlar-baslik" className={`${PAGE_CONTAINER} scroll-mt-28 pb-10`}>
      <div className="border-t border-border pt-8">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h2 id="yorumlar-baslik" className="text-xl font-bold tracking-tight text-foreground">
            {m.heading}
          </h2>
          {average && summary && (
            <span className="flex items-center gap-2 text-sm text-slate-700 dark:text-zinc-300">
              <Stars value={Number(summary.average)} size={18} label={m.outOf(average)} />
              <span className="font-semibold">{m.summary(average, summary.count)}</span>
            </span>
          )}
        </div>
        {reviews.length === 0 ? (
          <p className="mt-4 text-sm text-slate-600 dark:text-zinc-400">{m.none}</p>
        ) : (
          <ul className="mt-6 grid gap-4 md:grid-cols-2">
            {reviews.map((r) => (
              <li key={r.id} className="rounded-2xl border border-border p-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Stars value={r.rating} size={14} label={m.outOf(String(r.rating))} />
                  <span className="text-sm font-semibold text-foreground">{r.author_name}</span>
                  {r.is_verified_purchase && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      <BadgeCheck className="h-3.5 w-3.5" aria-hidden /> {m.verified}
                    </span>
                  )}
                  <time dateTime={r.created_at} className="ms-auto text-xs text-slate-500 dark:text-zinc-400">
                    {date.format(new Date(r.created_at))}
                  </time>
                </div>
                <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-700 dark:text-zinc-300">{r.comment}</p>
                {r.admin_reply && (
                  <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm dark:bg-white/5">
                    <p className="text-xs font-semibold text-slate-900 dark:text-zinc-100">{m.shopReply}</p>
                    <p className="mt-1 whitespace-pre-line text-slate-700 dark:text-zinc-300">{r.admin_reply}</p>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-8 max-w-2xl">
          <h3 className="mb-3 text-base font-semibold text-foreground">{m.write}</h3>
          <MemberReviewForm productId={productId} />
        </div>
      </div>
    </section>
  );
}

/** Under the product's name: the stars and how many, a link down to the reviews; nothing without an approved one. */
export function RatingSummary({ summary, label }: { summary: ReviewSummary | null; label: (average: string, count: number) => string }) {
  if (!summary || summary.count < 1 || !summary.average) return null;
  const average = ratingText(summary.average);
  return (
    // Glides down to "Müşteri Yorumları" (a plain jump with reduced motion or no JS).
    <SmoothAnchor
      href="#yorumlar"
      className="mt-2 inline-flex items-center gap-2 text-sm text-slate-700 transition-colors duration-200 hover:text-slate-950 dark:text-zinc-300 dark:hover:text-white"
    >
      <Stars value={Number(summary.average)} size={16} />
      <span className="font-semibold">{label(average, summary.count)}</span>
    </SmoothAnchor>
  );
}
