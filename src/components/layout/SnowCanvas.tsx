"use client";

import { useEffect, useRef, useState } from "react";

import { flakeCount, makeFlake, SNOW_COLORS, stepFlake, swayedX, type Flake, type Theme } from "@/lib/snowfall";
import { getResolvedTheme, subscribeTheme } from "@/lib/theme";

/** Sharper than this buys nothing for soft discs and costs fill rate on 3× phones. */
const MAX_DPR = 2;
/** Sprite resolution: drawn scaled down, so it stays smooth at any size. */
const SPRITE = 64;
/** A frame after a long pause (a backgrounded tab) is not a leap across the screen. */
const MAX_STEP = 0.05;

/**
 * One soft disc per colour, drawn once and stamped each frame (cheaper than
 * a gradient per flake). A crystal keeps a firm core with a faint halo; a
 * front-layer bokeh flake is out of focus all the way.
 */
function sprite(color: string, bokeh: boolean): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SPRITE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const half = SPRITE / 2;
  const g = ctx.createRadialGradient(half, half, 0, half, half, half);
  const fade = (alpha: number) =>
    `${color}${Math.round(alpha * 255)
      .toString(16)
      .padStart(2, "0")}`;
  if (bokeh) {
    g.addColorStop(0, fade(0.85));
    g.addColorStop(0.45, fade(0.55));
    g.addColorStop(1, fade(0));
  } else {
    g.addColorStop(0, fade(1));
    g.addColorStop(0.42, fade(1));
    g.addColorStop(0.6, fade(0.35));
    g.addColorStop(1, fade(0));
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SPRITE, SPRITE);
  return canvas;
}

function sprites(theme: Theme) {
  const colors = SNOW_COLORS[theme];
  return { crystal: colors.map((c) => sprite(c, false)), bokeh: colors.map((c) => sprite(c, true)) };
}

/**
 * The snowfall itself: a fixed, click-through canvas over the viewport (no
 * layout box, so no layout shift), driven by requestAnimationFrame. It pauses
 * while the tab is hidden, rescales crisply on resize and on a DPR change
 * (zoom, a window moved to another screen) and follows the theme toggle.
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
    let raf = 0;
    let last = 0;
    let seconds = 0;

    const fit = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = flakeCount(w);
      if (flakes.length !== n) {
        // First fit, or across the phone/desktop line: a fresh, scattered set.
        flakes = Array.from({ length: n }, (_, i) => makeFlake(i, n, w, h, theme, true));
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
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const n = flakes.length;
      for (let i = 0; i < n; i++) {
        const f = flakes[i];
        if (!stepFlake(f, step, seconds, width, height)) {
          flakes[i] = makeFlake(i, n, width, height, theme, false);
          continue;
        }
        const set = f.bokeh ? stamps.bokeh : stamps.crystal;
        const size = f.r * (f.bokeh ? 4 : 2.6);
        ctx.globalAlpha = f.alpha;
        ctx.drawImage(set[f.color % set.length], swayedX(f, seconds) - size / 2, f.y - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      step = last ? Math.min(MAX_STEP, (now - last) / 1000) : 0;
      last = now;
      seconds += step;
      draw();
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
    });

    fit();
    watchDpr();
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);
    play();
    // Fade in over a second, rather than snow appearing all at once.
    const reveal = requestAnimationFrame(() => setShown(true));

    return () => {
      pause();
      cancelAnimationFrame(refit);
      cancelAnimationFrame(reveal);
      unsubscribeTheme();
      dprQuery?.removeEventListener("change", onDpr);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      // Above the page and its sticky header (z-50), below every popup (z-60+)
      // and the native dialogs' top layer; never catches a click.
      className={`pointer-events-none fixed inset-0 z-[55] h-full w-full transition-opacity duration-1000 ease-out ${
        shown ? "opacity-100" : "opacity-0"
      }`}
    />
  );
}
