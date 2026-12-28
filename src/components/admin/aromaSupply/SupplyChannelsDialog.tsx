import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";

import { Alert } from "@/components/ui/Alert";
import { Dialog } from "@/components/ui/Dialog";
import { adminSupplySaveChannels, type KioskCatalog, type KioskSupplyChannel } from "@/lib/adminApi";
import { getApiErrorMessage } from "@/lib/errors";

interface Entry {
  /** The channel's id, or a negative stand-in for one not saved yet. */
  key: number;
  name: string;
}

const small = "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white";
const field = "h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-white/15 dark:bg-zinc-900";

function Form({ channels, brands, onSaved, onClose }: {
  channels: KioskSupplyChannel[]; brands: KioskCatalog["brands"]; onSaved: (channels: KioskSupplyChannel[]) => void; onClose: () => void;
}) {
  const [entries, setEntries] = useState<Entry[]>(() => channels.map((c) => ({ key: c.id, name: c.name })));
  const [channelOf, setChannelOf] = useState<Record<number, number>>(
    () => Object.fromEntries(channels.flatMap((c) => c.brand_ids.map((b) => [b, c.id]))));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const removed = channels.filter((c) => !entries.some((e) => e.key === c.id));

  function move(at: number, by: number) {
    const next = [...entries];
    [next[at], next[at + by]] = [next[at + by], next[at]];
    setEntries(next);
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      onSaved(await adminSupplySaveChannels({
        channels: entries.map((e) => ({
          id: e.key > 0 ? e.key : null, name: e.name.trim(), brand_ids: brands.filter((b) => channelOf[b.id] === e.key).map((b) => b.id),
        })),
        remove: removed.map((c) => c.id),
      }));
    } catch (err) {
      setError(getApiErrorMessage(err, "Kanallar kaydedilemedi."));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); void save(); }} onChange={() => setError(null)} className="space-y-6">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Kanallar</legend>
        <ul className="space-y-2">
          {entries.map((e, i) => (
            <li key={e.key} className="flex items-center gap-1">
              <input required maxLength={40} value={e.name} aria-label={`${i + 1}. kanalın adı`} placeholder="Kanal adı"
                onChange={(ev) => setEntries(entries.map((x) => (x.key === e.key ? { ...x, name: ev.target.value } : x)))} className={`${field} mr-1 min-w-0 flex-1`} />
              <button type="button" className={small} disabled={i === 0} onClick={() => move(i, -1)} aria-label={`${e.name || "Kanal"} yukarı`}><ArrowUp className="h-4 w-4" aria-hidden /></button>
              <button type="button" className={small} disabled={i === entries.length - 1} onClick={() => move(i, 1)} aria-label={`${e.name || "Kanal"} aşağı`}><ArrowDown className="h-4 w-4" aria-hidden /></button>
              <button type="button" className={small} onClick={() => setEntries(entries.filter((x) => x.key !== e.key))} aria-label={`${e.name || "Kanal"} sil`}><Trash2 className="h-4 w-4" aria-hidden /></button>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => setEntries([...entries, { key: Math.min(0, ...entries.map((e) => e.key)) - 1, name: "" }])}
          className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-lg border border-dashed border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/20 dark:text-zinc-200 dark:hover:bg-white/5">
          <Plus className="h-4 w-4" aria-hidden /> Kanal ekle
        </button>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Hangi marka hangi kanalda?</legend>
        <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {brands.map((b) => (
            <li key={b.id}>
              <label className="flex items-center gap-3 text-sm">
                <span className="min-w-0 flex-1 truncate">{b.name}{b.active ? "" : " (pasif)"}</span>
                <select value={entries.some((e) => e.key === channelOf[b.id]) ? channelOf[b.id] : ""} className={`${field} w-44`}
                  onChange={(ev) => setChannelOf({ ...channelOf, [b.id]: Number(ev.target.value) })}>
                  <option value="">Kanalsız</option>
                  {entries.map((e) => <option key={e.key} value={e.key}>{e.name || "(adsız kanal)"}</option>)}
                </select>
              </label>
            </li>
          ))}
        </ul>
      </fieldset>

      {removed.length > 0 && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          Silinecek kanal: <b>{removed.map((c) => c.name).join(", ")}</b>. Varsa taslağı da silinir; geçmiş listeleri kalır.
        </p>
      )}
      {error && <Alert variant="error">{error}</Alert>}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onClose} disabled={saving} className="h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold disabled:opacity-40 dark:border-white/15">Vazgeç</button>
        <button type="submit" disabled={saving} className="h-10 rounded-lg bg-emerald-700 px-5 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-60">
          {saving ? "Kaydediliyor…" : "Kaydet"}
        </button>
      </div>
    </form>
  );
}

/** "Kanalları Yönet": which brands are ordered together, under what name and in what order. */
export function SupplyChannelsDialog({ open, onClose, ...form }: { open: boolean } & Parameters<typeof Form>[0]) {
  return (
    <Dialog open={open} onClose={onClose} title="Tedarik Kanalları">
      <Form {...form} onClose={onClose} />
    </Dialog>
  );
}
