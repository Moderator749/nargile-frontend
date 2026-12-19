"use client";

import { useEffect, useRef, useState } from "react";

import { createDriftField, type PointerSample } from "@/components/layout/snowDrifts";
import {
  crystalCount,
  flakeCount,
  gust,
  makeFlake,
  MAX_POWDER,
  powderBurst,
  SNOW_COLORS,
  stepFlake,
  stepPowder,
  swayedX,
  type Flake,
  type FlakeShape,
  type Powder,
  type Theme,
} from "@/lib/snowfall";
import { getResolvedTheme, subscribeTheme } from "@/lib/theme";

/** Sharper than this buys nothing for soft discs and costs fill rate on 3× phones. */
const MAX_DPR = 2;
/** Sprite resolution: drawn scaled down, so it stays smooth at any size. */
const SPRITE = 64;
/** A frame after a long pause (a backgrounded tab) is not a leap across the screen. */
const MAX_STEP = 0.05;
/** A pointer still for this long has no wind. */
const STILL_MS = 120;

const hex = (color: string, alpha: number) =>
  `${color}${Math.round(Math.max(0, Math.min(1, alpha)) * 255)
    .toString(16)
    .padStart(2, "0")}`;

/**
 * One stamp per colour and shape, drawn once and stamped each frame (cheaper
 * than a gradient per flake). On the light theme every flake gets a white
 * heart and a faint cold rim, so it reads on a white page; on the dark theme
 * the colour alone does.
 */
function sprite(color: string, shape: FlakeShape, theme: Theme): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SPRITE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const half = SPRITE / 2;
  if (shape === "crystal") {
    ctx.translate(half, half);
    ctx.lineCap = "round";
    const arm = half * 0.82;
    const draw = (stroke: string, width: number) => {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      for (let k = 0; k < 6; k++) {
        ctx.save();
        ctx.rotate((k * Math.PI) / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -arm);
        // Two little branches on each arm.
        for (const [at, len] of [
          [0.45, 0.22],
          [0.7, 0.16],
        ]) {
          ctx.moveTo(0, -arm * at);
          ctx.lineTo(-arm * len, -arm * (at + len));
          ctx.moveTo(0, -arm * at);
          ctx.lineTo(arm * len, -arm * (at + len));
        }
        ctx.stroke();
        ctx.restore();
      }
    };
    if (theme === "light") draw("rgba(148,163,184,0.45)", 6.5);
    draw(color, 4);
    draw("rgba(255,255,255,0.9)", 1.6);
    return canvas;
  }
  const g = ctx.createRadialGradient(half, half, 0, half, half, half);
  const heart = theme === "light" ? "#FFFFFF" : color;
  if (shape === "bokeh") {
    g.addColorStop(0, hex(heart, 0.9));
    g.addColorStop(0.35, hex(color, 0.75));
    g.addColorStop(0.62, hex(color, 0.4));
    g.addColorStop(1, hex(color, 0));
  } else {
    g.addColorStop(0, hex(heart, 1));
    g.addColorStop(0.3, hex(color, 1));
    g.addColorStop(0.5, hex(color, 0.95));
    g.addColorStop(0.62, theme === "light" ? "rgba(148,163,184,0.35)" : hex(color, 0.3));
    g.addColorStop(1, hex(color, 0));
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SPRITE, SPRITE);
  return canvas;
}

/** A sweep's powder grain: a white spark with an icy halo (a faint cold one on the light theme). */
function glint(theme: Theme): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SPRITE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const half = SPRITE / 2;
  const g = ctx.createRadialGradient(half, half, 0, half, half, half);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.22, "rgba(255,255,255,0.95)");
  g.addColorStop(0.5, theme === "light" ? "rgba(147,197,253,0.4)" : "rgba(224,242,254,0.35)");
  g.addColorStop(1, "rgba(224,242,254,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SPRITE, SPRITE);
  return canvas;
}

function sprites(theme: Theme) {
  const colors = SNOW_COLORS[theme];
  return {
    dot: colors.map((c) => sprite(c, "dot", theme)),
    bokeh: colors.map((c) => sprite(c, "bokeh", theme)),
    crystal: colors.map((c) => sprite(c, "crystal", theme)),
    // The powder a sweep throws: a bright glint fading out, no rim.
    powder: glint(theme),
  };
}

