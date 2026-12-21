"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CircleCheck, CreditCard, Landmark, Printer, RefreshCw, Search, Store, Van, Wallet, X, XCircle } from "lucide-react";

import { AdminPageHeader, panelClass } from "@/components/admin/AdminShell";
import { CargoSelect } from "@/components/admin/orders/CargoSelect";
import { OrderDecisionDialog } from "@/components/admin/orders/OrderDecisionDialog";
import { ShipDialog, labelsHref } from "@/components/admin/orders/ShipDialog";
import { StoreApproval } from "@/components/admin/orders/StoreApproval";
import { ExpandToggle, sheetId } from "@/components/admin/orders/ExpandToggle";
import { OrderSheet } from "@/components/admin/orders/OrderSheet";
import { FulfillmentMark } from "@/components/admin/orders/FulfillmentMark";
import { FAILURE_SOURCE } from "@/components/admin/orders/PaymentFailureCard";
import { RecoveryResend, RecoveryWhatsApp, isRecoveredTransfer } from "@/components/admin/orders/RecoveryWhatsApp";
import { canApproveOrder, canShipOrder, useOrderActions, type OrderPatch } from "@/components/admin/orders/useOrderActions";
import { StatusBadge } from "@/components/orders/StatusBadge";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { AdminCariPayments } from "@/components/admin/orders/AdminCariPayments";
import {
  ADMIN_PAGE_SIZE,
  adminListOrders,
  adminMarkFailedSeen,
  adminUnseenFailedCount,
  type OrderKind,
} from "@/lib/adminApi";
import { adminCariUnseenCount, adminMarkCariSeen } from "@/lib/cariPaymentsApi";
import { segmentPill } from "@/lib/orderSegment";
import { getApiErrorMessage } from "@/lib/errors";
import { SEEN_IS_PERSONAL, failedIsNewForMe } from "@/lib/adminSeen";
import { formatDate, formatMoney } from "@/lib/format";
import { orderNetTotal } from "@/lib/ordersApi";
import type { AdminOrder, OrderStatus } from "@/types";

/** "Tümü" first: the admin's usual entry point is the whole list. */
const FILTERS: { value: OrderStatus | null; label: string }[] = [
  { value: null, label: "Tümü" },
  { value: "AWAITING_TRANSFER", label: "Havale bekleyen" },
  { value: "AWAITING_PAYMENT", label: "Kart ödemesi bekleyen" },
  { value: "PENDING_APPROVAL", label: "Onay bekleyen" },
  { value: "APPROVED", label: "Onaylanan" },
  { value: "SHIPPED", label: "Kargoda" },
  { value: "DELIVERED", label: "Teslim edildi" },
  { value: "RETURNED", label: "İade" },
  { value: "CANCELLED", label: "İptal" },
  { value: "PAYMENT_FAILED", label: "Ödeme başarısız" },
];

/**
 * "Ödeme başarısız" carries a badge: the failures the signed-in admin has not
 * seen on that tab yet, never the whole history, so it clears once they have
 * looked at it — as "Cari Ödemeler" does. Both are each admin's own: a
 * colleague opening the tab never clears them (lib/adminSeen).
 */
const FAILED: OrderStatus = "PAYMENT_FAILED";
/** How often the counts are asked for again while the page is open (and visible). */
const COUNTS_REFRESH_MS = 60_000;

interface ListState {
  key: string;
  orders: AdminOrder[];
  error: string | null;
  hasMore: boolean;
}

function PaymentLabel({ method }: { method: AdminOrder["payment_method"] }) {
  const bank = method === "BANK_TRANSFER";
  const Icon = bank ? Landmark : CreditCard;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-slate-600 dark:text-zinc-400">
      <Icon className="h-4 w-4" aria-hidden />
      {bank ? "Havale / EFT" : "Kredi kartı"}
    </span>
  );
}

/**
 * The money's status, apart from where the parcel is: an order that has left
 * (shipped, delivered) was paid, and says so here — "Kargoya verildi" and
 * "Teslim edildi" are the last column's, with the tracking code.
 */
function paymentStatus(status: OrderStatus): OrderStatus {
  return status === "SHIPPED" || status === "DELIVERED" ? "APPROVED" : status;
}

/**
 * The order's financial standing under its payment method: the status badge,
 * and why it closed when it did (a failed card, a cancellation, a return).
 */
