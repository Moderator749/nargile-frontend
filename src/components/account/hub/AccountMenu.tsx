"use client";

import type { ReactNode } from "react";
import { Bell, Building2, ChevronRight, CreditCard, KeyRound, LayoutGrid, LogOut, MapPin, Megaphone, Package, UserRound } from "lucide-react";

import Link from "@/components/i18n/Link";
import { useLocale, useMessages } from "@/components/i18n/LocaleProvider";
import { KumbaraIcon } from "@/components/icons/LoyaltyIcons";
import { sectionHref, type AccountSection } from "@/lib/accountSections";
import { INTL_LOCALE } from "@/lib/i18n/messages";
import {
  accountHubMessages,
  accountMessages,
  addressBookMessages,
  b2bPanelMessages,
  communicationMessages,
  passwordMessages,
  profileMessages,
} from "@/lib/i18n/messages/account";
import { chromeMessages } from "@/lib/i18n/messages/layout";
import { badgeText } from "@/lib/notificationDisplay";
import { useAuthStore } from "@/store/useAuthStore";
import type { User, Wallet } from "@/types";

import type { AccountSummary } from "./useAccountSummary";

/** Each section's title: the panel's own heading, so menu, page and panel always agree. */
export function useSectionTitles(): Record<AccountSection, string> {
  const hub = useMessages(accountHubMessages);
  return {
    profile: useMessages(profileMessages).heading,
    addresses: useMessages(addressBookMessages).heading,
    wallet: hub.walletSection,
    password: useMessages(passwordMessages).heading,
    communication: useMessages(communicationMessages).heading,
    business: useMessages(b2bPanelMessages).heading,
  };
}

const ICONS: Record<AccountSection, ReactNode> = {
  profile: <UserRound className="h-[18px] w-[18px]" aria-hidden />,
  addresses: <MapPin className="h-[18px] w-[18px]" aria-hidden />,
  wallet: <KumbaraIcon className="h-[18px] w-[18px]" />,
  password: <KeyRound className="h-[18px] w-[18px]" aria-hidden />,
  communication: <Megaphone className="h-[18px] w-[18px]" aria-hidden />,
  business: <Building2 className="h-[18px] w-[18px]" aria-hidden />,
};

interface Entry {
  key: string;
  href: string;
  label: string;
  icon: ReactNode;
  /** One line under the label (the phone's list only). */
  summary?: string;
  badge?: string | null;
  active?: boolean;
}

interface MenuProps {
  user: User;
  sections: readonly AccountSection[];
  /** The section open now; null on the hub. */
  current: AccountSection | null;
  cari: boolean;
  unread: number;
  summary: AccountSummary;
  wallet: Wallet | null;
  className?: string;
}

/** The one-line summary under each section on the phone's list. */
function useSummaries({ user, summary, wallet }: Pick<MenuProps, "user" | "summary" | "wallet">): Record<AccountSection, string> {
  const m = useMessages(accountHubMessages);
  const locale = useLocale();
  const { addresses, prefs, business } = summary;
  return {
    profile: user.phone || m.profileAny,
    addresses: typeof addresses === "number" && addresses > 0 ? m.addressesCount(addresses) : m.addressesNone,
    wallet: wallet ? m.walletBalance(wallet.balance.toLocaleString(INTL_LOCALE[locale])) : m.walletAny,
    password: m.passwordAny,
    communication: prefs ? m.commSummary(prefs.email, prefs.sms) : m.commAny,
    business:
      business?.status === "PENDING" ? m.businessPending : business?.status === "APPROVED" ? m.businessApproved : m.businessAny,
  };
}

/**
 * The phone's menu under the tiles: each section as a row — icon, title, a
 * one-line summary and a chevron — opening it on its own (?tab=…), with
 * "Çıkış Yap" at the end.
 */
