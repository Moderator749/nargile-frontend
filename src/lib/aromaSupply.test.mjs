// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  addToShort, badBoxes, choiceAfter, contentDoc, copyBoxes, docGroups, draftOf, EMPTY_CONTENT, fromItems, isChanged, isPicked, isShort, isUnsaved,
  matchesSupplyFilter, mergeLists, moneyWord, orderDoc, paginateSupply, parseBoxes, readBackup, rowsWhere, scopeOf, sentAs, sentBrands, sumBoxes,
  supplyAromas, supplyDate, supplyDateTime, supplyFileTitle, supplyProblem, toItems, undo, whatsAppText, withBoxes, withNote,
} from "./aromaSupply.ts";

const grid = (bhs, esn) => ({
  bahcelievler: { 25: bhs[0] === "1", 50: bhs[1] === "1", 250: bhs[2] === "1" },
  esenyurt: { 25: esn[0] === "1", 50: esn[1] === "1", 250: esn[2] === "1" },
});
const PRICED = { bahcelievler: { 25: 98761.25, 50: 98762.25, 250: 98763.25 }, esenyurt: { 25: 98761.25, 50: null, 250: 98763.25 } };
const ONLY_25 = { bahcelievler: { 25: 98764.25, 50: null, 250: null }, esenyurt: { 25: null, 50: null, 250: null } };
const flavor = (id, brand_id, code, name_tr, stock, prices = PRICED, visible = true) =>
  ({ id, brand_id, code, name_tr, notes_tr: "Karpuz", visible, stock, prices, tiers: { CAFE: { 25: 98765.25 } } });

const CATALOG = [
  flavor(1, 1, "ADL 01", "Love 66", grid("100", "000")),
  flavor(2, 1, "ADL 02", "Lady killer", grid("111", "111")),
  flavor(3, 1, "ADL 03", "İzmir Romantik", grid("000", "010")),
  flavor(4, 9, "DA DRK 1", "Çift elma", grid("000", "000"), ONLY_25),
  flavor(5, 9, "DA DRK 2", "Nane", grid("100", "000"), ONLY_25),
];
const AROMAS = supplyAromas(CATALOG);
const BRANDS = { 1: "Adalya", 9: "Daim Dark" };
const brandName = (id) => BRANDS[id];
const fill = (...cells) => cells.reduce((rows, [id, size, value]) => withBoxes(rows, id, size, value), {});

// ── box entry ────────────────────────────────────────────────────────────────

test("only whole numbers of boxes; anything else is kept as typed, never rounded", () => {
  for (const [raw, value] of [["", 0], ["  ", 0], ["0", 0], ["3", 3], ["007", 7], [" 12 ", 12], ["999", 999]]) assert.equal(parseBoxes(raw), value);
  for (const raw of ["2,5", "2.5", "2.0", "-1", "+3", "1000", "1e2", "0x10", "üç", "3 koli", "٣"]) assert.equal(parseBoxes(raw), raw);
  assert.equal(typeof parseBoxes("9".repeat(40)), "string");
});

test("a bad box is reported, counts as nothing and is never sent", () => {
  const rows = fill([1, 25, 2], [1, 50, parseBoxes("2,5")], [2, 250, parseBoxes("-1")]);
  assert.deepEqual(badBoxes(rows), [{ id: 1, size: 50, text: "2,5" }, { id: 2, size: 250, text: "-1" }]);
  assert.deepEqual(sumBoxes(Object.values(rows)), { 25: 2, 50: 0, 250: 0, total: 2 });
  assert.deepEqual(toItems(rows), [{ aroma_id: 1, boxes_25g: 2, boxes_50g: 0, boxes_250g: 0, row_note: "" }]);
  assert.equal(isPicked(rows[2]), false);
});