function PaymentStatus({ order: o }: { order: AdminOrder }) {
  return (
    <div className="mt-1.5">
      <StatusBadge status={paymentStatus(o.status)} compact />
      {o.payment_failure && (
        <p className={`mt-1 text-[11px] font-semibold leading-4 ${FAILURE_SOURCE[o.payment_failure.source].textClassName}`}>
          {FAILURE_SOURCE[o.payment_failure.source].label}
        </p>
      )}
      {/* Why it closed: kept on a recovered order for its history, but said only while it is closed. */}
      {(o.status === "CANCELLED" || o.status === "PAYMENT_FAILED") && o.cancel_reason && (
        <p className="mt-1 max-w-32 truncate text-xs text-slate-500" title={o.cancel_reason}>
          {o.cancel_reason}
        </p>
      )}
      {o.status === "RETURNED" && o.return_reason && (
        <p className="mt-1 max-w-32 truncate text-xs text-slate-500" title={o.return_reason}>
          {o.return_reason}
        </p>
      )}
    </div>
  );
}

/** A branch's or test account's order: took no online stock, out of the reports. */
export function BranchFlag() {
  return (
    <span
      className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-violet-600 px-2 py-0.5 text-[11px] font-semibold text-white"
      title="Şube / test hesabının siparişi: online stoktan düşmez, raporlara ve ciroya girmez, müşteriye SMS gitmez."
    >
      <Store className="h-3 w-3" aria-hidden /> Şube / Test
    </span>
  );
}