/** Drawn size of each shape for its radius. */
const SIZE: Record<FlakeShape, number> = { dot: 2.6, bokeh: 4, crystal: 2.8 };

interface FallingIcicle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  length: number;
  width: number;
  age: number;
}

function drawFallingIcicle(ctx: CanvasRenderingContext2D, c: FallingIcicle) {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(c.angle);
  // A brief glint as it snaps, then it fades on the way down.
  ctx.globalAlpha = Math.max(0, Math.min(1, 1.4 - c.age));
  if (c.age < 0.3) {
    ctx.shadowColor = "rgba(224,242,254,0.95)";
    ctx.shadowBlur = 12 * (1 - c.age / 0.3);
  }
  const g = ctx.createLinearGradient(0, 0, 0, c.length);
  g.addColorStop(0, "rgba(255,255,255,0.95)");
  g.addColorStop(0.5, "rgba(224,242,254,0.7)");
  g.addColorStop(1, "rgba(186,230,253,0.25)");
  ctx.beginPath();
  ctx.moveTo(-c.width / 2, 0);
  ctx.quadraticCurveTo(-c.width / 4, c.length * 0.55, 0, c.length);
  ctx.quadraticCurveTo(c.width / 4, c.length * 0.55, c.width / 2, 0);
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
}

/**
 * The snowfall and its little game: a fixed, click-through canvas over the
 * viewport (no layout box, so no layout shift), driven by one
 * requestAnimationFrame loop that also drives the drifts and icicles on the
 * page (snowDrifts). The pointer is read from passive listeners only, so no
 * click, tap or scroll is ever held up: it blows the flakes aside, sweeps the
 * drifts into powder and snaps icicles. It pauses while the tab is hidden,
 * rescales crisply on resize and on a DPR change, and follows the theme toggle.
 * Loaded by SnowEffect, which decides whether it should run at all.
 */
