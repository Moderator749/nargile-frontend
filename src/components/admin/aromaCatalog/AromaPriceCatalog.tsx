"use client";

/*
 * Aroma Fiyat Kataloğu (yalnızca admin) — kiosk /yonetim › Katalog ve nargilemalzemesi.com/admin › Aroma Kiosk ›
 * İçerik Listesi'nde birebir aynı dosya. B2B "Fiyat Kataloğu"nun dili: beyaz kâğıt, ince zinc çizgiler, tek
 * kırmızı (carmine #991b1b) vurgu, A4 sayfalar (186 × 272 mm), "PDF İndir" ile tarayıcıda gerçek .pdf
 * (yazdırma penceresi yok). Marka kartları, şube, müşteri grubu (Perakende / Kafe / Toptan — Tütün Fiyat
 * Cetveli) ve stok anahtarı. Fiyat hücreleri seçili şubedeki stoğu renkle söyler: yeşil = stokta, kırmızı = yok.
 */

import { useMemo, useRef, useState, type ReactNode } from "react";

import {
  buildCatalog, CAT_TIERS, CATALOG_TITLE, catalogBrands, catalogFileTitle, catalogTitle, catPrice, type CatBranch,
  type CatBrand, type CatFlavor, type CatTier, paginate, tierName,
} from "./aromaCatalog";

const CARMINE = "#991b1b";
/** İçerik ve gövde metni: tok, okunur koyu ton. */
const INK = "#27272A";
/** Stok rozetleri: yeşil = stokta, kırmızı = stokta yok (PDF'te de aynı). */
const IN_STOCK = "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-300";
const OUT_OF_STOCK = "bg-red-50 text-red-700 ring-1 ring-inset ring-red-300";

type DownloadPdf = (root: HTMLElement, fileName: string, onProgress?: (done: number, total: number) => void) => Promise<void>;