export function AccountMenuList(props: MenuProps) {
  const { sections, cari, className = "" } = props;
  const m = useMessages(accountHubMessages);
  const cariTitle = useMessages(accountMessages).cariPayment;
  const titles = useSectionTitles();
  const summaries = useSummaries(props);

  const entries: Entry[] = sections.flatMap((s): Entry[] => {
    const own: Entry = { key: s, href: sectionHref(s), label: titles[s], icon: ICONS[s], summary: summaries[s] };
    // Cari Ödeme, a page of its own, sits right after the addresses.
    return s === "addresses" && cari
      ? [own, { key: "cari", href: "/account/cari-payment", label: cariTitle, icon: <CreditCard className="h-[18px] w-[18px]" aria-hidden />, summary: m.cariLead }]
      : [own];
  });

  return (
    <section aria-labelledby="account-settings-heading" className={className}>
      <h2 id="account-settings-heading" className="px-1 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-zinc-400">
        {m.settings}
      </h2>
      <ul className="mt-2.5 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-white/5 dark:border-white/10 dark:bg-zinc-900">
        {entries.map((e) => (
          <li key={e.key}>
            <Link
              href={e.href}
              className="group flex min-h-16 items-center gap-3 px-4 py-3 transition-colors duration-200 hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-red-500 dark:hover:bg-white/3"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-white/5 dark:text-zinc-200">
                {e.icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">{e.label}</span>
                {e.summary && <span className="mt-0.5 block truncate text-xs text-slate-500 dark:text-zinc-400">{e.summary}</span>}
              </span>
              <ChevronRight
                className="h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 rtl:rotate-180 motion-safe:group-hover:translate-x-0.5 rtl:motion-safe:group-hover:-translate-x-0.5 dark:text-zinc-500"
                aria-hidden
              />
            </Link>
          </li>
        ))}
      </ul>
      <SignOutButton className="mt-3 w-full justify-center rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-zinc-900" />
    </section>
  );
}

/**
 * The desktop's fixed menu at the side: the overview, Siparişlerim and
 * Bildirimler first, then every section, Cari Ödeme where it applies, and
 * "Çıkış Yap"; the one open is marked.
 */
export function AccountMenuSidebar(props: MenuProps) {
  const { sections, current, cari, unread, className = "" } = props;
  const m = useMessages(accountHubMessages);
  const cariTitle = useMessages(accountMessages).cariPayment;
  const titles = useSectionTitles();
  const small = "h-4 w-4";

  const top: Entry[] = [
    { key: "overview", href: "/account", label: m.overview, icon: <LayoutGrid className={small} aria-hidden />, active: current === null },
    { key: "orders", href: "/orders", label: m.orders, icon: <Package className={small} aria-hidden /> },
    { key: "notifications", href: "/account/notifications", label: m.notifications, icon: <Bell className={small} aria-hidden />, badge: badgeText(unread) },
  ];
  const rest: Entry[] = sections.flatMap((s): Entry[] => {
    const own: Entry = { key: s, href: sectionHref(s), label: titles[s], icon: ICONS[s], active: current === s };
    return s === "addresses" && cari
      ? [own, { key: "cari", href: "/account/cari-payment", label: cariTitle, icon: <CreditCard className={small} aria-hidden /> }]
      : [own];
  });

  const row = (e: Entry) => (
    <li key={e.key}>
      <Link
        href={e.href}
        aria-current={e.active ? "page" : undefined}
        className={`group flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm transition-colors duration-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-red-500 [&_svg]:shrink-0 ${
          e.active
            ? "bg-red-50 font-semibold text-red-700 dark:bg-red-500/10 dark:text-red-300"
            : "font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-white"
        }`}
      >
        <span className={e.active ? "text-red-600 dark:text-red-400" : "text-slate-400 group-hover:text-slate-600 dark:text-zinc-500 dark:group-hover:text-zinc-300"}>
          {e.icon}
        </span>
        <span className="min-w-0 flex-1 truncate">{e.label}</span>
        {e.badge && (
          <span className="rounded-full bg-red-600 px-1.5 py-0.5 text-[11px] font-bold leading-none text-white tabular-nums">{e.badge}</span>
        )}
      </Link>
    </li>
  );

  return (
    <nav aria-label={m.menuLabel} className={className}>
      <ul className="space-y-0.5">{top.map(row)}</ul>
      <p className="mt-5 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-zinc-500">{m.settings}</p>
      <ul className="mt-1.5 space-y-0.5">{rest.map(row)}</ul>
      <div className="mt-4 border-t border-slate-200 pt-3 dark:border-white/10">
        <SignOutButton className="w-full rounded-xl px-3" />
      </div>
    </nav>
  );
}

function SignOutButton({ className = "" }: { className?: string }) {
  const label = useMessages(chromeMessages).signOut;
  const logout = useAuthStore((s) => s.logout);
  return (
    <button
      type="button"
      onClick={() => logout()}
      className={`inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-red-600 transition-colors duration-200 hover:bg-red-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-red-500 dark:text-red-400 dark:hover:bg-red-500/10 ${className}`}
    >
      <LogOut className="h-4 w-4" aria-hidden />
      {label}
    </button>
  );
}
