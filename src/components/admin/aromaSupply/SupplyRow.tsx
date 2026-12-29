import { memo, useRef, useState } from "react";
import { Minus, Plus, StickyNote } from "lucide-react";

import { type BoxValue, MAX_BOXES, moneyWord, parseBoxes, ROW_NOTE_MAX, SUPPLY_SIZES, type SupplyAroma, type SupplyRow as Row, type SupplySize } from "@/lib/aromaSupply";

/** Enter goes on to the next box down the list (Shift+Enter back), over brands and rows alike; from the search or a note, to the first box after it. */
export function focusNextBox(from: HTMLElement, back = false) {
  const boxes = [...(from.closest("[data-supply-table]")?.querySelectorAll<HTMLInputElement>("input[data-box]") ?? [])];
  const at = boxes.indexOf(from as HTMLInputElement);
  const next = at >= 0 ? boxes[at + (back ? -1 : 1)]
    : boxes.find((b) => from.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
  (next ?? from).focus();
}

/** [−] [count] [+]. Whole numbers only: anything else stays as typed, in red, until it is corrected. */
function BoxInput({ value, label, onChange, onNoteKey }: {
  value: BoxValue; label: string; onChange: (value: BoxValue) => void; onNoteKey: () => void;
}) {
  const bad = typeof value === "string";
  const step = "flex w-9 shrink-0 touch-manipulation items-center justify-center text-slate-600 transition-colors hover:bg-slate-100 active:bg-slate-200 disabled:opacity-30 dark:text-zinc-300 dark:hover:bg-white/10";
  return (
    <div className={`flex h-10 w-full overflow-hidden rounded-lg border transition-colors focus-within:ring-2 focus-within:ring-slate-900 dark:focus-within:ring-white ${
      bad ? "border-red-500 bg-red-50 dark:bg-red-500/10"
        : value > 0 ? "border-emerald-600 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-500/10"
          : "border-slate-300 bg-white dark:border-white/15 dark:bg-zinc-900"}`}>
      <button type="button" tabIndex={-1} aria-label={`${label} bir koli azalt`} className={step}
        disabled={bad || value === 0} onClick={() => !bad && onChange(value - 1)}>
        <Minus className="h-4 w-4" aria-hidden />
      </button>
      <input data-box inputMode="numeric" autoComplete="off" enterKeyHint="next" placeholder="0" maxLength={12}
        aria-label={`${label} koli`} aria-invalid={bad || undefined} aria-keyshortcuts="N" value={value || ""}
        onChange={(e) => onChange(parseBoxes(e.target.value))}
        onFocus={(e) => e.currentTarget.select()}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            focusNextBox(e.currentTarget, e.shiftKey);
          } else if (e.key.toLowerCase() === "n" && !e.metaKey && !e.ctrlKey && !e.altKey) {
            e.preventDefault();
            onNoteKey();
          }
        }}
        className={`w-full min-w-0 scroll-mt-[calc(var(--header-height)+4rem)] scroll-mb-72 xl:scroll-mb-48 bg-transparent text-center text-base font-bold tabular-nums outline-none placeholder:font-normal placeholder:text-slate-400 dark:placeholder:text-zinc-600 ${
          bad ? "text-red-700 dark:text-red-300" : "text-slate-900 dark:text-white"}`} />
      <button type="button" tabIndex={-1} aria-label={`${label} bir koli artır`} className={step}
        disabled={bad || value >= MAX_BOXES} onClick={() => !bad && onChange(value + 1)}>
        <Plus className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}

