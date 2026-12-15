"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ExternalLink, Search, X } from "lucide-react";

import { AdminPageHeader, panelClass } from "@/components/admin/AdminShell";
import { Alert } from "@/components/ui/Alert";
import {
  adminKioskBulkPrice,
  adminKioskBulkStock,
  adminKioskCatalog,
  adminKioskSetPrice,
  adminKioskSetStock,
  adminKioskSsoUrl,
  adminKioskStatus,
  type KioskBranchSlug,
  type KioskCatalog,
  type KioskFlavor,
} from "@/lib/adminApi";
import {
  allIn,
  anyIn,
  formatPrice,
  type KioskFilter as Filter,
  matchesFilter,
  matchesQuery,
  parsePrice,
  type PriceScope,
  scopedPrice,
} from "@/lib/aromaKiosk";
import { getApiErrorMessage } from "@/lib/errors";

const MENU_URL = "https://menu.sultannargile.com/";
const fieldCls = "h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm dark:border-white/10 dark:bg-zinc-900";

/** One ₺ box: saves on blur / Enter when the value changed; Esc restores. Empty or 0 clears ("—"). */
function PriceInput({ value, label, busy, onSave }: {
  value: number | null | "mixed"; label: string; busy?: boolean; onSave: (v: number | null) => void;
}) {
  const shown = value === "mixed" || value === null ? "" : String(value).replace(".", ",");
  const [text, setText] = useState(shown);
  const [bad, setBad] = useState(false);
  const [lastShown, setLastShown] = useState(shown);
  if (shown !== lastShown) {
    setLastShown(shown);
    setText(shown);
  }
  function commit() {
    const v = parsePrice(text);
    if (v === undefined) return setBad(true);
    setBad(false);
    const next = v === 0 ? null : v;
    if (value !== "mixed" && next === value) return setText(shown);
    if (value === "mixed" && next === null) return setText(shown);
    onSave(next);
  }
  return (
    <label className={`flex h-8 w-[84px] items-center rounded-md border bg-white pr-1.5 dark:bg-zinc-900 ${
      bad ? "border-red-500" : "border-slate-300 dark:border-white/15"} ${busy ? "opacity-50" : ""}`}>
      <input inputMode="decimal" aria-label={label} value={text} placeholder={value === "mixed" ? "farklı" : "—"}
        onChange={(e) => setText(e.target.value)} onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") { setText(shown); setBad(false); }
        }}
        className="h-full w-full min-w-0 bg-transparent px-1.5 text-right text-xs font-semibold tabular-nums outline-none" />
      <span className="text-[11px] text-slate-400">₺</span>
    </label>
  );
}


/**
 * Aroma Kiosk: the in-store tablets' flavour menu (menu.sultannargile.com).
 * Each flavour has a Var/Yok switch per branch (BHS, ESN) and size (25/50/250 GR);
 * a click saves at once and the tablets show it within a minute. Brands, texts
 * and devices are managed in the kiosk's own panel (linked above).
 */
