import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import sultanLogo from "@/components/admin/aromaSupply/sultan-logo-dark.png";
import { docGroups, paginateSupply, sumBoxes, SUPPLY_SIZES, type SupplyDoc, type SupplyDocRow, supplyDateTime, supplyFileTitle, type SupplyPageBlock, type BoxTotals } from "@/lib/aromaSupply";
import { downloadLookbookPdf, pdfFileName } from "@/lib/lookbookPdf";

const CARMINE = "#991b1b";
/** The page the PDF engine photographs (186 × 272 mm on A4), in CSS pixels, less a little: the snapshot can set a line slightly wider. */
const PAGE_HEIGHT = (272 / 25.4) * 96 - 12;

// Type is larger than the price catalogue's: this one is read on a phone, straight from WhatsApp.
const columns = (notes: boolean) => ({ gridTemplateColumns: notes ? "102px minmax(0,1fr) 72px 72px 72px 158px" : "108px minmax(0,1fr) 92px 92px 92px" });
const ROW = "grid items-center gap-x-2 px-2";

function Header({ doc, first }: { doc: SupplyDoc; first: boolean }) {
  if (!first) {
    return (
      <div className="flex items-baseline justify-between gap-6 border-b border-zinc-300 pb-2 text-[15px]">
        <p className="min-w-0 font-semibold text-zinc-950">Tedarik Listesi · <span style={{ color: CARMINE }}>{doc.channel}</span></p>
        <p className="shrink-0 whitespace-nowrap pe-[2.5mm] font-mono font-bold text-zinc-950">{doc.docNo}</p>
      </div>
    );
  }
  return (
    <div className="border-b border-zinc-300 pb-3">
      <div className="flex items-end justify-between gap-6">
        <div className="flex min-w-0 items-center gap-5">
          {/* mt: level with the title and the channel, not with the red bar above them (14px). */}
          {/* eslint-disable-next-line @next/next/no-img-element -- the PDF engine photographs the original file, not a resized copy */}
          <img src={sultanLogo.src} alt="Sultan Nargile" width={sultanLogo.width} height={sultanLogo.height} className="mt-3.5 h-auto w-[208px] shrink-0" />
          <div className="min-w-0">
            <span className="mb-2.5 block h-[4px] w-9" style={{ background: CARMINE }} />
            <p className="whitespace-nowrap text-[34px] font-bold leading-none tracking-[-0.025em] text-zinc-950">Tedarik Listesi</p>
            <p className="mt-2 text-[24px] font-semibold leading-tight [overflow-wrap:anywhere]" style={{ color: CARMINE }}>{doc.channel}</p>
          </div>
        </div>
        <div className="shrink-0 whitespace-nowrap pe-[2.5mm] text-end">
          <p className="text-[13px] font-medium text-zinc-600">Belge No</p>
          <p className="font-mono text-[19px] font-bold leading-tight text-zinc-950">{doc.docNo}</p>
          <p className="mt-1.5 text-[13px] font-medium text-zinc-600">Tarih / Saat</p>
          <p className="text-[17px] font-semibold leading-tight tabular-nums text-zinc-950">{supplyDateTime(doc.at)} (TSİ)</p>
        </div>
      </div>
      {doc.note && (
        <p className="mt-3 rounded-lg border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-[18px] leading-snug text-zinc-950 [overflow-wrap:anywhere]">
          <b>Not:</b> {doc.note}
        </p>
      )}
    </div>
  );
}

const Footer = ({ doc, page, pages }: { doc: SupplyDoc; page: number; pages: number }) => (
  <div className="flex shrink-0 justify-between pt-2 text-[13px] font-medium text-zinc-600">
    <span>{doc.docNo} · {doc.channel}</span>
    <span className="pe-[2.5mm] tabular-nums">Sayfa {page} / {pages}</span>
  </div>
);

/** The brand's name and the column heads. */
const Head = ({ brand, continued, notes }: { brand: string; continued: boolean; notes: boolean }) => (
  <div className="pt-4">
    <p className="pb-1.5 text-[22px] font-extrabold leading-tight" style={{ color: CARMINE }}>
      {brand}{continued && <span className="ml-2 text-[14px] font-semibold text-zinc-500">(devam)</span>}
    </p>
    <div className={`${ROW} border-y-2 border-zinc-800 bg-zinc-100 py-1.5 text-[14px] font-bold leading-tight text-zinc-900`} style={columns(notes)}>
      <span>Kod</span><span>Aroma</span>
      {SUPPLY_SIZES.map((g) => <span key={g} className="text-center">{g} GR<br />(Koli)</span>)}
      {notes && <span>Not</span>}
    </div>
  </div>
);

const Boxes = ({ boxes }: { boxes: Record<25 | 50 | 250, number> }) => SUPPLY_SIZES.map((g) => (
  <span key={g} data-pdf-boxes className={`text-center tabular-nums ${boxes[g] ? "text-[23px] font-bold text-zinc-950" : "text-[19px] text-zinc-400"}`}>
    {boxes[g] ? boxes[g].toLocaleString("tr-TR") : "—"}
  </span>
));

const Line = ({ row, notes }: { row: SupplyDocRow; notes: boolean }) => (
  <div className={`${ROW} min-h-[44px] border-b border-zinc-200 py-1 leading-tight`} style={columns(notes)}>
    <span className="whitespace-nowrap font-mono text-[14px] font-bold text-zinc-800">{row.code}</span>
    <span className="text-[19px] font-semibold text-zinc-950 [overflow-wrap:anywhere]">{row.name}</span>
    <Boxes boxes={row.boxes} />
    {notes && <span className="text-[15px] font-medium text-zinc-800 [overflow-wrap:anywhere]">{row.note}</span>}
  </div>
);

