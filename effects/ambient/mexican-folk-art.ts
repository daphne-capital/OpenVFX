import { bump, clamp01, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { folkBody, folkDots } from '../../shapes/ambient-folk-art.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'size' | 'dotSize' | 'fillTime' | 'order' | 'swell' | 'stagger' | 'squash' | 'glints' | 'wood';

/** Whole length of the effect in seconds. The fill takes `fillTime` of it, after a short wait. */
const LENGTH = 3.4;
/** Seconds before the first dot is set: the bare figure waits. */
const WAIT = 0.35;
/** Seconds the dots take to shrink away at the end. */
const LEAVE = 0.55;

function paint(fx: Fx<Params>): void {
  const S = fx.p.size;
  const F = fx.p.fillTime;
  const n = fx.intensity;
  const flat = fx.look.solid > 0;
  // Hard-edged themes enlarge small marks so they read: the same goes for the dots, by half the theme's chunk.
  const cell = fx.p.dotSize * Math.sqrt(fx.look.chunk);
  const doneAt = WAIT + F;
  const progress = (u: number): number => clamp01((u * LENGTH - WAIT) / F);
  const leave = (u: number): number => clamp01((u * LENGTH - (LENGTH - LEAVE - 0.3)) / LEAVE);
  // Everything is already gone when the leave ends; the quads are dropped then, so none is left behind at full strength.
  const gone = (u: number): number => clamp01((1 - leave(u)) / 0.12);
  const shared = {
    cell, squash: fx.p.squash, order: fx.p.order, stagger: fx.p.stagger, swell: fx.p.swell, grow: 0.22, of: 3, settle: 1,
  };

  // ---- The bare carved figure waits: it swells into place, then is left to the dots.
  fx.shape(folkBody, {
    name: 'body', size: S, color: 'secondary', color2: 'accent', color3: 'secondary', glow: 0.4, alpha: gone,
    p: { squash: fx.p.squash, tone: fx.p.wood, grow: (u) => ramp(0.7, 1, ease.outBack)(clamp01((u * LENGTH) / 0.35)) * Math.max(0, 1 - 1.3 * ease.in(leave(u))) },
  });

  // ---- The brush sets dots, each one swelling into a bright ring. Three layers take the dots in turn, so the
  // ring colours alternate: the main colour, the second and the accent.
  const dots = [
    { pick: 0, color: 'primary', centre: 'core' },
    { pick: 1, color: 'accent', centre: 'core' },
    { pick: 2, color: 'accent', centre: 'primary' },
  ] as const;
  for (const d of dots) {
    fx.shape(folkDots, {
      name: 'dots', size: S, color: d.color, color2: d.centre, color3: d.color, glow: 0.6, alpha: gone,
      p: { ...shared, pick: d.pick, progress, leave },
    });
  }

  // ---- Glints of paint flicker above the figure while it is filled, and a last ring runs over it when the final
  // patch is covered.
  fx.sprites({
    name: 'glints', sprite: 'flare', at: WAIT, count: fx.p.glints * n, emit: F, life: [0.3, 0.55], from: { shape: 'disc', r: S * 0.8 },
    speed: [0.1, 0.5], size: [0.07, 0.13], sizeOver: bump(0.4), spin: [-2, 2], color: ['core', 'accent', 'primary'], glow: 1,
  });
  fx.sprites({
    name: 'glints', sprite: 'flare', at: doneAt, count: fx.p.glints * 1.2 * n, emit: 0.08, life: [0.4, 0.7], from: { shape: 'ring', r: S * 0.85 },
    speed: [0.8, 2], drag: 2.5, size: [0.09, 0.16], sizeOver: fall(0.3), color: ['core', 'secondary', 'primary'], glow: 1,
  });
  if (flat) {
    fx.shape(solidRing, {
      name: 'flash', at: doneAt, dur: 0.45, size: S * 1.7, color: 'primary', color2: 'core', glow: 0,
      p: { radius: ramp(0.35, 0.85, ease.outCubic), width: ramp(0.12, 0.02, ease.out) },
    });
  } else {
    fx.shape(ring, {
      name: 'flash', at: doneAt, dur: 0.45, size: S * 1.7, color: 'primary', color2: 'core', glow: 0.9, alpha: fall(0.2, ease.out),
      p: { radius: ramp(0.35, 0.85, ease.outCubic), width: ramp(0.14, 0.03, ease.out) },
    });
    fx.shape(glow, {
      name: 'flash', at: doneAt, dur: 0.35, size: S * 1.0, color: 'primary', color2: 'core', glow: 1, alpha: keys([0, 0], [0.2, 0.25], [1, 0]),
    });
  }
  fx.sound('sweep', { at: WAIT, volume: 0.35 });
  fx.sound('sparkle', { at: doneAt, volume: 0.7 });
}

export default defineEffect({
  id: 'ambient.mexican-folk-art',
  title: 'Dot fill bloom',
  category: 'ambient',
  use: 'A carved figure is painted dot by dot: rows of dots appear on it and each swells into a bright ring until it is covered. Play it on a character, a prop or a menu icon being decorated.',
  find: {
    en: ['dot fill', 'dot pattern', 'folk art', 'alebrije', 'painted dots', 'decorate', 'pattern fill', 'dots bloom', 'rings'],
    zh: ['点点图案', '民间艺术', '彩绘', '圆点', '装饰', '图案填充'],
  },
  events: ['levelup', 'achievement'],
  timing: 'once',
  duration: LENGTH,
  extent: 2.6,
  extentMax: 5.4,
  source: 'mexican-folk-art/dot-fill-bloom',
  params: {
    size: { default: 1.6, min: 0.8, max: 3, about: 'Half-width of the carved figure in units; the dots, glints and the last ring grow with it.' },
    dotSize: { default: 0.3, min: 0.2, max: 0.7, about: 'Spacing and size of the dots in units: small is a fine stipple, large bold beads.' },
    fillTime: { default: 1.5, min: 0.6, max: 2.4, about: 'Seconds the brush takes to cover the whole figure with dots.' },
    order: { default: 0, min: 0, max: 2, about: 'Order the dots are set: 0 in rows, 1 outward from the middle, 2 scattered; in between blends them.' },
    swell: { default: 0.85, min: 0.6, max: 1.1, about: 'How far each dot swells into its ring, as a share of its space: 0.6 a small ring, 1.1 rings that touch.' },
    stagger: { default: 0.5, min: 0, max: 1, about: 'How far each second row is shifted sideways: 0 is a square grid, 0.5 a honeycomb; 0 leaves the rows aligned.' },
    squash: { default: 1, min: 0.5, max: 1.5, about: 'Width of the figure against its height: below 1 tall and narrow, above 1 long and low.' },
    glints: { default: 14, min: 0, max: 30, about: 'Glints of paint that flicker over the figure while it is filled, and burst when it is done; 0 for none.' },
    wood: { default: 0.5, min: 0, max: 1, about: 'How much of the carved face shows in the figure: 0 leaves it dark wood, 1 a light painted ground.' },
  },
  variants: {
    talavera: {
      about: 'Blue and white glazed-tile dots in neat, still rows, for a ceramic or tile pattern.',
      colors: ['#1f55d9', '#0d2f8f', '#f3f0e2'], params: { dotSize: 0.3, stagger: 0, order: 0, wood: 0.9 },
    },
    lucha: {
      about: 'Bold red, gold and green rings scattered in fast, like a wrestler mask being painted in the ring.',
      colors: ['#ff2a2a', '#18a84a', '#ffd23a'], params: { dotSize: 0.5, order: 2, fillTime: 0.8, glints: 26 }, shake: 0.4,
    },
    alebrije: {
      about: 'Many small rainbow dots spreading outward from the middle, slow and rich, for a fantasy creature coming alive.',
      colors: ['#ff3fa4', '#22d3c5', '#ffd23a'], params: { dotSize: 0.24, order: 1, fillTime: 2.3, size: 2, swell: 1 },
    },
    mini: {
      about: 'A small quick patch of dots for an icon or a small prop.',
      scale: 0.6, params: { fillTime: 0.8, glints: 6 }, volume: 0.6,
    },
  },
  build(fx) {
    paint(fx);
  },
});
