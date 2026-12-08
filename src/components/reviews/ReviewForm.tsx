"use client";

import { useId, useState, type FormEvent } from "react";
import axios from "axios";
import { CheckCircle2, Star } from "lucide-react";

import { useLocale, useMessages } from "@/components/i18n/LocaleProvider";
import { Button } from "@/components/ui/Button";
import { api } from "@/lib/api";
import { reviewMessages } from "@/lib/i18n/messages/reviews";

/**
 * A review: 1–5 stars, a comment, an optional display name, and a hidden
 * honeypot. Posted to `endpoint` — /reviews for a signed-in member, or
 * /reviews/order?token=… from the signed link — and held for the panel.
 */
export function ReviewForm({ productId, endpoint, onDone }: { productId: string; endpoint: string; onDone?: () => void }) {
  const m = useMessages(reviewMessages);
  const locale = useLocale();
  const id = useId();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "busy" | "done">("idle");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (status === "busy") return;
    if (!rating) return setProblem(m.problems.rating);
    if (comment.trim().length < 10 || comment.trim().length > 2000) return setProblem(m.problems.comment);
    setProblem(null);
    setStatus("busy");
    try {
      await api.post(endpoint, {
        product_id: productId,
        rating,
        comment: comment.trim(),
        author_name: name.trim() || null,
        locale,
        website: website || null,
      });
      setStatus("done");
      onDone?.();
    } catch (err) {
      const code = axios.isAxiosError(err) ? err.response?.status : undefined;
      const detail = axios.isAxiosError(err) ? err.response?.data?.detail : undefined;
      setProblem(code === 429 ? m.problems.tooMany : typeof detail === "string" ? detail : m.problems.failed);
      setStatus("idle");
    }
  }

  if (status === "done") {
    return (
      <p role="status" className="flex items-start gap-2 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {m.thanks}
      </p>
    );
  }

  const shown = hover || rating;
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <fieldset>
        <legend className="text-sm font-medium text-slate-700 dark:text-zinc-300">{m.rating}</legend>
        <div className="mt-1.5 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={rating === n}
              aria-label={`${n} — ${m.ratingLabels[n - 1]}`}
              onClick={() => setRating(n)}
              onMouseEnter={() => setHover(n)}
              className="rounded p-0.5 focus-visible:outline-2 focus-visible:outline-red-500"
            >
              <Star className={`h-7 w-7 ${n <= shown ? "fill-amber-400 text-amber-400" : "text-slate-300 dark:text-zinc-600"}`} aria-hidden />
            </button>
          ))}
          <span className="ms-2 min-w-20 text-sm text-slate-600 dark:text-zinc-400">{shown ? m.ratingLabels[shown - 1] : ""}</span>
        </div>
      </fieldset>
      <div className="space-y-1.5">
        <label htmlFor={`${id}-comment`} className="block text-sm font-medium text-slate-700 dark:text-zinc-300">
          {m.comment}
        </label>
        <textarea
          id={`${id}-comment`}
          value={comment}
          maxLength={2000}
          rows={4}
          onChange={(e) => setComment(e.target.value)}
          className="block w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-100"
        />
        <p className="text-xs text-slate-500 dark:text-zinc-400">{m.commentHint}</p>
      </div>
      <div className="space-y-1.5">
        <label htmlFor={`${id}-name`} className="block text-sm font-medium text-slate-700 dark:text-zinc-300">
          {m.name}
        </label>
        <input
          id={`${id}-name`}
          value={name}
          maxLength={60}
          onChange={(e) => setName(e.target.value)}
          className="block h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-sm focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20 sm:max-w-xs dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-100"
        />
        <p className="text-xs text-slate-500 dark:text-zinc-400">{m.nameHint}</p>
      </div>
      {/* The honeypot: invisible and out of the tab order; a person never fills it (not pushed off-screen: that widened the RTL page). */}
      <div aria-hidden className="pointer-events-none absolute h-px w-px overflow-hidden opacity-0 [clip-path:inset(50%)]">
        <label htmlFor={`${id}-website`}>Website</label>
        <input id={`${id}-website`} name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>
      {problem && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {problem}
        </p>
      )}
      <Button type="submit" loading={status === "busy"} className="sm:w-auto sm:px-6">
        {status === "busy" ? m.sending : m.submit}
      </Button>
    </form>
  );
}