export function AdminAromaKioskView() {
  const [status, setStatus] = useState<{ configured: boolean; panel_url: string } | null>(null);
  const [data, setData] = useState<KioskCatalog | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [brandId, setBrandId] = useState<number | "all">("all");
  const [filter, setFilter] = useState<Filter>("all");
  const [pending, setPending] = useState<Set<string>>(new Set());
  const [bulkBranch, setBulkBranch] = useState<KioskBranchSlug>("bahcelievler");
  const [bulkSize, setBulkSize] = useState<number | null>(null);
  const [priceScope, setPriceScope] = useState<PriceScope>("both");
  const [bpBrand, setBpBrand] = useState<number | "">("");
  const [bpVals, setBpVals] = useState<Record<string, string>>({});
  const [bpBusy, setBpBusy] = useState(false);

  const load = useCallback((signal?: AbortSignal) => {
    adminKioskStatus(signal)
      .then((s) => {
        setStatus(s);
        if (s.configured) return adminKioskCatalog(signal).then(setData);
      })
      .catch((err: unknown) => {
        if (!signal?.aborted) setError(getApiErrorMessage(err, "Aroma Kiosk yüklenemedi."));
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const brands = useMemo(() => new Map((data?.brands ?? []).map((b) => [b.id, b.name])), [data]);

  const list = useMemo(() => {
    if (!data) return [];
    return data.flavors.filter((f) =>
      (brandId === "all" || f.brand_id === brandId) && matchesFilter(f, filter) && matchesQuery(f, q, brands.get(f.brand_id)));
  }, [data, q, brandId, filter, brands]);

  const counts = useMemo(() => {
    const fl = data?.flavors ?? [];
    return {
      all: fl.length,
      "out-bahcelievler": fl.filter((f) => !anyIn(f.stock.bahcelievler)).length,
      "out-esenyurt": fl.filter((f) => !anyIn(f.stock.esenyurt)).length,
      partial: fl.filter((f) => !(allIn(f.stock.bahcelievler) && allIn(f.stock.esenyurt))).length,
    } satisfies Record<Filter, number>;
  }, [data]);

  function patch(ids: number[], branch: KioskBranchSlug, sizes: number[], value: boolean) {
    const set = new Set(ids);
    setData((d) => d && {
      ...d,
      flavors: d.flavors.map((f) => set.has(f.id)
        ? { ...f, stock: { ...f.stock, [branch]: { ...f.stock[branch], ...Object.fromEntries(sizes.map((g) => [String(g), value])) } } }
        : f),
    });
  }

  async function toggle(f: KioskFlavor, branch: KioskBranchSlug, size: number) {
    const key = `${f.id}:${branch}:${size}`;
    const value = !f.stock[branch]?.[String(size)];
    setPending((p) => new Set(p).add(key));
    patch([f.id], branch, [size], value);          // iyimser
    try {
      await adminKioskSetStock(f.id, branch, size, value);
    } catch (err) {
      patch([f.id], branch, [size], !value);
      setError(getApiErrorMessage(err, "Kaydedilemedi."));
    } finally {
      setPending((p) => {
        const n = new Set(p);
        n.delete(key);
        return n;
      });
    }
  }

  const scopeLabel = (sc: PriceScope) =>
    sc === "both" ? "iki şube" : data?.branches.find((b) => b.slug === sc)?.code ?? sc;

  async function savePrice(f: KioskFlavor, size: number, price: number | null) {
    const key = `${f.id}:price:${size}`;
    setPending((p) => new Set(p).add(key));
    setError(null);
    try {
      const r = await adminKioskSetPrice(f.id, size, price, priceScope === "both" ? null : priceScope);
      setData((d) => d && { ...d, flavors: d.flavors.map((x) => (x.id === f.id ? { ...x, prices: r.prices } : x)) });
      setNotice(`${f.code} ${size}GR: ${formatPrice(price)} (${scopeLabel(priceScope)})`);
    } catch (err) {
      setError(getApiErrorMessage(err, "Fiyat kaydedilemedi."));
    } finally {
      setPending((p) => {
        const n = new Set(p);
        n.delete(key);
        return n;
      });
    }
  }

  async function brandPricing() {
    if (!data || bpBrand === "") return;
    const prices: Record<string, number | null> = {};
    for (const g of data.sizes) {
      const raw = bpVals[String(g)] ?? "";
      if (!raw.trim()) continue;                                   // empty = leave that size alone
      const v = parsePrice(raw);
      if (v === undefined) return setError(`${g}GR fiyatı geçersiz.`);
      prices[String(g)] = v === 0 ? null : v;                     // 0 = clear
    }
    if (!Object.keys(prices).length) return setError("En az bir gramaj fiyatı girin.");
    const name = brands.get(bpBrand);
    const n = data.flavors.filter((f) => f.brand_id === bpBrand).length;
    const what = Object.entries(prices).map(([g, v]) => `${g}GR ${v === null ? "kaldır" : formatPrice(v)}`).join(", ");
    if (!window.confirm(`${name} markasının ${n} aromasına (${scopeLabel(priceScope)}): ${what}\nUygulansın mı? Tekil fiyatlar sonra satırdan değiştirilebilir.`)) return;
    setBpBusy(true);
    setError(null);
    try {
      const r = await adminKioskBulkPrice({ brand_id: bpBrand, branch: priceScope === "both" ? null : priceScope, prices });
      const branches = priceScope === "both" ? data.branches.map((b) => b.slug) : [priceScope];
      setData((d) => d && {
        ...d,
        flavors: d.flavors.map((f) => f.brand_id !== bpBrand ? f : {
          ...f,
          prices: Object.fromEntries(Object.entries(f.prices).map(([br, row]) =>
            [br, branches.includes(br as KioskBranchSlug) ? { ...row, ...prices } : row])) as KioskFlavor["prices"],
        }),
      });
      setBpVals({});
      setNotice(`${r.updated} aroma fiyatlandı (${name}, ${scopeLabel(priceScope)}: ${what}).`);
    } catch (err) {
      setError(getApiErrorMessage(err, "Toplu fiyat uygulanamadı."));
    } finally {
      setBpBusy(false);
    }
  }

  async function bulk(value: boolean) {
    if (!data) return;
    const ids = list.map((f) => f.id);
    const br = data.branches.find((b) => b.slug === bulkBranch);
    const what = bulkSize ? `${bulkSize}GR` : "tüm gramajlarda";
    if (!ids.length || !window.confirm(`Listelenen ${ids.length} aroma ${br?.code} şubesinde ${what} ${value ? "VAR" : "YOK"} olarak işaretlensin mi?`)) return;
    try {
      const r = await adminKioskBulkStock({ branch: bulkBranch, in_stock: value, size: bulkSize, flavor_ids: ids });
      patch(ids, bulkBranch, bulkSize ? [bulkSize] : data.sizes, value);
      setNotice(`${r.updated} aroma güncellendi (${br?.code}, ${what}).`);
    } catch (err) {
      setError(getApiErrorMessage(err, "Toplu işlem yapılamadı."));
    }
  }

  const panelUrl = status?.panel_url ?? "https://menu.sultannargile.com/yonetim";

  // Plain click: open the tab at once (no popup blocker), then send it to a
  // fresh one-time SSO link. Middle/Ctrl-click keeps the plain href (login form).
  async function openPanel(e: React.MouseEvent<HTMLAnchorElement>) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const tab = window.open("about:blank", "_blank");
    if (tab) tab.opener = null;
    try {
      const { url } = await adminKioskSsoUrl();
      if (tab) tab.location.href = url;
      else window.location.href = url;
    } catch (err) {
      if (tab) tab.location.href = panelUrl;
      setError(getApiErrorMessage(err, "Kiosk paneline otomatik giriş bağlantısı alınamadı; normal giriş ekranı açıldı."));
    }
  }
  const linkCls =
    "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-zinc-200";
  const filters: [Filter, string][] = [
    ["all", "Tümü"],
    ["out-bahcelievler", "BHS'de hiç gramajı olmayan"],
    ["out-esenyurt", "ESN'de hiç gramajı olmayan"],
    ["partial", "Eksik gramajı olan"],
  ];

  return (
    <div>
      <AdminPageHeader
        title="Aroma Kiosk"
        description="Mağaza tabletlerindeki aroma menüsünün şube (BHS / ESN) ve gramaj (25 / 50 / 250 GR) stok durumu. Her kutu tek tıkla Var/Yok olur ve anında kaydedilir; tabletler en geç 1 dakikada görür."
        actions={
          <div className="flex flex-wrap gap-2">
            <a href={panelUrl} target="_blank" rel="noopener" className={linkCls} onClick={openPanel}
              title="nargilemalzemesi.com oturumunuzla şifresiz açılır (tek kullanımlık, 60 sn)">
              Kiosk yönetim paneli <ExternalLink className="h-4 w-4" aria-hidden />
            </a>
            <a href={MENU_URL} target="_blank" rel="noopener" className={linkCls}>
              Menüyü aç <ExternalLink className="h-4 w-4" aria-hidden />
            </a>
          </div>
        }
      />

      {error && <div className="mb-4"><Alert variant="error">{error}</Alert></div>}
      {notice && <div className="mb-4"><Alert variant="success">{notice}</Alert></div>}
      {status && !status.configured && (
        <div className="mb-4">
          <Alert variant="error">Aroma Kiosk entegrasyonu sunucuda kapalı (AROMA_KIOSK_URL / AROMA_KIOSK_TOKEN). Stoku şimdilik kiosk yönetim panelinden değiştirin.</Alert>
        </div>
      )}

      {data && (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <label className="flex h-10 min-w-[220px] flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 dark:border-white/10 dark:bg-zinc-900">
              <Search className="h-4 w-4 text-slate-400" aria-hidden />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Kod, aroma, içerik ara…"
                className="h-full w-full bg-transparent text-sm outline-none" aria-label="Aroma ara" />
              {q && <button type="button" onClick={() => setQ("")} aria-label="Aramayı temizle"><X className="h-4 w-4 text-slate-400" /></button>}
            </label>
            <select value={brandId} onChange={(e) => setBrandId(e.target.value === "all" ? "all" : Number(e.target.value))}
              aria-label="Marka" className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-white/10 dark:bg-zinc-900">
              <option value="all">Tüm markalar</option>
              {data.brands.map((b) => <option key={b.id} value={b.id}>{b.name}{b.active ? "" : " (pasif)"}</option>)}
            </select>
          </div>

          <div role="tablist" aria-label="Stok filtresi" className="mb-3 flex flex-wrap gap-2">
            {filters.map(([k, label]) => (
              <button key={k} type="button" role="tab" aria-selected={filter === k} onClick={() => setFilter(k)}
                className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                  filter === k ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-white/5 dark:text-zinc-300"
                }`}>
                {label} <span className="ml-1 tabular-nums opacity-70">{counts[k]}</span>
              </button>
            ))}
          </div>

          <div className={`${panelClass} mb-3 flex flex-wrap items-center gap-2 px-3 py-2.5 text-sm`}>
            <span className="text-slate-600 dark:text-zinc-400">Listelenen <b className="tabular-nums text-slate-900 dark:text-white">{list.length}</b> aroma için:</span>
            <select value={bulkBranch} onChange={(e) => setBulkBranch(e.target.value as KioskBranchSlug)} aria-label="Toplu işlem şubesi"
              className="h-9 rounded-lg border border-slate-200 bg-white px-2 dark:border-white/10 dark:bg-zinc-900">
              {data.branches.map((b) => <option key={b.slug} value={b.slug}>{b.code} · {b.name}</option>)}
            </select>
            <select value={bulkSize ?? ""} onChange={(e) => setBulkSize(e.target.value ? Number(e.target.value) : null)} aria-label="Toplu işlem gramajı"
              className="h-9 rounded-lg border border-slate-200 bg-white px-2 dark:border-white/10 dark:bg-zinc-900">
              <option value="">Tüm gramajlar</option>
              {data.sizes.map((g) => <option key={g} value={g}>{g}GR</option>)}
            </select>
            <button type="button" onClick={() => bulk(true)} disabled={!list.length}
              className="h-9 rounded-lg bg-emerald-600 px-3 font-semibold text-white hover:bg-emerald-700 disabled:opacity-40">Var yap</button>
            <button type="button" onClick={() => bulk(false)} disabled={!list.length}
              className="h-9 rounded-lg border border-red-200 px-3 font-semibold text-red-700 hover:bg-red-50 disabled:opacity-40 dark:border-red-500/30 dark:text-red-300">Yok yap</button>
          </div>

          <div className={`${panelClass} mb-3 flex flex-wrap items-end gap-x-3 gap-y-2 border-amber-300/60 px-3 py-2.5 text-sm dark:border-amber-400/20`}>
            <div className="w-full font-semibold text-amber-800 dark:text-amber-300">
              Hızlı marka fiyatlandırma{" "}
              <span className="font-normal text-slate-500 dark:text-zinc-400">— boş bırakılan gramaj değişmez, 0 = fiyatı kaldır; satırdaki ₺ kutuları da bu şube seçimiyle çalışır</span>
            </div>
            <select value={bpBrand} onChange={(e) => setBpBrand(e.target.value ? Number(e.target.value) : "")} aria-label="Fiyatlanacak marka" className={fieldCls}>
              <option value="">Marka seçin</option>
              {data.brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <select value={priceScope} onChange={(e) => setPriceScope(e.target.value as PriceScope)} aria-label="Fiyat şubesi" className={fieldCls}>
              <option value="both">Ortak (BHS + ESN)</option>
              {data.branches.map((b) => <option key={b.slug} value={b.slug}>Yalnız {b.code}</option>)}
            </select>
            {data.sizes.map((g) => (
              <label key={g} className="flex h-9 w-[118px] items-center rounded-lg border border-slate-200 bg-white pr-2 dark:border-white/10 dark:bg-zinc-900">
                <span className="pl-2 text-xs font-bold text-slate-500">{g}GR</span>
                <input inputMode="decimal" aria-label={`Toplu ${g}GR fiyat`} value={bpVals[String(g)] ?? ""} placeholder="—"
                  onChange={(e) => setBpVals({ ...bpVals, [String(g)]: e.target.value })}
                  className="h-full w-full min-w-0 bg-transparent px-1.5 text-right text-sm font-semibold tabular-nums outline-none" />
                <span className="text-xs text-slate-400">₺</span>
              </label>
            ))}
            <button type="button" onClick={brandPricing} disabled={bpBrand === "" || bpBusy}
              className="h-9 rounded-lg bg-amber-600 px-3 font-semibold text-white hover:bg-amber-700 disabled:opacity-40">
              {bpBusy ? "Uygulanıyor…" : "Markaya uygula"}
            </button>
          </div>

          <div className={`${panelClass} overflow-hidden`}>
            <div className="hidden grid-cols-[96px_minmax(0,1fr)_auto] items-center gap-4 border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500 md:grid dark:border-white/10 dark:bg-white/5 dark:text-zinc-400">
              <span>Kod</span><span>Aroma</span><span className="w-[276px]">Stok · Var / Yok · Fiyat ({scopeLabel(priceScope)})</span>
            </div>
            {list.length === 0 && <p className="px-4 py-12 text-center text-sm text-slate-500">Bu filtreyle aroma yok.</p>}
            {list.map((f, i) => {
              const showBrand = brandId === "all" && (i === 0 || list[i - 1].brand_id !== f.brand_id);
              return (
                <div key={f.id}>
                  {showBrand && (
                    <div className="border-b border-slate-200 bg-slate-50/70 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-amber-800 dark:border-white/10 dark:bg-white/[0.03] dark:text-amber-300">
                      {brands.get(f.brand_id)}
                    </div>
                  )}
                  <div className={`grid gap-x-4 gap-y-2 border-b border-slate-100 px-4 py-2.5 last:border-b-0 md:grid-cols-[96px_minmax(0,1fr)_auto] md:items-center dark:border-white/5 ${f.visible ? "" : "opacity-60"}`}>
                    <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white">{f.code}</span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">
                        {f.name_tr}
                        {!f.visible && <span className="ml-2 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:bg-white/10 dark:text-zinc-300">Gizli</span>}
                      </div>
                      <div className="truncate text-xs text-slate-500 dark:text-zinc-400">{f.notes_tr}</div>
                    </div>
                    <div className="space-y-1">
                      {data.branches.map((b) => (
                        <div key={b.slug} className="flex items-center gap-1.5" role="group" aria-label={`${f.code} ${b.code}`}>
                          <span className="w-9 text-xs font-bold text-slate-500 dark:text-zinc-400">{b.code}</span>
                          {data.sizes.map((g) => {
                            const on = !!f.stock[b.slug]?.[String(g)];
                            return (
                              <button key={g} type="button" role="switch" aria-checked={on} aria-label={`${f.code} ${b.code} ${g}GR`}
                                disabled={pending.has(`${f.id}:${b.slug}:${g}`)} onClick={() => toggle(f, b.slug, g)}
                                className={`h-8 min-w-[72px] flex-1 rounded-md border text-xs font-bold tabular-nums transition-colors disabled:opacity-60 md:flex-none ${
                                  on
                                    ? "border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700"
                                    : "border-slate-300 bg-white text-slate-400 line-through hover:border-slate-400 dark:border-white/15 dark:bg-transparent dark:text-zinc-500"
                                }`}>
                                {g}GR
                              </button>
                            );
                          })}
                        </div>
                      ))}
                      <div className="flex items-center gap-1.5" role="group" aria-label={`${f.code} fiyat`}>
                        <span className="w-9 text-xs font-bold text-slate-500 dark:text-zinc-400">₺</span>
                        {data.sizes.map((g) => (
                          <PriceInput key={g} value={scopedPrice(f.prices ?? {}, priceScope, g)} label={`${f.code} ${g}GR fiyat`}
                            busy={pending.has(`${f.id}:price:${g}`)} onSave={(v) => savePrice(f, g, v)} />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