/** The order's group (Perakende / Kafe / Toptan / Bayi), beside "Şube / Test". */
function SegmentFlag({ code }: { code: AdminOrder["customer_segment"] }) {
  const pill = segmentPill(code);
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ${pill.tone}`} title="Müşteri grubu">
      {pill.label}
    </span>
  );
}

/** The group pill and, for a branch's or test account's order, its flag: one wrapping row. */
function OrderFlags({ order }: { order: AdminOrder }) {
  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-1">
      {failedIsNewForMe(order) && (
        // New since this admin last looked at the tab (their badge counted it).
        <span title={SEEN_IS_PERSONAL} className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-300 dark:bg-amber-500/15 dark:text-amber-200 dark:ring-amber-500/40">
          Yeni
        </span>
      )}
      <SegmentFlag code={order.customer_segment} />
      {order.exclude_from_stock_and_reports && <BranchFlag />}
    </div>
  );
}

/** The shop's own İstanbul run: loaded on the van, not handed to a carrier. */
function IstanbulFlag() {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-sky-600 px-2 py-0.5 text-[11px] font-semibold text-white">
      <Van className="h-3 w-3" aria-hidden /> İstanbul içi · hemen gönder
    </span>
  );
}

function AddressLine({ order }: { order: AdminOrder }) {
  const a = order.shipping_address;
  if (!a) return null;
  return (
    <p
      className="mt-1 truncate text-xs text-slate-500 dark:text-zinc-500"
      title={`${a.line}, ${[a.district, a.city].filter(Boolean).join(" / ")} · ${a.phone}`}
    >
      {[a.district, a.city].filter(Boolean).join(" / ")} · {a.phone}
    </p>
  );
}

/** The address's name for the order an Ekip Kanalı link opens. */
/*
 * An expanded order (its summary row plus the detail sheet under it) is one
 * unit with a full 2px red frame — the red of the active filter pill. The table
 * is `border-separate`, so the frame is drawn by the cells: the summary row's
 * cells carry the top edge (the outer two also the sides and the top corners),
 * the sheet's single cell the sides and the bottom. No border between the two,
 * so no seam. A collapsed row keeps the plain 1px line above it.
 */
const ROW_LINE = "[&>td]:border-t [&>td]:border-slate-100 dark:[&>td]:border-white/5";
const FRAME_TOP =
  "[&>td]:border-t-2 [&>td]:border-red-600 [&>td:first-child]:border-l-2 [&>td:first-child]:rounded-tl-xl [&>td:last-child]:border-r-2 [&>td:last-child]:rounded-tr-xl";
const FRAME_BOTTOM = "overflow-hidden rounded-b-xl border-2 border-t-0 border-red-600";

/** Breathing room between a framed order and its neighbours; no cell borders of its own. */
function FrameGap() {
  return (
    <tr aria-hidden="true">
      <td colSpan={7} className="h-3 p-0" />
    </tr>
  );
}

const ORDER_PARAM = "siparis";

/**
 * The order management page, /admin/orders ("Siparişler" in the sidebar): every
 * order, filtered by status and İstanbul delivery, with approval, cancellation
 * and dispatch on each row. Genel Bakış links here rather than embedding it.
 *
 * `?siparis=<number or #A1B2C3>` — where Ekip Kanalı's order links lead —
 * shows only the order it names, its sheet open, under a line that says so
 * and leads back to every order; picking a status tab leads back too.
 */
export function AdminOrdersView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const number = searchParams.get(ORDER_PARAM)?.trim().replace(/^#/, "") || null;
  const [status, setStatus] = useState<OrderStatus | null>(null);
  // "Cari Ödemeler": Toptan / Bayi card payments, not orders — its own view in place of the list.
  const [cari, setCari] = useState(false);
  const [cariUnseen, setCariUnseen] = useState(0);
  const [istanbulOnly, setIstanbulOnly] = useState(false);
  // "Tümü" by default: a branch's or test account's orders stay in view, badged.
  const [kind, setKind] = useState<OrderKind>("all");
  const [attempt, setAttempt] = useState(0);
  const [list, setList] = useState<ListState | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  // Ticked for "Etiketleri Yazdır"; only the ones on the list in view count.
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());

  // Looking one order up, the tab and the İstanbul filter stand aside.
  const shippingMethod = istanbulOnly && !number ? ("ISTANBUL_FREE" as const) : null;
  const listStatus = number ? null : status;
  const listKind: OrderKind = number ? "all" : kind;
  const key = `${number ? `#${number}` : (status ?? "ALL")}:${istanbulOnly}:${listKind}:${attempt}`;

  useEffect(() => {
    const controller = new AbortController();
    adminListOrders({ status: listStatus, shippingMethod, number, kind: listKind }, controller.signal)
      .then((orders) => {
        setList({ key, orders, error: null, hasMore: orders.length === ADMIN_PAGE_SIZE });
        // The order a link named, opened; a handful at most (a shared suffix).
        if (number) setOpen(new Set(orders.slice(0, 3).map((o) => o.id)));
      })
      .catch((err: unknown) => {
        if (axios.isCancel(err)) return;
        setList({ key, orders: [], error: getApiErrorMessage(err, "Siparişler yüklenemedi."), hasMore: false });
      });
    return () => controller.abort();
  }, [key, listStatus, shippingMethod, number, listKind]);

  const current = list?.key === key ? list : null;
  const pickedOrders = current ? current.orders.filter((o) => picked.has(o.id)) : [];
  const allPicked = !!current && current.orders.length > 0 && pickedOrders.length === current.orders.length;

  const togglePick = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const pickAll = () => setPicked(allPicked || !current ? new Set() : new Set(current.orders.map((o) => o.id)));
  const pickBox = (o: AdminOrder) => (
    <input
      type="checkbox"
      checked={picked.has(o.id)}
      onChange={() => togglePick(o.id)}
      aria-label={`${o.order_number} etiket için seç`}
      className="h-4 w-4 cursor-pointer accent-red-600"
    />
  );

  /** Back to every order, on this tab. */
  const clearNumber = () => router.replace(pathname, { scroll: false });

  // The badges ("Ödeme başarısız", "Cari Ödemeler"): on opening, on "Yenile", on every tab or filter change,
  // and every minute while the page is in view.
  const [failedUnseen, setFailedUnseen] = useState(0);
  // Bumped by each mark-seen: a count asked for before it is out of date when it lands.
  const failedMarks = useRef(0);
  // Bumped when a row changes here, so a tab's count follows at once.
  const [changes, setChanges] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const load = () => {
      if (document.visibilityState === "hidden") return;
      const asked = failedMarks.current;
      adminUnseenFailedCount({ shippingMethod, kind: listKind }, controller.signal)
        .then((n) => asked === failedMarks.current && setFailedUnseen(n))
        .catch(() => {});
    };
    const loadCari = () => {
      if (document.visibilityState === "hidden") return;
      adminCariUnseenCount(controller.signal).then(setCariUnseen).catch(() => {});
    };
    load();
    loadCari();
    const timer = setInterval(() => {
      load();
      loadCari();
    }, COUNTS_REFRESH_MS);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [key, shippingMethod, listKind, changes]);

  // The row stays where it is, as it now stands (a recovered order shows as a
  // transfer on the "Ödeme başarısız" tab until the next refresh).
  const patch = useCallback<OrderPatch>((id, fields) => {
    setList((prev) =>
      prev ? { ...prev, orders: prev.orders.map((o) => (o.id === id ? { ...o, ...fields } : o)) } : prev,
    );
    setChanges((n) => n + 1);
  }, []);
  const actions = useOrderActions(patch);

  // Once the "Ödeme başarısız" list is on screen (its new rows marked "Yeni"),
  // they count as seen, under the filters it is shown with; and on "Tümünü
  // okundu işaretle", for one that came in while the tab was open.
  const markFailedSeen = useCallback(() => {
    failedMarks.current += 1;
    adminMarkFailedSeen({ shippingMethod, kind: listKind }).then(setFailedUnseen).catch(() => {});
  }, [shippingMethod, listKind]);
  // Once per list shown (a tab change, "Yenile"), not again for "Daha fazla".
  const failedListKey = current && !current.error && listStatus === FAILED && !number ? current.key : null;
  useEffect(() => {
    if (failedListKey) markFailedSeen();
  }, [failedListKey, markFailedSeen]);

  // Once the Cari Ödemeler list is on screen (its new rows marked "Yeni"), they count as seen.
  const markCariSeen = useCallback(() => {
    adminMarkCariSeen().then(setCariUnseen).catch(() => {});
  }, []);

  const toggle = useCallback((id: string) => {
    setOpen((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);

  async function loadMore() {
    if (!current || loadingMore) return;
    setLoadingMore(true);
    try {
      const next = await adminListOrders({ status: listStatus, shippingMethod, number, kind: listKind, skip: current.orders.length });
      setList((prev) =>
        prev && prev.key === key
          ? { ...prev, orders: [...prev.orders, ...next], hasMore: next.length === ADMIN_PAGE_SIZE }
          : prev,
      );
    } catch (err) {
      setList((prev) => (prev ? { ...prev, error: getApiErrorMessage(err, "Siparişler yüklenemedi.") } : prev));
    } finally {
      setLoadingMore(false);
    }
  }

  /** Quick actions on the row itself, so a queue can be cleared without expanding. */
  const renderAction = (order: AdminOrder) => {
    const notice = actions.notice(order.id);
    if (canApproveOrder(order.status)) {
      const transfer = order.status === "AWAITING_TRANSFER";
      return (
        // Stacked and compact: side by side they overflowed the cell and ran into
        // the column beside it.
        <div className="flex w-full flex-col items-stretch gap-1">
          <Button
            type="button"
            onClick={() => actions.approve(order)}
            loading={actions.busy(order.id)}
            className="h-8! px-2.5! text-xs!"
            title={transfer ? "Havale hesaba geçti: siparişi ödendi olarak işaretle" : "Siparişi onayla"}
          >
            <CircleCheck className="h-3.5 w-3.5 shrink-0" aria-hidden /> {transfer ? "Ödendi" : "Onayla"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => actions.cancel(order)}
            disabled={actions.busy(order.id)}
            className="h-8! px-2.5! text-xs!"
          >
            <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden /> İptal et
          </Button>
          {notice && (notice.kind === "error" || isRecoveredTransfer(order)) && (
            <p
              role={notice.kind === "error" ? "alert" : "status"}
              className={`whitespace-normal text-left text-[11px] leading-4 ${
                notice.kind === "error" ? "text-red-600 dark:text-red-400" : "text-emerald-600 dark:text-emerald-400"
              }`}
            >
              {notice.text}
            </p>
          )}
          {/* Won back on WhatsApp: the offer again — or for the first time, if the browser blocked the tab. */}
          {isRecoveredTransfer(order) && <RecoveryResend order={order} actions={actions} />}
        </div>
      );
    }
    // Approved and still here: the same two cargo decisions as the dashboard's
    // KARGO column, so the "Onaylanan" filter is a working dispatch queue.
    if (canShipOrder(order.status)) {
      return (
        <div className="flex flex-col items-stretch gap-1">
          <CargoSelect order={order} actions={actions} />
          {notice && (
            <p
              role="status"
              className={`whitespace-normal text-left text-[11px] leading-4 ${
                notice.kind === "error" ? "text-red-600 dark:text-red-400" : "text-emerald-600 dark:text-emerald-400"
              }`}
            >
              {notice.text}
            </p>
          )}
        </div>
      );
    }
    // The card failed: the sale is won back on WhatsApp, as a transfer at %5 off.
    if (order.status === "PAYMENT_FAILED") {
      return (
        <div className="flex w-full flex-col items-stretch gap-1">
          <RecoveryWhatsApp order={order} actions={actions} />
          {/* Back here from "Kurtarmayı Geri Al": said so. */}
          {notice?.kind === "success" && (
            <p role="status" className="whitespace-normal text-left text-[11px] leading-4 text-emerald-600 dark:text-emerald-400">
              {notice.text}
            </p>
          )}
          {/* The server's refusal (the goods sold since, say): WhatsApp was not opened. */}
          {notice?.kind === "error" && (
            <p role="alert" className="whitespace-normal rounded-md bg-red-50 px-2 py-1.5 text-left text-[11px] font-medium leading-4 text-red-700 ring-1 ring-inset ring-red-200 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/30">
              {notice.text}
            </p>
          )}
        </div>
      );
    }
    // On the way or delivered: where it is, with any result line under it.
    if (order.status === "SHIPPED" || order.status === "DELIVERED") {
      return (
        <div className="flex min-w-0 flex-col gap-1">
          <FulfillmentMark o={order} />
          {notice && (
            <p
              role="status"
              className={`whitespace-normal text-left text-[11px] leading-4 ${
                notice.kind === "error" ? "text-red-600 dark:text-red-400" : "text-emerald-600 dark:text-emerald-400"
              }`}
            >
              {notice.text}
            </p>
          )}
        </div>
      );
    }
    return notice?.kind === "success" ? (
      <p className="whitespace-normal text-left text-[11px] font-medium leading-4 text-emerald-600 dark:text-emerald-400" role="status">
        {notice.text}
      </p>
    ) : null;
  };

  const sheetFor = (order: AdminOrder) => (
    <OrderSheet
      order={order}
      busy={actions.busy(order.id)}
      notice={actions.notice(order.id)}
      onApprove={() => actions.approve(order)}
      onCancel={() => actions.cancel(order)}
    onShip={() => actions.ship(order)}
    onRefreshShipment={() => actions.refreshShipment(order)}
    onWithdrawShipment={() => actions.withdrawShipment(order)}
    onDeliverInStore={() => actions.deliverInStore(order)}
    onReturn={() => actions.decide("return", order)}
    onRecover={() => actions.decide("recover", order)}
    onSaveNote={(note) => actions.saveNote(order, note)}
    />
  );

  return (
    <>
      <AdminPageHeader
        title="Siparişler"
        description="Havalesi hesaba geçen siparişleri “Ödendi” ile onaylayın (Sultan Puan o an tanımlanır) veya gerekçeyle iptal edin; iptal stoğu ve kullanılan puanları iade eder. Kurye siparişleri aynı gün çıkmalıdır."
        actions={
          <button
            type="button"
            onClick={() => setAttempt((a) => a + 1)}
            className="inline-flex h-9 shrink-0 items-center gap-2 self-start rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 sm:self-auto dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/5"
          >
            <RefreshCw className="h-4 w-4" aria-hidden /> Yenile
          </button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        {/* A phone scrolls the tabs sideways; a wider screen wraps them, so a
            count on the last one is never cut off at the edge. `relative`
            keeps the badges' screen-reader text (absolutely placed) inside the
            scroller; without it the whole page scrolled sideways on a phone. */}
        <div role="tablist" aria-label="Sipariş durumu" className="relative flex gap-1 overflow-x-auto [scrollbar-width:none] sm:flex-wrap sm:overflow-visible">
          {FILTERS.map((f) => {
            const active = !number && !cari && f.value === status;
            const count = f.value === FAILED ? failedUnseen : 0;
            return (
              <button
                key={f.label}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setStatus(f.value);
                  setCari(false);
                  if (number) clearNumber();
                }}
                className={`inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-medium transition-colors duration-200 ${
                  active
                    ? "bg-red-600 text-white shadow-sm shadow-red-600/20"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-zinc-100"
                }`}
              >
                {f.label}
                {count > 0 && (
                  <span
                    className={`min-w-5 rounded-full px-1.5 text-center text-[11px] font-bold leading-5 tabular-nums ${
                      active
                        ? "bg-white/25 text-white"
                        : "bg-amber-100 text-amber-800 ring-1 ring-inset ring-amber-300 dark:bg-amber-500/15 dark:text-amber-200 dark:ring-amber-500/40"
                    }`}
                  >
                    {count > 999 ? "999+" : count}
                    <span className="sr-only"> yeni başarısız ödeme</span>
                  </span>
                )}
              </button>
            );
          })}
          <button
            type="button"
            role="tab"
            aria-selected={cari && !number}
            onClick={() => {
              setCari(true);
              if (number) clearNumber();
            }}
            title="Toptan ve Bayi hesaplarının kartla cari ödemeleri (tek çekim)"
            className={`inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-medium transition-colors duration-200 ${
              cari && !number
                ? "bg-red-600 text-white shadow-sm shadow-red-600/20"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-zinc-100"
            }`}
          >
            <Wallet className="h-4 w-4" aria-hidden /> Cari Ödemeler
            {cariUnseen > 0 && !(cari && !number) && (
              <span title={SEEN_IS_PERSONAL} className="min-w-5 rounded-full bg-amber-100 px-1.5 text-center text-[11px] font-bold leading-5 text-amber-800 tabular-nums ring-1 ring-inset ring-amber-300 dark:bg-amber-500/15 dark:text-amber-200 dark:ring-amber-500/40">
                {cariUnseen > 999 ? "999+" : cariUnseen}
                <span className="sr-only"> yeni cari ödeme</span>
              </span>
            )}
          </button>
        </div>
        {!(cari && !number) && (
        <>
        {status === FAILED && !number && failedUnseen > 0 && (
          // One that came in while the tab was open: the list has not shown it yet.
          <button
            type="button"
            onClick={() => {
              markFailedSeen();
              setAttempt((n) => n + 1);
            }}
            title={SEEN_IS_PERSONAL}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 text-sm font-medium text-amber-900 transition-colors hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-100 dark:hover:bg-amber-500/20"
          >
            <CircleCheck className="h-4 w-4" aria-hidden /> Tümünü okundu işaretle
          </button>
        )}
        {status === FAILED && !number && (
          <span className="text-xs text-slate-500 dark:text-zinc-400">{SEEN_IS_PERSONAL}</span>
        )}
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3 py-1.5 text-sm font-medium text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-200">
          <input type="checkbox" checked={istanbulOnly} onChange={(e) => setIstanbulOnly(e.target.checked)} className="accent-sky-600" />
          <Van className="h-4 w-4" aria-hidden /> Sadece İstanbul içi
        </label>
        <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-zinc-300">
          <Store className="h-4 w-4 text-violet-600 dark:text-violet-300" aria-hidden />
          <span className="sr-only">Sipariş türü</span>
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as OrderKind)}
            className="h-9 rounded-full border border-slate-300 bg-white px-3 text-sm dark:border-white/15 dark:bg-zinc-900"
          >
            <option value="all">Tümü</option>
            <option value="normal">Normal Siparişler</option>
            <option value="internal">Şube / Test</option>
          </select>
        </label>
        </>
        )}
      </div>

      {number && (
        // The way back sits by the words, on the left: an open Ekip Kanalı drawer
        // covers the page's right edge, and this line is where its links lead.
        <div role="status" className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-900 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-100">
          <p className="flex min-w-0 items-center gap-2">
            <Search className="h-4 w-4 shrink-0" aria-hidden />
            <span className="truncate">
              <span className="font-mono font-semibold">{number.length === 6 ? `#${number.toUpperCase()}` : number}</span>
              {current && ` · ${current.orders.length === 0 ? "bu numarada sipariş yok" : `${current.orders.length} sipariş`}`}
            </span>
          </p>
          <button
            type="button"
            onClick={clearNumber}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition-colors hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-red-500 dark:hover:bg-red-500/20"
          >
            <X className="h-3.5 w-3.5" aria-hidden /> Tüm siparişler
          </button>
        </div>
      )}

      {cari && !number ? (
        <AdminCariPayments refreshKey={attempt} onLoaded={markCariSeen} />
      ) : (
      <>
      <div className={panelClass}>
        {!current ? (
          <div className="space-y-2 p-4" aria-busy>
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="h-14 rounded-lg bg-slate-100 motion-safe:animate-pulse dark:bg-white/5" />
            ))}
          </div>
        ) : current.orders.length === 0 && current.error ? (
          <div className="p-4">
            <Alert variant="error">{current.error}</Alert>
          </div>
        ) : current.orders.length === 0 ? (
          <p className="px-4 py-16 text-center text-sm text-slate-500 dark:text-zinc-400">
            {number ? "Bu numarayla eşleşen sipariş bulunamadı." : "Bu durumda sipariş yok."}
          </p>
        ) : (
          <>
            {/*
              Desktop table, sized to its container — no horizontal scroll.
              `table-fixed` with percentage columns keeps the badge and the action
              buttons inside their own cells, and the text cells truncate instead
              of widening. ÖDEME is the money (method and status badge) and folds
              into the amount cell below xl, where the panel is narrower; MAĞAZA
              ONAYI is the shop's own release for packing, apart from the money.
            */}
            <div className="hidden md:block">
            {/*
              `border-separate` (spacing 0) rather than the default collapse: an
              expanded order is framed by its cells' own borders, and only the
              separate model draws rounded corners on them. Row lines are
              therefore cell borders too (`divide-y` on a <tr> draws nothing here).
            */}
            <table className="w-full table-fixed border-separate border-spacing-0 text-sm">
              <thead>
                <tr className="[&>th]:border-b [&>th]:border-slate-200 dark:[&>th]:border-white/10 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-white/10 dark:text-zinc-500">
                  <th scope="col" className="w-16 px-2 py-3">
                    <input
                      type="checkbox"
                      checked={allPicked}
                      ref={(el) => {
                        if (el) el.indeterminate = pickedOrders.length > 0 && !allPicked;
                      }}
                      onChange={pickAll}
                      aria-label="Listedeki tüm siparişleri etiket için seç"
                      className="ml-1.5 h-4 w-4 cursor-pointer align-middle accent-red-600"
                    />
                    <span className="sr-only">Seç ve detay</span>
                  </th>
                  <th scope="col" className="w-[18%] px-3 py-3">Sipariş</th>
                  <th scope="col" className="w-[20%] px-3 py-3">Müşteri</th>
                  <th scope="col" className="hidden w-[14%] px-3 py-3 xl:table-cell">Ödeme</th>
                  <th scope="col" className="w-[13%] px-3 py-3 text-right">Tutar</th>
                  <th scope="col" className="w-[17%] px-3 py-3">Mağaza Onayı</th>
                  {/* Payment decisions while the order waits, then the cargo ones, then where the parcel is. */}
                  <th scope="col" className="w-[16%] px-3 py-3">Kargo</th>
                </tr>
              </thead>
              <tbody>
                {current.orders.map((o, i) => {
                  const expanded = open.has(o.id);
                  const prev = current.orders[i - 1];
                  return (
                    <Fragment key={o.id}>
                      {/* Air above a framed order, unless the order above is framed too (it leaves its own below). */}
                      {expanded && prev && !open.has(prev.id) && <FrameGap />}
                      <tr
                        className={`transition-colors ${expanded ? FRAME_TOP : i > 0 ? ROW_LINE : ""} ${
                          o.shipping_method === "ISTANBUL_FREE"
                            ? "bg-sky-50/70 hover:bg-sky-50 dark:bg-sky-500/5"
                            : "hover:bg-slate-50/80 dark:hover:bg-white/[0.02]"
                        }`}
                      >
                        <td className="px-2 py-3 align-top">
                          <div className="flex items-center gap-1.5 pl-1.5">
                            {pickBox(o)}
                            <ExpandToggle
                              expanded={expanded}
                              onToggle={() => toggle(o.id)}
                              controls={sheetId(o.id)}
                              orderNumber={o.order_number}
                            />
                          </div>
                        </td>
                        <td className="px-3 py-3 align-top">
                          <p className="truncate font-mono text-xs font-semibold" title={o.order_number}>{o.order_number}</p>
                          <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-zinc-500">{formatDate(o.created_at)}</p>
                          {o.shipping_method === "ISTANBUL_FREE" && (
                            <div className="mt-1.5 flex">
                              <IstanbulFlag />
                            </div>
                          )}
                          <OrderFlags order={o} />
                        </td>
                        <td className="px-3 py-3 align-top">
                          <p className="truncate font-medium">{o.customer_name || o.shipping_address?.full_name || "—"}</p>
                          <p className="truncate text-xs text-slate-500 dark:text-zinc-500" title={o.customer_email}>{o.customer_email}</p>
                          <AddressLine order={o} />
                        </td>
                        <td className="hidden px-3 py-3 align-top xl:table-cell">
                          <PaymentLabel method={o.payment_method} />
                          <PaymentStatus order={o} />
                        </td>
                        <td className="px-3 py-3 text-right align-top font-semibold tabular-nums">
                          {formatMoney(orderNetTotal(o))}
                          <p className="text-xs font-normal text-slate-500 dark:text-zinc-500">
                            {o.items.reduce((n, i) => n + i.quantity, 0)} ürün
                          </p>
                          {/* ÖDEME, folded in where its own column is hidden. */}
                          <div className="text-left text-xs font-normal xl:hidden">
                            <p className="text-right text-slate-500 dark:text-zinc-500">
                              {o.payment_method === "BANK_TRANSFER" ? "Havale" : "Kart"}
                            </p>
                            <div className="flex justify-end">
                              <PaymentStatus order={o} />
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 align-top">
                          <StoreApproval order={o} actions={actions} />
                        </td>
                        <td className="px-3 py-3 align-top">{renderAction(o)}</td>
                      </tr>
                      {expanded && (
                        <tr id={sheetId(o.id)}>
                          <td colSpan={7} className={`p-0 ${FRAME_BOTTOM}`}>
                            {sheetFor(o)}
                          </td>
                        </tr>
                      )}
                      {expanded && i < current.orders.length - 1 && <FrameGap />}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
            </div>

            {/* Mobile cards: each order framed in the brand red on its own
                white card, a clear gap between them, so on a phone one order
                never runs into the next. An opened card's frame is heavier. */}
            <ul className="space-y-4 p-3 md:hidden">
              {current.orders.map((o) => {
                const expanded = open.has(o.id);
                return (
                  <li
                    key={o.id}
                    className={`overflow-hidden rounded-xl bg-white dark:bg-zinc-900 ${
                      expanded
                        ? "border-2 border-red-600 shadow-md shadow-red-600/15"
                        : "border-[1.5px] border-red-500 shadow-sm shadow-red-600/10 dark:border-red-500/80"
                    }`}
                  >
                    <div className={`space-y-3 p-4 ${o.shipping_method === "ISTANBUL_FREE" ? "bg-sky-50/70 dark:bg-sky-500/5" : ""}`}>
                      {o.shipping_method === "ISTANBUL_FREE" && <IstanbulFlag />}
                      <div className="flex items-start gap-2">
                        <span className="flex h-7 items-center">{pickBox(o)}</span>
                        <ExpandToggle
                          expanded={expanded}
                          onToggle={() => toggle(o.id)}
                          controls={sheetId(o.id)}
                          orderNumber={o.order_number}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-mono text-xs font-semibold">{o.order_number}</p>
                          <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-zinc-500">
                            {o.customer_name || o.customer_email} · {formatDate(o.created_at)}
                          </p>
                          <AddressLine order={o} />
                          <OrderFlags order={o} />
                        </div>
                        <StatusBadge status={paymentStatus(o.status)} />
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <PaymentLabel method={o.payment_method} />
                        <span className="font-semibold tabular-nums">{formatMoney(orderNetTotal(o))}</span>
                      </div>
                      <div>
                        <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-500">Mağaza onayı</p>
                        <StoreApproval order={o} actions={actions} />
                      </div>
                      {renderAction(o)}
                    </div>
                    {expanded && <div id={sheetId(o.id)}>{sheetFor(o)}</div>}
                  </li>
                );
              })}
            </ul>

            {current.error && (
              <div className="border-t border-slate-200 p-4 dark:border-white/10">
                <Alert variant="error">{current.error}</Alert>
              </div>
            )}
            {current.hasMore && (
              <div className="border-t border-slate-200 p-4 dark:border-white/10">
                <Button type="button" variant="secondary" onClick={loadMore} loading={loadingMore} className="sm:mx-auto sm:w-60!">
                  Daha fazla yükle
                </Button>
              </div>
            )}
          </>
        )}
      </div>
      </>
      )}
      {!cari && pickedOrders.length > 0 && (
        // At the window's foot while the list scrolls; nothing above it moves when the first box is ticked.
        <div className="sticky bottom-4 z-20 mt-4 flex justify-center">
          <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white/95 px-4 py-2.5 text-sm shadow-lg backdrop-blur dark:border-white/10 dark:bg-zinc-900/95">
            <span className="font-medium tabular-nums">{pickedOrders.length} sipariş seçildi</span>
            <Link
              href={labelsHref(pickedOrders.map((o) => o.id))}
              target="_blank"
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-red-600 px-3.5 text-sm font-semibold text-white shadow-sm transition-colors duration-200 hover:bg-red-500"
            >
              <Printer className="h-4 w-4" aria-hidden /> Etiketleri Yazdır
            </Link>
            <button
              type="button"
              onClick={() => setPicked(new Set())}
              className="inline-flex h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-slate-600 transition-colors duration-200 hover:bg-slate-100 dark:text-zinc-400 dark:hover:bg-white/5"
            >
              <X className="h-3.5 w-3.5" aria-hidden /> Seçimi temizle
            </button>
          </div>
        </div>
      )}
      <ShipDialog actions={actions} />
      <OrderDecisionDialog actions={actions} />
    </>
  );
}