const BrandTotal = ({ totals, notes }: { totals: BoxTotals; notes: boolean }) => (
  <div className={`${ROW} min-h-[44px] border-b-2 border-zinc-800 bg-zinc-100 py-1 leading-tight`} style={columns(notes)}>
    <span className="col-span-2 text-[18px] font-bold text-zinc-950">Marka Toplam Koli: {totals.total.toLocaleString("tr-TR")}</span>
    <Boxes boxes={totals} />
  </div>
);

const GrandTotal = ({ totals }: { totals: BoxTotals }) => (
  <div className="pt-5">
    <div className="flex items-center justify-between gap-6 rounded-lg bg-zinc-900 px-5 py-3.5 text-white">
      <p className="whitespace-nowrap text-[23px] font-bold">Genel Toplam Koli: {totals.total.toLocaleString("tr-TR")}</p>
      <p className="whitespace-nowrap text-[18px] font-semibold tabular-nums">{SUPPLY_SIZES.map((g) => `${g}GR: ${totals[g].toLocaleString("tr-TR")}`).join(" · ")}</p>
    </div>
  </div>
);

/**
 * The supplier's PDF. The document is drawn off screen as A4 pages and saved by the price
 * catalogue's own engine (`downloadLookbookPdf`), then taken away again. It is first set in one
 * column to measure it: a long name or note wraps, and the page breaks follow the real heights,
 * so nothing is cut off. `doc` has no price to draw.
 */
export function SupplyPdf({ doc, onDone }: { doc: SupplyDoc; onDone: (ok: boolean) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const groups = useMemo(() => docGroups(doc), [doc]);
  const totals = useMemo(() => sumBoxes(doc.rows), [doc]);
  const notes = doc.rows.some((r) => r.note);
  const [pages, setPages] = useState<SupplyPageBlock[][] | null>(null);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  useEffect(() => {
    let cancelled = false;
    void document.fonts.ready.then(() => {
      if (cancelled || !root.current) return;
      const heights = (name: string, within: ParentNode = root.current!) =>
        [...within.querySelectorAll(`[data-h="${name}"]`)].map((el) => el.getBoundingClientRect().height);
      const [first, next, foot] = heights("frame");
      setPages(paginateSupply(
        [...root.current.querySelectorAll('[data-h="group"]')].map((g) => heights("row", g)),
        {
          firstPage: PAGE_HEIGHT - first - foot, page: PAGE_HEIGHT - next - foot,
          head: Math.max(...heights("head")), total: Math.max(...heights("total")), grand: heights("grand")[0],
        },
      ));
    });
    return () => {
      cancelled = true;
    };
  }, [groups]);

  useEffect(() => {
    if (!pages) return;
    let cancelled = false;
    // As the storefront's catalogue: two frames and half a second, for a slower phone to lay the pages out.
    const drawn = new Promise<void>((ready) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ready, 500))));
    drawn
      .then(() => (cancelled || !root.current ? undefined : downloadLookbookPdf(root.current, pdfFileName(supplyFileTitle(doc)))))
      .then(() => !cancelled && done.current(true), () => !cancelled && done.current(false));
    return () => {
      cancelled = true;
    };
  }, [pages, doc]);

  return createPortal(
    // Off screen, not hidden: a hidden page has no layout to measure or photograph.
    <div ref={root} aria-hidden data-supply-pdf className="pointer-events-none fixed top-0 bg-white font-sans text-zinc-950 [color-scheme:light]" style={{ left: "-10000px", width: "186mm" }}>
      {pages ? pages.map((blocks, n) => (
        <div key={n} className="catalog-page flex flex-col overflow-hidden bg-white" style={{ width: "186mm", height: "272mm" }}>
          <div className="shrink-0"><Header doc={doc} first={n === 0} /></div>
          <div className="min-h-0 flex-1">
            {blocks.map((b) => (
              <div key={b.group}>
                <Head brand={groups[b.group].brand} continued={b.from > 0} notes={notes} />
                {groups[b.group].rows.slice(b.from, b.to).map((row, i) => <Line key={i} row={row} notes={notes} />)}
                {b.total && <BrandTotal totals={groups[b.group].totals} notes={notes} />}
              </div>
            ))}
            {n === pages.length - 1 && <GrandTotal totals={totals} />}
          </div>
          <Footer doc={doc} page={n + 1} pages={pages.length} />
        </div>
      )) : (
        <>
          <div data-h="frame"><Header doc={doc} first /></div>
          <div data-h="frame"><Header doc={doc} first={false} /></div>
          <div data-h="frame"><Footer doc={doc} page={1} pages={1} /></div>
          {groups.map((g) => (
            <div key={g.brand} data-h="group">
              <div data-h="head"><Head brand={g.brand} continued notes={notes} /></div>
              {g.rows.map((row, i) => <div key={i} data-h="row"><Line row={row} notes={notes} /></div>)}
              <div data-h="total"><BrandTotal totals={g.totals} notes={notes} /></div>
            </div>
          ))}
          <div data-h="grand"><GrandTotal totals={totals} /></div>
        </>
      )}
    </div>,
    document.body,
  );
}
