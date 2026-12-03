"use client";

import { formatDate } from "@/lib/format";
import type { ReportFilters } from "@/lib/reportFilters";
import { DASH, formatCount } from "@/lib/reportFormat";
import { reportOutOfStock, type OutOfStockRow } from "@/lib/reportsApi";

import { DataTable, Figure, ProductCell, type Column } from "./DataTable";
import { ExportButton } from "./ExportButton";
import { ReportPanel } from "./ReportPanel";
import { useReport } from "./useReport";

const LIMIT = 300;

/** Only the category and brand reach this report: it is about today's stock. */
function stockParams(filters: ReportFilters): Record<string, string | number> {
  return {
    ...(filters.categoryId && { category_id: filters.categoryId }),
    ...(filters.brandId && { brand_id: filters.brandId }),
  };
}

const columns: Column<OutOfStockRow>[] = [
  {
    key: "name",
    header: "Ürün / Varyant",
    render: (r) => (
      <ProductCell
        code={r.sku === r.code ? r.code : `${r.code} · ${r.sku}`}
        name={r.name}
        note={<span className="text-[11px] text-slate-500 dark:text-zinc-400">{r.variant ?? "Standart"}</span>}
      />
    ),
    sortValue: (r) => r.name,
  },
  { key: "category", header: "Kategori", render: (r) => r.category ?? DASH, sortValue: (r) => r.category },
  { key: "brand", header: "Marka", render: (r) => r.brand ?? DASH, sortValue: (r) => r.brand },
  {
    key: "stock",
    header: "Stok",
    align: "right",
    render: (r) => <Figure muted={r.stock === 0}>{formatCount(r.stock)}</Figure>,
    sortValue: (r) => r.stock,
  },
  { key: "sold_30d", header: "30 gün", align: "right", render: (r) => <Figure>{formatCount(r.sold_30d)}</Figure>, sortValue: (r) => r.sold_30d },
  { key: "sold_90d", header: "90 gün", align: "right", render: (r) => <Figure>{formatCount(r.sold_90d)}</Figure>, sortValue: (r) => r.sold_90d },
  {
    key: "orders_90d",
    header: "Sipariş (90 g)",
    align: "right",
    render: (r) => <Figure muted>{formatCount(r.orders_90d)}</Figure>,
    sortValue: (r) => r.orders_90d,
  },
  {
    key: "last",
    header: "Son satış",
    align: "right",
    render: (r) =>
      r.last_sold_at ? <Figure muted>{formatDate(r.last_sold_at)}</Figure> : <span className="text-xs text-slate-500 dark:text-zinc-400">Hiç satılmadı</span>,
    sortValue: (r) => r.last_sold_at,
  },
];

/** "Stoğu Biten Ürünler": what to restock first — the out-of-stock colours that were selling. */
export function StockTab({ filters }: { filters: ReportFilters }) {
  const params = { ...stockParams(filters), limit: LIMIT };
  const { data, error, loading } = useReport(`out-of-stock|${JSON.stringify(params)}`, (signal) => reportOutOfStock(params, signal));
  const shown = data ? Math.min(data.total, data.rows.length) : 0;
  return (
    <ReportPanel
      id="out-of-stock"
      title="Stoğu Biten Ürünler"
      description={
        <>
          Yayındaki ürünlerin satıştaki renklerinden merkez stoğu 0 veya altında olanlar (sitede &quot;Tükendi&quot;), bugün itibarıyla.
          Son 30 günde en çok satanlar en üstte; ödenmiş siparişler, Şube / Test hariç. Dönem seçimi uygulanmaz; kategori ve marka
          filtresi uygulanır.
          {data && data.total > shown && ` İlk ${formatCount(shown)} / ${formatCount(data.total)} gösteriliyor; tamamı Excel'de.`}
          {data && data.total <= shown && ` Toplam ${formatCount(data.total)} varyant.`}
        </>
      }
      actions={<ExportButton report="out-of-stock" params={stockParams(filters)} />}
      error={error}
    >
      <DataTable
        caption="Stoğu biten ürünler"
        columns={columns}
        rows={data?.rows ?? null}
        rowKey={(r) => r.variant_id}
        loading={loading}
        empty="Stoğu biten yayındaki ürün yok."
        rowClassName={(r) => (r.sold_30d > 0 ? "bg-amber-50/60 dark:bg-amber-500/[0.06]" : "")}
      />
    </ReportPanel>
  );
}
