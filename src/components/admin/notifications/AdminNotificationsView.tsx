"use client";

import { useEffect, useState } from "react";
import { ArrowRight, BellPlus, Check, CheckCheck, Eye, Inbox, Info, Mail, MailOpen, Pencil, RefreshCw, Send, Trash2, Undo2, X } from "lucide-react";

import { AdminPageHeader, panelClass } from "@/components/admin/AdminShell";
import { CATEGORY_LABEL, CATEGORY_TONE, SOURCE_LABEL, STATUS_LABEL, groupLabel } from "@/components/admin/notifications/labels";
import { NotificationForm } from "@/components/admin/notifications/NotificationForm";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Switch } from "@/components/ui/Switch";
import { getApiErrorMessage } from "@/lib/errors";
import { formatDateParts, formatMoney } from "@/lib/format";
import { priceMove, savingPercent } from "@/lib/notificationDisplay";
import {
  PENDING_CHANGED_EVENT,
  adminArchiveNotifications,
  adminDeleteNotification,
  adminListNotifications,
  adminMarkAllNotificationsRead,
  adminMarkNotificationRead,
  adminMarkNotificationUnread,
  adminNotificationSettings,
  adminPublishNotifications,
  adminRejectNotifications,
  adminSaveNotificationSettings,
  adminScanNotifications,
  type AdminNotification,
  type AdminNotificationView,
  type NotificationAutoSettings,
} from "@/lib/notificationsApi";

type Tab = "new" | "pending" | "history";

const when = (iso: string | null) => {
  if (!iso) return "—";
  const { date, time } = formatDateParts(iso);
  return `${date} ${time}`;
};

/** Tells the menu badge: `unread` as an answer gave it, or "ask again" without one. */
const pendingChanged = (unread?: number) =>
  window.dispatchEvent(new CustomEvent<number | undefined>(PENDING_CHANGED_EVENT, { detail: unread }));

/** A row's own read state changed: `unread` is the admin's count the server answered. */
type ReadChanged = (id: number, isRead: boolean, unread: number) => void;

const tabClass = (on: boolean) =>
  `inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors duration-200 ${
    on ? "bg-red-600 text-white" : "text-slate-600 hover:bg-slate-100 dark:text-zinc-300 dark:hover:bg-white/5"
  }`;

/**
 * "Bildirimler": the panel's three parts — write one ("Yeni Bildirim"), the
 * automatic drafts waiting for approval ("Onay Bekleyenler"), and what has
 * gone out with its read counts plus the automatic triggers' settings
 * ("Yayınlananlar & Ayarlar").
 *
 * "Okundu" is each admin's own: the menu badge, the "Okunmadı" mark on a row
 * and "Tümünü okundu işaretle" are this account's alone, so another admin
 * reading something never hides it from this one. The queue itself (approve,
 * turn down) is still the team's.
 */
