"use client";

import { useEffect, useState, type ReactNode } from "react";
import axios from "axios";
import { ArrowRight, Bell, BellRing, CheckCheck, ChevronLeft, Megaphone, PackageCheck, PackagePlus, Sparkles, Tag, TrendingDown, type LucideIcon } from "lucide-react";

import Link from "@/components/i18n/Link";
import { useLocale, useMessages } from "@/components/i18n/LocaleProvider";
import { Alert } from "@/components/ui/Alert";
import { getApiErrorMessage } from "@/lib/errors";
import { formatDate, formatMoney } from "@/lib/format";
import { INTL_LOCALE } from "@/lib/i18n/messages";
import { notificationsMessages } from "@/lib/i18n/messages/notifications";
import { ctaText, isInternalLink, notificationHref, priceMove, savingPercent, textIn } from "@/lib/notificationDisplay";
import {
  fetchMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type CustomerNotification,
  type NotificationCategory,
} from "@/lib/notificationsApi";
import { useAuthStore } from "@/store/useAuthStore";
import { useAuthHydrated } from "@/store/useHasHydrated";
import { useNotifications } from "@/store/useNotifications";

/** Each kind's badge: its icon and colours (light and dark). */
const KIND: Record<NotificationCategory, { icon: LucideIcon; tone: string }> = {
  price_drop: {
    icon: TrendingDown,
    tone: "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/30",
  },
  // Neutral, and no arrow up: it informs, it does not alarm.
  price_rise: {
    icon: Tag,
    tone: "bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-white/5 dark:text-zinc-300 dark:ring-white/15",
  },
  back_in_stock: {
    icon: PackageCheck,
    tone: "bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-400/30",
  },
  // The one filled badge, and not in red: the card's button, stripe and
  // "Okunmadı" already are, and a new arrival has to stand out from them.
  new_product: { icon: PackagePlus, tone: "bg-violet-600 text-white ring-violet-600" },
  vip_offer: {
    icon: Sparkles,
    tone: "bg-amber-50 text-amber-800 ring-amber-600/25 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-400/30",
  },
  announcement: {
    icon: Megaphone,
    tone: "bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-white/5 dark:text-zinc-300 dark:ring-white/15",
  },
};

interface Loaded {
  token: string;
  items: CustomerNotification[] | null;
  error: string | null;
}

/**
 * "Bildirimler": the signed-in customer's notifications, unread first. An
 * unread card carries a red strip at its start and a dot; opening it marks it
 * read and follows its link (a product, a category), when it has one. The
 * header's badge is kept in step from every answer here.
 */
