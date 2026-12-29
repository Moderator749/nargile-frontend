/**
 * Tedarik Listesi (/admin › Aroma Kiosk): supply lists in whole boxes — the pure logic behind
 * src/components/admin/aromaSupply.
 *
 * The one rule: no price, ever. An aroma comes in through `supplyAromas`, which leaves its prices
 * behind; both outputs (the PDF's sheet and the WhatsApp text) are made from a `SupplyDoc`, which has
 * nowhere to put one; and a note that talks money is refused (`moneyWord` — the kiosk checks it too).
 */
import { anyIn } from "./aromaKiosk.ts";

export const SUPPLY_SIZES = [25, 50, 250] as const;
export type SupplySize = (typeof SUPPLY_SIZES)[number];
export const MAX_BOXES = 999;
export const NOTE_MAX = 300;
export const ROW_NOTE_MAX = 80;

// ── aromas ───────────────────────────────────────────────────────────────────

export interface SupplyAroma {
  id: number;
  brand_id: number;
  code: string;
  name_tr: string;
  notes_tr: string;
  visible: boolean;
  /** branch → size → Var / Yok */
  stock: Record<string, Record<string, boolean>>;
  /** The sizes its brand sells at all: a "Yok" at any other size is not a shortage. */
  sold: readonly SupplySize[];
}

type CatalogAroma = Omit<SupplyAroma, "sold"> & { prices?: Record<string, Record<string, number | null>> };

/**
 * The kiosk's aromas as this module sees them: without prices. The one thing read from them is
 * whether a brand has any stock or any price at a size, i.e. whether it sells that size (Daim Dark
 * comes in 25 GR only). A brand with neither yet, a new one, counts as selling all three.
 */
export function supplyAromas(flavors: CatalogAroma[]): SupplyAroma[] {
  const sold = new Map<number, SupplySize[]>();
  for (const f of flavors) {
    const has = sold.get(f.brand_id) ?? [];
    const now = SUPPLY_SIZES.filter((g) => has.includes(g)
      || Object.values(f.stock).some((row) => row?.[g])
      || Object.values(f.prices ?? {}).some((row) => (row?.[g] ?? null) !== null));
    sold.set(f.brand_id, now);
  }
  return flavors.map(({ id, brand_id, code, name_tr, notes_tr, visible, stock }) => {
    const sizes = sold.get(brand_id);
    return { id, brand_id, code, name_tr, notes_tr, visible, stock, sold: sizes?.length ? sizes : SUPPLY_SIZES };
  });
}

/** "Yok" at one branch or both. */
export const isShort = (a: Pick<SupplyAroma, "stock">, size: SupplySize): boolean =>
  Object.values(a.stock).some((row) => !row?.[size]);

export type SupplyFilter = "all" | "out-both" | "out-bahcelievler" | "out-esenyurt" | "picked";

/** The stock pills; "out" as on the Stok & Fiyat tab: not one size left at that branch. ("picked" is not about stock.) */
export function matchesSupplyFilter(a: Pick<SupplyAroma, "stock">, filter: SupplyFilter): boolean {
  const outBhs = !anyIn(a.stock.bahcelievler);
  const outEsn = !anyIn(a.stock.esenyurt);
  if (filter === "out-both") return outBhs && outEsn;
  if (filter === "out-bahcelievler") return outBhs;
  if (filter === "out-esenyurt") return outEsn;
  return true;
}

// ── the list being filled in ─────────────────────────────────────────────────

/** A count of boxes — or what was typed when it is not a whole number: shown in red, never rounded or guessed at. */
export type BoxValue = number | string;

export interface SupplyRow {
  readonly boxes: Readonly<Record<SupplySize, BoxValue>>;
  readonly note: string;
}

/** aroma id → row; an aroma nothing was entered for has none. */
export type SupplyRows = Readonly<Record<number, SupplyRow>>;

export interface SupplyContent {
  /** "Genel Teslimat Notu" */
  readonly note: string;
  readonly rows: SupplyRows;
}

export const EMPTY_ROW: SupplyRow = { boxes: { 25: 0, 50: 0, 250: 0 }, note: "" };
export const EMPTY_CONTENT: SupplyContent = { note: "", rows: {} };

