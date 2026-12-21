"use client";

import { AdminPanelLink } from "@/components/layout/AdminPanelLink";
import { initialsOf } from "@/lib/accountSections";
import type { User } from "@/types";

/**
 * The top of "Hesabım": the initials, the name and e-mail, and — for the panel
 * team — one compact "Yönetim Paneli →" line rather than a whole card.
 */
export function AccountHeaderCard({ user, className = "" }: { user: User; className?: string }) {
  return (
    <div
      className={`flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-white/10 dark:bg-zinc-900 ${className}`}
    >
      <span
        aria-hidden
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-bold tracking-wide text-white dark:bg-white dark:text-zinc-900"
      >
        {initialsOf(user.full_name, user.email)}
      </span>
      <div className="min-w-0 flex-1">
        {user.full_name && <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{user.full_name}</p>}
        <p className="truncate text-xs text-slate-500 rtl:text-right dark:text-zinc-400" dir="ltr">
          {user.email}
        </p>
        <AdminPanelLink variant="inline" className="mt-2" />
      </div>
    </div>
  );
}
