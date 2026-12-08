"use client";

import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, Check, X } from "lucide-react";

import { AdminPageHeader, panelClass } from "@/components/admin/AdminShell";
import { Stars } from "@/components/reviews/Stars";
import { Alert } from "@/components/ui/Alert";
import { adminListReviews, adminUpdateReview, type AdminReview, type ReviewStatus } from "@/lib/adminApi";
import { getApiErrorMessage } from "@/lib/errors";
import { formatDateParts } from "@/lib/format";

const LABEL: Record<ReviewStatus, string> = { pending: "Bekleyen", approved: "Onaylı", rejected: "Reddedilen" };
const TONE: Record<ReviewStatus, string> = {
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200",
  approved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200",
  rejected: "bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-zinc-300",
};
const FILTERS: (ReviewStatus | null)[] = ["pending", "approved", "rejected", null];

/**
 * Yorumlar: customer reviews waiting for a decision (and the decided ones).
 * Approve or reject in one click; the shop's reply is saved with its own
 * button. Only approved reviews reach the product page and its Google stars;
 * every decision drops the storefront's cache at once (backend).
 */
export function AdminReviewsView() {
  const [filter, setFilter] = useState<ReviewStatus | null>("pending");
  const [items, setItems] = useState<AdminReview[] | null>(null);
  const [pending, setPending] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [replies, setReplies] = useState<Record<number, string>>({});

  const load = useCallback((status: ReviewStatus | null, signal?: AbortSignal) => {
    adminListReviews(status, signal)
      .then((page) => {
        setItems(page.items);
        setPending(page.pending_count);
      })
      .catch((err: unknown) => {
        if (!signal?.aborted) setError(getApiErrorMessage(err, "Yorumlar yüklenemedi."));
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(filter, controller.signal);
    return () => controller.abort();
  }, [filter, load]);

  async function save(review: AdminReview, body: { status?: ReviewStatus; admin_reply?: string | null }) {
    setBusy(review.id);
    setError(null);
    try {
      await adminUpdateReview(review.id, body);
      load(filter);
    } catch (err) {
      setError(getApiErrorMessage(err, "Kaydedilemedi."));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Yorumlar"
        description="Müşteri yorumları onaylanmadan yayınlanmaz. Onaylı yorumlar ürün sayfasında, kartlarda ve Google yıldızlarında (AggregateRating) kullanılır."
      />
      <div role="tablist" aria-label="Yorum durumu filtresi" className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f ?? "all"}
            type="button"
            role="tab"
            aria-selected={filter === f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
              filter === f ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-white/5 dark:text-zinc-300"
            }`}
          >
            {f ? LABEL[f] : "Tümü"}
            {f === "pending" && pending > 0 && <span className="ms-1.5 tabular-nums">({pending})</span>}
          </button>
        ))}
      </div>
      {error && <Alert variant="error">{error}</Alert>}
      <section className={`${panelClass} overflow-hidden`}>
        {items === null ? (
          <p className="p-5 text-sm text-slate-500">Yükleniyor…</p>
        ) : items.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">Bu durumda yorum yok.</p>
        ) : (
          <ul className="divide-y divide-slate-200 dark:divide-white/10">
            {items.map((r) => {
              const { date, time } = formatDateParts(r.created_at);
              const reply = replies[r.id] ?? r.admin_reply ?? "";
              return (
                <li key={r.id} className="grid gap-4 px-5 py-4 md:grid-cols-[1fr_18rem]">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${TONE[r.status]}`}>{LABEL[r.status]}</span>
                      <Stars value={r.rating} size={14} label={`5 üzerinden ${r.rating}`} />
                      <span className="font-semibold">{r.author_name}</span>
                      {r.is_verified_purchase && (
                        <span className="inline-flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400">
                          <BadgeCheck className="h-3.5 w-3.5" aria-hidden /> Doğrulanmış alıcı{r.order_number ? ` · ${r.order_number}` : ""}
                        </span>
                      )}
                      <span className="ms-auto text-xs tabular-nums text-slate-500">
                        {date} {time}
                      </span>
                    </div>
                    <a href={`/${r.product_slug}`} target="_blank" rel="noreferrer" className="mt-1 block text-xs font-medium text-red-700 hover:underline dark:text-red-400">
                      {r.product_name}
                    </a>
                    <p className="mt-2 whitespace-pre-line text-sm text-slate-700 dark:text-zinc-300">{r.comment}</p>
                  </div>
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busy === r.id || r.status === "approved"}
                        onClick={() => save(r, { status: "approved" })}
                        className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <Check className="h-4 w-4" aria-hidden /> Onayla
                      </button>
                      <button
                        type="button"
                        disabled={busy === r.id || r.status === "rejected"}
                        onClick={() => save(r, { status: "rejected" })}
                        className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-lg bg-slate-200 text-sm font-semibold text-slate-800 hover:bg-slate-300 disabled:opacity-50 dark:bg-white/10 dark:text-zinc-200"
                      >
                        <X className="h-4 w-4" aria-hidden /> Reddet
                      </button>
                    </div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400">
                      Mağaza yanıtı
                      <textarea
                        value={reply}
                        maxLength={2000}
                        rows={3}
                        onChange={(e) => setReplies((s) => ({ ...s, [r.id]: e.target.value }))}
                        className="mt-1 block w-full resize-y rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm dark:border-white/15 dark:bg-zinc-900"
                      />
                    </label>
                    <button
                      type="button"
                      disabled={busy === r.id || reply === (r.admin_reply ?? "")}
                      onClick={() => save(r, { admin_reply: reply.trim() || null })}
                      className="h-8 w-full rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50 dark:border-white/15 dark:hover:bg-white/5"
                    >
                      Yanıtı kaydet
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