export default function SnowCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let theme: Theme = getResolvedTheme();
    let stamps = sprites(theme);
    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    let rounds = 0;
    const powder: Powder[] = [];
    const falling: FallingIcicle[] = [];
    let raf = 0;
    let last = 0;
    let seconds = 0;

    // The pointer: every position since the last frame, and the latest one.
    const samples: PointerSample[] = [];
    let pointer: PointerSample | null = null;
    const record = (x: number, y: number, t: number) => {
      const prev = pointer;
      const dt = prev ? Math.max(1, t - prev.t) : 16;
      // Velocity, smoothed a little so one jittery event does not count as a flick.
      const vx = prev && dt < 100 ? (prev.vx + (x - prev.x) / dt) / 2 : 0;
      const vy = prev && dt < 100 ? (prev.vy + (y - prev.y) / dt) / 2 : 0;
      pointer = { x, y, vx, vy, t };
      if (samples.length < 48) samples.push(pointer);
    };
    const onPointer = (e: PointerEvent) => record(e.clientX, e.clientY, e.timeStamp);
    // A phone scrolling: pointer events stop (pointercancel), touch moves go on.
    const onTouch = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) record(t.clientX, t.clientY, e.timeStamp);
    };

    const field = createDriftField(theme, {
      powder(x, y, vx) {
        if (powder.length < MAX_POWDER) powder.push(...powderBurst(x, y, vx));
      },
      icicle(x, y, length, width, vx) {
        falling.push({ x, y, vx: vx * 40, vy: 20, angle: 0, spin: (Math.random() - 0.5) * 2 + vx * 0.8, length, width, age: 0 });
      },
    });

    const fit = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = flakeCount(w);
      const total = n + crystalCount(w);
      if (flakes.length !== total) {
        // First fit, or across the phone/desktop line: a fresh, scattered set.
        rounds = n;
        flakes = Array.from({ length: total }, (_, i) => makeFlake(i, n, w, h, theme, true));
      } else if (width && height) {
        // Same set, stretched to the new box, so nothing jumps or bunches.
        for (const f of flakes) {
          f.x *= w / width;
          f.y *= h / height;
        }
      }
      width = w;
      height = h;
    };

    let step = 0;
    const draw = (now: number) => {
      ctx.clearRect(0, 0, width, height);
      const moving = pointer && now - pointer.t < STILL_MS ? Math.hypot(pointer.vx, pointer.vy) : 0;
      const n = flakes.length;
      for (let i = 0; i < n; i++) {
        const f = flakes[i];
        if (moving && pointer) {
          const [dx, dy] = gust(swayedX(f, seconds) - pointer.x, f.y - pointer.y, moving, step);
          f.x += dx;
          f.y += dy;
        }
        if (!stepFlake(f, step, seconds, width, height)) {
          flakes[i] = makeFlake(i, rounds, width, height, theme, false);
          continue;
        }
        const set = stamps[f.shape];
        const size = f.r * SIZE[f.shape];
        const x = swayedX(f, seconds);
        ctx.globalAlpha = f.alpha;
        if (f.shape === "crystal") {
          ctx.save();
          ctx.translate(x, f.y);
          ctx.rotate(f.angle);
          ctx.drawImage(set[f.color % set.length], -size / 2, -size / 2, size, size);
          ctx.restore();
        } else {
          ctx.drawImage(set[f.color % set.length], x - size / 2, f.y - size / 2, size, size);
        }
      }

      for (let i = powder.length - 1; i >= 0; i--) {
        const p = powder[i];
        if (!stepPowder(p, step, seconds)) {
          powder.splice(i, 1);
          continue;
        }
        const size = p.r * 3.4;
        ctx.globalAlpha = Math.min(1, (p.life / p.span) * 1.6) * 0.95;
        ctx.drawImage(stamps.powder, p.x - size / 2, p.y - size / 2, size, size);
      }
      ctx.globalAlpha = 1;

      for (let i = falling.length - 1; i >= 0; i--) {
        const c = falling[i];
        c.age += step;
        c.vy += 1100 * step;
        c.x += c.vx * step;
        c.y += c.vy * step;
        c.angle += c.spin * step;
        if (c.age > 1.4 || c.y > height + 40) {
          falling.splice(i, 1);
          continue;
        }
        drawFallingIcicle(ctx, c);
      }
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      step = last ? Math.min(MAX_STEP, (now - last) / 1000) : 0;
      last = now;
      seconds += step;
      field.frame(samples, step, now);
      samples.length = 0;
      draw(now);
    };

    const play = () => {
      if (raf || document.hidden) return;
      last = 0;
      raf = requestAnimationFrame(frame);
    };
    const pause = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const onVisibility = () => (document.hidden ? pause() : play());

    // Resizes come in bursts (a phone's URL bar, a dragged window): one refit per frame.
    let refit = 0;
    const onResize = () => {
      if (!refit)
        refit = requestAnimationFrame(() => {
          refit = 0;
          fit();
          field.relayout();
        });
    };
    // A DPR change fires no resize in every browser: watch the current ratio.
    let dprQuery: MediaQueryList | null = null;
    const watchDpr = () => {
      dprQuery?.removeEventListener("change", onDpr);
      dprQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
      dprQuery.addEventListener("change", onDpr);
    };
    function onDpr() {
      watchDpr();
      onResize();
    }

    const unsubscribeTheme = subscribeTheme(() => {
      theme = getResolvedTheme();
      stamps = sprites(theme);
      field.setTheme(theme);
    });

    fit();
    watchDpr();
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("touchmove", onTouch, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    play();
    // Fade in over a second, rather than snow appearing all at once.
    const reveal = requestAnimationFrame(() => setShown(true));

    return () => {
      pause();
      cancelAnimationFrame(refit);
      cancelAnimationFrame(reveal);
      unsubscribeTheme();
      field.destroy();
      dprQuery?.removeEventListener("change", onDpr);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("touchmove", onTouch);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      // Over the page, but under everything that floats: the WhatsApp button
      // (z-40), the cookie banner and the phone's tab bar (z-50), popups (z-60+)
      // and the native dialogs' top layer. It never catches a click.
      className={`pointer-events-none fixed inset-0 z-[35] h-full w-full transition-opacity duration-1000 ease-out ${
        shown ? "opacity-100" : "opacity-0"
      }`}
    />
  );
}
