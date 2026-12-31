"use client";

import { useState } from "react";
import { Coins } from "lucide-react";

import { CampaignPointsNote } from "@/components/cart/CampaignPointsNote";

import { useLocale, useMessages } from "@/components/i18n/LocaleProvider";
import { formatMoney } from "@/lib/format";
import { cartMessages } from "@/lib/i18n/messages/cart";
import { INTL_LOCALE } from "@/lib/i18n/messages";
import type { CampaignPoints } from "@/types";

interface LoyaltyPointsInputProps {
  balance: number;
  value: number;
  onChange: (points: number) => void;
  /** TRY per point, from the live loyalty parameters. */
  conversionRate: string;
  /** The most of the balance this cart may spend, by the server's quote; null until it is in. */
  usable?: number | null;
  /** Campaign points in the balance: locked, or open, and why. */
  campaigns?: CampaignPoints[];
}

/** "Sultan Puan Kullan": redeem points, clamped to what the cart may spend. */
export function LoyaltyPointsInput({ balance, value, onChange, conversionRate, usable, campaigns = [] }: LoyaltyPointsInputProps) {
  const t = useMessages(cartMessages).loyalty;
  const locale = useLocale();
  const [draft, setDraft] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  if (balance <= 0) {
    return (
      <p className="flex items-center gap-2 text-xs text-slate-500 dark:text-zinc-400">
        <Coins className="h-4 w-4" aria-hidden /> {t.none}
      </p>
    );
  }

  const most = Math.min(balance, usable ?? balance);

  function commit(raw: string) {
    const n = raw === "" ? 0 : Number.parseInt(raw, 10);
    if (!Number.isFinite(n) || n < 0) {
      setWarning(t.invalid);
    } else if (n > most) {
      setWarning(most < balance ? t.overUsable(most.toLocaleString(INTL_LOCALE[locale])) : t.overBalance(balance));
      onChange(most);
    } else {
      setWarning(null);
      onChange(n);
    }
    setDraft(null);
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label htmlFor="loyalty-points" className="flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-zinc-300">
          <Coins className="h-4 w-4 text-red-500" aria-hidden /> {t.label}
        </label>
        <span className="text-xs text-slate-500 dark:text-zinc-400">
          {t.balance}{" "}
          <strong className="text-slate-700 dark:text-zinc-300">{balance.toLocaleString(INTL_LOCALE[locale])}</strong>{" "}
          {t.points}
        </span>
      </div>
      {most > 0 && (
        <>
          <div className="flex gap-2">
            <input
              id="loyalty-points"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              className="h-10 min-w-0 flex-1 rounded-lg bg-white dark:bg-zinc-900 border border-slate-300 dark:border-white/15 px-3 text-sm tabular-nums focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
              value={draft ?? (value ? String(value) : "")}
              placeholder="0"
              onChange={(e) => setDraft(e.target.value.replace(/\D/g, ""))}
              onBlur={(e) => commit(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
              aria-describedby="loyalty-points-help"
            />
            <button
              type="button"
              onClick={() => {
                setDraft(null);
                setWarning(null);
                onChange(value === most ? 0 : most);
              }}
              className="h-10 shrink-0 rounded-lg border border-slate-300 dark:border-white/15 px-3 text-xs font-semibold text-slate-700 dark:text-zinc-300 transition-colors hover:bg-slate-50 dark:hover:bg-white/5"
            >
              {value === most ? t.remove : t.useAll}
            </button>
          </div>
          <p id="loyalty-points-help" className={`text-xs ${warning ? "text-red-600 dark:text-red-400" : "text-slate-500 dark:text-zinc-400"}`}>
            {warning ??
              (most < balance ? `${t.usable(most.toLocaleString(INTL_LOCALE[locale]))} · ` : "") + t.help(formatMoney(conversionRate))}
          </p>
        </>
      )}
      {campaigns.map((c) => (
        <CampaignPointsNote key={c.code} campaign={c} />
      ))}
    </div>
  );
}