test("only rows with a box are stored; an emptied row is gone", () => {
  let rows = fill([1, 25, 1], [2, 50, 4]);
  rows = withBoxes(rows, 1, 25, 0);
  assert.deepEqual(Object.keys(rows), ["2"]);
  rows = withNote(rows, 3, "kapalı koli");                         // a note without boxes stays on screen, not in the list
  assert.equal(rows[3].note, "kapalı koli");
  assert.deepEqual(toItems(rows).map((i) => i.aroma_id), [2]);
  assert.deepEqual(withNote(rows, 3, ""), { 2: rows[2] });
});

test("stored lists come back, without aromas deleted since", () => {
  const items = [
    { aroma_id: 1, boxes_25g: 1, boxes_50g: 0, boxes_250g: 2, row_note: "acele" },
    { aroma_id: null, boxes_25g: 5, boxes_50g: 0, boxes_250g: 0, row_note: "" },
    { aroma_id: 77, boxes_25g: 5, boxes_50g: 0, boxes_250g: 0, row_note: "" }];
  const rows = fromItems(items, new Set([1, 2, 3]));
  assert.deepEqual(rows, { 1: { boxes: { 25: 1, 50: 0, 250: 2 }, note: "acele" } });
  assert.deepEqual(toItems(rows), [items[0]]);
  assert.deepEqual(copyBoxes(items, new Set([1])), { 1: { boxes: { 25: 1, 50: 0, 250: 2 }, note: "" } });      // notes stay behind
});

test("changed means it would be stored differently", () => {
  const saved = { note: "Perşembe", rows: fill([1, 25, 1]) };
  assert.equal(isChanged(saved, saved), false);
  assert.equal(isChanged({ note: " Perşembe ", rows: withNote(fill([1, 25, 1]), 2, "koli yok") }, saved), false);
  assert.equal(isChanged({ note: "Cuma", rows: saved.rows }, saved), true);
  assert.equal(isChanged({ note: "Perşembe", rows: fill([1, 25, 2]) }, saved), true);
  assert.equal(isChanged({ note: "Perşembe", rows: withNote(saved.rows, 1, "acele") }, saved), true);
  assert.equal(isChanged({ note: "Perşembe", rows: withBoxes(saved.rows, 2, 50, "2,5") }, saved), true);
  assert.equal(isChanged(EMPTY_CONTENT, { note: "", rows: {} }), false);
});

test("an emptied list is unsaved only while a stored draft still holds something", () => {
  const list = { note: "", rows: fill([1, 25, 1]) };
  assert.equal(isUnsaved({ content: EMPTY_CONTENT, saved: list, base: null }), false);           // closed as a document, then cleared
  assert.equal(isUnsaved({ content: EMPTY_CONTENT, saved: list, base: 1798480000 }), true);      // the draft is still in the kiosk
  assert.equal(isUnsaved({ content: list, saved: EMPTY_CONTENT, base: null }), true);
  assert.equal(isUnsaved({ content: { note: "Cuma", rows: {} }, saved: EMPTY_CONTENT, base: null }), true);
  assert.equal(isUnsaved({ content: list, saved: list, base: null }), false);
});

// ── the brands of the one list ───────────────────────────────────────────────

// Aromas 1–3 are Adalya's (1), 4–5 Daim Dark's (9), 6 is Falcon's (7).
const BRAND_OF = new Map([[1, 1], [2, 1], [3, 1], [4, 9], [5, 9], [6, 7]]);
const [ADALYA, FALCON, DARK] = [1, 7, 9];
const out = (docNo, rows, note = "") => ({ docNo, rows, note });

