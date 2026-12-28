import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";

import { adminSupply, adminSupplyFinalize, adminSupplySaveDraft, type KioskSupplyChannel, type KioskSupplyList } from "@/lib/adminApi";
import { EMPTY_CONTENT, fromItems, isChanged, isUnsaved, readBackup, type SupplyAroma, type SupplyContent, type SupplyOrder, tidy, toItems } from "@/lib/aromaSupply";
import { getApiErrorMessage } from "@/lib/errors";

/** The unsaved lists, kept for this browser tab: a phone may drop the page while WhatsApp is in front of it. */
const BACKUP_KEY = "aroma-supply-unsaved";

export interface SupplyEditor {
  content: SupplyContent;
  /** What the kiosk holds of it: the channel's draft, or the document it was last closed as. */
  saved: SupplyContent;
  /** `updated_at` of the channel's stored draft; null = none. */
  base: number | null;
  /** The document's number, once it has been closed. */
  docNo: string | null;
}

/** Someone else saved, deleted or closed the channel's draft since it was opened here. */
export interface SupplyConflict {
  channelId: number;
  /** The draft there is now; null = none any more. */
  draft: SupplyOrder | null;
}

/** A save's outcome: what the kiosk answered, a conflict to settle, or why it failed. */
export type Outcome<T> = { done: T } | { conflict: SupplyConflict } | { error: string };

const aromaIds = (channel: KioskSupplyChannel, aromas: SupplyAroma[]) =>
  new Set(aromas.filter((a) => channel.brand_ids.includes(a.brand_id)).map((a) => a.id));

/** Only the aromas the channel still has. */
const within = (content: SupplyContent, ids: ReadonlySet<number>): SupplyContent =>
  ({ ...content, rows: Object.fromEntries(Object.entries(content.rows).filter(([id]) => ids.has(Number(id)))) });

const fromDraft = (draft: SupplyOrder, ids: ReadonlySet<number>): SupplyContent => ({ note: draft.note, rows: fromItems(draft.items, ids) });

