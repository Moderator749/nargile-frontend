"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft } from "lucide-react";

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
import { AccountHeaderCard } from "@/components/account/hub/AccountHeaderCard";
import { AccountMenuList, AccountMenuSidebar, useSectionTitles } from "@/components/account/hub/AccountMenu";
import { QuickActions } from "@/components/account/hub/QuickActions";
import { UnreadBanner } from "@/components/account/hub/UnreadBanner";
import { useAccountSummary } from "@/components/account/hub/useAccountSummary";
import { Alert } from "@/components/ui/Alert";
import { availableSections, parseAccountTab, type AccountSection } from "@/lib/accountSections";
import { canUseCari } from "@/lib/cariAccess";
import { getApiErrorMessage } from "@/lib/errors";
import { accountHubMessages, accountMessages } from "@/lib/i18n/messages/account";
import { guestMessages } from "@/lib/i18n/messages/guest";
import { showsWallet } from "@/lib/loyaltyAccess";
import { fetchMyWallet } from "@/lib/ordersApi";
import { useAuthStore } from "@/store/useAuthStore";
import { useAuthHydrated } from "@/store/useHasHydrated";
import { useNotifications } from "@/store/useNotifications";
import type { User, Wallet } from "@/types";

/**
 * "Hesabım" as an account centre. On a phone the first screen is the hub: the
 * name and e-mail (and the panel team's one-line way in), a banner while
 * notifications are unread, the four tiles — Siparişlerim, Bildirimler, Puan
 * Cüzdanım, Adreslerim — and the menu of sections; a section opens on its own
 * (`?tab=addresses`), with one tap back. From `lg` the menu stays at the side
 * and the section (or the overview) fills the rest.
 *
 * Every section is the panel it always was (profile, addresses, wallet &
 * Kumbara, password, communication preferences, the business application),
 * so saving works exactly as before.
 */
export function AccountView() {
  const m = useMessages(accountMessages);
  const g = useMessages(guestMessages).account;
  const hydrated = useAuthHydrated();
  const user = useAuthStore((s) => s.user);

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

  // Keyed on the account: a different sign-in starts every section afresh.
  return <AccountCentre key={user.id} user={user} />;
}

function AccountCentre({ user }: { user: User }) {
  const m = useMessages(accountMessages);
  const hub = useMessages(accountHubMessages);
  const titles = useSectionTitles();
  const token = useAuthStore((s) => s.token);
  const unread = useNotifications((s) => s.unread);
  const refreshUnread = useNotifications((s) => s.refresh);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [walletError, setWalletError] = useState<string | null>(null);
  const [promptAnswers, setPromptAnswers] = useState(0);

  const retail = !user.segment_code || user.segment_code === "RETAIL";
  const cari = canUseCari(user);
  // Sultan Puan and Sultan Kumbara are a Perakende account's only (lib/loyaltyAccess).
  const withWallet = showsWallet(user, wallet);
  const sections = availableSections({ wallet: withWallet, business: retail });
  const current = parseAccountTab(useSearchParams().get("tab"), sections);
  const summary = useAccountSummary(current === null, retail);

  useEffect(() => {
    // No wallet to ask for on an account without the program.
    if (!token || !showsWallet(user, null)) return;
    const controller = new AbortController();
    fetchMyWallet(controller.signal)
      .then(setWallet)
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setWalletError(getApiErrorMessage(err, m.walletFailed));
      });
    return () => controller.abort();
  }, [token, user, m.walletFailed]);

  // The badge as it stands now, not as the header last polled it.
  useEffect(() => {
    void refreshUnread();
  }, [refreshUnread]);

  const menu = { user, sections, current, cari, unread, summary, wallet };

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-10 pt-4 sm:px-6 sm:pt-6 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start lg:gap-10 lg:pt-10">
      {/* From lg: the fixed side menu. */}
      <aside className="hidden lg:sticky lg:top-24 lg:block">
        <AccountHeaderCard user={user} />
        <AccountMenuSidebar {...menu} className="mt-5" />
      </aside>

      <div className="min-w-0">
        {current === null ? (
          <>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl lg:text-3xl">{m.title}</h1>
            {user.full_name && (
              <p className="mt-1 hidden text-sm text-slate-500 lg:block dark:text-zinc-400">{hub.welcome(user.full_name)}</p>
            )}
            <AccountHeaderCard user={user} className="mt-3 lg:hidden" />
            <UnreadBanner unread={unread} className="mt-3 lg:mt-6" />
            <QuickActions
              unread={unread}
              summary={summary}
              wallet={wallet}
              showWallet={withWallet}
              cari={cari}
              className="mt-3 lg:mt-6"
            />
            <div className="mt-6 empty:hidden">
              <ConsentPrompt onAnswered={() => setPromptAnswers((n) => n + 1)} />
            </div>
            <AccountMenuList {...menu} className="mt-6 lg:hidden" />
          </>
        ) : (
          <>
            <BackToHub />
            {/* The page's heading; the panel's own title is what shows. */}
            <h1 className="sr-only">{`${m.title} — ${titles[current]}`}</h1>
            <SectionBody
              section={current}
              user={user}
              wallet={wallet}
              walletError={walletError}
              promptAnswers={promptAnswers}
              title={titles[current]}
            />
          </>
        )}
      </div>
    </main>
  );
}

/** "‹ Hesabım": one tap back to the hub, on a phone (the side menu does it from lg). */
function BackToHub() {
  const m = useMessages(accountHubMessages);
  return (
    <Link
      href="/account"
      aria-label={m.backLabel}
      className="-ms-2 mb-3 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-slate-700 transition-colors duration-200 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-red-500 lg:hidden dark:text-zinc-300 dark:hover:bg-white/5 dark:hover:text-white"
    >
      <ChevronLeft className="h-5 w-5 rtl:rotate-180" aria-hidden />
      {m.back}
    </Link>
  );
}

function SectionBody({
  section,
  user,
  wallet,
  walletError,
  promptAnswers,
  title,
}: {
  section: AccountSection;
  user: User;
  wallet: Wallet | null;
  walletError: string | null;
  promptAnswers: number;
  title: string;
}) {
  switch (section) {
    case "profile":
      return <ProfilePanel user={user} />;
    case "addresses":
      return <AddressBookPanel user={user} />;
    case "password":
      return <PasswordPanel />;
    case "communication":
      // Read afresh once the one-time card records an answer.
      return <CommunicationPreferencesPanel key={promptAnswers} />;
    case "business":
      return <B2BApplicationPanel />;
    case "wallet":
      return (
        <section aria-labelledby="wallet-heading">
          <h2 id="wallet-heading" className="text-lg font-bold tracking-tight">
            {title}
          </h2>
          <div className="mt-4">
            {walletError ? (
              <Alert variant="error">{walletError}</Alert>
            ) : wallet ? (
              <WalletPanel wallet={wallet} />
            ) : (
              <div className="h-40 rounded-2xl bg-slate-100 motion-safe:animate-pulse dark:bg-white/5" aria-busy />
            )}
          </div>
        </section>
      );
  }
}
