import type { SegmentType } from "@/types";

/**
 * The order list's group pill: which price list an order belongs to. A missing
 * group (an older answer, a guest) reads as Perakende, as the server says.
 */
export const SEGMENT_PILL: Record<SegmentType, { label: string; tone: string }> = {
  RETAIL: { label: "Perakende", tone: "bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-zinc-300" },
  CAFE: { label: "Kafe", tone: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200" },
  WHOLESALE: { label: "Toptan", tone: "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200" },
  DEALER: { label: "Bayi", tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200" },
};

export function segmentPill(code: SegmentType | null | undefined) {
  return SEGMENT_PILL[code && code in SEGMENT_PILL ? code : "RETAIL"];
}
