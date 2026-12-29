import type { CSSProperties } from "react";

import sultanLogo from "@/components/admin/aromaSupply/sultan-logo-dark.png";
import { formatPrice } from "@/lib/aromaKiosk";
import { PRICE_GROUPS, type PriceGroupKey, type PriceList, type PriceListBrand } from "@/lib/aromaPriceList";
import { supplyDate } from "@/lib/aromaSupply";

/** Every size on the page is in millimetres of its own 186 × 272: real ones in the PDF, a share of the width on screen. */
const mm = (n: number) => `calc(var(--mm) * ${n})`;

/** The table's room, and its rows: as tall as fit on the one page, up to `tallest`. The bars are a little taller. */
const TABLE = { height: 234, tallest: 9.6, brandWidth: 76, title: 1.5, bar: 1.2 };

const COLOURS: Record<PriceGroupKey, { ink: string; title: string; bar: string; head: string; brand: string; cell: string; line: string }> = {
  WHOLESALE: { ink: "#2b0509", title: "#9f1239", bar: "#fb7185", head: "#fda4af", brand: "#fecdd3", cell: "#ffe4e6", line: "#be123c" },
  CAFE: { ink: "#291800", title: "#92400e", bar: "#fbbf24", head: "#fcd34d", brand: "#fde68a", cell: "#fef3c7", line: "#b45309" },
  RETAIL: { ink: "#03200f", title: "#166534", bar: "#4ade80", head: "#86efac", brand: "#bbf7d0", cell: "#dcfce7", line: "#15803d" },
};

/** One group's price list on one A4 page: the preview on the tab and, drawn at real size, the PDF. */
export function PriceListPage({ list, at, unit }: { list: PriceList; at: number; unit: string }) {
  const { title, column } = PRICE_GROUPS[list.group];
  const c = COLOURS[list.group];
  const brands = [...list.normal, ...list.dark];
  const rows = brands.reduce((n, brand) => n + brand.rows.length, 0);
  const row = Math.min(TABLE.tallest, TABLE.height / (rows + TABLE.title + TABLE.bar * (list.dark.length ? 2 : 1)));
  // One size for every name, unless a long one needs a smaller; in a single row the Ş and İ must clear both lines.
  const nameSize = row * (brands.some((brand) => brand.rows.length === 1) ? 0.74 : 1.1);
  const line = `max(1px, ${mm(0.3)}) solid ${c.line}`;
  const thick = `max(1px, ${mm(0.7)}) solid ${c.line}`;
  const bar = (height: number, background: string): CSSProperties => ({ height: mm(row * height), background, border: thick, fontSize: mm(row * height * 0.56) });

  const brandRows = (brand: PriceListBrand) => (
    <tbody key={brand.name} style={{ borderBlock: thick }}>
      {brand.rows.map(({ size, price }, i) => (
        // One line height for both columns: on a phone's preview the rounding of small rows would set the prices higher than the sizes.
        <tr key={size} style={{ height: mm(row), lineHeight: mm(row * 0.9) }}>
          {i === 0 && (
            <th scope="rowgroup" rowSpan={brand.rows.length} className="whitespace-nowrap font-extrabold"
              style={{ border: line, background: c.brand, fontSize: mm(Math.min(nameSize, TABLE.brandWidth / (brand.name.length * 0.72))) }}>
              {brand.name}
            </th>
          )}
          <td className="font-semibold" style={{ border: line, background: c.cell, fontSize: mm(row * 0.72) }}>{size} GR</td>
          <td className="font-extrabold" style={{ border: line, background: c.cell, fontSize: mm(row * 0.82) }}>{formatPrice(price)}</td>
        </tr>
      ))}
    </tbody>
  );

  return (
    <section className="catalog-page flex flex-col overflow-hidden bg-white font-sans leading-none tabular-nums"
      style={{ "--mm": unit, width: mm(186), height: mm(272), color: c.ink } as CSSProperties}>
      <header className="flex shrink-0 items-center justify-between" style={{ height: mm(25), paddingBottom: mm(5) }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- the PDF engine photographs the original file, not a resized copy */}
        <img src={sultanLogo.src} alt="Sultan Nargile" width={sultanLogo.width} height={sultanLogo.height} className="h-auto" style={{ width: mm(70) }} />
        {/* As wide as there is room: the snapshot can set a line slightly wider, and a box that fits the text would cut it. */}
        <div className="flex-1 whitespace-nowrap text-end">
          <h2 className="font-extrabold tracking-[-0.02em]" style={{ color: c.title, fontSize: mm(9.4) }}>{title}</h2>
          <p className="font-semibold" style={{ marginTop: mm(2.2), fontSize: mm(5) }}>{supplyDate(at)}</p>
        </div>
      </header>
      <table className="w-full table-fixed border-collapse text-center" style={{ border: thick }}>
        <colgroup><col style={{ width: "44%" }} /><col style={{ width: "24%" }} /><col /></colgroup>
        <thead>
          <tr><th scope="colgroup" colSpan={3} className="ps-[0.3em] font-extrabold tracking-[0.3em]" style={bar(TABLE.title, c.bar)}>TÜTÜN</th></tr>
          <tr>
            {["MARKA", "PK/GR", column].map((head) => (
              <th key={head} scope="col" className="whitespace-nowrap font-bold" style={bar(TABLE.bar, c.head)}>{head}</th>
            ))}
          </tr>
        </thead>
        {list.normal.map(brandRows)}
        {list.dark.length > 0 && (
          <tbody>
            <tr><th scope="colgroup" colSpan={3} className="ps-[0.3em] font-extrabold tracking-[0.3em]" style={bar(TABLE.bar, c.bar)}>DARK</th></tr>
          </tbody>
        )}
        {list.dark.map(brandRows)}
      </table>
      <p className="mt-auto font-medium leading-snug" style={{ fontSize: mm(4) }}>Fiyatlara KDV dahildir.</p>
    </section>
  );
}
