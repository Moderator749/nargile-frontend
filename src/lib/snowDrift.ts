// Snow drifts and icicles for "Yılbaşı Kar Efekti", as plain numbers (no DOM,
// no imports) so `npm test` can check them. A drift is a height field: one
// height per segment along a surface's edge, which the pointer sweeps away and
// which grows back on its own after a quiet spell. Drawing and the DOM live in
// components/layout/snowDrifts.ts.

/**
 * Where snow settles (the element carries `data-snow="<kind>"`):
 * - banner: the red announcement strip. Snow lies along its bottom edge and
 *   icicles hang below it, over the header.
 * - hero: the slider's frame. A full bank hangs from the top edge, with
 *   icicles near the corners.
 * - promo: the two cards beside the slider. A smaller bank and fewer icicles.
 * - card: a product card. Only a thin cap along the top, no icicles, well
 *   clear of its badges (12px down).
 */
export type DriftKind = "banner" | "hero" | "promo" | "card";

export const DRIFT_KINDS: readonly DriftKind[] = ["banner", "hero", "promo", "card"];

export function isDriftKind(value: string | null | undefined): value is DriftKind {
  return !!value && (DRIFT_KINDS as readonly string[]).includes(value);
}

interface DriftSpec {
  /** CSS px between two height samples. */
  segment: number;
  /** Resting height range, CSS px, before the width scale. */
  depth: readonly [number, number];
  /** Icicles per corner zone ("corners") or one per this many px ("spread"); none if absent. */
  icicles?: { zone: "corners"; perCorner: readonly [number, number] } | { zone: "spread"; every: readonly [number, number] };
  icicleLength: readonly [number, number];
  icicleWidth: readonly [number, number];
  /** How wide the pointer's brush is, CSS px. */
  brush: number;
}

export const DRIFT_SPECS: Record<DriftKind, DriftSpec> = {
  banner: {
    segment: 5,
    depth: [2.5, 4.5],
    icicles: { zone: "spread", every: [90, 170] },
    icicleLength: [6, 13],
    icicleWidth: [2.6, 4],
    brush: 26,
  },
  hero: {
    segment: 6,
    depth: [12, 24],
    icicles: { zone: "corners", perCorner: [2, 3] },
    icicleLength: [12, 28],
    icicleWidth: [4, 6.5],
    brush: 34,
  },
  promo: {
    segment: 5,
    depth: [8, 15],
    icicles: { zone: "corners", perCorner: [1, 2] },
    icicleLength: [8, 16],
    icicleWidth: [3, 5],
    brush: 26,
  },
  card: {
    segment: 4,
    // Badges start 12px (8px on a narrow card) below the card's top edge.
    depth: [3.5, 6.5],
    icicleLength: [0, 0],
    icicleWidth: [0, 0],
    brush: 22,
  },
};

/** Narrow surfaces (a phone's slider) get a proportionally lighter bank. */
export function widthScale(kind: DriftKind, width: number): number {
  if (kind === "card" || kind === "banner") return 1;
  return Math.max(0.65, Math.min(1, width / 900));
}

export interface Icicle {
  /** Centre, CSS px from the drift's start. */
  x: number;
  length: number;
  width: number;
  /** 0 = gone (broken off), 1 = full grown. */
  growth: number;
}

export interface Drift {
  kind: DriftKind;
  width: number;
  segment: number;
  /** Resting heights, one per segment boundary (n + 1 samples). */
  base: Float32Array;
  /** Current heights. */
  height: Float32Array;
  icicles: Icicle[];
  /** When it was last swept or broken (ms, any clock); 0 = never. */
  touchedAt: number;
  /** Tallest resting height plus the longest icicle: the overlay's height. */
  reach: number;
}

const between = (random: () => number, [low, high]: readonly [number, number]) => low + random() * (high - low);

const smoothstep = (edge: number, x: number) => {
  if (edge <= 0) return 1;
  const t = Math.max(0, Math.min(1, x / edge));
  return t * t * (3 - 2 * t);
};

/**
 * A drift along an edge `width` px long whose corners are rounded by `radius`
 * px: a slow swell with soft, rounded pillows of snow along it (and a little
 * grain), tapering to nothing into the corners, so the bank follows the
 * frame's curve.
 */
