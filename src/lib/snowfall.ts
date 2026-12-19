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

/** A few slow-turning six-armed crystals among them (counted on top). */
export function crystalCount(width: number): number {
  return width < PHONE_MAX_WIDTH ? 4 : 7;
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
  light: [0.55, 0.85],
  dark: [0.4, 0.75],
};

/** dot: a crisp round flake; bokeh: a soft, out-of-focus disc; crystal: a six-armed star. */
export type FlakeShape = "dot" | "bokeh" | "crystal";

interface Layer {
  /** Share of the flakes in this layer. */
  share: number;
  radius: [number, number];
  /** Fall speed, CSS px per second. */
  speed: [number, number];
  /** Sideways sway amplitude, CSS px. */
  sway: [number, number];
  shape: FlakeShape;
}

/** Far: tiny and slow. Middle. Near: a few larger, soft bokeh flakes. */
export const LAYERS: readonly Layer[] = [
  { share: 0.5, radius: [1.1, 1.8], speed: [14, 24], sway: [6, 14], shape: "dot" },
  { share: 0.35, radius: [1.9, 2.8], speed: [24, 38], sway: [10, 20], shape: "dot" },
  { share: 0.15, radius: [3, 4.4], speed: [36, 52], sway: [14, 26], shape: "bokeh" },
];

/** The crystals drift in the middle distance, slowly turning. */
export const CRYSTAL_LAYER: Layer = { share: 0, radius: [3.6, 5.6], speed: [20, 32], sway: [10, 18], shape: "crystal" };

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
  shape: FlakeShape;
  /** Turn (radians) and how fast it turns (radians per second); crystals only. */
  angle: number;
  spin: number;
}

const between = (random: () => number, [low, high]: readonly [number, number]) => low + random() * (high - low);

/** Which layer the i-th of n round flakes belongs to, by the layers' shares. */
export function layerOf(i: number, n: number): Layer {
  let edge = 0;
  for (const layer of LAYERS) {
    edge += layer.share * n;
    if (i < edge) return layer;
  }
  return LAYERS[LAYERS.length - 1];
}

/**
 * One flake. `i` < `n` picks a round flake from the layers; past `n` it is a
 * crystal. `anywhere` scatters it over the whole screen (the first frame, so
 * the snow is already falling rather than arriving as a line); otherwise it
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
  const layer = i < n ? layerOf(i, n) : CRYSTAL_LAYER;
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
    shape: layer.shape,
    angle: random() * Math.PI,
    spin: (random() - 0.5) * 0.8,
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
  flake.angle += flake.spin * dt;
  // Off one side: come back in on the other, so the edges never empty out.
  const margin = flake.sway + flake.r * 4;
  if (flake.x < -margin) flake.x += width + margin * 2;
  else if (flake.x > width + margin) flake.x -= width + margin * 2;
  return flake.y - flake.r * 4 <= height;
}

/** How far around the pointer its "wind" reaches, CSS px. */
export const GUST_RADIUS = 110;

/**
 * The pointer's wind: a flake within GUST_RADIUS of a moving pointer drifts
 * away from it, more the closer and the faster the pointer (`speed`, CSS px
 * per ms). Returns the push (dx, dy) for `dt` seconds.
 */
export function gust(dx: number, dy: number, speed: number, dt: number): [number, number] {
  const d = Math.hypot(dx, dy);
  if (!speed || d >= GUST_RADIUS || d < 0.001) return [0, 0];
  const force = (1 - d / GUST_RADIUS) ** 2 * Math.min(speed, 2.5) * 70 * dt;
  return [(dx / d) * force, (dy / d) * force * 0.5];
}

export interface Powder {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  /** Seconds left, and the whole life (for the fade). */
  life: number;
  span: number;
}

/**
 * The sparkling powder a sweep throws: 6–10 grains from the pointer, flung
 * the way it moves (`vx`, CSS px per ms) and up a little, then falling.
 */
export function powderBurst(x: number, y: number, vx: number, random: () => number = Math.random): Powder[] {
  const count = 6 + Math.floor(random() * 5);
  const push = Math.max(-1.5, Math.min(1.5, vx)) * 60;
  return Array.from({ length: count }, () => {
    const span = 0.9 + random() * 0.9;
    return {
      x: x + (random() - 0.5) * 10,
      y: y + (random() - 0.5) * 6,
      vx: push + (random() - 0.5) * 70,
      vy: -30 - random() * 50,
      r: 0.8 + random() * 1.6,
      life: span,
      span,
    };
  });
}

/** Powder falls under light gravity, drags in the air, drifts with the wind. Returns false when spent. */
export function stepPowder(p: Powder, dt: number, seconds: number): boolean {
  p.vy += 140 * dt;
  p.vx *= 1 - Math.min(1, 1.8 * dt);
  p.x += (p.vx + wind(seconds) * 2) * dt;
  p.y += p.vy * dt;
  p.life -= dt;
  return p.life > 0;
}

/** Most grains in the air at once: a frantic pointer cannot pile up work. */
export const MAX_POWDER = 180;