/** "BHS: 25✓ 50✗ 250✗ · ESN: …" */
function StockHint({ aroma, branches }: { aroma: SupplyAroma; branches: Branch[] }) {
  return (
    <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs tabular-nums text-slate-500 dark:text-zinc-400">
      {branches.map((b) => (
        <span key={b.slug} className="whitespace-nowrap">
          <b className="font-semibold">{b.code}:</b>
          {SUPPLY_SIZES.map((g) => {
            const on = !!aroma.stock[b.slug]?.[g];
            return (
              <span key={g} className={`ml-1.5 ${on ? "text-emerald-700 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
                {g}<span aria-hidden>{on ? "✓" : "✗"}</span><span className="sr-only">{on ? " GR var" : " GR yok"}</span>
              </span>
            );
          })}
        </span>
      ))}
    </p>
  );
}

export interface Branch {
  slug: string;
  code: string;
}

/** The columns of the box table: the header row in SupplyTable uses the same ones. */
export const ROW_GRID = "grid grid-cols-3 gap-x-2 gap-y-2 px-3 md:grid-cols-[minmax(0,1fr)_repeat(3,8.25rem)_2.25rem] md:gap-x-3 md:px-4";

/** One aroma: its code, name and stock at both branches, its three boxes and, one tap away, a short note. */
export const SupplyRow = memo(function SupplyRow({ aroma, row, branches, onBoxes, onNote }: {
  aroma: SupplyAroma;
  row: Row;
  branches: Branch[];
  onBoxes: (id: number, size: SupplySize, value: BoxValue) => void;
  onNote: (id: number, note: string) => void;
}) {
  const [asked, setAsked] = useState(false);
  const noteRef = useRef<HTMLInputElement>(null);
  const picked = SUPPLY_SIZES.some((g) => row.boxes[g] !== 0);
  const noteOpen = asked || row.note !== "";
  const money = moneyWord(row.note);
  function openNote() {
    setAsked(true);
    noteRef.current?.focus();                      // already open; a new one focuses itself
  }
  return (
    <div data-supply-row={aroma.code} className={`${ROW_GRID} relative items-center border-b border-l-4 border-b-slate-100 py-2.5 last:border-b-0 dark:border-b-white/5 ${
      picked ? "border-l-emerald-500 bg-emerald-50/40 dark:bg-emerald-500/[0.05]" : "border-l-transparent"} ${aroma.visible ? "" : "opacity-60"}`}>
      <div className="col-span-3 min-w-0 pr-9 md:col-span-1 md:pr-0">
        <p className="text-sm font-semibold text-slate-900 dark:text-white">
          <span className="mr-2 whitespace-nowrap font-mono text-xs text-slate-500 dark:text-zinc-400">{aroma.code}</span>
          {aroma.name_tr}
          {!aroma.visible && <span className="ml-2 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:bg-white/10 dark:text-zinc-300">Gizli</span>}
        </p>
        <StockHint aroma={aroma} branches={branches} />
      </div>
      <button type="button" tabIndex={-1} onClick={openNote} aria-expanded={noteOpen} aria-label={`${aroma.code} satır notu`} title="Satır notu (koli kutusundayken N tuşu)"
        className={`absolute top-1.5 right-1.5 flex h-9 w-9 items-center justify-center rounded-lg transition-colors md:static md:order-last ${
          row.note ? "text-amber-600 dark:text-amber-400" : "text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-zinc-500 dark:hover:bg-white/10 dark:hover:text-zinc-200"}`}>
        <StickyNote className="h-4 w-4" aria-hidden />
      </button>
      {SUPPLY_SIZES.map((g) => (
        <div key={g}>
          <span aria-hidden className="mb-1 block text-center text-[11px] font-semibold text-slate-500 md:hidden dark:text-zinc-400">{g}GR</span>
          <BoxInput value={row.boxes[g]} label={`${aroma.code} ${g}GR`} onChange={(v) => onBoxes(aroma.id, g, v)} onNoteKey={openNote} />
        </div>
      ))}
      {noteOpen && (
        <div className="order-last col-span-full">
          <input ref={noteRef} autoFocus={asked} value={row.note} maxLength={ROW_NOTE_MAX} aria-label={`${aroma.code} satır notu`} aria-invalid={!!money || undefined}
            placeholder="Kısa satır notu (PDF'te bu aromanın yanında çıkar)"
            onChange={(e) => onNote(aroma.id, e.target.value)}
            onBlur={() => setAsked(false)}
            onKeyDown={(e) => {
              if (e.key !== "Enter" && e.key !== "Escape") return;
              e.preventDefault();
              focusNextBox(e.currentTarget);
            }}
            className={`h-9 w-full scroll-mb-72 xl:scroll-mb-48 rounded-lg border bg-white px-3 text-sm dark:bg-zinc-900 ${money ? "border-red-500" : "border-slate-300 dark:border-white/15"}`} />
          {money && <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">“{money}” yazılamaz: tedarik listesinde fiyat, tutar, KDV ve TL yer almaz.</p>}
          {!money && row.note && !picked && <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">Koli girilmediği için bu satır listeye girmez.</p>}
        </div>
      )}
    </div>
  );
});