/** "" → 0, "3" → 3, "007" → 7. "2,5", "-1", "1000" come back as typed: not a number of boxes. */
export function parseBoxes(raw: string): BoxValue {
  const text = raw.trim();
  if (!text) return 0;
  return /^\d+$/.test(text) && Number(text) <= MAX_BOXES ? Number(text) : text.slice(0, 12);
}

function withRow(rows: SupplyRows, id: number, row: SupplyRow): SupplyRows {
  const next: Record<number, SupplyRow> = { ...rows };
  if (!row.note && SUPPLY_SIZES.every((g) => row.boxes[g] === 0)) delete next[id];
  else next[id] = row;
  return next;
}

export const withBoxes = (rows: SupplyRows, id: number, size: SupplySize, value: BoxValue): SupplyRows => {
  const row = rows[id] ?? EMPTY_ROW;
  return withRow(rows, id, { ...row, boxes: { ...row.boxes, [size]: value } });
};

export const withNote = (rows: SupplyRows, id: number, note: string): SupplyRows =>
  withRow(rows, id, { ...(rows[id] ?? EMPTY_ROW), note });

const count = (v: BoxValue): number => (typeof v === "number" ? v : 0);

/** In the list: at least one box at one size. */
export const isPicked = (row: SupplyRow | undefined): boolean => !!row && SUPPLY_SIZES.some((g) => count(row.boxes[g]) > 0);

export interface BoxTotals {
  25: number;
  50: number;
  250: number;
  total: number;
}

export function sumBoxes(rows: Iterable<{ boxes: Readonly<Record<SupplySize, BoxValue>> }>): BoxTotals {
  const out = { 25: 0, 50: 0, 250: 0, total: 0 };
  for (const { boxes } of rows) {
    for (const g of SUPPLY_SIZES) {
      out[g] += count(boxes[g]);
      out.total += count(boxes[g]);
    }
  }
  return out;
}

/** The boxes holding something that is not a whole number. */
export function badBoxes(rows: SupplyRows): { id: number; size: SupplySize; text: string }[] {
  return Object.entries(rows).flatMap(([id, row]) =>
    SUPPLY_SIZES.flatMap((size) => {
      const text = row.boxes[size];
      return typeof text === "string" ? [{ id: Number(id), size, text }] : [];
    }));
}

/** What the kiosk stores and takes: rows with at least one box. */
export interface SupplyItem {
  aroma_id: number;
  boxes_25g: number;
  boxes_50g: number;
  boxes_250g: number;
  row_note: string;
}

export function toItems(rows: SupplyRows): SupplyItem[] {
  return Object.entries(rows).filter(([, row]) => isPicked(row)).map(([id, { boxes, note }]) => ({
    aroma_id: Number(id), boxes_25g: count(boxes[25]), boxes_50g: count(boxes[50]), boxes_250g: count(boxes[250]),
    row_note: tidy(note),
  }));
}

export const itemBoxes = (i: Pick<SupplyItem, "boxes_25g" | "boxes_50g" | "boxes_250g">): Record<SupplySize, number> =>
  ({ 25: i.boxes_25g, 50: i.boxes_50g, 250: i.boxes_250g });

/** A stored list back in the editor; aromas deleted since are left out. */
export function fromItems(items: (Omit<SupplyItem, "aroma_id"> & { aroma_id: number | null })[], aromas: Pick<BrandOf, "has">): SupplyRows {
  const rows: Record<number, SupplyRow> = {};
  for (const i of items) {
    if (i.aroma_id !== null && aromas.has(i.aroma_id)) rows[i.aroma_id] = { boxes: itemBoxes(i), note: i.row_note };
  }
  return rows;
}

/** One space between words, none around: as the kiosk stores a note. */
export const tidy = (note: string): string => note.trim().replace(/\s+/g, " ");

/** Whether `now` would be stored differently from `saved`. */
export function isChanged(now: SupplyContent, saved: SupplyContent): boolean {
  if (now === saved) return false;
  if (tidy(now.note) !== tidy(saved.note) || badBoxes(now.rows).length > 0) return true;
  return JSON.stringify(toItems(now.rows)) !== JSON.stringify(toItems(saved.rows));
}

