// The snow that settles: drifts and icicles on the surfaces marked
// `data-snow="banner|hero|promo|card"`, swept by the pointer. Driven by
// SnowCanvas's single animation loop (no loop of its own, none per card), and
// only for surfaces on or near the screen; a drift is redrawn only while it is
// being swept or is settling back, so a still pointer costs nothing here.
//
// Each surface gets one small click-through canvas of its own, inside it
// (clipped by its rounded frame, scrolled and layered with it). The
// announcement strip is the exception: its icicles hang below it, over the
// header, so its canvas sits on the page just over its bottom edge.
// destroy() removes every canvas it added: the switch off leaves no trace.

import {
  buildDrift,
  heightAt,
  icicleAt,
  ICICLE_BREAK_SPEED,
  isDriftKind,
  regrow,
  sweep,
  type Drift,
  type DriftKind,
} from "@/lib/snowDrift";
import type { Theme } from "@/lib/snowfall";

/** Marks every canvas this module adds (and lets a test count them). */
export const LAYER_ATTR = "data-snow-layer";

/** One pointer position, CSS px in the viewport, with its velocity (px per ms). */
export interface PointerSample {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
}

export interface DriftCallbacks {
  /** Throw powder from (x, y), viewport px, flung along vx. */
  powder(x: number, y: number, vx: number): void;
  /** An icicle snapped off: it falls from (x, y), viewport px, where it hung. */
  icicle(x: number, y: number, length: number, width: number, vx: number): void;
}

interface Surface {
  el: HTMLElement;
  kind: DriftKind;
  canvas: HTMLCanvasElement | null;
  ctx: CanvasRenderingContext2D | null;
  drift: Drift | null;
  /** On or near the screen (IntersectionObserver, 150px margin). */
  near: boolean;
  /** Needs a redraw (swept, settling, resized, theme changed). */
  dirty: boolean;
  /** Needs measuring before the next draw. */
  stale: boolean;
  /** The banner: where its bottom edge sits inside its own canvas. */
  edge: number;
  lastBurst: number;
}

const MAX_DPR = 2;
/** Fast swipes skip pixels: fill the path in at this spacing. */
const PATH_STEP = 6;

const dprNow = () => Math.min(window.devicePixelRatio || 1, MAX_DPR);

// ── Drawing ──────────────────────────────────────────────────────────────────

/**
 * Light theme: bright white on top, an ice-blue body (#E0F2FE → #BAE6FD) and
 * a thin cold shadow under it, so a bank reads raised even on a white card.
 * Dark theme: clean white to ice, with a faint ice-blue glow.
 */
function bankFill(ctx: CanvasRenderingContext2D, theme: Theme, from: number, to: number): CanvasGradient {
  const g = ctx.createLinearGradient(0, from, 0, to);
  if (theme === "light") {
    g.addColorStop(0, "#FFFFFF");
    g.addColorStop(0.45, "#E0F2FE");
    g.addColorStop(1, "#BAE6FD");
  } else {
    g.addColorStop(0, "#FFFFFF");
    g.addColorStop(1, "#E0F2FE");
  }
  return g;
}

/** The drift's contour, sample by sample, smoothed through the midpoints. */
function contour(ctx: CanvasRenderingContext2D, d: Drift, y: (h: number) => number, reverse: boolean) {
  const n = d.base.length - 1;
  const at = (i: number) => [i * d.segment, y(d.height[i])] as const;
  const order = reverse ? (k: number) => n - k : (k: number) => k;
  let [px, py] = at(order(0));
  ctx.lineTo(px, py);
  for (let k = 1; k <= n; k++) {
    const [x, yy] = at(order(k));
    ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + yy) / 2);
    px = x;
    py = yy;
  }
  ctx.lineTo(px, py);
}

function drawIcicle(ctx: CanvasRenderingContext2D, theme: Theme, x: number, top: number, length: number, width: number) {
  if (length < 1) return;
  const tip = top + length;
  const g = ctx.createLinearGradient(0, top, 0, tip);
  g.addColorStop(0, "rgba(255,255,255,0.92)");
  g.addColorStop(0.5, "rgba(224,242,254,0.62)");
  g.addColorStop(1, "rgba(186,230,253,0.18)");
  ctx.beginPath();
  ctx.moveTo(x - width / 2, top - 1);
  ctx.quadraticCurveTo(x - width / 4, top + length * 0.55, x, tip);
  ctx.quadraticCurveTo(x + width / 4, top + length * 0.55, x + width / 2, top - 1);
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
  if (theme === "light") {
    ctx.strokeStyle = "rgba(148,163,184,0.45)";
    ctx.lineWidth = 0.75;
    ctx.stroke();
  }
  // A glint down one side.
  ctx.beginPath();
  ctx.moveTo(x - width / 5, top + 1);
  ctx.lineTo(x - width / 12, top + length * 0.6);
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 0.6;
  ctx.stroke();
}

