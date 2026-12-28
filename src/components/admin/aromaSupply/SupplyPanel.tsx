"use client";

import { type ReactNode, type Ref, useCallback, useEffect, useImperativeHandle, useMemo, useState } from "react";
import { Copy, Eraser, History, PackagePlus, Settings2 } from "lucide-react";

import { panelClass } from "@/components/admin/AdminShell";
import { SupplyBar, type SupplyMessage } from "@/components/admin/aromaSupply/SupplyBar";
import { SupplyChannelsDialog } from "@/components/admin/aromaSupply/SupplyChannelsDialog";
import { SupplyHistoryDialog } from "@/components/admin/aromaSupply/SupplyHistoryDialog";
import { SupplyPdf } from "@/components/admin/aromaSupply/SupplyPdf";
import { SupplyTable } from "@/components/admin/aromaSupply/SupplyTable";
import { type Outcome, type SupplyConflict, useSupplyLists } from "@/components/admin/aromaSupply/useSupplyLists";
import { Alert } from "@/components/ui/Alert";
import { Dialog } from "@/components/ui/Dialog";
import { adminSupplyOrder, type KioskCatalog } from "@/lib/adminApi";
import { matchesQuery } from "@/lib/aromaKiosk";
import { groupByBrand, useBrandAccordion } from "@/lib/aromaKioskAccordion";
import {
  addToShort, type BoxValue, contentDoc, copyBoxes, EMPTY_CONTENT, isChanged, isPicked, isUnsaved, matchesSupplyFilter, moneyWord, NOTE_MAX, orderDoc, sumBoxes,
  supplyAromas, type SupplyContent, supplyDateTime, type SupplyDoc, type SupplyFilter, type SupplyOrder, supplyProblem, type SupplySize, undo, whatsAppText,
  withBoxes, withNote,
} from "@/lib/aromaSupply";
import { getApiErrorMessage } from "@/lib/errors";

export interface SupplyHandle {
  /** Saves every channel's unsaved list as its draft; false (and says why on the tab) when one could not be. */
  saveAll: () => Promise<boolean>;
  discardAll: () => void;
}

/** A quick action that can be taken back. */
interface Undoable {
  channelId: number;
  before: SupplyContent;
  after: SupplyContent;
}

const action = "inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 text-[13px] font-semibold sm:px-3 sm:text-sm text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-white/5";
const pill = (on: boolean) => `rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
  on ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-white/5 dark:text-zinc-300"}`;

/**
 * "Tedarik Listesi": what to order from each supplier, in whole boxes and without a price. A channel
 * is the brands ordered together from one supplier; each has one draft, and "PDF İndir" closes it
 * under its own number (TDR-…). The list, its PDF and its WhatsApp text are all built by
 * `lib/aromaSupply`, which never sees the kiosk's prices.
 */