/** Whether something would be lost by leaving. An emptied list is only unsaved while a stored draft (`base`) still says otherwise. */
export const isUnsaved = ({ content, saved, base }: { content: SupplyContent; saved: SupplyContent; base: number | null }): boolean =>
  isChanged(content, saved) && (base !== null || isChanged(content, EMPTY_CONTENT));

// ── the brands of the one list ───────────────────────────────────────────────

/** aroma id → brand id */
export type BrandOf = ReadonlyMap<number, number>;

export const rowsWhere = (rows: SupplyRows, brandOf: BrandOf, keep: (brand: number) => boolean): SupplyRows =>
  Object.fromEntries(Object.entries(rows).filter(([id]) => keep(brandOf.get(Number(id)) ?? 0)));

const brandRows = (rows: SupplyRows, brandOf: BrandOf, brand: number): SupplyContent =>
  ({ note: "", rows: rowsWhere(rows, brandOf, (b) => b === brand) });

/** What went out in a document: its number, its note and the rows a brand had in it. */
export interface SentBrand extends SupplyContent {
  docNo: string;
}
export type Sent = Readonly<Record<number, SentBrand>>;

/** The brands still as their document has them: on screen for the WhatsApp text or the PDF again, but no longer part of the draft. */
export const sentBrands = (rows: SupplyRows, sent: Sent, brandOf: BrandOf): Set<number> =>
  new Set(Object.keys(sent).map(Number).filter((brand) => !isChanged(brandRows(rows, brandOf, brand), { note: "", rows: sent[brand].rows })));

/** The number these brands went out under together, while nothing printed there has changed. */
export function sentAs(brands: readonly number[], content: SupplyContent, sent: Sent, brandOf: BrandOf): string | null {
  const docNo = sent[brands[0]]?.docNo ?? null;
  const out = sentBrands(content.rows, sent, brandOf);
  const all = Object.keys(sent).map(Number).filter((brand) => sent[brand].docNo === docNo);
  return all.length === brands.length && all.every((brand) => brands.includes(brand) && out.has(brand) && tidy(sent[brand].note) === tidy(content.note)) ? docNo : null;
}

/** The list without what has gone out: what is stored as the draft. */
export function draftOf(content: SupplyContent, sent: Sent, brandOf: BrandOf): SupplyContent {
  const out = sentBrands(content.rows, sent, brandOf);
  return out.size ? { note: content.note, rows: rowsWhere(content.rows, brandOf, (brand) => !out.has(brand)) } : content;
}

/**
 * The brands the PDF and the WhatsApp text take, of the ones with boxes (`filled`): the chosen ones,
 * or, without a choice (null, or none of them has a box left), every one that has not gone out yet.
 */
export function scopeOf(filled: readonly number[], out: ReadonlySet<number>, chosen: readonly number[] | null): number[] {
  const on = filled.filter((brand) => chosen?.includes(brand));
  return chosen && (on.length || !chosen.length) ? on : filled.filter((brand) => !out.has(brand));
}

/**
 * The choice after an edit. A brand that had no boxes joins it, one that was left out stays out; and
 * once the chosen brands are in their document, an edit to any other begins the next list (null).
 */
export function choiceAfter(chosen: readonly number[] | null, was: SupplyRows, now: SupplyRows, sent: Sent, brandOf: BrandOf): readonly number[] | null {
  if (!chosen) return null;
  const ids = [...new Set([...Object.keys(was), ...Object.keys(now)].map(Number))];
  const others = new Set(ids.filter((id) => was[id] !== now[id]).map((id) => brandOf.get(id) ?? 0).filter((brand) => !chosen.includes(brand)));
  if (!others.size) return chosen;
  const out = sentBrands(was, sent, brandOf);
  if (chosen.length && chosen.every((brand) => out.has(brand))) return null;
  const filled = new Set(ids.filter((id) => isPicked(was[id])).map((id) => brandOf.get(id)));
  return [...chosen, ...[...others].filter((brand) => !filled.has(brand))];
}

