"use client";

import type { ReactNode } from "react";
import { Bell, CreditCard, MapPin, Package, UserRound } from "lucide-react";

import Link from "@/components/i18n/Link";
import { useLocale, useMessages } from "@/components/i18n/LocaleProvider";
import { SultanPuanMark } from "@/components/icons/LoyaltyIcons";
import { sectionHref } from "@/lib/accountSections";
import { INTL_LOCALE } from "@/lib/i18n/messages";
import { accountHubMessages, accountMessages, profileMessages } from "@/lib/i18n/messages/account";
import { badgeText } from "@/lib/notificationDisplay";
import type { Wallet } from "@/types";

import type { AccountSummary } from "./useAccountSummary";

interface Tile {
  key: string;
  href: string;
  title: string;
  /** The line under the title; undefined while it is being asked (a placeholder of the same height). */
  detail: string | undefined;
  icon: ReactNode;
  tone: string;
  badge?: string | null;
  badgeLabel?: string;
}

const iconBox = "flex h-10 w-10 items-center justify-center rounded-xl";

/**
 * The four tiles above the fold: Siparişlerim, Bildirimler (with the live
 * unread count), Puan Cüzdanım (the Sultan Puan balance) and Adreslerim (how
 * many are saved). An account without the wallet — Kafe, Toptan, Bayi — gets
 * Cari Ödeme in its place where it has one, else its details. Two by two on a
 * phone, four across from `lg`.
 */
export function QuickActions({
  unread,
  summary,
  wallet,
  showWallet,
  cari,
  className = "",
}: {
  unread: number;
  summary: AccountSummary;
  wallet: Wallet | null;
  showWallet: boolean;
  cari: boolean;
  className?: string;
}) {
  const m = useMessages(accountHubMessages);
  const cariTitle = useMessages(accountMessages).cariPayment;
  const profileTitle = useMessages(profileMessages).heading;
  const locale = useLocale();
  const { orders, addresses } = summary;

  const third: Tile = showWallet
    ? {
        key: "wallet",
        href: sectionHref("wallet"),
        title: m.wallet,
        detail: wallet ? m.walletBalance(wallet.balance.toLocaleString(INTL_LOCALE[locale])) : undefined,
        icon: <SultanPuanMark className="h-6 w-6" />,
        tone: "bg-amber-50 dark:bg-amber-400/10",
      }
    : cari
      ? {
          key: "cari",
          href: "/account/cari-payment",
          title: cariTitle,
          detail: m.cariLead,
          icon: <CreditCard className="h-5 w-5" aria-hidden />,
          tone: "bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300",
        }
      : {
          key: "profile",
          href: sectionHref("profile"),
          title: profileTitle,
          detail: m.profileAny,
          icon: <UserRound className="h-5 w-5" aria-hidden />,
          tone: "bg-slate-100 text-slate-700 dark:bg-white/5 dark:text-zinc-200",
        };

  const tiles: Tile[] = [
    {
      key: "orders",
      href: "/orders",
      title: m.orders,
      detail:
        orders === undefined
          ? undefined
          : orders === null
            ? m.ordersAny
            : orders.active > 0
              ? m.ordersActive(orders.active)
              : orders.total > 0
                ? m.ordersTotal(orders.total)
                : m.ordersNone,
      icon: <Package className="h-5 w-5" aria-hidden />,
      tone: "bg-slate-900 text-white dark:bg-white dark:text-zinc-900",
    },
    {
      key: "notifications",
      href: "/account/notifications",
      title: m.notifications,
      detail: unread > 0 ? m.notificationsUnread(unread) : m.notificationsNone,
      icon: <Bell className="h-5 w-5" aria-hidden />,
      tone: "bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400",
      badge: badgeText(unread),
      badgeLabel: m.notificationsUnread(unread),
    },
    third,
    {
      key: "addresses",
      href: sectionHref("addresses"),
      title: m.addresses,
      detail:
        addresses === undefined ? undefined : addresses === null || addresses === 0 ? m.addressesNone : m.addressesCount(addresses),
      icon: <MapPin className="h-5 w-5" aria-hidden />,
      tone: "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
    },
  ];

  return (
    <nav aria-label={m.quickActions} className={className}>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {tiles.map((t) => (
          <li key={t.key}>
            <QuickTile tile={t} />
          </li>
        ))}
      </ul>
    </nav>
  );
}

function QuickTile({ tile }: { tile: Tile }) {
  return (
    <Link
      href={tile.href}
      className="group relative flex h-full min-h-28 flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 transition-[border-color,box-shadow] duration-200 hover:border-slate-300 hover:shadow-md hover:shadow-slate-900/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 sm:p-4 dark:border-white/10 dark:bg-zinc-900 dark:hover:border-white/25"
    >
      <span className={`${iconBox} ${tile.tone}`}>{tile.icon}</span>
      {tile.badge && (
        <span
          className="absolute end-3 top-3 flex h-6 min-w-6 items-center justify-center rounded-full bg-red-600 px-1.5 font-mono text-xs font-bold leading-none text-white tabular-nums ring-2 ring-white dark:ring-zinc-900"
          aria-label={tile.badgeLabel}
        >
          {tile.badge}
        </span>
      )}
      <span className="block min-w-0">
        <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">{tile.title}</span>
        {tile.detail === undefined ? (
          <span aria-hidden className="mt-1 block h-4 w-20 rounded bg-slate-100 motion-safe:animate-pulse dark:bg-white/10" />
        ) : (
          <span className="mt-0.5 block truncate text-xs leading-4 text-slate-500 dark:text-zinc-400">{tile.detail}</span>
        )}
      </span>
    </Link>
  );
}
