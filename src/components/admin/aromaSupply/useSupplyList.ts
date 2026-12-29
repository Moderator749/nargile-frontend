import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";

import { adminSupply, adminSupplyFinalize, adminSupplySaveDraft, type KioskSupplyList, type KioskSupplyState } from "@/lib/adminApi";
import {
  type BrandOf, choiceAfter, draftOf, EMPTY_CONTENT, fromItems, isChanged, isPicked, isUnsaved, mergeLists, readBackup, rowsWhere, scopeOf, type Sent, sentBrands,
  type SupplyAroma, type SupplyBackup, type SupplyContent, type SupplyOrder, tidy, toItems,
} from "@/lib/aromaSupply";
import { getApiErrorMessage } from "@/lib/errors";

/** The unsaved list, kept for this browser tab: a phone may drop the page while WhatsApp is in front of it. */
const BACKUP_KEY = "aroma-supply-list";

/** Everything on screen (`content`), the draft the kiosk holds of it, and what has gone out since. */
export interface SupplyEditor extends SupplyBackup {
  /** brand → the document it went out in */
  sent: Sent;
  /** The brands ticked for the PDF; null = every one with boxes that has not gone out. */
  chosen: readonly number[] | null;
}

/** What the kiosk answered; or the draft as someone else has left it meanwhile (null = there is none any more); or why it failed. */
export type Outcome<T> = { done: T } | { conflict: SupplyOrder | null } | { error: string };

const known = (content: SupplyContent, brandOf: BrandOf): SupplyContent => ({ ...content, rows: rowsWhere(content.rows, brandOf, Boolean) });
const fromDraft = (draft: SupplyOrder, brandOf: BrandOf): SupplyContent => ({ note: draft.note, rows: fromItems(draft.items, brandOf) });

