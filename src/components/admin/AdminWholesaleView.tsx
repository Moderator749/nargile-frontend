"use client";

import { useCallback, useEffect, useState } from "react";

import { AdminPageHeader, panelClass } from "@/components/admin/AdminShell";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import {
  adminListWholesale,
  adminUpdateWholesale,
  type WholesaleApplication,
  type WholesaleStatus,
} from "@/lib/adminApi";
import { getApiErrorMessage } from "@/lib/errors";
import { formatDateParts } from "@/lib/format";
import { wholesaleMessages } from "@/lib/i18n/messages/wholesale";

const STATUS_LABEL: Record<WholesaleStatus, string> = {
  NEW: "Yeni",
  REVIEWING: "İnceleniyor",
  APPROVED: "Onaylandı",
  REJECTED: "Reddedildi",
};
const STATUS_TONE: Record<WholesaleStatus, string> = {
  NEW: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200",
  REVIEWING: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-200",
  APPROVED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200",
  REJECTED: "bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-zinc-300",
};
const FILTERS: (WholesaleStatus | null)[] = [null, "NEW", "REVIEWING", "APPROVED", "REJECTED"];
const tr = wholesaleMessages.tr;

const when = (iso: string) => {
  const { date, time } = formatDateParts(iso);
  return `${date} ${time}`;
};

/**
 * Toptan Başvurular: the /toptan-satis form's applications, newest first,
 * filtered by status. A row opens its details, where the status
 * (Yeni → İnceleniyor → Onaylandı / Reddedildi) and the team's note are saved.
 * Approving here records the decision only: the account and its price group
 * are opened as before, from Müşteriler.
 */
