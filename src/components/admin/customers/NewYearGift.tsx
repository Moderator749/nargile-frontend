"use client";

import { useState } from "react";
import { Gift } from "lucide-react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { adminGiveNewYearGift } from "@/lib/adminApi";
import { getApiErrorMessage } from "@/lib/errors";
import type { AdminCustomerDetail, CampaignGift } from "@/types";

const dateTime = new Intl.DateTimeFormat("tr-TR", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Istanbul" });

function status(gift: CampaignGift): string {
  if (gift.granted_at) {
    const by = gift.granted_by ? `${gift.granted_by} tarafından` : "üyelikle birlikte otomatik";
    return `${dateTime.format(new Date(gift.granted_at))} tarihinde ${by} tanımlandı.`;
  }
  if (gift.open) return "1.000 TL ve üzeri alışverişlerde, tanımlandığı andan itibaren 1 yıl geçerli. Hesap başına bir kez; 4 Ocak 23:59'a kadar tanımlanabilir.";
  return Date.parse(gift.starts_at) > Date.now()
    ? "Kampanya 1 Ocak 2027 00:00'da başlıyor; düğme o an açılır (sayfayı yenileyin)."
    : "Tanımlama süresi 4 Ocak 2027 23:59'da doldu.";
}

/**
 * "Yılbaşı 2027 (+200 SP Tanımla)": the new members' gift for a customer who
 * writes in and already had an account. One click; the server allows it once
 * per customer, from 1 January to the end of 4 January (a day past the
 * campaign, for the last night's messages).
 */
export function NewYearGift({
  userId,
  gift,
  onGiven,
}: {
  userId: string;
  gift: CampaignGift;
  onGiven: (customer: AdminCustomerDetail) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const given = gift.granted_at !== null;

  async function give() {
    if (saving) return;
    setSaving(true);
    setResult(null);
    try {
      const customer = await adminGiveNewYearGift(userId);
      onGiven(customer);
      setResult({
        kind: "success",
        text: `${gift.points} kampanya puanı tanımlandı. Yeni bakiye: ${customer.loyalty_balance.toLocaleString("tr-TR")} puan.`,
      });
    } catch (err) {
      setResult({ kind: "error", text: getApiErrorMessage(err, "Puan tanımlanamadı.") });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-4 rounded-xl border border-slate-200 p-4 dark:border-white/10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 flex-1 basis-64 text-xs leading-5 text-slate-600 dark:text-zinc-400">{status(gift)}</p>
        <Button type="button" onClick={give} loading={saving} disabled={given || !gift.open} className="sm:w-auto!">
          <Gift className="h-4 w-4" aria-hidden />
          {given ? "Yılbaşı 2027 puanı tanımlı" : `Yılbaşı 2027 (+${gift.points} SP Tanımla)`}
        </Button>
      </div>
      {result && (
        <div className="mt-3">
          <Alert variant={result.kind}>{result.text}</Alert>
        </div>
      )}
    </div>
  );
}