test("a brand has gone out while its boxes are the ones in its document, and is then no part of the draft", () => {
  const all = fill([1, 25, 5], [2, 50, 1], [4, 25, 2], [6, 250, 3]);
  const sent = { [ADALYA]: out("TDR-1", fill([1, 25, 5], [2, 50, 1])), [DARK]: out("TDR-1", fill([4, 25, 2])) };
  assert.deepEqual([...sentBrands(all, sent, BRAND_OF)], [ADALYA, DARK]);
  assert.deepEqual(draftOf({ note: "Cuma", rows: all }, sent, BRAND_OF), { note: "Cuma", rows: fill([6, 250, 3]) });
  // One box more, a row note, a wrong entry or an emptied brand: it is on the list again (emptied: with nothing).
  for (const rows of [withBoxes(all, 1, 25, 6), withBoxes(all, 3, 25, 1), withNote(all, 1, "acele"), withBoxes(all, 3, 25, "2,5"), rowsWhere(all, BRAND_OF, (b) => b !== ADALYA)]) {
    assert.deepEqual([...sentBrands(rows, sent, BRAND_OF)], [DARK]);
    assert.deepEqual(draftOf({ note: "", rows }, sent, BRAND_OF).rows, rowsWhere(rows, BRAND_OF, (b) => b !== DARK));
  }
  assert.deepEqual([...sentBrands(withNote(all, 3, "koli yok"), sent, BRAND_OF)], [ADALYA, DARK]);       // a note without boxes is not printed
  const content = { note: "", rows: all };
  assert.equal(draftOf(content, {}, BRAND_OF), content);
});

test("the document's number stands for exactly its own brands, unchanged", () => {
  const content = { note: "Cuma ", rows: fill([1, 25, 5], [4, 25, 2], [6, 250, 3]) };
  const sent = { [ADALYA]: out("TDR-1", fill([1, 25, 5]), "Cuma"), [DARK]: out("TDR-1", fill([4, 25, 2]), "Cuma"), [FALCON]: out("TDR-2", fill([6, 250, 3]), "Salı") };
  assert.equal(sentAs([ADALYA, DARK], content, sent, BRAND_OF), "TDR-1");
  assert.equal(sentAs([ADALYA], content, sent, BRAND_OF), null);                     // half of it would be another document
  assert.equal(sentAs([ADALYA, DARK, FALCON], content, sent, BRAND_OF), null);
  assert.equal(sentAs([FALCON], content, sent, BRAND_OF), null);                     // its note was another one
  assert.equal(sentAs([ADALYA, DARK], { ...content, rows: withBoxes(content.rows, 1, 25, 6) }, sent, BRAND_OF), null);
  assert.equal(sentAs([], content, sent, BRAND_OF), null);
  assert.equal(sentAs([ADALYA], content, {}, BRAND_OF), null);
});

test("the PDF takes every brand with boxes that has not gone out, or the ones ticked", () => {
  const none = new Set();
  assert.deepEqual(scopeOf([1, 9, 7], none, null), [1, 9, 7]);
  assert.deepEqual(scopeOf([1, 9, 7], new Set([1]), null), [9, 7]);
  assert.deepEqual(scopeOf([1, 9], new Set([1, 9]), null), []);                      // nothing new: a second document only by ticking
  assert.deepEqual(scopeOf([1, 9, 7], none, [7, 1]), [1, 7]);                        // menu order, whatever order they were ticked in
  assert.deepEqual(scopeOf([1, 9, 7], none, []), []);                                // all ticks taken off
  assert.deepEqual(scopeOf([1, 9], new Set([1]), [7]), [9]);                         // the ticked one was emptied
});

test("ticks after an edit", () => {
  const was = fill([1, 25, 5], [4, 25, 2]);
  const adalyaSent = { [ADALYA]: out("TDR-1", fill([1, 25, 5])) };
  assert.equal(choiceAfter(null, was, fill([1, 25, 6]), {}, BRAND_OF), null);
  assert.deepEqual(choiceAfter([ADALYA], was, withBoxes(was, 1, 25, 6), {}, BRAND_OF), [ADALYA]);
  assert.deepEqual(choiceAfter([ADALYA], was, withBoxes(was, 6, 25, 1), {}, BRAND_OF), [ADALYA, FALCON]);    // new boxes are never forgotten
  assert.deepEqual(choiceAfter([ADALYA], was, withBoxes(was, 4, 25, 3), {}, BRAND_OF), [ADALYA]);            // left out on purpose: stays out
  assert.equal(choiceAfter([ADALYA], was, withBoxes(was, 4, 25, 3), adalyaSent, BRAND_OF), null);            // its document is made: on to the rest
  assert.deepEqual(choiceAfter([ADALYA], was, withBoxes(was, 1, 25, 6), adalyaSent, BRAND_OF), [ADALYA]);    // that document put right
  assert.deepEqual(choiceAfter([], was, withBoxes(was, 6, 25, 1), {}, BRAND_OF), [FALCON]);
});