function drawSurface(s: Surface, theme: Theme) {
  const { ctx, canvas, drift: d } = s;
  if (!ctx || !canvas || !d) return;
  const dpr = canvas.width / Math.max(1, d.width);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, d.width, canvas.height / dpr);
  const deepest = Math.max(1, ...d.base);

  ctx.save();
  if (theme === "dark") {
    ctx.shadowColor = "rgba(186,230,253,0.55)";
    ctx.shadowBlur = 6;
  }
  ctx.beginPath();
  if (s.kind === "banner") {
    // Snow lying on the strip's bottom edge: a wavy top, flat underneath.
    ctx.moveTo(0, s.edge);
    contour(ctx, d, (h) => s.edge - h, false);
    ctx.lineTo(d.width, s.edge);
    ctx.closePath();
    ctx.fillStyle = bankFill(ctx, theme, s.edge - deepest, s.edge);
  } else {
    // Snow on a frame's top edge, seen from the front: hanging over it, wavy below.
    ctx.moveTo(0, 0);
    ctx.lineTo(d.width, 0);
    contour(ctx, d, (h) => h, true);
    ctx.closePath();
    ctx.fillStyle = bankFill(ctx, theme, 0, deepest);
  }
  ctx.fill();
  ctx.restore();

  // The wavy edge: a thin cold shadow (light theme), a bright rim on top of it.
  ctx.beginPath();
  if (s.kind === "banner") {
    ctx.moveTo(0, s.edge);
    contour(ctx, d, (h) => s.edge - h, false);
  } else {
    ctx.moveTo(d.width, 0);
    contour(ctx, d, (h) => h, true);
  }
  if (theme === "light") {
    ctx.save();
    ctx.translate(0, s.kind === "banner" ? 0 : 0.6);
    ctx.strokeStyle = "rgba(148,163,184,0.35)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 0.6;
  ctx.stroke();

  for (const c of d.icicles) {
    if (c.growth <= 0) continue;
    const top = s.kind === "banner" ? s.edge : heightAt(d, c.x);
    drawIcicle(ctx, theme, c.x, top, c.length * c.growth, c.width * (0.5 + 0.5 * c.growth));
  }
}

// ── The field ────────────────────────────────────────────────────────────────

export interface DriftField {
  /** One step of the shared loop: the pointer's path since the last frame, then settling and drawing. */
  frame(samples: readonly PointerSample[], dt: number, now: number): void;
  setTheme(theme: Theme): void;
  /** Re-measure everything (a window resize, a DPR change). */
  relayout(): void;
  destroy(): void;
}