/**
 * The draft was also saved from somewhere else: brands changed here stay as they are on screen, the
 * others come from there. One that has gone out from here gives way to a list begun for it there.
 */
export function mergeLists(mine: SupplyContent, saved: SupplyContent, theirs: SupplyContent, sent: Sent, brandOf: BrandOf): SupplyContent {
  const out = sentBrands(mine.rows, sent, brandOf);
  const keep = (brand: number) => (out.has(brand)
    ? !Object.keys(brandRows(theirs.rows, brandOf, brand).rows).length
    : isChanged(brandRows(mine.rows, brandOf, brand), brandRows(saved.rows, brandOf, brand)));
  return {
    note: tidy(mine.note) === tidy(saved.note) ? theirs.note : mine.note,
    rows: { ...rowsWhere(theirs.rows, brandOf, (brand) => !keep(brand)), ...rowsWhere(mine.rows, brandOf, keep) },
  };
}

// ── quick actions ────────────────────────────────────────────────────────────

/** "Eksiklere +1 Koli": one more box at every size shown "Yok" (at one branch or both) that the brand sells. */
export function addToShort(rows: SupplyRows, aromas: SupplyAroma[]): { rows: SupplyRows; added: number; notSold: Map<number, SupplySize[]> } {
  let next = rows;
  let added = 0;
  const notSold = new Map<number, SupplySize[]>();
  for (const a of aromas) {
    if (!a.visible) continue;
    for (const g of SUPPLY_SIZES) {
      if (!isShort(a, g)) continue;
      if (!a.sold.includes(g)) {
        const sizes = notSold.get(a.brand_id) ?? [];
        if (!sizes.includes(g)) notSold.set(a.brand_id, [...sizes, g]);
        continue;
      }
      const now = (next[a.id] ?? EMPTY_ROW).boxes[g];
      if (typeof now !== "number" || now >= MAX_BOXES) continue;
      next = withBoxes(next, a.id, g, now + 1);
      added += 1;
    }
  }
  return { rows: next, added, notSold };
}

/** Only the boxes of a past list: its notes were about that delivery and are not carried over. */
export function copyBoxes(items: Parameters<typeof fromItems>[0], aromas: Pick<BrandOf, "has">): SupplyRows {
  return Object.fromEntries(Object.entries(fromItems(items, aromas)).map(([id, row]) => [id, { ...row, note: "" }]));
}

/** Takes a quick action back: whatever is still as the action left it returns to what it was; anything edited since stays. */
export function undo(now: SupplyContent, before: SupplyContent, after: SupplyContent): SupplyContent {
  let rows = now.rows;
  for (const id of new Set([...Object.keys(before.rows), ...Object.keys(after.rows)].map(Number))) {
    const was = before.rows[id] ?? EMPTY_ROW;
    const left = after.rows[id] ?? EMPTY_ROW;
    const is = now.rows[id] ?? EMPTY_ROW;
    for (const g of SUPPLY_SIZES) {
      if (left.boxes[g] !== was.boxes[g] && is.boxes[g] === left.boxes[g]) rows = withBoxes(rows, id, g, was.boxes[g]);
    }
    if (left.note !== was.note && is.note === left.note) rows = withNote(rows, id, was.note);
  }
  return { note: now.note === after.note ? before.note : now.note, rows };
}

// ── no money in the notes ────────────────────────────────────────────────────

const FOLD: Record<string, string> = { Ç: "c", Ğ: "g", İ: "i", I: "i", Ö: "o", Ş: "s", Ü: "u", ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };
const MONEY = new RegExp(
  "[₺$€£]|(?<![a-z])(?:tl|lira[a-z]*|kurus[a-z]*|kdv[a-z]*|fiyat[a-z]*|maliyet[a-z]*|tutar(?:i|in|ini|lar|lari)?"
  + "|usd|eur|euro|dolar[a-z]*)(?![a-z])|(?<=\\d)\\s*try(?![a-z])");