export function SupplyPanel({ ref, catalog, logos, note, onUnsaved }: {
  ref?: Ref<SupplyHandle>;
  /** As saved: the stock hints show what the tablets show. */
  catalog: KioskCatalog;
  logos: Record<number, string>;
  /** E.g. "you have unsaved stock changes". */
  note?: ReactNode;
  onUnsaved: (unsaved: boolean) => void;
}) {
  const aromas = useMemo(() => supplyAromas(catalog.flavors), [catalog.flavors]);
  const brandById = useMemo(() => new Map(catalog.brands.map((b) => [b.id, b])), [catalog.brands]);
  const brandName = (id: number) => brandById.get(id)?.name ?? "";
  const codeOf = (id: number) => aromas.find((a) => a.id === id)?.code ?? "";

  const [message, setMessage] = useState<(SupplyMessage & { undo?: Undoable }) | null>(null);
  const lists = useSupplyLists(aromas, useCallback(() => setMessage({ tone: "ok", text: "Kaydedilmemiş listeniz geri yüklendi." }), []));
  const { channels, change } = lists;
  const [channelId, setChannelId] = useState<number | null>(null);
  const channel = channels?.find((c) => c.id === channelId) ?? channels?.[0] ?? null;
  const editor = channel ? lists.editors[channel.id] : null;
  const content = editor?.content ?? EMPTY_CONTENT;
  const rows = content.rows;

  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<SupplyFilter>("all");
  /** What was in the list when "Sadece Seçilenler" was pressed: a row taken back to 0 stays put under the finger. */
  const [pickedThen, setPickedThen] = useState<ReadonlySet<number>>(() => new Set());
  const [dialog, setDialog] = useState<"channels" | "history" | null>(null);
  const [busy, setBusy] = useState<"pdf" | "draft" | null>(null);
  const [pdf, setPdf] = useState<{ doc: SupplyDoc; orderId: number; saved: string } | null>(null);
  const [conflict, setConflict] = useState<(SupplyConflict & { then: "pdf" | "draft" }) | null>(null);
  const [manualCopy, setManualCopy] = useState<string | null>(null);

  const unsaved = lists.unsaved.length > 0;
  useEffect(() => onUnsaved(unsaved), [unsaved, onUnsaved]);

  // ── the list on screen ─────────────────────────────────────────────────────
  const own = useMemo(() => (channel ? aromas.filter((a) => channel.brand_ids.includes(a.brand_id)) : []), [aromas, channel]);
  const ownTotals = useMemo(() => {
    const m = new Map<number, number>();
    for (const a of own) m.set(a.brand_id, (m.get(a.brand_id) ?? 0) + 1);
    return m;
  }, [own]);
  const list = own.filter((a) => (filter === "picked" ? pickedThen.has(a.id) || rows[a.id] !== undefined : matchesSupplyFilter(a, filter))
    && matchesQuery(a, q, brandName(a.brand_id)));
  const groups = groupByBrand(list);
  // One brand: open from the start; several: closed, as on the stock tab. Search and filters open what they find.
  const accordion = useBrandAccordion(groups.map((g) => g.brandId), { query: q, filter, brand: ownTotals.size === 1 ? own[0].brand_id : "all" });
  const pickedRows = own.filter((a) => isPicked(rows[a.id])).map((a) => rows[a.id]);
  const totals = sumBoxes(pickedRows);
  const problem = supplyProblem(content, codeOf);
  const changed = !!editor && isUnsaved(editor);
  const state = !editor ? "" : changed ? "Kaydedilmedi"
    : isChanged(editor.content, editor.saved) ? ""            // emptied after its document: nothing left to save
      : editor.docNo ? `${editor.docNo} kaydedildi`
        : editor.base !== null ? `Taslak kayıtlı · ${supplyDateTime(editor.base * 1000)}` : "";
  const filters: [SupplyFilter, string, number][] = [
    ["all", "Tümü", own.length],
    ...([["out-both", "İki şubede YOK"], ["out-bahcelievler", "BHS'de YOK"], ["out-esenyurt", "ESN'de YOK"]] as const)
      .map(([k, label]): [SupplyFilter, string, number] => [k, label, own.filter((a) => matchesSupplyFilter(a, k)).length]),
  ];

  const active = channel?.id;
  const onBoxes = useCallback((id: number, size: SupplySize, value: BoxValue) => {
    if (active !== undefined) change(active, (now) => ({ ...now, rows: withBoxes(now.rows, id, size, value) }));
  }, [active, change]);
  const onNote = useCallback((id: number, text: string) => {
    if (active !== undefined) change(active, (now) => ({ ...now, rows: withNote(now.rows, id, text) }));
  }, [active, change]);

  function show(next: SupplyFilter) {
    if (next === "picked") setPickedThen(new Set(Object.keys(rows).map(Number)));
    setFilter(next);
  }

  function goTo(id: number) {
    setChannelId(id);
    setQ("");
    setFilter("all");
    setMessage(null);
  }

  // ── quick actions ──────────────────────────────────────────────────────────
  function quick(target: number, after: SupplyContent, text: string) {
    const before = lists.peek(target).content;
    change(target, () => after);
    setMessage({ tone: "ok", text, undo: { channelId: target, before, after } });
  }

  function addMissing() {
    if (!channel) return;
    const { rows: after, added, notSold } = addToShort(rows, list.filter((a) => brandById.get(a.brand_id)?.active));
    const skipped = [...notSold].map(([id, sizes]) => `${brandName(id)} ${sizes.join("/")}GR`).join(", ");
    const why = skipped && ` Atlandı: ${skipped} (stoğu da fiyatı da hiç girilmemiş).`;
    if (!added) return setMessage({ tone: "ok", text: `Listelenen aromalarda eklenecek “Yok” gramaj yok.${why}` });
    quick(channel.id, { ...content, rows: after }, `“Yok” görünen ${added} gramaja +1 koli eklendi.${why}`);
  }

  async function copyFrom(orderId: number) {
    setDialog(null);
    try {
      const order = await adminSupplyOrder(orderId);
      const target = channels?.find((c) => c.id === order.channel_id);
      if (!target) return setMessage({ tone: "error", text: "Bu listenin kanalı silinmiş." });
      const copied = copyBoxes(order.items, new Set(aromas.filter((a) => target.brand_ids.includes(a.brand_id)).map((a) => a.id)));
      const count = Object.keys(copied).length;
      const gone = order.items.length - count;
      if (target.id !== channel?.id) goTo(target.id);
      quick(target.id, { ...lists.peek(target.id).content, rows: copied }, [
        `${order.doc_no} taslağa kopyalandı: ${count} aroma, ${sumBoxes(Object.values(copied)).total} koli.`,
        gone > 0 && `${gone} aroma artık bu kanalda yok.`,
        (order.note || order.items.some((i) => i.row_note)) && "Notlar kopyalanmadı.",
      ].filter(Boolean).join(" "));
    } catch (err) {
      setMessage({ tone: "error", text: getApiErrorMessage(err, "Liste kopyalanamadı.") });
    }
  }

  // ── the ways out ───────────────────────────────────────────────────────────
  /** Reports a failed save; true when it went through. */
  function settled<T>(result: Outcome<T>, then: "pdf" | "draft"): result is { done: T } {
    if ("conflict" in result) setConflict({ ...result.conflict, then });
    if ("error" in result) setMessage({ tone: "error", text: result.error });
    return "done" in result;
  }

  async function saveDraft(id: number, base?: number | null): Promise<boolean> {
    setBusy("draft");
    const result = await lists.saveDraft(id, base);
    setBusy(null);
    if (!settled(result, "draft")) return false;
    setMessage({ tone: "ok", text: result.done ? "Taslak kaydedildi." : "Liste boş: kayıtlı taslak kaldırıldı." });
    return true;
  }

  async function saveAll(): Promise<boolean> {
    for (const id of lists.unsaved) {
      const wrong = supplyProblem(lists.peek(id).content, codeOf);
      if (wrong || !(await saveDraft(id))) {
        setChannelId(id);
        return false;
      }
    }
    return true;
  }

  function startPdf(order: SupplyOrder, saved: string) {
    setMessage(null);
    setPdf({ doc: orderDoc(order), orderId: order.id, saved });
  }

  async function makePdf(id: number, base?: number | null) {
    setBusy("pdf");
    const result = await lists.finalize(id, base);
    setBusy(null);
    if (!settled(result, "pdf")) return;
    const { order, created } = result.done;
    startPdf(order, created ? `${order.doc_no} olarak kaydedildi, PDF indirildi.` : `${order.doc_no} yeniden indirildi: liste değişmediği için yeni numara açılmadı.`);
  }

  async function pdfAgain(orderId: number) {
    try {
      const order = await adminSupplyOrder(orderId);
      startPdf(order, `${order.doc_no} PDF'i yeniden indirildi.`);
    } catch (err) {
      setMessage({ tone: "error", text: getApiErrorMessage(err, "Liste açılamadı.") });
    }
  }

  async function copyText() {
    if (!channel) return;
    const text = whatsAppText(contentDoc(channel.name, content, own, brandName, Date.now()));
    try {
      await navigator.clipboard.writeText(text);
      setMessage({ tone: "ok", text: "WhatsApp metni kopyalandı." });
    } catch {
      setManualCopy(text);                          // the browser refused: shown for copying by hand
    }
  }

  useImperativeHandle(ref, () => ({ saveAll, discardAll: lists.discardAll }));

  if (!channels) {
    return lists.error ? (
      <div className="space-y-3">
        <Alert variant="error">{lists.error}</Alert>
        <button type="button" onClick={lists.reload} className={action}>Tekrar dene</button>
      </div>
    ) : <p className="py-16 text-center text-sm text-slate-500 dark:text-zinc-400">Tedarik listesi yükleniyor…</p>;
  }

  const noteMoney = moneyWord(content.note);
  return (
    <div data-testid="supply-panel">
      {note}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div role="tablist" aria-label="Tedarik kanalı" className="flex max-w-full gap-2 overflow-x-auto [scrollbar-width:none]">
          {channels.map((c) => {
            const boxes = sumBoxes(Object.values(lists.editors[c.id].content.rows)).total;
            const on = c.id === channel?.id;
            return (
              <button key={c.id} type="button" role="tab" aria-selected={on} onClick={() => goTo(c.id)}
                className={`flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border px-4 text-sm font-bold transition-colors ${
                  on ? "border-red-600 bg-red-600 text-white" : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-white/5"}`}>
                {c.name}
                {boxes > 0 && <span className={`rounded-full px-1.5 text-xs tabular-nums ${on ? "bg-black/20" : "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200"}`}>{boxes} koli</span>}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setDialog("channels")} className={action}><Settings2 className="h-4 w-4" aria-hidden /> Kanalları Yönet</button>
          <button type="button" onClick={() => setDialog("history")} className={action}>
            <History className="h-4 w-4" aria-hidden /> Geçmiş Listeler <span className="tabular-nums opacity-85">{lists.orderCount}</span>
          </button>
        </div>
      </div>

      {!channel || !own.length ? (
        <p className={`${panelClass} px-4 py-12 text-center text-sm text-slate-500 dark:text-zinc-400`}>
          {channel ? `“${channel.name}” kanalına henüz marka atanmamış.` : "Henüz tedarik kanalı yok."} “Kanalları Yönet” ile ekleyebilirsiniz.
        </p>
      ) : (
        <>
          <div className="mb-3 flex flex-wrap gap-2">
            <label className={`flex h-10 min-w-full flex-1 items-center rounded-lg border bg-white pl-3 text-sm focus-within:ring-2 focus-within:ring-slate-900 lg:min-w-0 dark:bg-zinc-900 dark:focus-within:ring-white ${
              noteMoney ? "border-red-500" : "border-slate-200 dark:border-white/10"}`}>
              <span className="shrink-0 text-xs font-semibold text-slate-600 dark:text-zinc-400">Genel Teslimat Notu</span>
              <input value={content.note} maxLength={NOTE_MAX} aria-invalid={!!noteMoney || undefined} placeholder="isteğe bağlı, PDF'in üstünde çıkar"
                onChange={(e) => {
                  const text = e.target.value;
                  change(channel.id, (now) => ({ ...now, note: text }));
                }}
                className="h-full w-full min-w-0 bg-transparent px-3 outline-none" />
            </label>
            <button type="button" disabled={!channel.last_order} title={channel.last_order ? channel.last_order.doc_no : "Bu kanalda kayıtlı liste yok"}
              onClick={() => channel.last_order && void copyFrom(channel.last_order.id)} className={action}>
              <Copy className="hidden h-4 w-4 sm:block" aria-hidden /> Son Siparişi Kopyala
            </button>
            <button type="button" disabled={!list.length} title="Listelenen aromalarda, şubelerin en az birinde Yok görünen her gramaja bir koli ekler" onClick={addMissing} className={action}>
              <PackagePlus className="hidden h-4 w-4 sm:block" aria-hidden /> Eksiklere +1 Koli
            </button>
            <button type="button" disabled={!content.note && !Object.keys(rows).length} onClick={() => quick(channel.id, EMPTY_CONTENT, "Liste temizlendi.")} className={action}>
              <Eraser className="hidden h-4 w-4 sm:block" aria-hidden /> Temizle
            </button>
          </div>

          <div className="mb-3 flex flex-wrap items-center gap-2">
            <div role="tablist" aria-label="Liste filtresi" className="contents sm:flex sm:flex-wrap sm:gap-2">
              {filters.map(([k, label, count]) => (
                <button key={k} type="button" role="tab" aria-selected={filter === k} onClick={() => show(k)} className={pill(filter === k)}>
                  {label} <span className="ml-1 tabular-nums opacity-85">{count}</span>
                </button>
              ))}
              <button type="button" role="tab" aria-selected={filter === "picked"} onClick={() => show("picked")} className={pill(filter === "picked")}>
                Sadece Seçilenler <span className="tabular-nums opacity-85">({pickedRows.length} aroma)</span>
              </button>
            </div>
            {ownTotals.size > 1 && (
              <button type="button" onClick={accordion.toggleAll} disabled={!groups.length} className={`${action} ml-auto`}>{accordion.allOpen ? "Tümünü Kapat" : "Tümünü Aç"}</button>
            )}
          </div>

          <SupplyTable groups={groups} totals={ownTotals} brands={brandById} logos={logos} branches={catalog.branches} rows={rows} query={q} onQuery={setQ}
            isOpen={accordion.isOpen} onToggle={accordion.toggle} onBoxes={onBoxes} onNote={onNote} />
          {/* Room for the bar below, its message included. */}
          <div aria-hidden className="h-52 xl:h-32" />
          <SupplyBar channel={channel.name} aromas={pickedRows.length} totals={totals} state={state} problem={problem} message={message}
            busy={pdf ? "pdf" : busy} canExport={pickedRows.length > 0 && !problem} canSave={changed && !problem}
            onUndo={message?.undo ? () => {
              const { channelId: at, before, after } = message.undo!;
              change(at, (now) => undo(now, before, after));
              setMessage(null);
            } : null}
            onDismiss={() => setMessage(null)} onPdf={() => void makePdf(channel.id)} onCopy={() => void copyText()} onSave={() => void saveDraft(channel.id)} />
        </>
      )}

      <SupplyChannelsDialog open={dialog === "channels"} onClose={() => setDialog(null)} channels={channels} brands={catalog.brands}
        onSaved={(next) => {
          lists.replaceChannels(next);
          setDialog(null);
          setMessage({ tone: "ok", text: "Kanallar kaydedildi." });
        }} />
      <SupplyHistoryDialog open={dialog === "history"} onClose={() => setDialog(null)} channelIds={new Set(channels.map((c) => c.id))}
        busyId={pdf?.orderId ?? null} onPdf={(id) => void pdfAgain(id)} onCopy={(id) => void copyFrom(id)} />

      <Dialog open={conflict !== null} onClose={() => setConflict(null)} title="Taslak başka bir yerden değişti">
        {conflict && (
          <div className="text-sm text-slate-600 dark:text-zinc-400">
            <p>
              {conflict.draft
                ? <>Siz düzenlerken bu kanala başka bir taslak kaydedildi: <b className="text-slate-900 dark:text-white">{supplyDateTime(conflict.draft.updated_at * 1000)} · {conflict.draft.items.length} aroma · {sumBoxes(orderDoc(conflict.draft).rows).total} koli</b>.</>
                : "Siz düzenlerken bu kanalın kayıtlı taslağı silindi ya da numaralı bir listeye dönüştü."}
            </p>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              {conflict.draft && (
                <button type="button" className={action} onClick={() => {
                  const target = channels.find((c) => c.id === conflict.channelId);
                  if (target && conflict.draft) lists.openDraft(target, conflict.draft);
                  setConflict(null);
                  setMessage({ tone: "ok", text: "Kayıtlı taslak açıldı." });
                }}>Kayıtlı taslağı aç</button>
              )}
              <button type="button" className="h-10 rounded-lg bg-emerald-700 px-4 text-sm font-bold text-white hover:bg-emerald-800" onClick={() => {
                const { channelId: id, draft, then } = conflict;
                setConflict(null);
                const base = draft?.updated_at ?? null;
                void (then === "pdf" ? makePdf(id, base) : saveDraft(id, base));
              }}>Ekrandaki listeyle devam et</button>
            </div>
          </div>
        )}
      </Dialog>
      <Dialog open={manualCopy !== null} onClose={() => setManualCopy(null)} title="WhatsApp Metni">
        <p className="mb-2 text-sm text-slate-600 dark:text-zinc-400">Tarayıcı kopyalamaya izin vermedi. Metni seçip kopyalayın:</p>
        <textarea readOnly value={manualCopy ?? ""} rows={12} onFocus={(e) => e.currentTarget.select()} aria-label="WhatsApp metni"
          className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm dark:border-white/15 dark:bg-zinc-900" />
      </Dialog>

      {pdf && (
        <SupplyPdf key={pdf.orderId} doc={pdf.doc} onDone={(ok) => {
          setPdf(null);
          setMessage(ok ? { tone: "ok", text: pdf.saved } : { tone: "error", text: `${pdf.doc.docNo} kayıtlı ama PDF oluşturulamadı. Yeniden deneyin: numara değişmez.` });
        }} />
      )}
    </div>
  );
}
