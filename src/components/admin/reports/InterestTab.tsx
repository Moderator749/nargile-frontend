"use client";

import type { ReactNode } from "react";

import { apiParams, type ReportFilters } from "@/lib/reportFilters";
import { DASH, formatCount, formatPercent, viewsNotice } from "@/lib/reportFormat";
import { reportViewedPages, reportViewedProducts, type ViewedPageRow, type ViewedProductRow } from "@/lib/reportsApi";

import { DataTable, Figure, ProductCell, type Column } from "./DataTable";
import { ExportButton } from "./ExportButton";
import { ReportPanel } from "./ReportPanel";
import { useReport } from "./useReport";

const LIMIT = 50;
const KIND_LABELS = { category: "Kategori", brand: "Marka", page: "Sayfa" } as const;

function StorefrontLink({ path, children }: { path: string; children: ReactNode }) {
  return (
    <a href={path} target="_blank" rel="noopener noreferrer" className="hover:underline">
      {children}
    </a>
  );
}

function Notice({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <p role="status" className="mx-5 mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-300">
      {text}
    </p>
  );
}

const productColumns: Column<ViewedProductRow & { rank: number }>[] = [
  { key: "rank", header: "#", render: (r) => <Figure muted>{r.rank}</Figure>, className: "w-10" },
  {
    key: "name",
    header: "Ürün",
    render: (r) => (
      <ProductCell
        code={r.code}
        name={r.name}
        note={!r.is_published && <span className="text-[11px] text-amber-700 dark:text-amber-300">Yayında değil</span>}
      />
    ),
    sortValue: (r) => r.name,
  },
  { key: "category", header: "Kategori", render: (r) => r.category ?? DASH, sortValue: (r) => r.category },
  {
    key: "stock",
    header: "Stok",
    align: "right",
    render: (r) =>
      r.stock > 0 ? <Figure>{formatCount(r.stock)}</Figure> : <span className="text-xs font-semibold text-red-700 dark:text-red-300">Tükendi</span>,
    sortValue: (r) => r.stock,
  },
  { key: "views", header: "Görüntülenme", align: "right", render: (r) => <Figure>{formatCount(r.views)}</Figure>, sortValue: (r) => r.views },
  { key: "orders", header: "Sipariş", align: "right", render: (r) => <Figure muted>{formatCount(r.orders)}</Figure>, sortValue: (r) => r.orders },
  {
    key: "conversion",
    header: "Dönüşüm",
    align: "right",
    render: (r) => <Figure muted>{formatPercent(r.conversion_percent)}</Figure>,
    sortValue: (r) => (r.conversion_percent === null ? null : Number(r.conversion_percent)),
  },
];

const pageColumns: Column<ViewedPageRow & { rank: number }>[] = [
  { key: "rank", header: "#", render: (r) => <Figure muted>{r.rank}</Figure>, className: "w-10" },
  {
    key: "title",
    header: "Sayfa",
    render: (r) => (
      <div className="min-w-0">
        <p className="truncate font-medium" title={r.title}>
          <StorefrontLink path={r.path}>{r.title}</StorefrontLink>
        </p>
        <p className="font-mono text-[11px] text-slate-500 dark:text-zinc-400">{r.path}</p>
      </div>
    ),
    sortValue: (r) => r.title,
  },
  { key: "kind", header: "Tür", render: (r) => KIND_LABELS[r.kind], sortValue: (r) => r.kind },
  { key: "views", header: "Görüntülenme", align: "right", render: (r) => <Figure>{formatCount(r.views)}</Figure>, sortValue: (r) => r.views },
];

function ProductsPanel({ filters }: { filters: ReportFilters }) {
  const base = apiParams(filters);
  const params = { ...base, limit: LIMIT };
  const { data, error, loading } = useReport(`viewed-products|${JSON.stringify(params)}`, (signal) => reportViewedProducts(params, signal));
  return (
    <ReportPanel
      id="viewed-products"
      title="En Çok Görüntülenen Ürünler"
      description={`Dönemde ürün sayfalarının açılma sayısı, dönemin ödenmiş siparişleri ve bugünkü stokla. Dönüşüm: sipariş / görüntülenme. İlk ${LIMIT}; tamamı Excel'de.${
        data ? ` Dönemde toplam ${formatCount(data.total_views)} ürün görüntülenmesi.` : ""
      }`}
      actions={<ExportButton report="viewed-products" params={base} />}
      error={error}
    >
      {data && <Notice text={viewsNotice(data.tracking_since, filters.from)} />}
      <DataTable
        caption="En çok görüntülenen ürünler"
        columns={productColumns}
        rows={data?.rows.map((r, i) => ({ ...r, rank: i + 1 })) ?? null}
        rowKey={(r) => r.product_id}
        loading={loading}
        empty="Bu dönemde sayılmış ürün görüntülenmesi yok."
      />
    </ReportPanel>
  );
}

function PagesPanel({ filters }: { filters: ReportFilters }) {
  const params = { from: filters.from, to: filters.to, limit: LIMIT };
  const { data, error, loading } = useReport(`viewed-pages|${JSON.stringify(params)}`, (signal) => reportViewedPages(params, signal));
  return (
    <ReportPanel
      id="viewed-pages"
      title="En Çok Ziyaret Edilen Sayfalar"
      description={`Kategori, marka ve sitenin kendi sayfaları (ana sayfa, fırsatlar, blog…); ürün sayfaları üstteki tabloda. Yalnızca dönem uygulanır.${
        data ? ` Dönemde toplam ${formatCount(data.total_views)} sayfa görüntülenmesi.` : ""
      }`}
      actions={<ExportButton report="viewed-pages" params={{ from: filters.from, to: filters.to }} />}
      error={error}
    >
      {data && <Notice text={viewsNotice(data.tracking_since, filters.from)} />}
      <DataTable
        caption="En çok ziyaret edilen sayfalar"
        columns={pageColumns}
        rows={data?.rows.map((r, i) => ({ ...r, rank: i + 1 })) ?? null}
        rowKey={(r) => `${r.kind}:${r.path}`}
        loading={loading}
        empty="Bu dönemde sayılmış sayfa görüntülenmesi yok."
      />
    </ReportPanel>
  );
}

/** "En Çok İlgi Gören Sayfa ve Ürünler": the shop's own view counter (lib/viewBeacon). */
export function InterestTab({ filters }: { filters: ReportFilters }) {
  return (
    <div className="space-y-6">
      <ProductsPanel filters={filters} />
      <PagesPanel filters={filters} />
    </div>
  );
}