test("two people, one draft: brands changed here stay, the others come from there", () => {
  const saved = { note: "Cuma", rows: fill([1, 25, 5], [4, 25, 2]) };
  const mine = { note: "Cuma", rows: fill([1, 25, 6], [4, 25, 2]) };                  // here: Adalya 5 → 6
  const theirs = { note: "Salı", rows: fill([1, 25, 9], [5, 25, 1], [6, 250, 3]) };   // there: everything
  assert.deepEqual(mergeLists(mine, saved, theirs, {}, BRAND_OF), { note: "Salı", rows: fill([1, 25, 6], [5, 25, 1], [6, 250, 3]) });
  assert.equal(mergeLists({ ...mine, note: "Pazar" }, saved, theirs, {}, BRAND_OF).note, "Pazar");
  assert.deepEqual(mergeLists({ note: "Cuma", rows: fill([4, 25, 2]) }, saved, theirs, {}, BRAND_OF).rows, fill([5, 25, 1], [6, 250, 3]));      // emptied here
  // Gone out from here: it stays on screen, unless a new list has been begun for it there.
  const sent = { [ADALYA]: out("TDR-1", fill([1, 25, 5])) };
  const after = { note: "", rows: fill([4, 25, 2]) };
  assert.deepEqual(mergeLists(saved, after, { note: "", rows: fill([4, 25, 7]) }, sent, BRAND_OF).rows, fill([1, 25, 5], [4, 25, 7]));
  assert.deepEqual(mergeLists(saved, after, { note: "", rows: fill([2, 50, 1]) }, sent, BRAND_OF).rows, fill([2, 50, 1]));
});

// ── stock: filters and "Eksiklere +1 Koli" ───────────────────────────────────

test("stock pills", () => {
  const ids = (filter) => AROMAS.filter((a) => matchesSupplyFilter(a, filter)).map((a) => a.id);
  assert.deepEqual(ids("all"), [1, 2, 3, 4, 5]);
  assert.deepEqual(ids("out-both"), [4]);
  assert.deepEqual(ids("out-bahcelievler"), [3, 4]);
  assert.deepEqual(ids("out-esenyurt"), [1, 4, 5]);
  assert.equal(isShort(AROMAS[0], 25), true);                      // Var at BHS, Yok at ESN
  assert.equal(isShort(AROMAS[1], 25), false);
});

test("+1 goes to every size shown Yok, adds to what is there, and skips sizes the brand does not sell", () => {
  const start = fill([1, 25, 4], [2, 50, 1], [3, 50, "2,5"]);
  const { rows, added, notSold } = addToShort(start, AROMAS);
  assert.deepEqual(rows[1].boxes, { 25: 5, 50: 1, 250: 1 });
  assert.deepEqual(rows[2].boxes, { 25: 0, 50: 1, 250: 0 });       // nothing missing: untouched
  assert.deepEqual(rows[3].boxes, { 25: 1, 50: "2,5", 250: 1 });   // a box still being corrected is left alone
  assert.deepEqual(rows[4].boxes, { 25: 1, 50: 0, 250: 0 });       // Daim Dark: 25 GR only
  assert.deepEqual(rows[5].boxes, { 25: 1, 50: 0, 250: 0 });
  assert.equal(added, 7);
  assert.deepEqual([...notSold], [[9, [50, 250]]]);
  assert.deepEqual(addToShort({}, [AROMAS[1]]), { rows: {}, added: 0, notSold: new Map() });
  assert.equal(addToShort(fill([4, 25, 999]), [AROMAS[3]]).rows[4].boxes[25], 999);
  assert.equal(addToShort({}, supplyAromas([flavor(8, 2, "X", "Gizli", grid("000", "000"), PRICED, false)])).added, 0);
});