/** The one list of every brand as it is being filled in, and its traffic with the kiosk. `aromas` in menu order. */
export function useSupplyList(aromas: SupplyAroma[], onRestored: () => void) {
  const brandOf: BrandOf = useMemo(() => new Map(aromas.map((a) => [a.id, a.brand_id])), [aromas]);
  const [editor, setEditor] = useState<SupplyEditor | null>(null);
  const [orders, setOrders] = useState<Pick<KioskSupplyState, "last_orders" | "order_count">>({ last_orders: {}, order_count: 0 });
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const latest = useRef({ brandOf, editor, onRestored });
  useEffect(() => {
    latest.current = { brandOf, editor, onRestored };
  }, [brandOf, editor, onRestored]);

  useEffect(() => {
    const controller = new AbortController();
    adminSupply(controller.signal).then(
      ({ draft, ...past }) => {
        const { brandOf: brands, onRestored: tell } = latest.current;
        const kept = readBackup(sessionStorage.getItem(BACKUP_KEY));
        const stored = draft ? fromDraft(draft, brands) : EMPTY_CONTENT;
        const start = kept ? { ...kept, content: known(kept.content, brands), saved: known(kept.saved, brands) }
          : { content: stored, saved: stored, base: draft?.updated_at ?? null };
        setEditor({ ...start, sent: {}, chosen: null });
        setOrders(past);
        setError(null);
        if (isChanged(start.content, start.saved)) tell();
      },
      (err: unknown) => {
        if (!controller.signal.aborted) setError(getApiErrorMessage(err, "Tedarik listesi yüklenemedi."));
      },
    );
    return () => controller.abort();
  }, [attempt]);

  const view = useMemo(() => {
    if (!editor) return null;
    const { content, saved, base, sent, chosen } = editor;
    const draft = draftOf(content, sent, brandOf);
    const filled = [...new Set(aromas.filter((a) => isPicked(content.rows[a.id])).map((a) => a.brand_id))];
    const out = sentBrands(content.rows, sent, brandOf);
    return {
      draft,
      unsaved: isUnsaved({ content: draft, saved, base }),
      /** Brands with boxes, in menu order; the ones already in a document; the ones the PDF takes. */
      filled, out, scope: scopeOf(filled, out, chosen),
    };
  }, [editor, aromas, brandOf]);

  useEffect(() => {
    if (!editor || !view) return;
    try {
      if (view.unsaved) sessionStorage.setItem(BACKUP_KEY, JSON.stringify({ content: view.draft, saved: editor.saved, base: editor.base } satisfies SupplyBackup));
      else sessionStorage.removeItem(BACKUP_KEY);
    } catch {
      // Storage full or blocked: the list is still on screen, only the safety copy is missing.
    }
  }, [editor, view]);

  const settle = (next: Partial<SupplyEditor> | ((now: SupplyEditor) => Partial<SupplyEditor>)) =>
    setEditor((now) => now && { ...now, ...(typeof next === "function" ? next(now) : next) });

  /** Every edit goes through here; `chosen` overrides what it means for the brands ticked. */
  const change = useCallback((edit: (now: SupplyContent) => SupplyContent, chosen?: SupplyEditor["chosen"]) => {
    setEditor((now) => {
      if (!now) return now;
      const content = edit(now.content);
      return { ...now, content, chosen: chosen === undefined ? choiceAfter(now.chosen, now.content.rows, content.rows, now.sent, brandOf) : chosen };
    });
  }, [brandOf]);

  async function send<T>({ note, rows }: SupplyContent, call: (list: KioskSupplyList) => Promise<T>, fallback: string): Promise<Outcome<T>> {
    try {
      return { done: await call({ note: tidy(note), items: toItems(rows), base: latest.current.editor?.base ?? null }) };
    } catch (err) {
      if (axios.isAxiosError<{ detail?: { error?: string; draft?: SupplyOrder | null } }>(err) && err.response?.data?.detail?.error === "draft_changed") {
        return { conflict: err.response.data.detail.draft ?? null };
      }
      return { error: getApiErrorMessage(err, fallback) };
    }
  }

  async function saveDraft(): Promise<Outcome<SupplyOrder | null>> {
    const saved = view?.draft ?? EMPTY_CONTENT;
    const result = await send(saved, adminSupplySaveDraft, "Taslak kaydedilemedi; liste ekranda duruyor, tekrar deneyin.");
    if ("done" in result) settle({ saved, base: result.done?.updated_at ?? null });
    return result;
  }

  /** Closes these brands as one numbered document; they stay on screen, but no longer in the draft. */
  async function finalize(brands: readonly number[]): Promise<Outcome<{ order: SupplyOrder; created: boolean }>> {
    const { note, rows } = editor?.content ?? EMPTY_CONTENT;
    const result = await send({ note, rows: rowsWhere(rows, brandOf, (brand) => brands.includes(brand)) }, adminSupplyFinalize, "Liste kaydedilemedi, PDF oluşturulmadı. Tekrar deneyin.");
    if ("done" in result) {
      const { order, created, draft } = result.done;
      const docNo = order.doc_no!;
      settle((now) => ({
        saved: draft ? fromDraft(draft, brandOf) : { note, rows: {} },
        base: draft?.updated_at ?? null,
        sent: { ...now.sent, ...Object.fromEntries(brands.map((brand) => [brand, { docNo, note, rows: rowsWhere(rows, brandOf, (b) => b === brand) }])) },
        chosen: brands,
      }));
      setOrders((now) => ({
        last_orders: { ...now.last_orders, ...Object.fromEntries(brands.map((brand) => [brand, { id: order.id, doc_no: docNo }])) },
        order_count: now.order_count + (created ? 1 : 0),
      }));
    }
    return result;
  }

  return {
    editor, view, brandOf, orders, error, change, saveDraft, finalize,
    /** As it is now, for after an await. */
    peek: () => latest.current.editor,
    reload: () => {
      setError(null);
      setAttempt((n) => n + 1);
    },
    /** Ticks the brands for the PDF; null = every one that has not gone out. */
    choose: (chosen: SupplyEditor["chosen"]) => settle({ chosen }),
    /** The brands that have gone out leave the screen; with nothing else on the list, the note too. */
    clearSent: () => settle(({ content, sent }) => {
      const rest = draftOf(content, sent, brandOf);
      return { content: Object.keys(rest.rows).length ? rest : EMPTY_CONTENT, chosen: null };
    }),
    /** The draft someone else has left there, in place of what is on screen… */
    openDraft: (draft: SupplyOrder) => {
      const saved = fromDraft(draft, brandOf);
      settle({ content: saved, saved, base: draft.updated_at, sent: {}, chosen: null });
    },
    /** …or under the brands changed here (null = it is gone: what is on screen is a new one). Theirs come unticked. */
    mergeDraft: (draft: SupplyOrder | null) => settle((now) => {
      if (!draft) return { saved: EMPTY_CONTENT, base: null };
      const saved = fromDraft(draft, brandOf);
      return { content: mergeLists(now.content, now.saved, saved, now.sent, brandOf), saved, base: draft.updated_at, chosen: view?.scope ?? null };
    }),
    discard: () => settle(({ saved }) => ({ content: saved, sent: {}, chosen: null })),
  };
}