export function AdminWholesaleView() {
  const [filter, setFilter] = useState<WholesaleStatus | null>(null);
  const [items, setItems] = useState<WholesaleApplication[] | null>(null);
  const [newCount, setNewCount] = useState(0);
  // A link from the notice e-mail (?id=…) opens that application. Nothing
  // is drawn from it before the list arrives, so the server's HTML agrees.
  const [open, setOpen] = useState<string | null>(() =>
    typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("id"),
  );
  const [error, setError] = useState<string | null>(null);

  const load = useCallback((status: WholesaleStatus | null, signal?: AbortSignal) => {
    adminListWholesale(status, signal)
      .then((page) => {
        setItems(page.items);
        setNewCount(page.new_count);
      })
      .catch((err: unknown) => {
        if (!signal?.aborted) setError(getApiErrorMessage(err, "Başvurular yüklenemedi."));
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(filter, controller.signal);
    return () => controller.abort();
  }, [filter, load]);

  const saved = (row: WholesaleApplication) => {
    setItems((list) => list?.map((x) => (x.id === row.id ? row : x)) ?? list);
    load(filter);
  };

  return (
    <div>
      <AdminPageHeader
        title="Toptan Başvurular"
        description="Toptan Satış sayfasındaki (/toptan-satis) formdan gelen kafe, mağaza, toptancı ve bayi başvuruları. Onaylanan işletmenin hesabı ve fiyat grubu Müşteriler'den tanımlanır."
      />
      <div role="tablist" aria-label="Durum filtresi" className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f ?? "all"}
            type="button"
            role="tab"
            aria-selected={filter === f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
              filter === f
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-white/5 dark:text-zinc-300"
            }`}
          >
            {f ? STATUS_LABEL[f] : "Tümü"}
            {f === "NEW" && newCount > 0 && <span className="ms-1.5 tabular-nums">({newCount})</span>}
          </button>
        ))}
      </div>
      {error && <Alert variant="error">{error}</Alert>}
      <section className={`${panelClass} overflow-hidden`}>
        {items === null ? (
          <p className="p-5 text-sm text-slate-500">Yükleniyor…</p>
        ) : items.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">Bu durumda başvuru yok.</p>
        ) : (
          <ul className="divide-y divide-slate-200 dark:divide-white/10">
            {items.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  aria-expanded={open === a.id}
                  onClick={() => setOpen(open === a.id ? null : a.id)}
                  className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-start hover:bg-slate-50 dark:hover:bg-white/[0.03]"
                >
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_TONE[a.status]}`}>{STATUS_LABEL[a.status]}</span>
                  <span className="font-semibold">{a.company_name}</span>
                  <span className="text-sm text-slate-500 dark:text-zinc-400">
                    {tr.businessTypes[a.business_type as keyof typeof tr.businessTypes] ?? a.business_type} · {a.city}
                  </span>
                  <span className="ms-auto text-xs tabular-nums text-slate-500">{when(a.created_at)}</span>
                </button>
                {open === a.id && <Details application={a} onSaved={saved} />}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Details({ application: a, onSaved }: { application: WholesaleApplication; onSaved: (row: WholesaleApplication) => void }) {
  const [status, setStatus] = useState<WholesaleStatus>(a.status);
  const [note, setNote] = useState(a.admin_note ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function save() {
    setBusy(true);
    setError(null);
    setDone(false);
    try {
      onSaved(await adminUpdateWholesale(a.id, { status, admin_note: note.trim() || null }));
      setDone(true);
    } catch (err) {
      setError(getApiErrorMessage(err, "Kaydedilemedi."));
    } finally {
      setBusy(false);
    }
  }

  // Optional since 2026-12-08 (and always for district, tax, note): shown as "—" when empty.
  const EMPTY = "—";
  const rows: [string, string | null][] = [
    ["Yetkili", a.contact_name],
    ["Telefon", `+${a.phone}`],
    ["E-posta", a.email],
    ["İl", a.city],
    ["İlçe", a.district || EMPTY],
    ["Tahmini aylık hacim", a.monthly_volume ? (tr.volumes[a.monthly_volume as keyof typeof tr.volumes] ?? a.monthly_volume) : EMPTY],
    // Asked until 2026-12-08 only: older applications still show theirs.
    ["Ürün grupları", a.product_groups?.length ? a.product_groups.map((g) => tr.groups[g as keyof typeof tr.groups] ?? g).join(", ") : null],
    ["Vergi no", a.tax_number || EMPTY],
    ["Vergi dairesi", a.tax_office || EMPTY],
    ["Not", a.note || EMPTY],
    ["Kaynak (UTM)", [a.utm_source, a.utm_medium, a.utm_campaign].some(Boolean) ? [a.utm_source, a.utm_medium, a.utm_campaign].map((x) => x ?? "-").join(" / ") : null],
    ["Geldiği sayfa", a.referrer],
    ["Dil", a.locale.toUpperCase()],
    ["KVKK onayı", when(a.consent_at)],
    ["Son güncelleme", a.updated_at ? `${when(a.updated_at)}${a.updated_by_name ? ` · ${a.updated_by_name}` : ""}` : null],
  ];
  return (
    <div className="grid gap-6 border-t border-slate-100 bg-slate-50/60 px-5 py-4 md:grid-cols-[1fr_20rem] dark:border-white/5 dark:bg-white/[0.02]">
      <dl className="grid grid-cols-[9rem_1fr] gap-x-3 gap-y-1.5 text-sm">
        {rows
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-slate-500 dark:text-zinc-400">{k}</dt>
              <dd className="break-words">{v}</dd>
            </div>
          ))}
      </dl>
      <div className="space-y-3">
        <label className="block text-sm font-medium">
          Durum
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as WholesaleStatus)}
            className="mt-1 block h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-white/15 dark:bg-zinc-900"
          >
            {(Object.keys(STATUS_LABEL) as WholesaleStatus[]).map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium">
          Yönetici notu
          <textarea
            value={note}
            maxLength={4000}
            rows={4}
            onChange={(e) => setNote(e.target.value)}
            className="mt-1 block w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-zinc-900"
          />
        </label>
        {error && <Alert variant="error">{error}</Alert>}
        {done && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">Kaydedildi.</p>}
        <Button type="button" onClick={save} loading={busy}>
          Kaydet
        </Button>
      </div>
    </div>
  );
}
