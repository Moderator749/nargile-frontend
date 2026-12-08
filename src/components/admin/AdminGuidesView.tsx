"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";

import { AdminPageHeader, panelClass } from "@/components/admin/AdminShell";
import { Law4207Notice } from "@/components/admin/Law4207Notice";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Switch } from "@/components/ui/Switch";
import { adminDeleteGuide, adminListGuides, adminSaveGuide, type AdminGuide, type GuideWrite } from "@/lib/adminApi";
import { getApiErrorMessage } from "@/lib/errors";
import { formatDateParts } from "@/lib/format";
import { guideHref } from "@/lib/guides";

const EMPTY: GuideWrite = {
  slug: "",
  title: "",
  meta_title: null,
  meta_description: null,
  excerpt: null,
  body_html: "",
  faq: [],
  target_category_slug: null,
  featured_product_skus: null,
  is_published: false,
};

const AREA =
  "block w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-100";

/**
 * Rehberler (/rehber): buying guides. The body is HTML (headings, lists,
 * links and comparison tables; the API cleans it), the questions become the
 * page's FAQ and its FAQPage markup, and the product codes (SKU or base code,
 * comma-separated) become live cards and the price/stock table, in order.
 */
export function AdminGuidesView() {
  const [guides, setGuides] = useState<AdminGuide[] | null>(null);
  const [editing, setEditing] = useState<AdminGuide | null>(null);
  const [form, setForm] = useState<GuideWrite | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback((signal?: AbortSignal) => {
    adminListGuides(signal)
      .then(setGuides)
      .catch((err: unknown) => {
        if (!signal?.aborted) setError(getApiErrorMessage(err, "Rehberler yüklenemedi."));
      });
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const open = (g: AdminGuide | null) => {
    setEditing(g);
    setSaved(null);
    setError(null);
    setForm(
      g
        ? {
            slug: g.slug, title: g.title, meta_title: g.meta_title, meta_description: g.meta_description, excerpt: g.excerpt,
            body_html: g.body_html, faq: g.faq, target_category_slug: g.target_category_slug,
            featured_product_skus: g.featured_product_skus, is_published: g.is_published,
          }
        : { ...EMPTY },
    );
  };
  const set = <K extends keyof GuideWrite>(key: K, value: GuideWrite[K]) => setForm((f) => (f ? { ...f, [key]: value } : f));

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!form || busy) return;
    setBusy(true);
    setError(null);
    try {
      const out = await adminSaveGuide(editing?.id ?? null, {
        ...form,
        faq: form.faq.filter((f) => f.q.trim() && f.a.trim()),
      });
      setEditing(out);
      setSaved(`Kaydedildi · ${out.featured_product_ids.length} ürün kartı eşleşti.`);
      load();
    } catch (err) {
      setError(getApiErrorMessage(err, "Kaydedilemedi."));
    } finally {
      setBusy(false);
    }
  }

  async function remove(g: AdminGuide) {
    if (!window.confirm(`"${g.title}" silinsin mi?`)) return;
    try {
      await adminDeleteGuide(g.id);
      if (editing?.id === g.id) setForm(null);
      load();
    } catch (err) {
      setError(getApiErrorMessage(err, "Silinemedi."));
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Rehberler"
        description="/rehber altındaki satın alma rehberleri. Gövde HTML'i tablo içerebilir; ürün kodları canlı fiyat ve stoklu kartlara dönüşür."
        actions={
          <Button type="button" onClick={() => open(null)} className="sm:w-auto sm:px-4">
            <Plus className="h-4 w-4" aria-hidden /> Yeni rehber
          </Button>
        }
      />
      {error && <Alert variant="error">{error}</Alert>}
      <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
        <section className={`${panelClass} h-fit overflow-hidden`}>
          {guides === null ? (
            <p className="p-4 text-sm text-slate-500">Yükleniyor…</p>
          ) : guides.length === 0 ? (
            <p className="p-4 text-sm text-slate-500">Henüz rehber yok.</p>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-white/10">
              {guides.map((g) => (
                <li key={g.id} className="flex items-start gap-2 p-3">
                  <button type="button" onClick={() => open(g)} className="min-w-0 flex-1 text-start">
                    <p className={`truncate text-sm font-semibold ${editing?.id === g.id ? "text-red-700 dark:text-red-400" : ""}`}>{g.title}</p>
                    <p className="text-xs text-slate-500">
                      {g.is_published ? "Yayında" : "Taslak"} · {formatDateParts(g.updated_at).date}
                    </p>
                  </button>
                  <button type="button" aria-label={`${g.title} sil`} onClick={() => remove(g)} className="rounded p-1 text-slate-400 hover:text-red-600">
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
        {form && (
          <form onSubmit={submit} className={`${panelClass} space-y-4 p-5`}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Başlık (H1)" value={form.title} maxLength={160} onChange={(e) => set("title", e.target.value)} required />
              <Input label="Adres (slug)" value={form.slug} maxLength={160} onChange={(e) => set("slug", e.target.value)} hint="küçük harf, rakam ve tire" required />
              <Input label={`Meta başlık (${(form.meta_title ?? "").length}/70)`} value={form.meta_title ?? ""} maxLength={70} onChange={(e) => set("meta_title", e.target.value || null)} />
              <Input label="Hedef kategori (slug)" value={form.target_category_slug ?? ""} maxLength={180} onChange={(e) => set("target_category_slug", e.target.value || null)} placeholder="ör. nargile-takimlari" />
            </div>
            <Input label={`Meta açıklama (${(form.meta_description ?? "").length}/160)`} value={form.meta_description ?? ""} maxLength={160} onChange={(e) => set("meta_description", e.target.value || null)} />
            <Input label="Özet (liste sayfası ve giriş)" value={form.excerpt ?? ""} maxLength={300} onChange={(e) => set("excerpt", e.target.value || null)} />
            <label className="block space-y-1.5 text-sm font-medium text-slate-700 dark:text-zinc-300">
              Gövde (HTML: p, h2, h3, ul, ol, li, strong, em, a, table…)
              <textarea value={form.body_html} rows={16} onChange={(e) => set("body_html", e.target.value)} className={`${AREA} font-mono text-xs`} />
            </label>
            <label className="block space-y-1.5 text-sm font-medium text-slate-700 dark:text-zinc-300">
              Ürün kodları (SKU veya ürün kodu, virgülle; sırayla kart olur)
              <textarea value={form.featured_product_skus ?? ""} rows={2} onChange={(e) => set("featured_product_skus", e.target.value || null)} className={AREA} />
            </label>
            <fieldset className="space-y-2 rounded-lg border border-slate-200 p-3 dark:border-white/10">
              <legend className="px-1 text-sm font-medium">Sık sorulan sorular</legend>
              {form.faq.map((f, i) => (
                <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1.5fr_auto]">
                  <input
                    value={f.q}
                    placeholder="Soru"
                    onChange={(e) => set("faq", form.faq.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)))}
                    className={`${AREA} h-10`}
                  />
                  <textarea
                    value={f.a}
                    placeholder="Cevap"
                    rows={2}
                    onChange={(e) => set("faq", form.faq.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)))}
                    className={AREA}
                  />
                  <button type="button" aria-label="Soruyu kaldır" onClick={() => set("faq", form.faq.filter((_, j) => j !== i))} className="rounded p-2 text-slate-400 hover:text-red-600">
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                </div>
              ))}
              <button type="button" onClick={() => set("faq", [...form.faq, { q: "", a: "" }])} className="text-sm font-semibold text-red-700 hover:underline dark:text-red-400">
                + Soru ekle
              </button>
            </fieldset>
            <Law4207Notice texts={[form.title, form.excerpt ?? "", form.body_html, ...form.faq.flatMap((f) => [f.q, f.a])]} />
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-white/10">
              <span id="guide-published" className="text-sm font-medium">
                Yayında
              </span>
              <Switch checked={form.is_published} onChange={(v) => set("is_published", v)} labelledBy="guide-published" />
            </div>
            {saved && <Alert variant="success">{saved}</Alert>}
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" loading={busy} className="sm:w-auto sm:px-6">
                Kaydet
              </Button>
              {editing?.is_published && (
                <a href={guideHref(editing.slug)} target="_blank" rel="noreferrer" className="text-sm font-medium text-red-700 hover:underline dark:text-red-400">
                  Sayfayı aç
                </a>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