export function buildDrift(kind: DriftKind, width: number, radius = 0, random: () => number = Math.random): Drift {
  const spec = DRIFT_SPECS[kind];
  const scale = widthScale(kind, width);
  const n = Math.max(2, Math.ceil(width / spec.segment));
  const segment = width / n;
  const base = new Float32Array(n + 1);
  const [low, high] = spec.depth;
  const mid = ((low + high) / 2) * scale;
  const swing = ((high - low) / 2) * scale;
  const p1 = random() * Math.PI * 2;
  const p2 = random() * Math.PI * 2;
  const w1 = (Math.PI * 2) / Math.max(120, width / (2 + random() * 2));
  // Pillows: |sin| raised to a power under 1 gives round tops with soft dips between.
  const w2 = Math.PI / (34 + random() * 22);
  const taper = Math.max(radius * 0.9, spec.segment * 2);
  for (let i = 0; i <= n; i++) {
    const x = i * segment;
    const pillow = Math.pow(Math.abs(Math.sin(x * w2 + p2)), 0.55) * 2 - 1;
    const lump = Math.sin(x * w1 + p1) * 0.45 + pillow * 0.55;
    const grain = (random() - 0.5) * 0.12;
    const h = mid + swing * (lump + grain);
    base[i] = Math.max(0, Math.min(high * scale, h)) * smoothstep(taper, x) * smoothstep(taper, width - x);
  }

  const icicles: Icicle[] = [];
  const make = (x: number) => ({
    x,
    length: between(random, spec.icicleLength) * scale,
    width: between(random, spec.icicleWidth),
    growth: 1,
  });
  if (spec.icicles?.zone === "corners") {
    // Near each corner: from just past the curve to ~16% of the width in.
    const from = Math.max(taper, 12);
    const to = Math.max(from + 20, width * 0.16);
    for (const side of [0, 1]) {
      const count = Math.round(between(random, spec.icicles.perCorner));
      for (let k = 0; k < count; k++) {
        const t = from + ((to - from) * (k + 0.3 + random() * 0.4)) / count;
        icicles.push(make(side ? width - t : t));
      }
    }
  } else if (spec.icicles?.zone === "spread") {
    for (let x = taper + between(random, spec.icicles.every) / 2; x < width - taper; x += between(random, spec.icicles.every))
      icicles.push(make(x));
  }
  icicles.sort((a, b) => a.x - b.x);

  const deepest = base.reduce((m, h) => Math.max(m, h), 0);
  const longest = icicles.reduce((m, c) => Math.max(m, c.length), 0);
  return { kind, width, segment, base, height: Float32Array.from(base), icicles, touchedAt: 0, reach: deepest + longest };
}

/** The current height at `x` (linear between samples). */
export function heightAt(drift: Drift, x: number): number {
  const f = Math.max(0, Math.min(drift.base.length - 1, x / drift.segment));
  const i = Math.floor(f);
  const j = Math.min(drift.base.length - 1, i + 1);
  return drift.height[i] + (drift.height[j] - drift.height[i]) * (f - i);
}

/**
 * Sweep the drift at `x` with a soft brush. `strength` (0..1) follows how fast
 * the pointer moves. Returns how much snow (px × segments) it moved, so the
 * caller only throws powder when there was snow to throw.
 */
export function sweep(drift: Drift, x: number, strength: number, now: number): number {
  const radius = DRIFT_SPECS[drift.kind].brush;
  const k = 0.3 + 0.45 * Math.max(0, Math.min(1, strength));
  const first = Math.max(0, Math.floor((x - radius) / drift.segment));
  const last = Math.min(drift.base.length - 1, Math.ceil((x + radius) / drift.segment));
  let moved = 0;
  for (let i = first; i <= last; i++) {
    const d = Math.abs(i * drift.segment - x) / radius;
    if (d >= 1) continue;
    const falloff = (1 - d * d) * (1 - d * d);
    const take = drift.height[i] * k * falloff;
    drift.height[i] -= take;
    moved += take;
  }
  if (moved > 0) drift.touchedAt = now;
  return moved;
}

/** Quiet for this long, the snow starts to settle back. */
export const REGROW_AFTER_MS = 22_000;
/** And takes about this long to be whole again. */
export const REGROW_SECONDS = 9;

/**
 * Let swept snow settle back (and broken icicles grow) once the drift has
 * been left alone for REGROW_AFTER_MS. Returns true while anything is still
 * changing, so the caller redraws only then.
 */
export function regrow(drift: Drift, dt: number, now: number): boolean {
  if (!drift.touchedAt || now - drift.touchedAt < REGROW_AFTER_MS) return false;
  let changing = false;
  for (let i = 0; i < drift.base.length; i++) {
    const missing = drift.base[i] - drift.height[i];
    if (missing <= 0.02) {
      drift.height[i] = drift.base[i];
      continue;
    }
    // A slow, even fall of snow: each sample fills at its own resting rate.
    drift.height[i] = Math.min(drift.base[i], drift.height[i] + (drift.base[i] / REGROW_SECONDS) * dt);
    changing = true;
  }
  for (const icicle of drift.icicles) {
    if (icicle.growth >= 1) continue;
    icicle.growth = Math.min(1, icicle.growth + dt / (REGROW_SECONDS * 0.8));
    changing = true;
  }
  if (!changing) drift.touchedAt = 0;
  return changing;
}

/**
 * The full-grown icicle under the pointer at (`x`, `y`, drift-local, y down
 * from where it hangs), if any.
 */
export function icicleAt(drift: Drift, x: number, y: number, hangsFrom: (x: number) => number): Icicle | null {
  for (const icicle of drift.icicles) {
    if (icicle.growth < 1) continue;
    const top = hangsFrom(icicle.x);
    if (Math.abs(x - icicle.x) <= icicle.width / 2 + 5 && y >= top - 4 && y <= top + icicle.length + 4) return icicle;
  }
  return null;
}

/** Pointer speed (CSS px per ms) from which a passing pointer snaps an icicle. */
export const ICICLE_BREAK_SPEED = 0.6;