const Check = () => (
  <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={3.2} aria-hidden>
    <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const FileDown = ({ spin }: { spin?: boolean }) =>
  spin ? (
    <svg viewBox="0 0 24 24" className="h-4 w-4 animate-spin" fill="none" stroke="currentColor" strokeWidth={2.4} aria-hidden>
      <path d="M21 12a9 9 0 1 1-6.2-8.6" strokeLinecap="round" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z M14 3v5h5 M12 12v6 M9 15l3 3 3-3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );

export function AromaPriceCatalog({ brands, flavors, branches, sizes, downloadPdf, note, title = CATALOG_TITLE }: {
  brands: CatBrand[];
  flavors: CatFlavor[];
  branches: CatBranch[];
  sizes: number[];
  downloadPdf: DownloadPdf;
  /** Ör. "kaydedilmemiş değişiklik var" uyarısı. */
  note?: ReactNode;
  /** Sayfa başlığında ve dosya adında. */
  title?: string;
}) {
  const choices = useMemo(() => catalogBrands(brands), [brands]);
  const [picked, setPicked] = useState<ReadonlySet<number>>(() => new Set(choices.map((b) => b.id)));
  const [branch, setBranch] = useState(branches[0]?.slug ?? "");
  const [hideOut, setHideOut] = useState(true);
  const [tier, setTier] = useState<CatTier>("RETAIL");
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const sheet = useRef<HTMLDivElement>(null);

  const br = branches.find((b) => b.slug === branch);
  const counts = useMemo(() => {
    const m = new Map<number, number>();
    for (const f of flavors) if (f.visible !== false) m.set(f.brand_id, (m.get(f.brand_id) ?? 0) + 1);
    return m;
  }, [flavors]);
  const sections = useMemo(
    () => buildCatalog(brands, flavors, { brandIds: picked, branch, sizes, hideOutOfStock: hideOut, tier }),
    [brands, flavors, picked, branch, sizes, hideOut, tier],
  );
  const pages = useMemo(() => paginate(sections), [sections]);
  const rowCount = sections.reduce((n, s) => n + s.rows.length, 0);
  const unpriced = sections.reduce((n, s) => n + s.rows.filter((r) => r.prices.every((p) => p === null)).length, 0);
  const date = useMemo(() => new Date().toLocaleDateString("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric" }), []);
  const collection = catalogTitle(br, brands, picked, tier);

  function toggle(id: number) {
    setPicked((now) => {
      const next = new Set(now);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  async function download() {
    if (!sheet.current || !pages.length) return;
    setError(null);
    setProgress({ done: 0, total: pages.length });
    try {
      await document.fonts?.ready;
      await downloadPdf(sheet.current, `${catalogFileTitle(br, collection, date, title)}.pdf`, (done, total) => setProgress({ done, total }));
    } catch {
      setError("PDF hazırlanamadı. Tekrar deneyin.");
    } finally {
      setProgress(null);
    }
  }

  const chip = (on: boolean) =>
    `flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-red-600 ${
      on ? "border-red-500 bg-red-50/70 text-zinc-900" : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
    }`;
  const box = (on: boolean) =>
    `flex h-4 w-4 shrink-0 items-center justify-center rounded border ${on ? "border-red-600 bg-red-600 text-white" : "border-zinc-400 bg-white"}`;

  return (
    <div className="space-y-5 [color-scheme:light]" data-testid="aroma-catalog">
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 text-zinc-900 shadow-sm sm:p-5">
        <fieldset>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <legend className="text-sm font-semibold">Tütün Markaları</legend>
            <div className="flex gap-2">
              <button type="button" onClick={() => setPicked(new Set(choices.map((b) => b.id)))}
                className="inline-flex h-8 items-center rounded-full px-3 text-xs font-semibold ring-1 ring-inset ring-zinc-300 hover:bg-zinc-50">
                Tümünü Seç
              </button>
              <button type="button" onClick={() => setPicked(new Set())}
                className="inline-flex h-8 items-center rounded-full px-3 text-xs font-semibold ring-1 ring-inset ring-zinc-300 hover:bg-zinc-50">
                Temizle
              </button>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {choices.map((b) => {
              const on = picked.has(b.id);
              return (
                <label key={b.id} className={chip(on)}>
                  <input type="checkbox" checked={on} onChange={() => toggle(b.id)} className="sr-only" aria-label={b.name} />
                  <span aria-hidden className={box(on)}>{on && <Check />}</span>
                  {b.logoUrl ? (
                    <img src={b.logoUrl} alt="" className="h-6 w-10 shrink-0 object-contain mix-blend-multiply" />
                  ) : null}
                  <span className="min-w-0 flex-1 truncate">{b.name}</span>
                  <span className="text-xs tabular-nums text-zinc-500">{counts.get(b.id) ?? 0}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-3">
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Şube</legend>
            <div className="flex flex-wrap gap-2">
              {branches.map((b) => {
                const on = b.slug === branch;
                return (
                  <label key={b.slug} className={chip(on)}>
                    <input type="radio" name="aroma-catalog-branch" checked={on} onChange={() => setBranch(b.slug)} className="sr-only"
                      aria-label={`${b.name} (${b.code})`} />
                    <span aria-hidden className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${on ? "border-red-600" : "border-zinc-400"}`}>
                      {on && <span className="h-2 w-2 rounded-full bg-red-600" />}
                    </span>
                    {b.name} ({b.code})
                  </label>
                );
              })}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Müşteri Grubu</legend>
            <div className="flex flex-wrap gap-2">
              {CAT_TIERS.map((t) => {
                const on = t.key === tier;
                return (
                  <label key={t.key} className={chip(on)}>
                    <input type="radio" name="aroma-catalog-tier" checked={on} onChange={() => setTier(t.key)} className="sr-only" aria-label={t.name} />
                    <span aria-hidden className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${on ? "border-red-600" : "border-zinc-400"}`}>
                      {on && <span className="h-2 w-2 rounded-full bg-red-600" />}
                    </span>
                    {t.name}
                    {t.key === "RETAIL" && <span className="text-xs text-zinc-500">(şube fiyatı)</span>}
                  </label>
                );
              })}
            </div>
          </fieldset>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
            <button type="button" role="switch" aria-checked={hideOut} aria-label="Stokta olmayanları gizle" onClick={() => setHideOut(!hideOut)}
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${hideOut ? "bg-red-600" : "bg-zinc-300"}`}>
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-[left] ${hideOut ? "left-[22px]" : "left-0.5"}`} />
            </button>
            Stokta olmayanları gizle
          </label>
        </div>
      </div>

      <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white/95 px-1 py-2 backdrop-blur">
        <p className="text-sm text-zinc-600" aria-live="polite">
          <b className="tabular-nums text-zinc-900">{rowCount}</b> aroma · <b className="tabular-nums text-zinc-900">{sections.length}</b> marka ·{" "}
          <b className="tabular-nums text-zinc-900">{pages.length}</b> sayfa
          {unpriced > 0 && <span className="text-amber-700"> · {unpriced} aromanın hiç fiyatı yok (—)</span>}
        </p>
        <button type="button" onClick={download} disabled={!pages.length || progress !== null} aria-busy={progress !== null}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-red-600 px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60">
          <FileDown spin={progress !== null} />
          {progress ? `Hazırlanıyor… ${progress.done}/${progress.total}` : "PDF İndir"}
        </button>
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {note}

      {pages.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-zinc-300 bg-white px-4 py-14 text-center text-sm text-zinc-500">
          {picked.size === 0 ? "Listeye eklemek için en az bir marka seçin." : "Bu seçimle listelenecek aroma yok."}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-zinc-100 p-3 sm:p-6">
          <div ref={sheet} className="catalog-sheet mx-auto space-y-6 text-zinc-900" style={{ width: "186mm" }}>
            {pages.map((page, n) => (
              <section key={n} className="catalog-page flex flex-col overflow-hidden bg-white shadow-sm" style={{ width: "186mm", height: "272mm" }}
                aria-label={`Sayfa ${n + 1}`}>
                <header className="relative flex shrink-0 items-end justify-between gap-4 border-b border-zinc-200 pb-3">
                  <div className="shrink-0">
                    <span aria-hidden className="mb-2 block h-[3px] w-7" style={{ background: CARMINE }} />
                    <h1 className="text-[31px] font-bold leading-none tracking-[-0.025em] text-zinc-950">{title}</h1>
                    <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: CARMINE }}>
                      {tierName(tier)} Fiyatları · KDV Dahil
                    </p>
                  </div>
                  {/* PDF'e çevirici yazıyı birkaç piksel geniş çizer: sağ kenara yaslı metne güvenlik payı. */}
                  <p className="min-w-0 flex-1 pe-[2.5mm] text-end">
                    <span className="block text-[10px] font-bold uppercase leading-snug tracking-[0.08em] text-zinc-900">{collection}</span>
                    <span className="mt-1.5 flex flex-wrap items-center justify-end gap-x-1.5 gap-y-1 text-[9px] font-semibold text-zinc-700">
                      <span className="inline-flex items-center gap-1 whitespace-nowrap"><span className={`inline-block h-2.5 w-4 rounded-sm ${IN_STOCK}`} /> Stokta</span>
                      <span className="inline-flex items-center gap-1 whitespace-nowrap"><span className={`inline-block h-2.5 w-4 rounded-sm ${OUT_OF_STOCK}`} /> Stokta yok ({br?.code})</span>
                    </span>
                    <span className="mt-1 block font-mono text-[9px] tracking-wider text-zinc-600 tabular-nums">
                      {date}
                      {pages.length > 1 && <> · {String(n + 1).padStart(2, "0")} / {String(pages.length).padStart(2, "0")}</>}
                    </span>
                  </p>
                  <span aria-hidden className="absolute -bottom-px start-0 h-[2px] w-[34mm]" style={{ background: CARMINE }} />
                </header>

                <div className="mt-[4mm] min-h-0 flex-1">
                  {page.blocks.map((block, i) => (
                    <div key={`${block.brand.id}:${i}`} data-testid="catalog-block">
                      <div className="flex h-[10mm] items-end gap-2.5 pb-1">
                        {block.brand.logoUrl && (
                          <img src={block.brand.logoUrl} alt="" className="h-[7mm] w-[14mm] object-contain object-left mix-blend-multiply" />
                        )}
                        <h2 className="text-[15px] font-extrabold uppercase leading-none tracking-[0.14em]" style={{ color: CARMINE }}>
                          {block.brand.name}
                        </h2>
                        {block.continued && <span className="text-[9px] font-semibold text-zinc-500">(devam)</span>}
                      </div>
                      <div className="grid h-[7mm] grid-cols-[18mm_38mm_minmax(0,1fr)_19mm_19mm_19mm] items-center gap-x-2 border-y-2 border-zinc-800 bg-zinc-100 px-1.5 text-[8.5px] font-bold uppercase tracking-[0.12em] text-zinc-800">
                        <span>Kod</span><span>Aroma</span><span>İçerik</span>
                        {sizes.map((g) => <span key={g} className="text-end">{g} GR</span>)}
                      </div>
                      {block.rows.map((r) => (
                        <div key={r.id} data-testid="catalog-row"
                          className="grid h-[10mm] grid-cols-[18mm_38mm_minmax(0,1fr)_19mm_19mm_19mm] items-center gap-x-2 border-b border-zinc-100 px-1.5">
                          <span className="font-mono text-[9.5px] font-bold tabular-nums text-zinc-950">{r.code}</span>
                          <span className="line-clamp-2 text-[10.5px] font-semibold leading-tight text-zinc-950">{r.name}</span>
                          <span data-testid="catalog-notes" className="line-clamp-2 text-[9px] font-normal leading-snug" style={{ color: INK }}>{r.notes}</span>
                          {r.prices.map((p, k) => (
                            <span key={sizes[k]} data-testid="catalog-price" data-stock={r.stock[k] ? "in" : "out"}
                              title={r.stock[k] ? "Stokta" : "Stokta yok"}
                              className={`flex h-[6mm] items-center justify-end rounded-[1.5mm] px-1.5 font-mono text-[10.5px] tabular-nums ${
                                r.stock[k] ? IN_STOCK : OUT_OF_STOCK} ${p ? "font-bold" : "font-medium"}`}>
                              {catPrice(p)}
                            </span>
                          ))}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