export function createDriftField(theme: Theme, on: DriftCallbacks): DriftField {
  const surfaces = new Map<HTMLElement, Surface>();
  let current = theme;

  const mount = (s: Surface) => {
    const canvas = document.createElement("canvas");
    canvas.setAttribute(LAYER_ATTR, s.kind);
    canvas.setAttribute("aria-hidden", "true");
    const style = canvas.style;
    style.position = "absolute";
    style.pointerEvents = "none";
    style.left = "0";
    style.top = "0";
    style.width = "100%";
    if (s.kind === "banner") {
      // Above the sticky header (z-50) its icicles hang over; under popups (z-60+) and dialogs.
      style.zIndex = "51";
      document.body.appendChild(canvas);
    } else {
      // Hero and promo frames are their own stacking context (`isolate`), so
      // this stays inside them. A card is not: there it stays at its own level,
      // under the card's badges and anything sticky.
      if (s.kind !== "card") style.zIndex = "20";
      s.el.appendChild(canvas);
    }
    s.canvas = canvas;
    s.ctx = canvas.getContext("2d");
    s.stale = true;
  };

  const measure = (s: Surface) => {
    if (!s.canvas) return;
    s.stale = false;
    const el = s.el;
    const width = s.kind === "banner" ? el.getBoundingClientRect().width : el.clientWidth;
    if (!width) return;
    if (!s.drift || Math.abs(s.drift.width - width) > 1) {
      const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      s.drift = buildDrift(s.kind, width, radius);
    }
    const d = s.drift;
    const deepest = Math.max(...d.base);
    s.edge = s.kind === "banner" ? Math.ceil(deepest) + 1 : 0;
    const height = Math.ceil((s.kind === "banner" ? s.edge : deepest) + d.icicles.reduce((m, c) => Math.max(m, c.length), 0) + 3);
    const dpr = dprNow();
    s.canvas.width = Math.round(width * dpr);
    s.canvas.height = Math.round(height * dpr);
    s.canvas.style.height = `${height}px`;
    if (s.kind === "banner") {
      const r = el.getBoundingClientRect();
      s.canvas.style.width = `${r.width}px`;
      s.canvas.style.left = `${r.left + window.scrollX}px`;
      s.canvas.style.top = `${r.bottom + window.scrollY - s.edge}px`;
    }
    s.dirty = true;
  };

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const s = surfaces.get(entry.target as HTMLElement);
        if (!s) continue;
        s.near = entry.isIntersecting;
        if (s.near && !s.canvas) mount(s);
      }
    },
    { rootMargin: "150px 0px" },
  );
  const ro = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const s = surfaces.get(entry.target as HTMLElement);
      if (s) s.stale = true;
    }
  });

  const drop = (s: Surface) => {
    io.unobserve(s.el);
    ro.unobserve(s.el);
    s.canvas?.remove();
    surfaces.delete(s.el);
  };

  const scan = () => {
    for (const s of surfaces.values()) if (!s.el.isConnected) drop(s);
    for (const el of document.querySelectorAll<HTMLElement>("[data-snow]")) {
      const kind = el.dataset.snow;
      if (surfaces.has(el) || !isDriftKind(kind)) continue;
      surfaces.set(el, { el, kind, canvas: null, ctx: null, drift: null, near: false, dirty: false, stale: true, edge: 0, lastBurst: 0 });
      io.observe(el);
      ro.observe(el);
    }
  };

  // New surfaces (a client-side navigation, the next page of a catalog, the
  // live announcement replacing the default one): looked for once things settle.
  let scanTimer = 0;
  const mo = new MutationObserver(() => {
    if (!scanTimer)
      scanTimer = window.setTimeout(() => {
        scanTimer = 0;
        scan();
      }, 250);
  });
  mo.observe(document.body, { childList: true, subtree: true });
  scan();

  /** Visible on screen (not hidden by the closed-sidebar fade, a collapsed parent…). */
  const shown = (el: HTMLElement) =>
    typeof el.checkVisibility === "function" ? el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) : true;

  const touch = (s: Surface, p: PointerSample, rects: Map<Surface, DOMRect>, now: number) => {
    const d = s.drift;
    if (!d || !s.canvas) return;
    let rect = rects.get(s);
    if (!rect) {
      rect = s.el.getBoundingClientRect();
      rects.set(s, rect);
    }
    if (p.x < rect.left || p.x > rect.right) return;
    const speed = Math.hypot(p.vx, p.vy);
    let x: number;
    let y: number;
    let hangs: (x: number) => number;
    if (s.kind === "banner") {
      // Measured from the strip's bottom edge: snow above it, icicles below.
      x = p.x - rect.left;
      y = p.y - rect.bottom;
      if (y < -heightAt(d, x) - 12 || y > 18) return;
      hangs = () => 0;
    } else {
      x = p.x - rect.left - s.el.clientLeft;
      y = p.y - rect.top - s.el.clientTop;
      if (y < -6 || y > d.reach + 14) return;
      hangs = (at) => heightAt(d, at);
    }
    if (!shown(s.el)) return;

    if (speed >= ICICLE_BREAK_SPEED) {
      const icicle = icicleAt(d, x, y, hangs);
      if (icicle) {
        icicle.growth = 0;
        d.touchedAt = now;
        const top = s.kind === "banner" ? rect.bottom : rect.top + s.el.clientTop + heightAt(d, icicle.x);
        on.icicle(rect.left + icicle.x, top, icicle.length, icicle.width, p.vx);
        s.dirty = true;
      }
    }
    const onBank = s.kind === "banner" ? y <= 2 : y <= heightAt(d, x) + 10;
    if (!onBank) return;
    const moved = sweep(d, x, speed / 1.2, now);
    if (moved > 0.05) s.dirty = true;
    if (moved > 0.6 && now - s.lastBurst > 45) {
      s.lastBurst = now;
      on.powder(p.x, p.y, p.vx);
    }
  };

  return {
    frame(samples, dt, now) {
      if (samples.length) {
        const rects = new Map<Surface, DOMRect>();
        const live = [...surfaces.values()].filter((s) => s.near && s.canvas && s.drift);
        if (live.length) {
          // The pointer's path, filled in so a fast swipe sweeps all the way along.
          for (let k = 0; k < samples.length; k++) {
            const p = samples[k];
            const prev = k ? samples[k - 1] : null;
            const steps = prev ? Math.min(60, Math.floor(Math.hypot(p.x - prev.x, p.y - prev.y) / PATH_STEP)) : 0;
            for (let j = 1; j <= steps + 1; j++) {
              const f = j / (steps + 1);
              const q = prev && j <= steps ? { ...p, x: prev.x + (p.x - prev.x) * f, y: prev.y + (p.y - prev.y) * f } : p;
              for (const s of live) touch(s, q, rects, now);
            }
          }
        }
      }
      for (const s of surfaces.values()) {
        if (s.drift?.touchedAt && regrow(s.drift, dt, now)) s.dirty = true;
        if (!s.near || !s.canvas) continue;
        if (s.stale) measure(s);
        if (s.dirty) {
          s.dirty = false;
          drawSurface(s, current);
        }
      }
    },
    setTheme(theme) {
      current = theme;
      for (const s of surfaces.values()) s.dirty = true;
    },
    relayout() {
      for (const s of surfaces.values()) s.stale = true;
    },
    destroy() {
      window.clearTimeout(scanTimer);
      mo.disconnect();
      io.disconnect();
      ro.disconnect();
      for (const s of surfaces.values()) s.canvas?.remove();
      surfaces.clear();
      // Anything left over from a surface that was replaced mid-flight.
      for (const el of document.querySelectorAll(`[${LAYER_ATTR}]`)) el.remove();
    },
  };
}
