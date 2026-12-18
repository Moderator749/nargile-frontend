"use client";

import { useEffect, useState } from "react";

import { useMessages } from "@/components/i18n/LocaleProvider";
import Link from "@/components/i18n/Link";
import { AddressBookPanel } from "@/components/account/AddressBookPanel";
import { B2BApplicationPanel } from "@/components/account/B2BApplicationPanel";
import { CommunicationPreferencesPanel } from "@/components/account/CommunicationPreferencesPanel";
import { ConsentPrompt } from "@/components/account/ConsentPrompt";
import { GuestClaim } from "@/components/account/GuestClaim";
import { PasswordPanel } from "@/components/account/PasswordPanel";
import { ProfilePanel } from "@/components/account/ProfilePanel";
import { WalletPanel } from "@/components/account/WalletPanel";
import { showsWallet } from "@/lib/loyaltyAccess";
import { canUseCari } from "@/lib/cariAccess";
import { AdminPanelLink } from "@/components/layout/AdminPanelLink";
import { Alert } from "@/components/ui/Alert";
import { CreditCard } from "lucide-react";
import { getApiErrorMessage } from "@/lib/errors";
import { accountMessages } from "@/lib/i18n/messages/account";
import { guestMessages } from "@/lib/i18n/messages/guest";
import { cariPaymentMessages } from "@/lib/i18n/messages/cariPayment";
import { fetchMyWallet } from "@/lib/ordersApi";
import { useAuthStore } from "@/store/useAuthStore";
import { useAuthHydrated } from "@/store/useHasHydrated";
import { badgeText } from "@/lib/notificationDisplay";
import { useNotifications } from "@/store/useNotifications";
import type { Wallet } from "@/types";

/** "Hesabım": the customer's details, addresses and password, the business
 *  application, the Sultan Puan wallet and communication preferences. */
export function AccountView() {
  const m = useMessages(accountMessages);
  const unreadBadge = badgeText(useNotifications((s) => s.unread));
  const g = useMessages(guestMessages).account;
  const cariLead = useMessages(cariPaymentMessages).lead;
  const hydrated = useAuthHydrated();
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [promptAnswers, setPromptAnswers] = useState(0);

  useEffect(() => {
    // No wallet to ask for on an account without the program.
    if (!hydrated || !token || !showsWallet(user, null)) return;
    const controller = new AbortController();
    fetchMyWallet(controller.signal)
      .then(setWallet)
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(getApiErrorMessage(err, m.walletFailed));
      });
    return () => controller.abort();
  }, [hydrated, token, user, m.walletFailed]);

  if (!hydrated) return <main className="flex-1" aria-busy />;
  if (!user) {
    return (
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-16 text-center">
        <h1 className="text-xl font-semibold">{m.title}</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400">{m.signInToContinue}</p>
        <Link href="/login?next=/account" className="mt-6 inline-flex h-11 items-center rounded-lg bg-red-600 px-6 text-sm font-semibold text-white hover:bg-red-500">
          {m.signIn}
        </Link>
      </main>
    );
  }

  // A guest checkout has no account yet: its order, and the way to one.
  if (user.is_guest) {
    return (
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{g.title}</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400">{g.lead}</p>
        <Link href="/orders" className="mt-5 inline-flex h-11 items-center rounded-lg bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-slate-700 dark:bg-white dark:text-zinc-900">
          {g.orders}
        </Link>
        <div className="mt-8">
          <GuestClaim />
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{m.title}</h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
        {user.full_name ? `${user.full_name} · ` : ""}
        {user.email}
      </p>

      <AdminPanelLink variant="card" className="mt-6" />

      {/* Toptan and Bayi: their card payment towards the account (lib/cariAccess). */}
      {canUseCari(user) && (
        <Link
          href="/account/cari-payment"
          className="mt-6 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition-colors duration-200 hover:border-red-300 hover:bg-red-50/40 dark:border-white/10 dark:bg-zinc-900 dark:hover:border-red-500/40 dark:hover:bg-red-500/5"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-600/10 text-red-600 dark:text-red-400">
            <CreditCard className="h-5 w-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">{m.cariPayment}</span>
            <span className="block text-xs text-slate-500 dark:text-zinc-400">{cariLead}</span>
          </span>
          <span aria-hidden className="text-red-600 rtl:-scale-x-100 dark:text-red-400">→</span>
        </Link>
      )}

      <div className="mt-8 space-y-6">
        <ConsentPrompt onAnswered={() => setPromptAnswers((n) => n + 1)} />
        {/* Keyed on the account: a different sign-in starts the form afresh. */}
        <ProfilePanel key={user.id} user={user} />
        <AddressBookPanel user={user} />
        <PasswordPanel />
      </div>

      {/* Only retail customers can apply; B2B customers already have their segment. */}
      {(!user.segment_code || user.segment_code === "RETAIL") && (
        <div className="mt-8">
          <B2BApplicationPanel />
        </div>
      )}

      {/* Sultan Puan and Sultan Kumbara are a bireysel Perakende account's only:
          a Kafe, Toptan or Bayi account sees neither (lib/loyaltyAccess). */}
      {showsWallet(user, wallet) && (
        <>
          <h2 className="mt-10 text-lg font-bold tracking-tight">{m.wallet}</h2>
          <div className="mt-4">
            {error ? (
              <Alert variant="error">{error}</Alert>
            ) : wallet ? (
              <WalletPanel wallet={wallet} />
            ) : (
              <div className="h-40 rounded-2xl bg-slate-100 motion-safe:animate-pulse dark:bg-white/5" aria-busy />
            )}
          </div>
        </>
      )}

      <div className="mt-10">
        {/* Read afresh once the card above records an answer. */}
        <CommunicationPreferencesPanel key={promptAnswers} />
      </div>

      <p className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <Link href="/account/notifications" className="inline-flex items-center gap-1.5 font-medium text-red-600 hover:underline dark:text-red-400">
          {m.notifications}
          {unreadBadge && (
            <span className="rounded-full bg-red-600 px-1.5 py-0.5 text-[11px] font-bold leading-none text-white tabular-nums">{unreadBadge}</span>
          )}
          <span aria-hidden className="inline-block rtl:-scale-x-100">→</span>
        </Link>
        {canUseCari(user) && (
          <Link href="/account/cari-payment" className="font-medium text-red-600 hover:underline dark:text-red-400">
            {m.cariPayment} <span aria-hidden className="inline-block rtl:-scale-x-100">→</span>
          </Link>
        )}
        <Link href="/orders" className="font-medium text-red-600 hover:underline dark:text-red-400">
          {m.orders} <span aria-hidden className="inline-block rtl:-scale-x-100">→</span>
        </Link>
      </p>
    </main>
  );
}
