/**
 * Five stars filled to the rating (to the tenth), at a fixed size, so a card
 * or a heading never moves for them. Decorative: the figure beside them, or
 * the label, says the rating in words.
 */
const PATH = "M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.5 7.7l5.9-.9z";

export function Stars({ value, size = 14, label }: { value: number; size?: number; label?: string }) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  const row = (cls: string) => (
    <span className={`flex ${cls}`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 20 20" aria-hidden className="shrink-0">
          <path d={PATH} fill="currentColor" />
        </svg>
      ))}
    </span>
  );
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className="relative inline-flex shrink-0"
      style={{ width: size * 5, height: size }}
    >
      {row("text-slate-200 dark:text-zinc-700")}
      <span className="absolute inset-y-0 start-0 overflow-hidden" style={{ width: `${pct}%` }}>
        {row("text-amber-400")}
      </span>
    </span>
  );
}

/** "4,6" — the rating with a decimal comma, one decimal. */
export function ratingText(value: number | string, locale = "tr-TR"): string {
  return new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(Number(value));
}