/** The first money word in a note ("TL", "₺", "KDV", "fiyatı"…), or null. The same rule as the kiosk's `money_word`. */
export function moneyWord(text: string): string | null {
  const m = MONEY.exec(text.replace(/[ÇĞİIÖŞÜçğıöşü]/g, (c) => FOLD[c]).toLowerCase());
  return m ? text.slice(m.index, m.index + m[0].length).trim() : null;
}

/** What keeps a list from being saved or sent, in a sentence; null when it is in order. */
export function supplyProblem(content: SupplyContent, codeOf: (id: number) => string): string | null {
  const bad = badBoxes(content.rows)[0];
  if (bad) return `${codeOf(bad.id)} ${bad.size}GR kutusunda “${bad.text}” yazıyor. Koli yalnızca tam sayı olabilir (0–${MAX_BOXES}).`;
  const money = (note: string, where: string) => {
    const word = moneyWord(note);
    return word && `${where} “${word}” yazıyor. Tedarik listesinde fiyat, tutar, KDV ve TL yer almaz.`;
  };
  return money(content.note, "Genel notta")
    ?? Object.entries(content.rows).filter(([, row]) => isPicked(row)).map(([id, row]) => money(row.note, `${codeOf(Number(id))} satır notunda`)).find(Boolean)
    ?? null;
}

// ── the document: what the PDF and the WhatsApp text say ─────────────────────

export interface SupplyDocRow {
  brand: string;
  code: string;
  name: string;
  boxes: Record<SupplySize, number>;
  note: string;
}

export interface SupplyDoc {
  /** TDR-YYYYMMDD-NN; null while it is still a draft. */
  docNo: string | null;
  /** Milliseconds since the epoch. */
  at: number;
  note: string;
  /** In panel order: a brand's aromas together. */
  rows: SupplyDocRow[];
}

export interface SupplyOrder {
  id: number;
  doc_no: string | null;
  status: "draft" | "finalized";
  note: string;
  created_at: number;
  /** For a finalized list, the moment it was closed: the document's date. */
  updated_at: number;
  items: (Omit<SupplyItem, "aroma_id"> & { aroma_id: number | null; brand: string; code: string; name: string })[];
}

export const orderDoc = (o: SupplyOrder): SupplyDoc => ({
  docNo: o.doc_no,
  at: o.updated_at * 1000,
  note: o.note,
  rows: o.items.map((i) => ({ brand: i.brand, code: i.code, name: i.name, boxes: itemBoxes(i), note: i.row_note })),
});

/** The list on screen as a document (for the WhatsApp text, which needs no number). `aromas` in panel order. */
export const contentDoc = (content: SupplyContent, aromas: SupplyAroma[], brandName: (id: number) => string, at = Date.now()): SupplyDoc => ({
  docNo: null,
  at,
  note: tidy(content.note),
  rows: aromas.filter((a) => isPicked(content.rows[a.id])).map((a) => {
    const { boxes, note } = content.rows[a.id];
    return {
      brand: brandName(a.brand_id), code: a.code, name: a.name_tr, note: tidy(note),
      boxes: { 25: count(boxes[25]), 50: count(boxes[50]), 250: count(boxes[250]) },
    };
  }),
});

export function docGroups(doc: SupplyDoc): { brand: string; rows: SupplyDocRow[]; totals: BoxTotals }[] {
  const groups = new Map<string, SupplyDocRow[]>();
  for (const row of doc.rows) groups.set(row.brand, [...(groups.get(row.brand) ?? []), row]);
  return [...groups].map(([brand, rows]) => ({ brand, rows, totals: sumBoxes(rows) }));
}

const inTurkey = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", day: "2-digit", month: "2-digit", year: "numeric", ...options });
const DATE = inTurkey({});
const DATE_TIME = inTurkey({ hour: "2-digit", minute: "2-digit" });

/** "28.12.2026", Turkish time. */
export const supplyDate = (at: number): string => DATE.format(at);
/** "28.12.2026 22:41", Turkish time. */
export const supplyDateTime = (at: number): string => DATE_TIME.format(at);