/** Every channel's list as it is being filled in, and its traffic with the kiosk. */
export function useSupplyLists(aromas: SupplyAroma[], onRestored: () => void) {
  const [channels, setChannels] = useState<KioskSupplyChannel[] | null>(null);
  const [editors, setEditors] = useState<Record<number, SupplyEditor>>({});
  const [orderCount, setOrderCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const latest = useRef({ aromas, editors, onRestored });
  useEffect(() => {
    latest.current = { aromas, editors, onRestored };
  }, [aromas, editors, onRestored]);

  useEffect(() => {
    const controller = new AbortController();
    adminSupply(controller.signal).then(
      (state) => {
        const backup = readBackup(sessionStorage.getItem(BACKUP_KEY));
        let restored = false;
        setEditors(Object.fromEntries(state.channels.map((channel): [number, SupplyEditor] => {
          const ids = aromaIds(channel, latest.current.aromas);
          const draft = state.drafts.find((d) => d.channel_id === channel.id);
          const saved = draft ? fromDraft(draft, ids) : EMPTY_CONTENT;
          const kept = backup[channel.id];
          const content = kept ? within(kept.content, ids) : saved;
          restored ||= isChanged(content, saved);
          return [channel.id, { content, saved, base: kept ? kept.base : draft?.updated_at ?? null, docNo: null }];
        })));
        setChannels(state.channels);
        setOrderCount(state.order_count);
        setError(null);
        if (restored) latest.current.onRestored();
      },
      (err: unknown) => {
        if (!controller.signal.aborted) setError(getApiErrorMessage(err, "Tedarik listesi yüklenemedi."));
      },
    );
    return () => controller.abort();
  }, [attempt]);

  const unsaved = useMemo(
    () => Object.entries(editors).filter(([, e]) => isUnsaved(e)).map(([id]) => Number(id)), [editors]);

  useEffect(() => {
    if (!channels) return;
    try {
      if (unsaved.length) {
        sessionStorage.setItem(BACKUP_KEY, JSON.stringify(Object.fromEntries(unsaved.map((id) => [id, { content: editors[id].content, base: editors[id].base }]))));
      } else sessionStorage.removeItem(BACKUP_KEY);
    } catch {
      // Storage full or blocked: the list is still on screen, only the safety copy is missing.
    }
  }, [channels, editors, unsaved]);

  const change = useCallback((channelId: number, edit: (now: SupplyContent) => SupplyContent) => {
    setEditors((all) => ({ ...all, [channelId]: { ...all[channelId], content: edit(all[channelId].content) } }));
  }, []);
  const peek = useCallback((channelId: number): SupplyEditor => latest.current.editors[channelId], []);

  /** Sends the list as it stands; `base` overrides which draft it may replace (after a conflict). */
  async function send<T>(channelId: number, base: number | null | undefined, call: (list: KioskSupplyList) => Promise<T>, fallback: string): Promise<Outcome<T> & { content: SupplyContent }> {
    const editor = peek(channelId);
    const { content } = editor;
    try {
      return { content, done: await call({ note: tidy(content.note), items: toItems(content.rows), base: base === undefined ? editor.base : base }) };
    } catch (err) {
      if (axios.isAxiosError<{ detail?: { error?: string; draft?: SupplyOrder | null } }>(err) && err.response?.data?.detail?.error === "draft_changed") {
        return { content, conflict: { channelId, draft: err.response.data.detail.draft ?? null } };
      }
      return { content, error: getApiErrorMessage(err, fallback) };
    }
  }

  const settle = (channelId: number, now: Omit<SupplyEditor, "content">) =>
    setEditors((all) => ({ ...all, [channelId]: { ...all[channelId], ...now } }));

  async function saveDraft(channelId: number, base?: number | null): Promise<Outcome<SupplyOrder | null>> {
    const result = await send(channelId, base, (list) => adminSupplySaveDraft(channelId, list), "Taslak kaydedilemedi; liste ekranda duruyor, tekrar deneyin.");
    if ("done" in result) settle(channelId, { saved: result.content, base: result.done?.updated_at ?? null, docNo: null });
    return result;
  }

  async function finalize(channelId: number, base?: number | null): Promise<Outcome<{ order: SupplyOrder; created: boolean }>> {
    const result = await send(channelId, base, (list) => adminSupplyFinalize(channelId, list), "Liste kaydedilemedi, PDF oluşturulmadı. Tekrar deneyin.");
    if ("done" in result) {
      const { order, created } = result.done;
      settle(channelId, { saved: result.content, base: null, docNo: order.doc_no });
      setChannels((all) => all && all.map((c) => (c.id === channelId ? { ...c, last_order: { id: order.id, doc_no: order.doc_no!, updated_at: order.updated_at } } : c)));
      if (created) setOrderCount((n) => n + 1);
    }
    return result;
  }

  return {
    channels, editors, orderCount, error, unsaved, change, peek, saveDraft, finalize,
    reload: () => {
      setError(null);
      setAttempt((n) => n + 1);
    },
    /** Puts the stored draft on screen in place of what is there. */
    openDraft: (channel: KioskSupplyChannel, draft: SupplyOrder) => {
      const saved = fromDraft(draft, aromaIds(channel, aromas));
      settle(channel.id, { saved, base: draft.updated_at, docNo: null });
      change(channel.id, () => saved);
    },
    /** After "Kanalları Yönet": lists keep what is still theirs. */
    replaceChannels: (next: KioskSupplyChannel[]) => {
      setEditors((all) => Object.fromEntries(next.map((channel): [number, SupplyEditor] => {
        const ids = aromaIds(channel, aromas);
        const e = all[channel.id] ?? { content: EMPTY_CONTENT, saved: EMPTY_CONTENT, base: null, docNo: null };
        return [channel.id, { ...e, content: within(e.content, ids), saved: within(e.saved, ids) }];
      })));
      setChannels(next);
    },
    discardAll: () => setEditors((all) => Object.fromEntries(Object.entries(all).map(([id, e]) => [id, { ...e, content: e.saved }]))),
  };
}
