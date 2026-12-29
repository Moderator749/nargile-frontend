"use client";

import { type ReactNode, type Ref, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { ChevronRight, Copy, Eraser, History, PackagePlus } from "lucide-react";

import { panelClass } from "@/components/admin/AdminShell";
import { SupplyBar, type SupplyMessage } from "@/components/admin/aromaSupply/SupplyBar";
import { type SupplyBrand, SupplyBrands } from "@/components/admin/aromaSupply/SupplyBrands";
import { SupplyHistoryDialog } from "@/components/admin/aromaSupply/SupplyHistoryDialog";
import { SupplyPdf } from "@/components/admin/aromaSupply/SupplyPdf";
import { SupplyScope } from "@/components/admin/aromaSupply/SupplyScope";
import { SupplyTable } from "@/components/admin/aromaSupply/SupplyTable";
import { type Outcome, useSupplyList } from "@/components/admin/aromaSupply/useSupplyList";
import { Alert } from "@/components/ui/Alert";
import { Dialog } from "@/components/ui/Dialog";
import { adminSupplyOrder, type KioskCatalog } from "@/lib/adminApi";
import { matchesQuery } from "@/lib/aromaKiosk";
import {
  addToShort, badBoxes, type BoxValue, contentDoc, copyBoxes, EMPTY_CONTENT, isPicked, matchesSupplyFilter, moneyWord, NOTE_MAX, orderDoc, rowsWhere, sentAs,
  sumBoxes, supplyAromas, type SupplyContent, supplyDateTime, type SupplyDoc, type SupplyFilter, type SupplyOrder, supplyProblem, type SupplySize, undo,
  whatsAppText, withBoxes, withNote,
} from "@/lib/aromaSupply";
import { getApiErrorMessage } from "@/lib/errors";

export interface SupplyHandle {
  /** Saves the unsaved list as the draft; false (and says why on the tab) when it could not be. */
  save: () => Promise<boolean>;
  discard: () => void;
}

const action = "inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 text-[13px] font-semibold sm:px-3 sm:text-sm text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-white/5";
const pill = (on: boolean) => `rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
  on ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-white/5 dark:text-zinc-300"}`;

/**
 * "Tedarik Listesi": what to order from the suppliers, in whole boxes and without a price. The
 * kiosk's brands are one list, filled in brand by brand; "PDF İndir" closes the brands ticked for it
 * under one number (TDR-…), and the others stay in the draft. The list, its PDF and its WhatsApp
 * text are all built by `lib/aromaSupply`, which never sees the kiosk's prices.
 */
export function SupplyPanel({ ref, catalog, note, onUnsaved }: {
  ref?: Ref<SupplyHandle>;
  /** As saved: the stock hints show what the tablets show. */
  catalog: KioskCatalog;
  /** E.g. "you have unsaved stock changes". */
  note?: ReactNode;
  onUnsaved: (unsaved: boolean) => void;
}) {
  const aromas = useMemo(() => supplyAromas(catalog.flavors), [catalog.flavors]);
  const [message, setMessage] = useState<SupplyMessage | null>(null);
  const list = useSupplyList(aromas, useCallback(() => setMessage({ tone: "ok", text: "Kaydedilmemiş listeniz geri yüklendi." }), []));
  const { editor, view, brandOf, change } = list;
  const content = editor?.content ?? EMPTY_CONTENT;
  const rows = content.rows;
  const scope = view?.scope ?? [];

  const [brandId, setBrandId] = useState<number | null>(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<SupplyFilter>("all");
  /** What was in the list when "Sadece Seçilenler" was pressed: a row taken back to 0 stays put under the finger. */
  const [pickedThen, setPickedThen] = useState<ReadonlySet<number>>(() => new Set());
  const [historyOpen, setHistoryOpen] = useState(false);
  const [busy, setBusy] = useState<"pdf" | "draft" | null>(null);
  const [pdf, setPdf] = useState<{ doc: SupplyDoc; orderId: number; done: SupplyMessage } | null>(null);
  const [conflict, setConflict] = useState<{ draft: SupplyOrder | null } | null>(null);
  const [manualCopy, setManualCopy] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);

  const unsaved = !!view?.unsaved;
  useEffect(() => onUnsaved(unsaved), [unsaved, onUnsaved]);

  // ── the brands, and the one on screen ──────────────────────────────────────
  const wrong = new Set(badBoxes(rows).map(({ id }) => brandOf.get(id)));
  const brands: SupplyBrand[] = catalog.brands.filter((b) => aromas.some((a) => a.brand_id === b.id)).map(({ id, name, active }) => ({
    id, name, active, wrong: wrong.has(id),
    boxes: sumBoxes(Object.values(rowsWhere(rows, brandOf, (b) => b === id))).total,
    docNo: view?.out.has(id) ? editor!.sent[id].docNo : null,
  }));
  const at = Math.max(0, brands.findIndex((b) => b.id === brandId));
  const brand = brands.at(at);
  const next = brands.at(at + 1);
  const nameOf = (id: number) => catalog.brands.find((b) => b.id === id)?.name ?? "";
  const own = aromas.filter((a) => a.brand_id === brand?.id);
  const shown = own.filter((a) => (filter === "picked" ? pickedThen.has(a.id) || rows[a.id] !== undefined : matchesSupplyFilter(a, filter)) && matchesQuery(a, q, brand?.name ?? ""));
  const filters: [SupplyFilter, string, number][] = [
    ["all", "Tümü", own.length],
    ...([["out-both", "İki şubede YOK"], ["out-bahcelievler", "BHS'de YOK"], ["out-esenyurt", "ESN'de YOK"]] as const)
      .map(([k, label]): [SupplyFilter, string, number] => [k, label, own.filter((a) => matchesSupplyFilter(a, k)).length]),
  ];

  const onBoxes = useCallback((id: number, size: SupplySize, value: BoxValue) =>
    change((now) => ({ ...now, rows: withBoxes(now.rows, id, size, value) })), [change]);
  const onNote = useCallback((id: number, text: string) =>
    change((now) => ({ ...now, rows: withNote(now.rows, id, text) })), [change]);

  function show(k: SupplyFilter) {
    if (k === "picked") setPickedThen(new Set(Object.keys(rows).map(Number)));
    setFilter(k);
  }

  function goTo(id: number) {
    setBrandId(id);
    setQ("");
    if (filter === "picked" && !aromas.some((a) => a.brand_id === id && rows[a.id])) setFilter("all");
    setMessage(null);
  }

  // ── what goes out ──────────────────────────────────────────────────────────
  const inScope = aromas.filter((a) => scope.includes(a.brand_id) && isPicked(rows[a.id]));
  const what = scope.length === 1 ? nameOf(scope[0]) : scope.length ? `${scope.length} marka` : view?.filled.length ? "Marka seçilmedi" : brand?.name ?? "";
  const docNo = editor && sentAs(scope, content, editor.sent, brandOf);
  const problem = supplyProblem(content, (id) => `${nameOf(brandOf.get(id) ?? 0)} · ${aromas.find((a) => a.id === id)?.code}`);
  const state = [
    docNo && `${docNo} kaydedildi`,
    unsaved ? (docNo ? "diğer markalar kaydedilmedi" : "Kaydedilmedi")
      : !docNo && editor?.base != null && `Taslak kayıtlı · ${supplyDateTime(editor.base * 1000)}`,
  ].filter(Boolean).join(" · ");

  /** The next likely choice of brands: what is left after a document, everything again, or only the brand on screen. */
  function shortcut(): { label: string; choose: () => void } | null {
    const left = (view?.filled ?? []).filter((id) => !view?.out.has(id) && !scope.includes(id));
    if (left.length) {
      const sent = scope.length > 0 && scope.every((id) => view?.out.has(id));
      return { label: !sent ? "Tümü" : `Kalan: ${left.length === 1 ? nameOf(left[0]) : `${left.length} marka`}`, choose: () => list.choose(null) };
    }
    return brand && scope.length > 1 && scope.includes(brand.id) ? { label: `Yalnız ${brand.name}`, choose: () => list.choose([brand.id]) } : null;
  }

  // ── quick actions ──────────────────────────────────────────────────────────
  function quick(after: (now: SupplyContent) => SupplyContent, text: string, chosen?: readonly number[] | null) {
    const was = list.peek();
    if (!was) return;
    const before = was.content;
    const then = after(before);
    change(() => then, chosen);
    setMessage({ tone: "ok", text, action: { label: "Geri al", run: () => {
      change((now) => undo(now, before, then), was.chosen);
      setMessage(null);
    } } });
  }

  function addMissing() {
    const { rows: after, added, notSold } = addToShort(rows, shown);
    const skipped = [...notSold.values()].map((sizes) => `${sizes.join("/")}GR`).join(", ");
    const why = skipped && ` Atlandı: ${skipped} (stoğu da fiyatı da hiç girilmemiş).`;
    if (!added) return setMessage({ tone: "ok", text: `Listelenen aromalarda eklenecek “Yok” gramaj yok.${why}` });
    quick((now) => ({ ...now, rows: after }), `“Yok” görünen ${added} gramaja +1 koli eklendi.${why}`);
  }

  function clear({ id, name }: SupplyBrand) {
    const chosen = editor?.chosen?.filter((b) => b !== id);
    quick((now) => ({ ...now, rows: rowsWhere(now.rows, brandOf, (b) => b !== id) }), `${name} temizlendi.`, chosen?.length ? chosen : null);
  }

  /** A past list's boxes into the draft, in place of what those brands have there: one brand's, or all of them. */
  async function copyFrom(orderId: number, only?: SupplyBrand) {
    setHistoryOpen(false);
    try {
      const order = await adminSupplyOrder(orderId);
      const items = only ? order.items.filter((i) => i.brand === only.name || brandOf.get(i.aroma_id ?? 0) === only.id) : order.items;
      const copied = copyBoxes(items, brandOf);
      const ids = Object.keys(copied).map(Number);
      if (!ids.length) return setMessage({ tone: "error", text: `${order.doc_no} listesindeki aromalar artık katalogda yok.` });
      const from = new Set(ids.map((id) => brandOf.get(id)));
      if (!from.has(brand?.id)) setBrandId(brands.find((b) => from.has(b.id))?.id ?? null);
      quick((now) => ({ ...now, rows: { ...rowsWhere(now.rows, brandOf, (b) => !from.has(b)), ...copied } }), [
        `${order.doc_no} listesinden ${only ? `${only.name} ` : ""}kopyalandı: ${ids.length} aroma, ${sumBoxes(Object.values(copied)).total} koli.`,
        items.length > ids.length && `${items.length - ids.length} aroma artık katalogda yok.`,
        (order.note || items.some((i) => i.row_note)) && "Notlar kopyalanmadı.",
      ].filter(Boolean).join(" "));
    } catch (err) {
      setMessage({ tone: "error", text: getApiErrorMessage(err, "Liste kopyalanamadı.") });
    }
  }

  // ── the ways out ───────────────────────────────────────────────────────────
  /** Reports a failed save; true when it went through. */
  function settled<T>(result: Outcome<T>): result is { done: T } {
    if ("conflict" in result) setConflict({ draft: result.conflict });
    if ("error" in result) setMessage({ tone: "error", text: result.error });
    return "done" in result;
  }

  async function saveDraft(): Promise<boolean> {
    setBusy("draft");
    const result = await list.saveDraft();
    setBusy(null);
    if (!settled(result)) return false;
    setMessage({ tone: "ok", text: result.done ? "Taslak kaydedildi." : "Liste boş: kayıtlı taslak kaldırıldı." });
    return true;
  }

  function startPdf(order: SupplyOrder, done: SupplyMessage) {
    setMessage(null);
    setPdf({ doc: orderDoc(order), orderId: order.id, done });
  }

  async function makePdf() {
    setBusy("pdf");
    const result = await list.finalize(scope);
    setBusy(null);
    if (!settled(result)) return;
    const { order, created } = result.done;
    startPdf(order, {
      tone: "ok",
      text: created ? `${order.doc_no} olarak kaydedildi, PDF indirildi.` : `${order.doc_no} yeniden indirildi: liste değişmediği için yeni numara açılmadı.`,
      action: { label: "Yeni liste", run: () => {
        list.clearSent();
        setMessage(null);
      } },
    });
  }

  async function pdfAgain(orderId: number) {
    try {
      const order = await adminSupplyOrder(orderId);
      startPdf(order, { tone: "ok", text: `${order.doc_no} PDF'i yeniden indirildi.` });
    } catch (err) {
      setMessage({ tone: "error", text: getApiErrorMessage(err, "Liste açılamadı.") });
    }
  }

  async function copyText() {
    const text = whatsAppText(contentDoc(content, inScope, nameOf));
    try {
      await navigator.clipboard.writeText(text);
      setMessage({ tone: "ok", text: `WhatsApp metni kopyalandı (${what}).` });
    } catch {
      setManualCopy(text);                          // the browser refused: shown for copying by hand
    }
  }

  useImperativeHandle(ref, () => ({ save: async () => !unsaved || (!problem && saveDraft()), discard: list.discard }));

  if (!editor || !view) {
    return list.error ? (
      <div className="space-y-3">
        <Alert variant="error">{list.error}</Alert>
        <button type="button" onClick={list.reload} className={action}>Tekrar dene</button>
      </div>
    ) : <p className="py-16 text-center text-sm text-slate-500 dark:text-zinc-400">Tedarik listesi yükleniyor…</p>;
  }
  if (!brand) return <p className={`${panelClass} px-4 py-12 text-center text-sm text-slate-500 dark:text-zinc-400`}>Kiosk kataloğunda henüz aroma yok.</p>;

  const noteMoney = moneyWord(content.note);
  const lastOrder = list.orders.last_orders[brand.id];
  return (
    <div data-testid="supply-panel">
      {note}
      <SupplyBrands brands={brands} open={brand.id} onOpen={goTo} />

      <div className="mb-3 flex flex-wrap gap-2">
        <label className={`flex h-10 min-w-full flex-1 items-center rounded-lg border bg-white pl-3 text-sm focus-within:ring-2 focus-within:ring-slate-900 lg:min-w-0 dark:bg-zinc-900 dark:focus-within:ring-white ${
          noteMoney ? "border-red-500" : "border-slate-200 dark:border-white/10"}`}>
          <span className="shrink-0 text-xs font-semibold text-slate-600 dark:text-zinc-400">Genel Teslimat Notu</span>
          <input value={content.note} maxLength={NOTE_MAX} aria-invalid={!!noteMoney || undefined} placeholder="isteğe bağlı, PDF'te çıkar"
            onChange={(e) => {
              const text = e.target.value;
              change((now) => ({ ...now, note: text }));
            }}
            className="h-full w-full min-w-0 bg-transparent px-3 outline-none" />
        </label>
        <button type="button" disabled={!lastOrder} title={lastOrder ? `${lastOrder.doc_no} listesindeki ${brand.name} kolileri` : `${brand.name} için kayıtlı liste yok`}
          onClick={() => void copyFrom(lastOrder.id, brand)} className={action}>
          <Copy className="hidden h-4 w-4 sm:block" aria-hidden /> Son Siparişi Kopyala
        </button>
        <button type="button" disabled={!shown.length} title="Listelenen aromalarda, şubelerin en az birinde Yok görünen her gramaja bir koli ekler" onClick={addMissing} className={action}>
          <PackagePlus className="hidden h-4 w-4 sm:block" aria-hidden /> Eksiklere +1 Koli
        </button>
        <button type="button" disabled={!own.some((a) => rows[a.id])} title={`${brand.name} kolilerini ve satır notlarını siler`} onClick={() => clear(brand)} className={action}>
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
            Sadece Seçilenler <span className="tabular-nums opacity-85">({own.filter((a) => isPicked(rows[a.id])).length} aroma)</span>
          </button>
        </div>
        <button type="button" onClick={() => setHistoryOpen(true)} className={`${action} w-full justify-center sm:ml-auto sm:w-auto`}>
          <History className="h-4 w-4" aria-hidden /> Geçmiş Listeler <span className="tabular-nums opacity-85">{list.orders.order_count}</span>
        </button>
      </div>

      <div ref={top} className="scroll-mt-[var(--header-height)]">
        <SupplyTable brand={brand.name} aromas={shown} branches={catalog.branches} rows={rows} query={q} onQuery={setQ} onBoxes={onBoxes} onNote={onNote}>
          {next && (
            <button type="button" className="flex h-12 w-full items-center justify-center gap-1.5 border-t border-slate-200 bg-slate-50 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-200 dark:hover:bg-white/[0.06]"
              onClick={() => {
                goTo(next.id);
                top.current?.scrollIntoView({ block: "start" });
              }}>
              Sonraki marka: {next.name} <ChevronRight className="h-4 w-4" aria-hidden />
            </button>
          )}
        </SupplyTable>
      </div>
      {/* Room for the bar below, its message included. */}
      <div aria-hidden className="h-72 xl:h-44" />
      <SupplyBar what={what} aromas={inScope.length} totals={sumBoxes(inScope.map((a) => rows[a.id]))} state={state} problem={problem} message={message}
        busy={pdf ? "pdf" : busy} canExport={scope.length > 0 && !problem} canSave={unsaved && !problem}
        scope={(view.filled.length > 1 || scope.length < view.filled.length) && (
          <SupplyScope brands={brands.filter((b) => b.boxes > 0)} scope={scope} shortcut={shortcut()}
            onToggle={(id) => list.choose(scope.includes(id) ? scope.filter((b) => b !== id) : [...scope, id])} />
        )}
        onDismiss={() => setMessage(null)} onPdf={() => void makePdf()} onCopy={() => void copyText()} onSave={() => void saveDraft()} />

      <SupplyHistoryDialog open={historyOpen} onClose={() => setHistoryOpen(false)} busyId={pdf?.orderId ?? null} onPdf={(id) => void pdfAgain(id)} onCopy={(id) => void copyFrom(id)} />

      <Dialog open={conflict !== null} onClose={() => setConflict(null)} title="Taslak başka bir yerden değişti">
        {conflict && (
          <div className="text-sm text-slate-600 dark:text-zinc-400">
            {conflict.draft ? (
              <>
                <p>Siz düzenlerken başka bir taslak kaydedildi: <b className="text-slate-900 dark:text-white">{supplyDateTime(conflict.draft.updated_at * 1000)} · {conflict.draft.items.length} aroma · {sumBoxes(orderDoc(conflict.draft).rows).total} koli</b>.</p>
                <p className="mt-2">Birleştirirseniz sizin değiştirdiğiniz markalar ekrandaki gibi kalır, diğerleri kayıtlı taslaktan gelir.</p>
              </>
            ) : <p>Siz düzenlerken kayıtlı taslak silindi ya da numaralı bir listeye dönüştü. Aynı siparişi ikinci kez vermemek için önce Geçmiş Listeler&apos;e bakın.</p>}
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              {conflict.draft && (
                <button type="button" className={action} onClick={() => {
                  if (conflict.draft) list.openDraft(conflict.draft);
                  setConflict(null);
                  setMessage({ tone: "ok", text: "Kayıtlı taslak açıldı." });
                }}>Kayıtlı taslağı aç</button>
              )}
              <button type="button" className="h-10 rounded-lg bg-emerald-700 px-4 text-sm font-bold text-white hover:bg-emerald-800" onClick={() => {
                list.mergeDraft(conflict.draft);
                setConflict(null);
                setMessage({ tone: "ok", text: conflict.draft ? "Liste birleştirildi. Kontrol edip yeniden deneyin." : "Ekrandaki listeyle devam edebilirsiniz." });
              }}>{conflict.draft ? "İkisini birleştir" : "Ekrandaki listeyle devam et"}</button>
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
          setMessage(ok ? pdf.done : { tone: "error", text: `${pdf.doc.docNo} kayıtlı ama PDF oluşturulamadı. Yeniden deneyin: numara değişmez.` });
        }} />
      )}
    </div>
  );
}