export function AdminNotificationsView() {
  const [tab, setTab] = useState<Tab | null>(null);
  const [pending, setPending] = useState<AdminNotification[] | null>(null);
  // All that wait; the list holds the newest 200.
  const [waiting, setWaiting] = useState(0);
  const [editing, setEditing] = useState<AdminNotification | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // This admin's own unread count (null until the first answer).
  const [unread, setUnread] = useState<number | null>(null);
  const [readingAll, setReadingAll] = useState(false);

  // Bumped after every change, to read the queue again.
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    adminListNotifications("pending", controller.signal)
      .then(({ items, total, unread: mine }) => {
        setPending(items);
        setWaiting(total);
        setUnread(mine);
        pendingChanged(mine);
        // The first visit opens on the queue when something waits in it.
        setTab((t) => t ?? (items.length > 0 ? "pending" : "new"));
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(getApiErrorMessage(err, "Bildirimler yüklenemedi."));
        setTab((t) => t ?? "new");
      });
    return () => controller.abort();
  }, [reload]);

  function done(message: string) {
    setFlash(message);
    setError(null);
    pendingChanged();
    setReload((r) => r + 1);
  }

  const readChanged: ReadChanged = (id, isRead, mine) => {
    setPending((items) => items?.map((n) => (n.id === id ? { ...n, is_read: isRead } : n)) ?? items);
    setUnread(mine);
    pendingChanged(mine);
  };

  function edit(n: AdminNotification) {
    setEditing(n);
    setTab("new");
    window.scrollTo({ top: 0, behavior: "smooth" });
    // Opened to edit is read — for this admin.
    if (!n.is_read) {
      adminMarkNotificationRead(n.id)
        .then((mine) => readChanged(n.id, true, mine))
        .catch(() => undefined);
    }
  }

  async function readAll() {
    setReadingAll(true);
    try {
      const mine = await adminMarkAllNotificationsRead();
      setUnread(mine);
      pendingChanged(mine);
      setReload((r) => r + 1);
    } catch (err) {
      setError(getApiErrorMessage(err, "İşaretlenemedi."));
    } finally {
      setReadingAll(false);
    }
  }

  return (
    <>
      <AdminPageHeader
        title="Bildirimler"
        description="Giriş yapmış müşterilere site içi bildirim: elle hedefli gönderim ve yeni ürün / fiyat değişimi / tekrar stok için otomatik taslaklar."
      />

      <div role="tablist" aria-label="Bildirim bölümleri" className="mb-5 flex gap-1 overflow-x-auto [scrollbar-width:none]">
        <button type="button" role="tab" aria-selected={tab === "new"} onClick={() => setTab("new")} className={tabClass(tab === "new")}>
          <BellPlus className="h-4 w-4" aria-hidden /> {editing ? "Düzenle" : "Yeni Bildirim"}
        </button>
        <button type="button" role="tab" aria-selected={tab === "pending"} onClick={() => setTab("pending")} className={tabClass(tab === "pending")}>
          <Inbox className="h-4 w-4" aria-hidden /> Onay Bekleyenler
          {!!pending?.length && (
            <span className={`rounded-full px-1.5 py-0.5 text-[11px] leading-none tabular-nums ${tab === "pending" ? "bg-white text-red-700" : "bg-red-600 text-white"}`}>
              {waiting}
            </span>
          )}
        </button>
        <button type="button" role="tab" aria-selected={tab === "history"} onClick={() => setTab("history")} className={tabClass(tab === "history")}>
          <Send className="h-4 w-4" aria-hidden /> Yayınlananlar & Ayarlar
        </button>
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-white/10 dark:bg-white/3">
        <p className="flex min-w-0 flex-1 items-start gap-2 text-xs leading-5 text-slate-600 dark:text-zinc-400">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 dark:text-zinc-500" aria-hidden />
          <span>
            <strong className="font-semibold text-slate-800 dark:text-zinc-200">Okundu durumu yalnızca kendi hesabınız için geçerlidir.</strong>{" "}
            Başka bir yöneticinin okuması sizin rozetinizi ve “Okunmadı” işaretlerinizi değiştirmez.
          </span>
        </p>
        <div className="flex items-center gap-3">
          {unread !== null && (
            <span className="text-xs font-semibold text-slate-700 tabular-nums dark:text-zinc-300" aria-live="polite">
              {unread > 0 ? `Sizin için ${unread} okunmamış` : "Hepsi okundu"}
            </span>
          )}
          <button
            type="button"
            onClick={readAll}
            disabled={readingAll || !unread}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-white px-3 text-xs font-semibold text-slate-800 ring-1 ring-slate-300 transition-colors duration-200 hover:bg-slate-100 disabled:pointer-events-none disabled:opacity-45 dark:bg-zinc-900 dark:text-zinc-100 dark:ring-white/15 dark:hover:bg-white/5"
          >
            <CheckCheck className="h-3.5 w-3.5" aria-hidden /> Tümünü okundu işaretle
          </button>
        </div>
      </div>

      {flash && (
        <div className="mb-4">
          <Alert variant="success">{flash}</Alert>
        </div>
      )}
      {error && (
        <div className="mb-4">
          <Alert variant="error">{error}</Alert>
        </div>
      )}

      {tab === "new" && (
        <section className={`${panelClass} p-4 sm:p-6`} aria-label="Yeni bildirim">
          {editing && (
            <p className="mb-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
              {editing.source === "manual" ? "Taslak" : SOURCE_LABEL[editing.source]} bildirimi düzenliyorsunuz.
            </p>
          )}
          <NotificationForm
            key={editing?.id ?? "new"}
            editing={editing}
            onSaved={(n, published) => {
              setEditing(null);
              done(published || n.status === "published" ? `“${n.title}” yayında.` : `“${n.title}” taslak olarak kaydedildi.`);
              if (editing) setTab(editing.source === "manual" ? "history" : "pending");
            }}
            onCancel={
              editing
                ? () => {
                    setEditing(null);
                    setTab(editing.source === "manual" ? "history" : "pending");
                  }
                : undefined
            }
          />
        </section>
      )}

      {tab === "pending" && <PendingQueue items={pending} total={waiting} onEdit={edit} onDone={done} onError={setError} onRead={readChanged} />}

      {tab === "history" && (
        <History refreshKey={reload} onEdit={edit} onDone={done} onError={setError} onRead={readChanged} />
      )}
    </>
  );
}