test("a size counts as sold while the brand has a price for it, even with none left; a brand new to the kiosk sells all", () => {
  assert.deepEqual(AROMAS.map((a) => a.sold), [[25, 50, 250], [25, 50, 250], [25, 50, 250], [25], [25]]);
  assert.deepEqual(supplyAromas([flavor(1, 1, "A", "A", grid("000", "000"))])[0].sold, [25, 50, 250]);
  assert.deepEqual(supplyAromas([flavor(1, 1, "A", "A", grid("000", "000"), {})])[0].sold, [25, 50, 250]);
});

test("undo puts back what the action changed and keeps what was typed since", () => {
  const before = { note: "Perşembe", rows: withNote(fill([1, 25, 4], [2, 50, 1]), 1, "acele") };
  const cleared = EMPTY_CONTENT;
  assert.deepEqual(undo(cleared, before, cleared), before);
  const typed = { note: "", rows: fill([1, 25, 9], [3, 250, 2]) };
  assert.deepEqual(undo(typed, before, cleared), { note: "Perşembe", rows: { ...withNote(fill([1, 25, 9], [2, 50, 1]), 1, "acele"), ...fill([3, 250, 2]) } });
  const plus = { ...before, rows: addToShort(before.rows, AROMAS).rows };
  assert.deepEqual(undo(plus, before, plus), before);
  assert.deepEqual(undo({ ...plus, note: "Cuma" }, before, plus), { ...before, note: "Cuma" });
});

// ── documents ────────────────────────────────────────────────────────────────

const ORDER = {
  id: 5, doc_no: "TDR-20261228-01", status: "finalized", note: "Perşembe sabah",
  created_at: 1, updated_at: Date.UTC(2026, 11, 28, 19, 41, 5) / 1000,
  items: [
    { aroma_id: 7, brand: "Daim", code: "DA 01", name: "Çift elma", boxes_25g: 2, boxes_50g: 0, boxes_250g: 0, row_note: "" },
    { aroma_id: 8, brand: "Daim", code: "DA 02", name: "Nane", boxes_25g: 0, boxes_50g: 1, boxes_250g: 1, row_note: "kapalı koli" },
    { aroma_id: null, brand: "Revoshi", code: "RVS 05", name: "Mango", boxes_25g: 0, boxes_50g: 0, boxes_250g: 4, row_note: "" }],
};

test("WhatsApp text: date, brands, picked aromas, total; the brand only over its own aromas", () => {
  const content = { note: "", rows: fill([1, 50, 3], [1, 250, 1], [3, 25, 2]) };
  const doc = contentDoc(content, AROMAS.filter((a) => a.brand_id === 1), brandName, Date.UTC(2026, 11, 28, 21, 30));
  assert.equal(whatsAppText(doc), [
    "*Tedarik Listesi*", "29.12.2026", "",                 // 00:30 on the 29th in Turkey
    "*Adalya*", "Love 66 — 50GR: 3 koli, 250GR: 1 koli", "İzmir Romantik — 25GR: 2 koli", "",
    "*Toplam: 6 koli* (25GR: 2 · 50GR: 3 · 250GR: 1)"].join("\n"));
});

test("WhatsApp text: notes only where there are any", () => {
  assert.equal(whatsAppText(orderDoc(ORDER)), [
    "*Tedarik Listesi*", "28.12.2026", "Not: Perşembe sabah", "",
    "*Daim*", "Çift elma — 25GR: 2 koli", "Nane — 50GR: 1 koli, 250GR: 1 koli (kapalı koli)", "",
    "*Revoshi*", "Mango — 250GR: 4 koli", "",
    "*Toplam: 8 koli* (25GR: 2 · 50GR: 1 · 250GR: 5)"].join("\n"));
});

