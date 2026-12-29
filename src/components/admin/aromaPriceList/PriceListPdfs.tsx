import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

import { PriceListPage } from "@/components/admin/aromaPriceList/PriceListPage";
import { type PriceList, priceListFileName } from "@/lib/aromaPriceList";
import { downloadLookbookPdf } from "@/lib/lookbookPdf";

/** Saves each list as its own PDF: drawn off screen at real size, photographed by the price catalogue's engine, taken away again. */
export function PriceListPdfs({ lists, at, onDone }: { lists: PriceList[]; at: number; onDone: (ok: boolean) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  useEffect(() => {
    let cancelled = false;
    async function save() {
      // As the supply list: two frames and half a second, for a slower phone to lay the pages out.
      await new Promise<void>((ready) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ready, 500))));
      for (const [i, list] of lists.entries()) {
        if (cancelled || !root.current) return;
        await downloadLookbookPdf(root.current.children[i] as HTMLElement, priceListFileName(list.group, at));
      }
    }
    save().then(() => !cancelled && done.current(true), () => !cancelled && done.current(false));
    return () => {
      cancelled = true;
    };
  }, [lists, at]);

  return createPortal(
    // Off screen, not hidden: a hidden page has no layout to photograph.
    <div ref={root} aria-hidden data-price-list-pdf className="pointer-events-none fixed top-0 [color-scheme:light]" style={{ left: "-10000px" }}>
      {lists.map((list) => <div key={list.group}><PriceListPage list={list} at={at} unit="1mm" /></div>)}
    </div>,
    document.body,
  );
}
