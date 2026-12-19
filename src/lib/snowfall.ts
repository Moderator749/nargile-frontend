// "Yılbaşı Kar Efekti": the storefront's seasonal snowfall, as plain numbers
// (no DOM, no imports), so `npm test` can check it and the canvas component
// (components/layout/SnowEffect) only draws what this decides.

/**
 * Where a shopper reviews the basket or pays (the PayTR / 3D Secure frame
 * lives on the basket and on Cari Ödeme), with the locale already stripped:
 * nothing drifts over those steps.
 */
export const SNOW_HIDDEN_ON = ["/cart", "/sepet", "/checkout", "/odeme", "/order", "/account/cari-payment"];

export function snowHiddenOn(path: string): boolean {
  return SNOW_HIDDEN_ON.some((p) => path === p || path.startsWith(`${p}/`));
}

/** Below this width the page is a phone's: fewer flakes. */
export const PHONE_MAX_WIDTH = 768;

/** ~40 on a desktop, ~22 on a phone: a dusting, never a curtain. */
export function flakeCount(width: number): number {
  return width < PHONE_MAX_WIDTH ? 22 : 40;
}

export type Theme = "light" | "dark";

/**
 * Light theme: the site is mostly white, so pure white flakes would vanish.
 * Ice blue and cold silver, which also read on the red top band and photos.
 * Dark theme: soft white and silver.
 */
export const SNOW_COLORS: Record<Theme, readonly string[]> = {
  light: ["#93C5FD", "#BFDBFE", "#CBD5E1"],
  dark: ["#FFFFFF", "#E2E8F0"],
};

/** Opacity range per theme (light needs the stronger end to be seen at all). */
export const SNOW_ALPHA: Record<Theme, readonly [number, number]> = {
  light: [0.4, 0.75],
  dark: [0.35, 0.7],
};

interface Layer {
  /** Share of the flakes in this layer. */
  share: number;
  radius: [number, number];
  /** Fall speed, CSS px per second. */
  speed: [number, number];
  /** Sideways sway amplitude, CSS px. */
  sway: [number, number];
  /** A soft, out-of-focus disc (front layer) rather than a crisp crystal. */
  bokeh: boolean;
}

/** Far: tiny and slow. Middle. Near: a few larger, soft bokeh flakes. */
export const LAYERS: readonly Layer[] = [
  { share: 0.5, radius: [1.1, 1.8], speed: [14, 24], sway: [6, 14], bokeh: false },
  { share: 0.35, radius: [1.9, 2.8], speed: [24, 38], sway: [10, 20], bokeh: false },
  { share: 0.15, radius: [3, 4.4], speed: [36, 52], sway: [14, 26], bokeh: true },
];

export interface Flake {
  /** Resting x the sway swings around, CSS px. */
  x: number;
  y: number;
  r: number;
  speed: number;
  sway: number;
  /** Sway frequency, radians per second, and phase. */
  freq: number;
  phase: number;
  alpha: number;
  /** Index into the theme's colours (taken modulo their count). */
  color: number;
  bokeh: boolean;
}

const between = (random: () => number, [low, high]: readonly [number, number]) => low + random() * (high - low);

/** Which layer the i-th of n flakes belongs to, by the layers' shares. */
export function layerOf(i: number, n: number): Layer {
  let edge = 0;
  for (const layer of LAYERS) {
    edge += layer.share * n;
    if (i < edge) return layer;
  }
  return LAYERS[LAYERS.length - 1];
}

/**
 * One flake. `anywhere` scatters it over the whole screen (the first frame,
 * so the snow is already falling rather than arriving as a line); otherwise it
 * starts just above the top edge.
 */
export function makeFlake(
  i: number,
  n: number,
  width: number,
  height: number,
  theme: Theme,
  anywhere: boolean,
  random: () => number = Math.random,
): Flake {
  const layer = layerOf(i, n);
  const r = between(random, layer.radius);
  return {
    x: random() * width,
    y: anywhere ? random() * height : -r * 4 - random() * 40,
    r,
    speed: between(random, layer.speed),
    sway: between(random, layer.sway),
    freq: 0.35 + random() * 0.5,
    phase: random() * Math.PI * 2,
    alpha: between(random, SNOW_ALPHA[theme]),
    color: Math.floor(random() * 6),
    bokeh: layer.bokeh,
  };
}

/** A whisper of wind: a slow drift to one side that eases back and forth. */
export function wind(seconds: number): number {
  return Math.sin(seconds * 0.07) * 6;
}

/** Where the flake is drawn at `seconds`: its resting x, swayed by a sine wave. */
export function swayedX(flake: Flake, seconds: number): number {
  return flake.x + Math.sin(seconds * flake.freq + flake.phase) * flake.sway;
}

/**
 * Move a flake on by `dt` seconds. Returns false once it has fallen past the
 * bottom (the caller recycles it at the top).
 */
export function stepFlake(flake: Flake, dt: number, seconds: number, width: number, height: number): boolean {
  flake.y += flake.speed * dt;
  flake.x += wind(seconds) * dt * (flake.r / 3);
  // Off one side: come back in on the other, so the edges never empty out.
  const margin = flake.sway + flake.r * 4;
  if (flake.x < -margin) flake.x += width + margin * 2;
  else if (flake.x > width + margin) flake.x -= width + margin * 2;
  return flake.y - flake.r * 4 <= height;
}