test("document: brand groups with totals, Turkish time, file name", () => {
  const doc = orderDoc(ORDER);
  assert.deepEqual(docGroups(doc).map((g) => [g.brand, g.rows.length, g.totals]), [
    ["Daim", 2, { 25: 2, 50: 1, 250: 1, total: 4 }], ["Revoshi", 1, { 25: 0, 50: 0, 250: 4, total: 4 }]]);
  assert.equal(supplyDateTime(doc.at), "28.12.2026 22:41");
  assert.equal(supplyDate(Date.UTC(2026, 11, 28, 20, 59, 59)), "28.12.2026");
  assert.equal(supplyDate(Date.UTC(2026, 11, 28, 21, 0, 0)), "29.12.2026");
  assert.equal(supplyFileTitle(doc), "Tedarik Listesi - Daim, Revoshi - TDR-20261228-01");
  const of = (...brands) => supplyFileTitle({ ...doc, rows: brands.map((brand) => ({ ...doc.rows[0], brand })) });
  assert.equal(of("Adalya"), "Tedarik Listesi - Adalya - TDR-20261228-01");
  assert.equal(of("Adalya", "Daim", "Daim Dark"), "Tedarik Listesi - Adalya, Daim, Daim Dark - TDR-20261228-01");
  assert.equal(of("Adalya", "Daim", "Daim Dark", "Revoshi"), "Tedarik Listesi - 4 marka - TDR-20261228-01");
});

// ── no price, anywhere ───────────────────────────────────────────────────────

const LEAK = /9876\d|₺|\bTL\b|KDV|fiyat|tutar|price|tier/i;

test("no price gets past the door: not into an aroma, a document or the WhatsApp text", () => {
  assert.match(JSON.stringify(CATALOG), LEAK);                      // the catalogue does carry them
  assert.doesNotMatch(JSON.stringify(AROMAS), LEAK);
  const content = { note: "Perşembe", rows: addToShort({}, AROMAS).rows };
  const doc = contentDoc(content, AROMAS, brandName, 0);
  assert.equal(doc.rows.length, 4);
  assert.doesNotMatch(JSON.stringify(doc), LEAK);
  assert.doesNotMatch(whatsAppText(doc), LEAK);
  // Even an answer that carried a price by mistake: the document has no place for it.
  const leaky = { ...ORDER, total_price: 98765, items: ORDER.items.map((i) => ({ ...i, price: 98765, prices: PRICED })) };
  assert.doesNotMatch(JSON.stringify(orderDoc(leaky)) + whatsAppText(orderDoc(leaky)), LEAK);
});

test("money words in a note (the same list as the kiosk's test)", () => {
  for (const [text, word] of [
    ["Koli 500 TL", "TL"], ["koli 500tl", "tl"], ["5000₺", "₺"], ["KDV dahil", "KDV"], ["kdv'siz", "kdv"], ["Birim fiyatı sorun", "fiyatı"],
    ["FİYAT LİSTESİ", "FİYAT"], ["FIYAT", "FIYAT"], ["alış tutarı", "tutarı"], ["maliyeti", "maliyeti"], ["on lira", "lira"], ["50 kuruş", "kuruş"],
    ["100 TRY", "TRY"], ["20 USD", "USD"], ["€20", "€"], ["20 euro", "euro"], ["$5", "$"], ["TL'den", "TL"], ["📦📦 5 TL", "TL"],
  ]) assert.equal(moneyWord(text), word, text);
  for (const text of ["Perşembe 14:00'te Esenyurt'a", "Atlas marka koli", "250 GR'lar ayrı paketlensin", "ücretsiz numune", "sayı tutarsızdı, kontrol edin",
    "Try new", "neutral", "Europa kargo", "5 koli eksik gelmişti", ""]) assert.equal(moneyWord(text), null, text);
});

