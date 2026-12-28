import { useEffect, useState } from "react";
import { CopyPlus, FileDown, Loader2 } from "lucide-react";

import { Alert } from "@/components/ui/Alert";
import { Dialog } from "@/components/ui/Dialog";
import { adminSupplyOrders, type KioskSupplySummary } from "@/lib/adminApi";
import { supplyDateTime } from "@/lib/aromaSupply";
import { getApiErrorMessage } from "@/lib/errors";

const button = "inline-flex h-9 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 px-3 text-xs font-semibold transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 sm:flex-none dark:border-white/15 dark:hover:bg-white/5";

function List({ channelIds, busyId, onPdf, onCopy }: {
  channelIds: ReadonlySet<number>;
  /** The list whose PDF is being made. */
  busyId: number | null;
  onPdf: (id: number) => void;
  onCopy: (id: number) => void;
}) {
  const [orders, setOrders] = useState<KioskSupplySummary[] | null>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let on = true;
    adminSupplyOrders(0).then(
      (page) => {
        if (!on) return;
        setOrders(page.orders);
        setTotal(page.total);
      },
      (err: unknown) => on && setError(getApiErrorMessage(err, "Geçmiş listeler yüklenemedi.")),
    );
    return () => {
      on = false;
    };
  }, []);

  async function more() {
    setLoading(true);
    setError(null);
    try {
      const page = await adminSupplyOrders(orders?.length ?? 0);
      const known = new Set(orders?.map((o) => o.id));
      setOrders([...(orders ?? []), ...page.orders.filter((o) => !known.has(o.id))]);
      setTotal(page.total);
    } catch (err) {
      setError(getApiErrorMessage(err, "Daha eski listeler yüklenemedi."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      {error && <div className="mb-3"><Alert variant="error">{error}</Alert></div>}
      {!orders && !error && <p className="flex items-center gap-2 py-10 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Yükleniyor…</p>}
      {orders?.length === 0 && <p className="py-10 text-center text-sm text-slate-500 dark:text-zinc-400">Henüz kayıtlı liste yok. “PDF İndir” her listeyi numarasıyla buraya kaydeder.</p>}
      <ul className="divide-y divide-slate-100 dark:divide-white/5">
        {orders?.map((o) => {
          const gone = o.channel_id === null || !channelIds.has(o.channel_id);
          return (
            <li key={o.id} data-supply-order={o.doc_no} className="flex flex-col gap-2.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <div className="min-w-0">
                <p className="text-sm font-semibold">
                  <span className="font-mono">{o.doc_no}</span> · {o.channel_name}
                </p>
                <p className="text-xs tabular-nums text-slate-500 dark:text-zinc-400">
                  {supplyDateTime(o.updated_at * 1000)} · {o.aromas} aroma · <b className="text-slate-800 dark:text-zinc-200">{o.boxes_25g + o.boxes_50g + o.boxes_250g} koli</b>
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <button type="button" className={button} disabled={busyId !== null} onClick={() => onPdf(o.id)}>
                  {busyId === o.id ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <FileDown className="h-4 w-4" aria-hidden />} PDF Tekrar İndir
                </button>
                <button type="button" className={button} disabled={gone} title={gone ? "Bu listenin kanalı silinmiş" : undefined} onClick={() => onCopy(o.id)}>
                  <CopyPlus className="h-4 w-4" aria-hidden /> Yeni Taslağa Kopyala
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      {orders && orders.length < total && (
        <button type="button" onClick={() => void more()} disabled={loading} className="mt-3 h-10 w-full rounded-lg border border-slate-200 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 dark:border-white/10 dark:hover:bg-white/5">
          {loading ? "Yükleniyor…" : `Daha eski listeler (${total - orders.length})`}
        </button>
      )}
    </div>
  );
}

/** "Geçmiş Listeler": every numbered list, newest first — its PDF again, or its boxes as a new draft. */
export function SupplyHistoryDialog({ open, onClose, ...list }: { open: boolean; onClose: () => void } & Parameters<typeof List>[0]) {
  return (
    <Dialog open={open} onClose={onClose} title="Geçmiş Tedarik Listeleri" size="lg">
      <List {...list} />
    </Dialog>
  );
}
