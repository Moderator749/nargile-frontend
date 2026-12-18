"use client";

import { sheetInputClass } from "@/components/admin/products/SheetParts";
import { quantityValue, stepOnArrowKey } from "@/lib/numberStep";


export const FREE_SHIPPING_QUANTITY_HINT = "Ücretsiz kargo bu adetten itibaren geçerli; boş bırakılırsa şart yok.";
export const CART_RULE_QUANTITY_HINT =
  "Boş bırakılırsa adet şartı yok; girilirse %50 kuralında ücretsiz kargo için bu adede ulaşılması gerekir.";
/** Said in place of the hint while the switch above is off ("Hayır"). */
const OFF_HINT = "Üstteki kural kapalıyken (Hayır) bu şart uygulanmaz.";

/**
 * "Adet Şartı": the switch above it holds only from this many units of the
 * product (its colours together). It sits under the toggle it qualifies and
 * is titled like the rules around it, so it does not read as that toggle's
 * sub-text. While the toggle is off the box is disabled and says why; the
 * number stays, and counts again once the toggle is back on.
 *
 * 0, a cleared box and ↓ past 1 all mean "no condition" (null): the server
 * takes only 1 and up, and a 0 once made the whole sheet fail to save.
 */
export function QuantityCondition({
  id,
  value,
  onChange,
  disabled = false,
  hint = FREE_SHIPPING_QUANTITY_HINT,
  offHint = OFF_HINT,
}: {
  id: string;
  value: number | null;
  onChange: (value: number | null) => void;
  disabled?: boolean;
  hint?: string;
  /** Why it is disabled, said in place of `hint`. */
  offHint?: string;
}) {
  return (
    <div
      className={`grid grid-cols-[1fr_7rem] items-start gap-3 border-b border-dashed border-slate-200 py-2.5 transition-opacity duration-200 last:border-b-0 dark:border-white/10 ${
        disabled ? "opacity-60" : ""
      }`}
    >
      <label htmlFor={id} className="min-w-0">
        <span className="block text-sm font-medium">Adet Şartı</span>
        <span id={`${id}-hint`} className="mt-0.5 block text-[11px] leading-4 text-slate-500 dark:text-zinc-400">
          {disabled ? offHint : hint}
        </span>
      </label>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        value={value ?? ""}
        disabled={disabled}
        aria-describedby={`${id}-hint`}
        onKeyDown={(e) => stepOnArrowKey(e, (v) => onChange(quantityValue(v)), { integer: true })}
        onChange={(e) => onChange(quantityValue(e.target.value))}
        placeholder="—"
        className={`${sheetInputClass} text-right tabular-nums disabled:cursor-not-allowed`}
      />
    </div>
  );
}