test("what stops a list from going out, in one sentence", () => {
  const code = (id) => CATALOG.find((f) => f.id === id).code;
  assert.equal(supplyProblem({ note: "Perşembe", rows: withNote(fill([1, 25, 4]), 1, "acele") }, code), null);
  assert.match(supplyProblem({ note: "5 TL", rows: fill([1, 25, 4], [2, 50, "2,5"]) }, code), /^ADL 02 50GR kutusunda “2,5” yazıyor/);
  assert.match(supplyProblem({ note: "5 TL", rows: fill([1, 25, 4]) }, code), /^Genel notta “TL” yazıyor/);
  assert.match(supplyProblem({ note: "", rows: withNote(fill([1, 25, 4]), 1, "KDV dahil") }, code), /^ADL 01 satır notunda “KDV” yazıyor/);
  assert.equal(supplyProblem({ note: "", rows: withNote({}, 1, "KDV dahil") }, code), null);        // no boxes: never leaves the screen
});

// ── PDF pages ────────────────────────────────────────────────────────────────

const H = { firstPage: 100, page: 120, head: 20, total: 10, grand: 30 };
const rows = (n, h = 10) => Array.from({ length: n }, () => h);
const height = (page, groups) => page.reduce((sum, b) => sum + H.head + groups[b.group].slice(b.from, b.to).reduce((a, x) => a + x, 0)
  + (b.total ? H.total + (b.group === groups.length - 1 ? H.grand : 0) : 0), 0);

test("everything on one page when it fits", () => {
  assert.deepEqual(paginateSupply([rows(4)], H), [[{ group: 0, from: 0, to: 4, total: true }]]);          // 20 + 40 + 10 + 30 = 100
  assert.deepEqual(paginateSupply([rows(1), rows(1)], { ...H, firstPage: 110 }).length, 1);
});

test("a brand runs on to the next page; its total never stands without a row", () => {
  assert.deepEqual(paginateSupply([rows(5)], H), [
    [{ group: 0, from: 0, to: 4, total: false }], [{ group: 0, from: 4, to: 5, total: true }]]);
  assert.deepEqual(paginateSupply([rows(30)], H).map((p) => p.map((b) => [b.from, b.to, b.total])), [
    [[0, 8, false]], [[8, 18, false]], [[18, 28, false]], [[28, 30, true]]]);
});

test("no page overflows, no row is lost or doubled, no heading is left alone", () => {
  let seed = 7;
  const random = (n) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
  for (let round = 0; round < 500; round++) {
    const groups = Array.from({ length: 1 + random(6) }, () => Array.from({ length: 1 + random(25) }, () => 8 + random(9)));
    const pages = paginateSupply(groups, H);
    pages.forEach((page, n) => {
      assert.ok(page.length > 0);
      assert.ok(height(page, groups) <= (n === 0 ? H.firstPage : H.page), `round ${round}, page ${n + 1}`);
      for (const b of page) assert.ok(b.to > b.from);
    });
    const seen = pages.flat().flatMap((b) => groups[b.group].slice(b.from, b.to).map((_, i) => `${b.group}:${b.from + i}`));
    assert.deepEqual(seen, groups.flatMap((g, k) => g.map((_, i) => `${k}:${i}`)));
    assert.equal(pages.flat().filter((b) => b.total).length, groups.length);
  }
});

// ── safety copy ──────────────────────────────────────────────────────────────

test("the unsaved list survives a reload, with the draft it was made from; a damaged copy is ignored", () => {
  const content = { note: "Perşembe", rows: withNote(fill([1, 25, 4], [2, 50, "2,5"]), 1, "acele") };
  const saved = { note: "", rows: fill([1, 25, 3]) };
  for (const copy of [{ content, saved, base: 17 }, { content, saved: EMPTY_CONTENT, base: null }]) assert.deepEqual(readBackup(JSON.stringify(copy)), copy);
  for (const raw of [null, "", "{", "7", "[]", "{}", '{"content":null}', '{"content":{"note":5,"rows":{}}}', '{"2":{"content":{"note":"","rows":{}}}}']) assert.equal(readBackup(raw), null);
  assert.deepEqual(readBackup('{"content":{"note":"","rows":{"1":null,"4":{"boxes":{"25":-3}}}}}'),
    { content: { note: "", rows: fill([4, 25, "-3"]) }, saved: EMPTY_CONTENT, base: null });
});