// ── Onay Bekleyenler ──────────────────────────────────────────────────────────

function PendingQueue({
  items,
  total,
  onEdit,
  onDone,
  onError,
  onRead,
}: {
  items: AdminNotification[] | null;
  total: number;
  onEdit: (n: AdminNotification) => void;
  onDone: (message: string) => void;
  onError: (message: string | null) => void;
  onRead: ReadChanged;
}) {
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const live = new Set((items ?? []).map((n) => n.id));
  const chosen = [...picked].filter((id) => live.has(id));

  async function run(key: string, ids: number[], action: (ids: number[]) => Promise<void>, message: string) {
    setBusy(key);
    try {
      await action(ids);
      setPicked(new Set());
      onDone(message);
    } catch (err) {
      onError(getApiErrorMessage(err, "İşlem yapılamadı."));
    } finally {
      setBusy(null);
    }
  }

  if (items === null) {
    return <div className={`${panelClass} h-40 animate-pulse`} aria-busy />;
  }
  if (items.length === 0) {
    return (
      <div className={`${panelClass} px-6 py-14 text-center`}>
        <Inbox className="mx-auto h-8 w-8 text-slate-300 dark:text-zinc-600" aria-hidden />
        <p className="mt-3 text-sm text-slate-500 dark:text-zinc-400">
          Onay bekleyen otomatik bildirim yok. Vitrine ilk kez çıkan, fiyatı değişen ya da stoğu 0’dan dönen ürünler buraya taslak olarak düşer.
        </p>
      </div>
    );
  }

  const all = chosen.length === items.length;
  return (
    <section className={panelClass} aria-label="Onay bekleyen otomatik bildirimler">
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-4 dark:border-white/10">
        <label className="flex items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={all}
            onChange={() => setPicked(all ? new Set() : new Set(items.map((n) => n.id)))}
            className="h-4 w-4 accent-red-600"
          />
          Tümünü seç
        </label>
        <span className="text-xs text-slate-500 dark:text-zinc-400">
          {chosen.length} seçili
          {total > items.length && ` · en yeni ${items.length} taslak listeleniyor, toplam ${total}`}
        </span>
        <div className="ms-auto flex flex-wrap gap-2">
          <Button
            type="button"
            onClick={() => run("bulk-pub", chosen, adminPublishNotifications, `${chosen.length} bildirim yayınlandı.`)}
            disabled={!chosen.length || !!busy}
            loading={busy === "bulk-pub"}
            className="h-9! w-auto! px-4"
          >
            <Check className="h-4 w-4" aria-hidden /> Seçilenleri Onayla ve Yayınla
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => run("bulk-rej", chosen, adminRejectNotifications, `${chosen.length} taslak reddedildi.`)}
            disabled={!chosen.length || !!busy}
            loading={busy === "bulk-rej"}
            className="h-9! w-auto! px-4"
          >
            <X className="h-4 w-4" aria-hidden /> Reddet
          </Button>
        </div>
      </div>
      <ul className="divide-y divide-slate-100 dark:divide-white/5">
        {items.map((n) => (
          <li key={n.id} className={rowClass(n)}>
            <UnreadStrip n={n} />
            <input
              type="checkbox"
              aria-label={`Seç: ${n.title}`}
              checked={picked.has(n.id)}
              onChange={() =>
                setPicked((prev) => {
                  const next = new Set(prev);
                  if (next.has(n.id)) next.delete(n.id);
                  else next.add(n.id);
                  return next;
                })
              }
              className="mt-1 h-4 w-4 shrink-0 accent-red-600"
            />
            <div className="min-w-0 flex-1">
              <Summary n={n} />
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  type="button"
                  onClick={() => run(`pub-${n.id}`, [n.id], adminPublishNotifications, `“${n.title}” yayında.`)}
                  disabled={!!busy}
                  loading={busy === `pub-${n.id}`}
                  className="h-9! w-auto! px-4"
                >
                  <Check className="h-4 w-4" aria-hidden /> Onayla ve Yayınla
                </Button>
                <Button type="button" variant="secondary" onClick={() => onEdit(n)} disabled={!!busy} className="h-9! w-auto! px-4">
                  <Pencil className="h-4 w-4" aria-hidden /> Düzenle
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => run(`rej-${n.id}`, [n.id], adminRejectNotifications, `“${n.title}” reddedildi.`)}
                  disabled={!!busy}
                  loading={busy === `rej-${n.id}`}
                  className="h-9! w-auto! px-4 text-red-700! dark:text-red-300!"
                >
                  <X className="h-4 w-4" aria-hidden /> Reddet
                </Button>
                <ReadToggle n={n} onRead={onRead} onError={onError} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A notification's row: badges, title, text, price anchor, audience, times. */
function Summary({ n }: { n: AdminNotification }) {
  const move = priceMove(n.old_price, n.new_price);
  const pct = savingPercent(n.old_price, n.new_price);
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
        <span className={`rounded-full px-2 py-0.5 ${CATEGORY_TONE[n.category]}`}>{CATEGORY_LABEL[n.category]}</span>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600 dark:bg-white/5 dark:text-zinc-300">{SOURCE_LABEL[n.source]}</span>
        <span className="rounded-full bg-red-50 px-2 py-0.5 text-red-700 dark:bg-red-500/10 dark:text-red-300">Hedef: {groupLabel(n.target_groups)}</span>
        {n.rejected && <span className="rounded-full bg-slate-200 px-2 py-0.5 text-slate-600 dark:bg-white/10 dark:text-zinc-300">Reddedildi</span>}
        {!n.is_read && (
          <span className="inline-flex items-center gap-1.5 text-red-600 dark:text-red-400">
            <span aria-hidden className="h-2 w-2 rounded-full bg-red-600 dark:bg-red-500" />
            Okunmadı
          </span>
        )}
      </div>
      <p className={`mt-2 text-slate-900 dark:text-white ${n.is_read ? "font-semibold" : "font-bold"}`}>{n.title}</p>
      {n.body && <p className="mt-0.5 text-sm text-slate-600 dark:text-zinc-400">{n.body}</p>}
      {n.translations && (
        <details className="mt-1.5 text-xs text-slate-500 dark:text-zinc-400">
          <summary className="w-fit cursor-pointer font-semibold hover:text-slate-800 dark:hover:text-zinc-200">İngilizce ve Arapça metin</summary>
          {(["en", "ar"] as const).map((l) => {
            const t = n.translations?.[l];
            return t ? (
              <p key={l} lang={l} dir={l === "ar" ? "rtl" : "ltr"} className="mt-1.5 leading-5">
                <strong className="font-semibold">{t.title}</strong>
                <br />
                {t.body}
              </p>
            ) : null;
          })}
        </details>
      )}
      {move && n.old_price && n.new_price && (
        <p className="mt-2 flex flex-wrap items-baseline gap-2 text-sm">
          <span className={move === "drop" ? "text-slate-400 line-through" : "text-slate-500 dark:text-zinc-400"}>{formatMoney(n.old_price)}</span>
          <ArrowRight className="h-3.5 w-3.5 self-center text-slate-400" aria-hidden />
          <span className="font-bold text-slate-900 dark:text-white">{formatMoney(n.new_price)}</span>
          {pct !== null && <span className="rounded bg-red-600 px-1.5 py-0.5 text-[11px] font-bold text-white">%{pct}</span>}
        </p>
      )}
      <p className="mt-2 text-xs text-slate-500 dark:text-zinc-400">
        {n.product_name && <>Ürün: {n.product_name} · </>}
        Oluşturuldu {when(n.created_at)}
        {n.published_at && <> · Yayın {when(n.published_at)}</>}
        {n.expires_at && n.status === "published" && <> · Bitiş {when(n.expires_at)}</>}
      </p>
    </>
  );
}

/** A row: unread ones carry a faint red wash and a strip at the start edge. */
const rowClass = (n: AdminNotification, extra = "flex gap-3") =>
  `relative p-4 transition-colors duration-200 ${extra} ${n.is_read ? "" : "bg-red-50/50 dark:bg-red-500/5"}`;

function UnreadStrip({ n }: { n: AdminNotification }) {
  return n.is_read ? null : <span aria-hidden className="absolute inset-y-0 start-0 w-1 bg-red-600 dark:bg-red-500" />;
}

/** "Okundu işaretle" / "Okunmadı işaretle": this admin's own mark, nobody else's. */
function ReadToggle({ n, onRead, onError }: { n: AdminNotification; onRead: ReadChanged; onError: (m: string | null) => void }) {
  const [busy, setBusy] = useState(false);
  async function toggle() {
    setBusy(true);
    try {
      const mine = n.is_read ? await adminMarkNotificationUnread(n.id) : await adminMarkNotificationRead(n.id);
      onRead(n.id, !n.is_read, mine);
    } catch (err) {
      onError(getApiErrorMessage(err, "İşaretlenemedi."));
    } finally {
      setBusy(false);
    }
  }
  const Icon = n.is_read ? Mail : MailOpen;
  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200 transition-colors duration-200 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50 dark:text-zinc-300 dark:ring-white/10 dark:hover:bg-white/5 dark:hover:text-white"
    >
      <Icon className="h-3.5 w-3.5" aria-hidden /> {n.is_read ? "Okunmadı işaretle" : "Okundu işaretle"}
    </button>
  );
}

// ── Yayınlananlar & Ayarlar ───────────────────────────────────────────────────

const HISTORY_VIEWS: { value: AdminNotificationView; label: string }[] = [
  { value: "published", label: "Yayında / süresi dolan" },
  { value: "drafts", label: "Taslaklar" },
  { value: "archived", label: "Arşiv" },
];

function History({
  refreshKey,
  onEdit,
  onDone,
  onError,
  onRead,
}: {
  /** Bumped by the page after any change: the list is read again. */
  refreshKey: number;
  onEdit: (n: AdminNotification) => void;
  onDone: (message: string) => void;
  onError: (message: string | null) => void;
  onRead: ReadChanged;
}) {
  const [view, setView] = useState<AdminNotificationView>("published");
  // `at`: when the list was read, so "Süresi doldu" is judged against that moment.
  const [rows, setRows] = useState<{ view: AdminNotificationView; items: AdminNotification[]; at: number } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    adminListNotifications(view, controller.signal)
      .then(({ items }) => setRows({ view, items, at: Date.now() }))
      .catch((err) => {
        if (!controller.signal.aborted) onError(getApiErrorMessage(err, "Bildirimler yüklenemedi."));
      });
    return () => controller.abort();
  }, [view, refreshKey, onError]);

  async function run(key: string, action: () => Promise<void>, message: string) {
    setBusy(key);
    try {
      await action();
      onDone(message);
    } catch (err) {
      onError(getApiErrorMessage(err, "İşlem yapılamadı."));
    } finally {
      setBusy(null);
    }
  }

  const items = rows?.view === view ? rows.items : null;
  const now = rows?.at ?? 0;

  return (
    <div className="space-y-6">
      <section className={panelClass} aria-label="Geçmiş bildirimler">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-4 dark:border-white/10">
          {HISTORY_VIEWS.map((v) => (
            <button key={v.value} type="button" onClick={() => setView(v.value)} aria-pressed={view === v.value} className={tabClass(view === v.value).replace("h-10", "h-8")}>
              {v.label}
            </button>
          ))}
        </div>
        {items === null ? (
          <div className="h-32 animate-pulse" aria-busy />
        ) : items.length === 0 ? (
          <p className="px-4 py-12 text-center text-sm text-slate-500 dark:text-zinc-400">Burada bildirim yok.</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-white/5">
            {items.map((n) => {
              const expired = n.status === "published" && n.expires_at && new Date(n.expires_at).getTime() < now;
              return (
                <li key={n.id} className={rowClass(n, "flex flex-col gap-3 sm:flex-row sm:items-start")}>
                  <UnreadStrip n={n} />
                  <div className="min-w-0 flex-1">
                    <Summary n={n} />
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        expired
                          ? "bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-zinc-400"
                          : n.status === "published"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200"
                            : "bg-slate-100 text-slate-700 dark:bg-white/5 dark:text-zinc-300"
                      }`}
                    >
                      {expired ? "Süresi doldu" : STATUS_LABEL[n.status]}
                    </span>
                    {n.status !== "draft" && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-zinc-300" title="Okuyan müşteri sayısı">
                        <Eye className="h-3.5 w-3.5" aria-hidden /> {n.read_count} kişi okudu
                      </span>
                    )}
                    <div className="flex flex-wrap gap-2">
                      <ReadToggle
                        n={n}
                        onError={onError}
                        onRead={(id, isRead, mine) => {
                          setRows((r) => (r ? { ...r, items: r.items.map((x) => (x.id === id ? { ...x, is_read: isRead } : x)) } : r));
                          onRead(id, isRead, mine);
                        }}
                      />
                      {n.status === "published" && !expired && (
                        <button
                          type="button"
                          disabled={!!busy}
                          onClick={() => run(`arc-${n.id}`, () => adminArchiveNotifications([n.id]), `“${n.title}” yayından kaldırıldı.`)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-50 disabled:opacity-50 dark:text-red-300 dark:ring-red-500/30 dark:hover:bg-red-500/10"
                        >
                          <Undo2 className="h-3.5 w-3.5" aria-hidden /> Yayından kaldır
                        </button>
                      )}
                      {(n.status === "draft" || n.status === "published") && (
                        <button
                          type="button"
                          disabled={!!busy}
                          onClick={() => onEdit(n)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-50 dark:text-zinc-200 dark:ring-white/15 dark:hover:bg-white/5"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden /> Düzenle
                        </button>
                      )}
                      {(n.status !== "published" || expired) && (
                        <button
                          type="button"
                          disabled={!!busy}
                          onClick={() => run(`pub-${n.id}`, () => adminPublishNotifications([n.id]), `“${n.title}” yeniden yayında.`)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50 disabled:opacity-50 dark:text-emerald-300 dark:ring-emerald-500/30 dark:hover:bg-emerald-500/10"
                        >
                          <Send className="h-3.5 w-3.5" aria-hidden /> {n.status === "draft" ? "Yayınla" : "Yeniden yayınla"}
                        </button>
                      )}
                      {n.status !== "published" && (
                        <button
                          type="button"
                          disabled={!!busy}
                          onClick={() => {
                            if (window.confirm(`“${n.title}” kalıcı olarak silinsin mi?`)) {
                              void run(`del-${n.id}`, () => adminDeleteNotification(n.id), `“${n.title}” silindi.`);
                            }
                          }}
                          aria-label={`Sil: ${n.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-50 dark:hover:bg-red-500/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden />
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <AutoSettingsPanel onError={onError} onDone={onDone} />
    </div>
  );
}

function AutoSettingsPanel({ onError, onDone }: { onError: (m: string | null) => void; onDone: (m: string) => void }) {
  const [settings, setSettings] = useState<NotificationAutoSettings | null>(null);
  // As the server has them: what differs is not saved yet.
  const [saved, setSaved] = useState<NotificationAutoSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [scanning, setScanning] = useState(false);

  function take(s: NotificationAutoSettings) {
    setSettings(s);
    setSaved(s);
  }

  useEffect(() => {
    const controller = new AbortController();
    adminNotificationSettings(controller.signal)
      .then(take)
      .catch((err) => !controller.signal.aborted && onError(getApiErrorMessage(err, "Ayarlar yüklenemedi.")));
    return () => controller.abort();
  }, [onError]);

  async function save() {
    if (!settings) return;
    setSaving(true);
    try {
      take(await adminSaveNotificationSettings({ mode: settings.mode, new_products: settings.new_products }));
      onDone("Otomatik bildirim ayarları kaydedildi.");
    } catch (err) {
      onError(getApiErrorMessage(err, "Ayarlar kaydedilemedi."));
    } finally {
      setSaving(false);
    }
  }

  async function scan() {
    setScanning(true);
    try {
      const r = await adminScanNotifications();
      onDone(
        r.skipped
          ? "Tarama zaten sürüyor; birazdan tekrar deneyin."
          : `Tarama tamam: ${r.seen} ürün kontrol edildi, ${r.created} yeni${r.updated ? `, ${r.updated} güncellenen` : ""} bildirim${
              r.bulk ? " (toplu değişiklik: hepsi onay kuyruğunda)" : ""
            }.`,
      );
    } catch (err) {
      onError(getApiErrorMessage(err, "Tarama yapılamadı."));
    } finally {
      setScanning(false);
    }
  }

  const unsaved =
    !!settings &&
    !!saved &&
    (settings.mode !== saved.mode || settings.new_products !== saved.new_products);

  return (
    <section className={`${panelClass} p-4 sm:p-6`} aria-labelledby="auto-settings">
      <h2 id="auto-settings" className="text-lg font-semibold">Otomatik bildirim ayarları</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400">
        Her 5 dakikada bir bütün kategoriler taranır: vitrine ilk kez çıkan ürün için “Yeni Ürün”, bir grubun fiyatı ne kadar olursa olsun düşerse “Fiyat Düştü”, artarsa “Fiyat Güncellendi”, stoğu 0’dan dönerse “Tekrar Stokta”. Yalnızca döviz kurunun oynaması fiyat değişimi sayılmaz. Aynı ürün ve grup için 24 saatte her türden en fazla bir bildirim; onay bekleyen fiyat taslağı son fiyata göre güncellenir, fiyat eski hâline dönerse kalkar.
      </p>
      {!settings ? (
        <div className="mt-4 h-24 animate-pulse rounded-xl bg-slate-100 dark:bg-white/5" aria-busy />
      ) : (
        <div className="mt-5 grid gap-6">
          <div className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 p-4 dark:border-white/10">
            <div className="min-w-0">
              <p id="auto-new" className="text-sm font-semibold">Yeni ürün bildirimi</p>
              <p id="auto-new-hint" className="mt-1 text-xs leading-5 text-slate-500 dark:text-zinc-400">
                Vitrine ilk kez çıkan ürün; yayında, fiyatlı ve stokta olunca “Onay Bekleyenler”e tek taslak düşer. Mod ne olursa olsun, siz onaylamadan yayınlanmaz.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2.5">
              <span className="w-11 text-end text-xs font-semibold text-slate-600 dark:text-zinc-300" aria-hidden>
                {settings.new_products ? "Açık" : "Kapalı"}
              </span>
              <Switch
                checked={settings.new_products}
                onChange={(new_products) => setSettings({ ...settings, new_products })}
                labelledBy="auto-new"
                describedBy="auto-new-hint"
                tone="success"
              />
            </div>
          </div>
          <fieldset>
            <legend className="text-sm font-medium text-slate-700 dark:text-zinc-300">Otomatik bildirim modu</legend>
            <div className="mt-2 space-y-2">
              {(
                [
                  ["queue", "Onay kuyruğuna düşür (Önerilen)", "Taslak olarak “Onay Bekleyenler”e gelir; siz onaylayınca yayınlanır."],
                  ["publish", "Anında yayınla", "“Tekrar Stokta” müşterilere hemen gösterilir. Fiyat değişimi ve “Yeni Ürün” taslakları yine onayınızı bekler."],
                ] as const
              ).map(([value, label, hint]) => (
                <label
                  key={value}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors ${
                    settings.mode === value ? "border-red-500 bg-red-50/60 dark:border-red-500/60 dark:bg-red-500/10" : "border-slate-200 dark:border-white/10"
                  }`}
                >
                  <input
                    type="radio"
                    name="notify-mode"
                    checked={settings.mode === value}
                    onChange={() => setSettings({ ...settings, mode: value })}
                    className="mt-0.5 h-4 w-4 accent-red-600"
                  />
                  <span>
                    <span className="block text-sm font-semibold">{label}</span>
                    <span className="block text-xs text-slate-500 dark:text-zinc-400">{hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button type="button" onClick={save} loading={saving} className="sm:w-auto! sm:px-6">
              Ayarları kaydet
            </Button>
            <Button type="button" variant="secondary" onClick={scan} loading={scanning} className="sm:w-auto! sm:px-6">
              <RefreshCw className="h-4 w-4" aria-hidden /> Şimdi tara
            </Button>
            <p className="min-h-5 text-xs font-medium text-amber-700 dark:text-amber-300" aria-live="polite">
              {unsaved && "Kaydedilmemiş değişiklik var."}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
