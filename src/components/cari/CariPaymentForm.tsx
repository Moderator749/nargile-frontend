"use client";

import { useState, type FormEvent } from "react";
import { ShieldCheck } from "lucide-react";

import { useLocale, useMessages } from "@/components/i18n/LocaleProvider";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { cariAmountProblem } from "@/lib/cariAccess";
import { initiateCariPayment, type CariPage } from "@/lib/cariPaymentsApi";
import { getApiErrorMessage } from "@/lib/errors";
import { parseDecimalInput } from "@/lib/format";
import { cariPaymentMessages } from "@/lib/i18n/messages/cariPayment";

/** The amount and an optional note; the server checks both again and signs the PayTR request. */
export function CariPaymentForm({ onOpened }: { onOpened: (page: CariPage) => void }) {
  const m = useMessages(cariPaymentMessages);
  const locale = useLocale();
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsed = parseDecimalInput(amount);
  const problem = cariAmountProblem(parsed);
  const amountError = touched && problem ? m.errors[problem] : undefined;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setTouched(true);
    if (problem || !parsed || busy) return;
    setBusy(true);
    setError(null);
    try {
      onOpened(await initiateCariPayment(parsed, description, locale));
    } catch (err) {
      setError(getApiErrorMessage(err, m.initiateFailed, locale));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-white/10 dark:bg-zinc-900">
      <h2 className="text-lg font-bold tracking-tight">{m.formHeading}</h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <Input
          label={m.amount}
          hint={m.amountHint}
          error={amountError}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          onBlur={() => amount && setTouched(true)}
          inputMode="decimal"
          autoComplete="off"
          placeholder={m.amountPlaceholder}
          required
          className="font-mono tabular-nums"
        />
        <Input
          label={m.description}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={200}
          autoComplete="off"
          placeholder={m.descriptionPlaceholder}
        />
      </div>
      {error && <Alert variant="error">{error}</Alert>}
      <Button type="submit" loading={busy} className="sm:w-auto! sm:px-6">
        {!busy && <ShieldCheck className="h-4 w-4" aria-hidden />}
        {m.submit}
      </Button>
    </form>
  );
}