/** The message for WhatsApp (*…* is bold there): the date, each brand's picked aromas, the total. */
export function whatsAppText(doc: SupplyDoc): string {
  const lines = ["*Tedarik Listesi*", supplyDate(doc.at)];
  if (doc.note) lines.push(`Not: ${doc.note}`);
  for (const { brand, rows } of docGroups(doc)) {
    lines.push("", `*${brand}*`);
    for (const r of rows) {
      const boxes = SUPPLY_SIZES.filter((g) => r.boxes[g] > 0).map((g) => `${g}GR: ${r.boxes[g]} koli`).join(", ");
      lines.push(`${r.name} — ${boxes}${r.note ? ` (${r.note})` : ""}`);
    }
  }
  const t = sumBoxes(doc.rows);
  lines.push("", `*Toplam: ${t.total} koli* (${SUPPLY_SIZES.map((g) => `${g}GR: ${t[g]}`).join(" · ")})`);
  return lines.join("\n");
}

/** "Tedarik Listesi - Adalya, Daim - TDR-20261228-01" (a file name, without its extension); from four brands on, their number. */
export function supplyFileTitle(doc: SupplyDoc): string {
  const brands = docGroups(doc).map((g) => g.brand);
  return ["Tedarik Listesi", brands.length > 3 ? `${brands.length} marka` : brands.join(", "), doc.docNo].filter(Boolean).join(" - ");
}

// ── the PDF's pages ──────────────────────────────────────────────────────────

export interface SupplyPageBlock {
  /** Index in `docGroups`. */
  group: number;
  /** Rows of the group, `from` up to but not including `to`. */
  from: number;
  to: number;
  /** The group's total follows its last row. */
  total: boolean;
}

/**
 * Lays the groups out on pages, by measured heights (any one unit). A brand's heading is never left
 * without a row under it, nor its total without the last row above it; the grand total stays with
 * the last brand's total.
 */
export function paginateSupply(
  groups: number[][],
  h: { firstPage: number; page: number; head: number; total: number; grand: number },
): SupplyPageBlock[][] {
  const pages: SupplyPageBlock[][] = [[]];
  let used = 0;
  const room = () => (pages.length === 1 ? h.firstPage : h.page) - used;
  const turn = () => {
    pages.push([]);
    used = 0;
  };
  groups.forEach((rows, group) => {
    const tail = h.total + (group === groups.length - 1 ? h.grand : 0);
    const need = (i: number) => rows[i] + (i === rows.length - 1 ? tail : 0);
    let i = 0;
    while (i < rows.length) {
      if (pages[pages.length - 1].length && h.head + need(i) > room()) turn();
      const from = i;
      used += h.head;
      do used += need(i++);
      while (i < rows.length && need(i) <= room());
      pages[pages.length - 1].push({ group, from, to: i, total: i === rows.length });
      if (i < rows.length) turn();
    }
  });
  return pages;
}

// ── a safety copy in the tab (a phone may drop the page in the background) ───

export interface SupplyBackup {
  content: SupplyContent;
  /** The stored draft it was edited from, and that draft's `updated_at`; null = there was none. */
  saved: SupplyContent;
  base: number | null;
}

function readContent(stored: unknown): SupplyContent | null {
  const { note, rows: kept } = (stored ?? {}) as { note?: unknown; rows?: Record<string, Partial<SupplyRow> | null> };
  if (typeof note !== "string" || !kept || typeof kept !== "object") return null;
  let rows: SupplyRows = {};
  for (const [id, row] of Object.entries(kept)) {
    for (const g of SUPPLY_SIZES) rows = withBoxes(rows, Number(id), g, parseBoxes(String(row?.boxes?.[g] ?? "")));
    rows = withNote(rows, Number(id), typeof row?.note === "string" ? row.note : "");
  }
  return { note, rows };
}

/** The unsaved list as kept in sessionStorage; null when there is none, or it is damaged. */
export function readBackup(raw: string | null): SupplyBackup | null {
  let stored: { content?: unknown; saved?: unknown; base?: unknown } | null;
  try {
    stored = JSON.parse(raw ?? "null");
  } catch {
    return null;
  }
  const content = readContent(stored?.content);
  return content && { content, saved: readContent(stored?.saved) ?? EMPTY_CONTENT, base: typeof stored?.base === "number" ? stored.base : null };
}
