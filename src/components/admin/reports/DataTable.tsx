"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { SortableHeader, type SortState } from "@/components/admin/SortableHeader";

export interface Column<Row> {
  key: string;
  header: string;
  align?: "left" | "right" | "center";
  render: (row: Row) => ReactNode;
  /** Sortable when given; null sorts last either way. */
  sortValue?: (row: Row) => number | string | null;
  className?: string;
  /** A fixed width in px: with `stickyColumns`, what the sticky offsets add up from. */
  width?: number;
}

const ALIGN = { left: "text-left", right: "text-right", center: "text-center" } as const;
const SKELETON_ROWS = 5;

/**
 * A report's table: the server's order until a header is clicked, then that
 * column's (client side: a report is at most a few hundred rows). While the
 * first answer is on its way the rows are placeholders of the same height.
 */
export function DataTable<Row>({
  caption,
  columns,
  rows,
  rowKey,
  loading,
  empty,
  rowClassName,
  stickyColumns = 0,
  compact = false,
  minWidth,
}: {
  caption: string;
  columns: Column<Row>[];
  rows: Row[] | null;
  rowKey: (row: Row) => string;
  loading: boolean;
  empty: string;
  rowClassName?: (row: Row) => string;
  /**
   * The first N columns (each with a `width`) stay put while the rest scroll
   * sideways — only ever needed on a window too narrow for the table, which
   * then also gets a scrollbar above it and Shift + wheel to scroll.
   */
  stickyColumns?: number;
  /** Tighter cells and a fixed layout: the widths given are the widths drawn. */
  compact?: boolean;
  /** Below this width (px) the table scrolls sideways instead of squeezing its columns. */
  minWidth?: number;
}) {
  const [sort, setSort] = useState<SortState<string>>({ by: null, dir: "asc" });
  const scroller = useRef<HTMLDivElement>(null);
  const topBar = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState<number | null>(null);

  // Wider than its box: a second scrollbar above, kept in step with the one below.
  useEffect(() => {
    const box = scroller.current;
    if (!box || !stickyColumns) return;
    const measure = () => setOverflow(box.scrollWidth > box.clientWidth + 1 ? box.scrollWidth : null);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    if (box.firstElementChild) observer.observe(box.firstElementChild);
    return () => observer.disconnect();
  }, [stickyColumns]);

  const offsets = columns.reduce<number[]>((acc, c, i) => [...acc, i === 0 ? 0 : acc[i - 1] + (columns[i - 1].width ?? 0)], []);
  const stick = (i: number) =>
    i < stickyColumns
      ? { cls: "sticky z-10 bg-white dark:bg-zinc-900", style: { left: offsets[i] } as const }
      : { cls: "", style: undefined };
  const pad = compact ? "px-2 py-2" : "px-3 py-2.5";

  const sorted = useMemo(() => {
    const column = columns.find((c) => c.key === sort.by);
    if (!rows || !column?.sortValue) return rows;
    const value = column.sortValue;
    const dir = sort.dir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const x = value(a);
      const y = value(b);
      if (x === null) return y === null ? 0 : 1;
      if (y === null) return -1;
      if (typeof x === "number" && typeof y === "number") return (x - y) * dir;
      return String(x).localeCompare(String(y), "tr") * dir;
    });
  }, [rows, columns, sort]);

  return (
    <div className={`transition-opacity duration-200 ${loading && rows ? "opacity-60" : ""}`} aria-busy={loading}>
      {overflow !== null && (
        <div
          ref={topBar}
          aria-hidden
          className="overflow-x-auto"
          onScroll={(e) => {
            if (scroller.current) scroller.current.scrollLeft = e.currentTarget.scrollLeft;
          }}
        >
          <div style={{ width: overflow, height: 1 }} />
        </div>
      )}
      <div
        ref={scroller}
        className="overflow-x-auto"
        onScroll={(e) => {
          if (topBar.current) topBar.current.scrollLeft = e.currentTarget.scrollLeft;
        }}
        onWheel={(e) => {
          // Shift + wheel scrolls sideways, on any mouse.
          if (e.shiftKey && e.deltaY && !e.deltaX && overflow !== null) e.currentTarget.scrollLeft += e.deltaY;
        }}
      >
      <table className={`w-full text-sm ${compact ? "table-fixed" : "min-w-[640px]"}`} style={minWidth ? { minWidth } : undefined}>
        {compact && (
          <colgroup>
            {columns.map((c) => (
              <col key={c.key} style={c.width ? { width: c.width } : undefined} />
            ))}
          </colgroup>
        )}
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-white/10 dark:text-zinc-500">
            {columns.map((c, i) =>
              c.sortValue ? (
                <SortableHeader
                  key={c.key}
                  column={c.key}
                  label={c.header}
                  sort={sort}
                  onSort={setSort}
                  align={c.align}
                  className={`${ALIGN[c.align ?? "left"]} ${c.className ?? ""} ${stick(i).cls}`}
                  style={stick(i).style}
                />
              ) : (
                <th key={c.key} scope="col" style={stick(i).style} className={`px-3 py-3 ${ALIGN[c.align ?? "left"]} ${c.className ?? ""} ${stick(i).cls}`}>
                  {c.header}
                </th>
              ),
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-white/5">
          {!sorted &&
            Array.from({ length: SKELETON_ROWS }, (_, i) => (
              <tr key={i} className="h-12">
                <td colSpan={columns.length} className="px-3">
                  <div className="h-4 rounded bg-slate-100 motion-safe:animate-pulse dark:bg-white/5" />
                </td>
              </tr>
            ))}
          {sorted?.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="px-3 py-10 text-center text-sm text-slate-500 dark:text-zinc-400">
                {empty}
              </td>
            </tr>
          )}
          {sorted?.map((row) => (
            <tr
              key={rowKey(row)}
              className={`h-12 transition-colors duration-150 hover:bg-slate-50/80 dark:hover:bg-white/[0.02] ${rowClassName?.(row) ?? ""}`}
            >
              {columns.map((c, i) => (
                <td
                  key={c.key}
                  style={stick(i).style}
                  className={`${pad} align-middle ${ALIGN[c.align ?? "left"]} ${c.className ?? ""} ${stick(i).cls}`}
                >
                  {c.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
}

/** Money and counts line up in tables: monospaced figures. */
export function Figure({ children, muted = false }: { children: ReactNode; muted?: boolean }) {
  return (
    <span className={`font-mono tabular-nums ${muted ? "text-slate-500 dark:text-zinc-400" : ""}`}>{children}</span>
  );
}

/** A product's code above its name, in one cell. */
export function ProductCell({
  code,
  name,
  note,
  lines = 1,
}: {
  code: string | null;
  name: string;
  note?: ReactNode;
  /** 2: a long name wraps onto a second line before it is cut (the whole name in its tooltip). */
  lines?: 1 | 2;
}) {
  return (
    <div className="min-w-0">
      {code && <p className="font-mono text-[11px] text-slate-500 dark:text-zinc-400">{code}</p>}
      <p className={`font-medium ${lines === 2 ? "line-clamp-2 break-words text-[13px] leading-snug" : "truncate"}`} title={name}>
        {name}
      </p>
      {note}
    </div>
  );
}
