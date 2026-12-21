"use client";

import { BellRing, ChevronRight } from "lucide-react";

import Link from "@/components/i18n/Link";
import { useMessages } from "@/components/i18n/LocaleProvider";
import { accountHubMessages } from "@/lib/i18n/messages/account";

/** "3 okunmamış bildiriminiz var — Görüntüle →": one tap to them, shown only while some are unread. */
export function UnreadBanner({ unread, className = "" }: { unread: number; className?: string }) {
  const m = useMessages(accountHubMessages);
  if (unread <= 0) return null;
  return (
    <Link
      href="/account/notifications"
      className={`group flex min-h-12 items-center gap-3 rounded-2xl bg-red-600 px-4 py-2.5 text-white shadow-sm shadow-red-600/20 transition-colors duration-200 hover:bg-red-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 dark:bg-red-600/90 dark:hover:bg-red-500 ${className}`}
    >
      <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15">
        <BellRing className="h-4 w-4" aria-hidden />
        <span aria-hidden className="absolute -end-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-amber-300 ring-2 ring-red-600 motion-safe:animate-pulse" />
      </span>
      <span className="min-w-0 flex-1 text-sm font-semibold leading-snug">{m.unreadBanner(unread)}</span>
      <span className="inline-flex shrink-0 items-center gap-0.5 text-sm font-bold">
        {m.view}
        <ChevronRight className="h-4 w-4 transition-transform duration-200 rtl:rotate-180 motion-safe:group-hover:translate-x-0.5 rtl:motion-safe:group-hover:-translate-x-0.5" aria-hidden />
      </span>
    </Link>
  );
}