export function NotificationsView() {
  const locale = useLocale();
  const m = useMessages(notificationsMessages);
  const hydrated = useAuthHydrated();
  const token = useAuthStore((s) => s.token);
  const setUnread = useNotifications((s) => s.setUnread);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [busy, setBusy] = useState(false);
  const loadFailed = m.loadFailed;

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    fetchMyNotifications(controller.signal)
      .then(({ items, unread }) => {
        setLoaded({ token, items, error: null });
        setUnread(unread);
      })
      .catch((err: unknown) => {
        if (axios.isCancel(err)) return;
        setLoaded({ token, items: null, error: getApiErrorMessage(err, loadFailed) });
      });
    return () => controller.abort();
  }, [token, loadFailed, setUnread]);

  const current = token && loaded?.token === token ? loaded : null;
  const items = current?.items ?? [];
  const unread = items.filter((n) => !n.read_at).length;

  function markLocally(ids: number[] | "all") {
    const now = new Date().toISOString();
    setLoaded((prev) =>
      prev?.items
        ? { ...prev, items: prev.items.map((n) => (!n.read_at && (ids === "all" || ids.includes(n.id)) ? { ...n, read_at: now } : n)) }
        : prev,
    );
  }

  function open(n: CustomerNotification) {
    if (n.read_at) return;
    markLocally([n.id]);
    setUnread(unread - 1);
    markNotificationRead(n.id).then(setUnread).catch(() => undefined);
  }

  async function readAll() {
    setBusy(true);
    try {
      setUnread(await markAllNotificationsRead());
      markLocally("all");
    } catch {
      // The list stays as it was; the button can be pressed again.
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-8 pt-4 sm:px-6 sm:pt-6">
      {/* One tap back to the account centre the badge led here from. */}
      {token && (
        <Link
          href="/account"
          className="-ms-2 mb-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-slate-700 transition-colors duration-200 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-red-500 dark:text-zinc-300 dark:hover:bg-white/5 dark:hover:text-white"
        >
          <ChevronLeft className="h-5 w-5 rtl:rotate-180" aria-hidden />
          {m.backToAccount}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight sm:text-3xl">
            <BellRing className="h-7 w-7 text-red-600 dark:text-red-400" strokeWidth={1.75} aria-hidden />
            {m.title}
          </h1>
          {current?.items && (
            <p className="mt-1.5 text-sm text-slate-600 dark:text-zinc-400" aria-live="polite">
              {m.unreadSummary(unread)}
            </p>
          )}
        </div>
        {current?.items && current.items.length > 0 && (
          <button
            type="button"
            onClick={readAll}
            disabled={busy || unread === 0}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 shadow-sm transition-colors duration-200 hover:border-slate-900 hover:text-slate-900 disabled:pointer-events-none disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-white"
          >
            <CheckCheck className="h-4 w-4" aria-hidden />
            {m.markAll}
          </button>
        )}
      </div>

      <div className="mt-6">
        {!hydrated || (token && !current) ? (
          <div className="space-y-3" aria-busy>
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-100 dark:bg-white/5" />
            ))}
          </div>
        ) : !token ? (
          <p className="text-sm text-slate-600 dark:text-zinc-400">
            {m.signInBefore}
            <Link
              href="/login?next=/account/notifications"
              className="font-semibold text-red-600 hover:text-red-500 dark:text-red-400 dark:hover:text-red-300"
            >
              {m.signInLink}
            </Link>
            {m.signInAfter}
          </p>
        ) : current?.error ? (
          <Alert variant="error">{current.error}</Alert>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 px-6 py-14 text-center dark:border-white/15">
            <Bell className="mx-auto h-8 w-8 text-slate-300 dark:text-zinc-600" strokeWidth={1.5} aria-hidden />
            <p className="mx-auto mt-3 max-w-sm text-sm text-slate-500 dark:text-zinc-400">{m.empty}</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {items.map((n) => (
              <li key={n.id}>
                <NotificationCard n={n} onOpen={() => open(n)} intl={INTL_LOCALE[locale]} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}

/**
 * One notification as the customer sees it. `preview` (the panel's live
 * preview) draws the card alone, not wrapped in its link.
 */
export function NotificationCard({
  n,
  onOpen,
  intl,
  preview = false,
}: {
  n: CustomerNotification;
  onOpen: () => void;
  intl: string;
  preview?: boolean;
}) {
  const m = useMessages(notificationsMessages);
  const { title, body: text } = textIn(n, useLocale());
  const unread = !n.read_at;
  const kind = KIND[n.category] ?? KIND.announcement;
  const Icon = kind.icon;
  const move = priceMove(n.old_price, n.new_price);
  const pct = savingPercent(n.old_price, n.new_price);
  const cta = n.cta_url ? ctaText(n.cta_label, m) : null;

  const body = (
    <article
      className={`relative overflow-hidden rounded-2xl border p-4 transition-[border-color,box-shadow] duration-200 sm:p-5 ${
        unread
          ? "border-red-200 bg-white shadow-sm shadow-red-600/5 dark:border-red-500/30 dark:bg-zinc-900"
          : "border-slate-200 bg-white/70 dark:border-white/10 dark:bg-zinc-900/60"
      } ${n.cta_url || unread ? "group-hover:border-slate-400 group-hover:shadow-md dark:group-hover:border-white/30" : ""}`}
    >
      {/* The unread strip, at the start edge (the right in Arabic). */}
      {unread && <span aria-hidden className="absolute inset-y-0 start-0 w-1.5 bg-red-600 dark:bg-red-500" />}
      <div className="flex flex-wrap items-center gap-2 ps-1">
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ring-1 ring-inset ${kind.tone}`}>
          <Icon className="h-3.5 w-3.5" aria-hidden />
          {m.categories[n.category] ?? n.category}
        </span>
        {unread && (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-red-600 dark:text-red-400">
            <span aria-hidden className="h-2 w-2 rounded-full bg-red-600 dark:bg-red-500" />
            {m.unread}
          </span>
        )}
        {n.published_at && (
          <time dateTime={n.published_at} className="ms-auto text-xs text-slate-500 dark:text-zinc-500">
            {formatDate(n.published_at, intl)}
          </time>
        )}
      </div>

      {/* The shop's own words: <bdi> keeps their full stop at the end on the Arabic page. */}
      <h2 className={`mt-3 ps-1 text-base leading-snug sm:text-lg ${unread ? "font-bold text-slate-900 dark:text-white" : "font-semibold text-slate-700 dark:text-zinc-200"}`}>
        <bdi>{title}</bdi>
      </h2>
      {text && <p className="mt-1.5 ps-1 text-sm leading-relaxed text-slate-600 dark:text-zinc-400"><bdi>{text}</bdi></p>}

      {(move || cta) && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 ps-1">
          {move && n.old_price && n.new_price ? (
            <p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <span className={`text-sm ${move === "drop" ? "text-slate-400 line-through decoration-slate-400/80 dark:text-zinc-500" : "text-slate-500 dark:text-zinc-400"}`}>{formatMoney(n.old_price)}</span>
              <ArrowRight className="h-3.5 w-3.5 self-center text-slate-400 rtl:-scale-x-100" aria-hidden />
              <span className="text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">{formatMoney(n.new_price)}</span>
              {pct !== null && <span className="rounded-md bg-red-600 px-2 py-0.5 text-xs font-bold text-white">{m.saving(pct)}</span>}
              <span className="text-[11px] text-slate-400 dark:text-zinc-500">{m.taxNote}</span>
            </p>
          ) : (
            <span />
          )}
          {cta && (
            <span className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white transition-colors duration-200 group-hover:bg-red-500">
              {cta}
              <ArrowRight className="h-4 w-4 transition-transform duration-200 rtl:-scale-x-100 motion-safe:group-hover:translate-x-0.5 rtl:motion-safe:group-hover:-translate-x-0.5" aria-hidden />
            </span>
          )}
        </div>
      )}
    </article>
  );

  if (preview) return <div className="group">{body}</div>;
  const focus = "group block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500";
  let wrapped: ReactNode;
  if (isInternalLink(n.cta_url)) {
    wrapped = (
      <Link href={notificationHref(n.cta_url)} onClick={onOpen} className={focus}>
        {body}
      </Link>
    );
  } else if (n.cta_url) {
    wrapped = (
      <a href={n.cta_url} target="_blank" rel="noopener noreferrer" onClick={onOpen} className={focus}>
        {body}
      </a>
    );
  } else if (unread) {
    wrapped = (
      <button type="button" onClick={onOpen} aria-label={`${title} — ${m.markRead}`} className={`${focus} w-full text-start`}>
        {body}
      </button>
    );
  } else {
    wrapped = body;
  }
  return wrapped;
}
