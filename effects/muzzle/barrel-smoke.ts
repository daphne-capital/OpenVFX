import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';

type Params = 'amount' | 'curl' | 'drift' | 'height' | 'thickness' | 'heat' | 'embers' | 'puff';

const UP = Math.PI / 2;
const DURATION = 2.5;

/** Taper along the main smoke ribbon: slender at the barrel tip, thickening near the top, then rounding off. */
const mainTaper = (s: number): number => {
  const widen = 0.16 + 0.98 * ease.out(Math.min(1, s / 0.8));
  const tip = s > 0.8 ? 1 - ease.in((s - 0.8) / 0.2) : 1;
  return Math.max(0, widen * tip);
};

/** Finer taper for the intertwined counter-curling wisp strand. */
const strandTaper = (s: number): number => {
  const widen = 0.15 + 0.85 * ease.out(Math.min(1, s / 0.76));
  const tip = s > 0.76 ? 1 - ease.in((s - 0.76) / 0.24) : 1;
  return Math.max(0, widen * tip);
};

/** Shared builder for full motion and reduced motion (`calm`). */
function make(fx: Fx<Params>, calm: boolean): void {
  const H = fx.p.height;
  const W = fx.p.thickness;
  const curl = fx.p.curl * (calm ? 0.35 : 1);
  const drift = fx.p.drift;
  const heat = fx.p.heat;
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;

  // Deterministic per-play phase so each shot curls slightly differently.
  const phase = fx.rand.next() * TAU;
  const phase2 = phase + 2.5;

  // Graceful rising S-curl path anchored at the barrel tip (0, 0).
  const smokePath = (ampScale: number, freq: number, ph: number, swaySign: number) =>
    (s: number, u: number): Vec2 => {
      const rise = s * H * (0.78 + 0.22 * ease.out(u));
      const anchor = ease.smooth(Math.min(1, s / 0.18));
      const breeze = drift * H * 0.36 * s * s;
      const travel = calm ? 0 : u * 5.6;
      const sway = swaySign * curl * ampScale * (0.14 + 0.34 * s) * Math.sin(s * freq - travel + ph) * anchor;
      return [breeze + sway, rise];
    };

  // ---- 1. Barrel tip heat glow: a faint warm ember right on the hot muzzle that dims over the first half.
  if (heat > 0) {
    const heatDur = 1.25;
    const heatR = (0.12 + 0.1 * heat) * k;
    if (soft) {
      fx.shape(glow, {
        name: 'heat', dur: heatDur, size: ramp(heatR * 1.75, heatR * 0.65, ease.out),
        color: 'accent', color2: 'core', glow: 0.78,
        alpha: keys([0, Math.min(0.62, 0.32 + 0.16 * heat)], [0.35, Math.min(0.54, 0.26 + 0.12 * heat)], [0.78, 0.1], [1, 0]),
        p: { power: 2.2 },
      });
    }
    fx.shape(disc, {
      name: 'heat', dur: heatDur,
      size: keys([0, heatR * (flat ? 1.22 : 0.58)], [0.3, heatR * (flat ? 1.06 : 0.5)], [0.78, heatR * 0.32], [0.94, 0], [1, 0]),
      color: 'accent', color2: 'core', glow: flat ? 0 : 0.85,
      alpha: flat ? keys([0, 1], [0.92, 1], [0.96, 0], [1, 0]) : fall(0.22, ease.out),
      p: { radius: 0.62, hole: -0.1, bloom: flat ? 0 : 0.5 },
    });
    fx.light({
      name: 'light', dur: heatDur, color: 'accent',
      intensity: keys([0, 0.62 * heat * k], [0.3, 0.4 * heat * k], [1, 0]),
      radius: 1.5 + 0.8 * heat,
    });
  }

  // ---- 2. Quiet initial lingering breath leaving the muzzle tip right after firing.
  const puffCount = Math.round(fx.p.puff * 7 * fx.intensity);
  if (fx.p.puff > 0 && puffCount > 0) {
    const puffScale = (0.72 + 0.28 * fx.p.puff) * (flat ? 0.68 : 0.98);
    fx.sprites({
      name: 'puff', sprite: 'puff', at: 0, count: puffCount, emit: 0.22, life: [0.46, 0.74],
      from: { shape: 'disc', r: 0.08, at: [0, 0.1] },
      dir: UP - drift * 0.28, spread: 0.9, speed: [0.3, 0.72],
      gravity: [drift * 0.52, 0.72], drag: 1.75,
      size: [0.1 * puffScale, 0.17 * puffScale],
      sizeOver: flat ? keys([0, 0.42], [0.22, 1], [0.7, 0.82], [0.94, 0], [1, 0]) : ramp(0.55, 1.38, ease.out),
      rot: [0, TAU], spin: calm ? 0 : [-1.2, 1.2],
      color: ['accent', 'primary', 'secondary'],
      alpha: flat ? 1 : 0.66,
      alphaOver: flat ? keys([0, 1], [0.91, 1], [0.96, 0], [1, 0]) : fade(0.06, 0.54),
      glow: flat ? 0 : 0.24,
    });
  }

  // ---- 3. Main curling smoke ribbon rising from the barrel tip.
  const ribbonDur = 2.28;
  const ribbonHead = ramp(0.18, 1, ease.outCubic);
  const ribbonTail = keys([0, 0], [0.34, 0], [0.92, 1], [1, 1]);
  const ribbonW = W * (flat ? 1.08 : 1.12) * Math.min(1.28, 0.85 + 0.15 * k);
  fx.ribbon({
    name: 'ribbon', at: 0, dur: ribbonDur,
    path: smokePath(1, 8.2, phase, 1),
    head: ribbonHead, tail: ribbonTail,
    width: flat
      ? keys([0, ribbonW * 0.72], [0.2, ribbonW], [0.66, ribbonW * 0.92], [0.91, 0], [1, 0])
      : keys([0, ribbonW * 0.68], [0.22, ribbonW], [0.68, ribbonW * 1.16], [0.93, 0], [1, 0]),
    taper: mainTaper,
    color: ['primary', 'secondary', 'secondary'],
    alpha: flat
      ? keys([0, 1], [0.9, 1], [0.94, 0], [1, 0])
      : keys([0, 0.4], [0.07, 0.84], [0.56, 0.72], [0.9, 0.14], [1, 0]),
    glow: flat ? 0 : 0.34,
    segments: 38,
  });

  // ---- 4. Delicate intertwined counter-curling smoke strand for layered wispy depth.
  const strandDur = 2.12;
  const strandW = ribbonW * (flat ? 0.64 : 0.62);
  fx.ribbon({
    name: 'strand', at: 0.03, dur: strandDur,
    path: smokePath(0.82, 9.4, phase2, -1),
    head: ramp(0.14, 0.96, ease.outCubic),
    tail: keys([0, 0], [0.3, 0], [0.91, 0.96], [1, 0.96]),
    width: flat
      ? keys([0, strandW * 0.66], [0.22, strandW], [0.64, strandW * 0.85], [0.9, 0], [1, 0])
      : keys([0, strandW * 0.6], [0.24, strandW], [0.66, strandW * 1.05], [0.92, 0], [1, 0]),
    taper: strandTaper,
    color: ['core', 'accent', 'primary'],
    alpha: flat
      ? keys([0, 1], [0.89, 1], [0.93, 0], [1, 0])
      : keys([0, 0.32], [0.08, 0.78], [0.52, 0.64], [0.88, 0.12], [1, 0]),
    glow: flat ? 0 : 0.5,
    segments: 34,
  });

  // ---- 5. Upper smoke wisps breaking directly off the rising ribbon top in two staggered waves.
  // Wave A starts once the ribbon reaches mid-upper height; Wave B continues at the peak curl so wisps never hover in empty air.
  const wispBase = Math.max(0.095, W * (flat ? 0.54 : 0.9));
  const buoyancy = 0.48 + 0.13 * H;
  const wispCommon = {
    name: 'wisps', sprite: 'puff' as const,
    dir: UP - drift * 0.52, spread: 1.25, speed: [0.26, 0.62] as const,
    gravity: [drift * 0.75, buoyancy] as const, drag: 0.95,
    size: [wispBase * 0.68, wispBase * 1.22] as const,
    sizeOver: flat
      ? keys([0, 0.36], [0.2, 1], [0.66, 0.85], [0.92, 0], [1, 0])
      : keys([0, 0.5], [0.3, 1.12], [0.85, 1.42], [1, 0.82]),
    rot: [0, TAU] as const, spin: calm ? 0 : ([-1.1, 1.1] as const),
    wobble: calm ? undefined : { amp: 0.09 + 0.07 * curl, freq: 1.5 },
    color: ['primary', 'secondary', 'secondary'] as const,
    alpha: flat ? 1 : 0.64,
    alphaOver: flat ? keys([0, 1], [0.9, 1], [0.95, 0], [1, 0]) : fade(0.18, 0.5),
    glow: flat ? 0 : 0.22,
  };
  const midX = drift * H * 0.36 * 0.34;
  const topX = drift * H * 0.36 * 0.74;
  fx.sprites({
    ...wispCommon,
    at: 0.42, count: Math.max(2, Math.round(fx.p.amount * 0.42 * fx.intensity)), emit: 0.56, life: [0.62, 0.9],
    from: { shape: 'box', w: 0.32 + 0.18 * curl, h: H * 0.24, at: [midX, H * 0.58] },
  });
  fx.sprites({
    ...wispCommon,
    at: 0.76, count: Math.max(2, Math.round(fx.p.amount * 0.68 * fx.intensity)), emit: 0.7, life: [0.6, 0.9],
    from: { shape: 'box', w: 0.42 + 0.22 * curl, h: H * 0.28, at: [topX, H * 0.82] },
  });

  // ---- 6. Tiny hot soot & ember flecks lifted off the barrel mouth into the rising smoke.
  if (fx.p.embers >= 1) {
    fx.sprites({
      name: 'embers', sprite: 'mote', at: 0.03, count: fx.p.embers * fx.intensity, emit: 0.72, life: [0.52, 0.86],
      from: { shape: 'disc', r: 0.09, at: [0, 0.06] },
      dir: UP - drift * 0.24, spread: 0.7, speed: [0.38, 0.88],
      gravity: [drift * 0.55, 0.85 + 0.18 * H], drag: 1.15,
      size: flat ? [0.048, 0.075] : [0.06, 0.1],
      sizeOver: flat
        ? keys([0, 0.42], [0.18, 1], [0.74, 0.75], [0.93, 0], [1, 0])
        : keys([0, 0.28], [0.18, 1], [0.75, 0.65], [1, 0]),
      wobble: calm ? undefined : { amp: 0.07 + 0.06 * curl, freq: 2.2 },
      color: ['core', 'accent', 'accent'],
      alpha: flat ? 1 : 0.92,
      alphaOver: flat ? keys([0, 1], [0.91, 1], [0.96, 0], [1, 0]) : fade(0.1, 0.45),
      glow: flat ? 0 : 0.95,
    });
  }

  if (!calm) {
    fx.feel({ shake: 0.03 });
  }
  fx.sound('whoosh', { volume: 0.28, pitch: 1.5 });
}

export default defineEffect({
  id: 'muzzle.barrel-smoke',
  title: 'Barrel smoke',
  category: 'muzzle',
  kind: 'vapour',
  objects: [],
  use: 'A thin, curling ribbon of smoke rises from a hot gun barrel after firing; place at the barrel tip to follow a muzzle flash.',
  find: {
    en: ['barrel smoke', 'gun smoke', 'muzzle smoke', 'gunsmoke', 'smoking barrel', 'hot barrel', 'aftermath smoke', 'smoke wisp'],
    zh: ['枪口烟', '枪管余烟', '硝烟', '枪烟', '热枪管烟雾'],
  },
  events: ['attack.shoot'],
  timing: 'once',
  duration: DURATION,
  extent: 1.78,
  center: [0, 1.3],
  // At max height 3.2, drift 1.0, curl 2.0, thickness 0.46, wisps climb to ~4.4 units (~3.1 above center) and drift ~2.6 sideways.
  extentMax: 3.3,
  elemental: true,
  params: {
    amount: { default: 14, min: 4, max: 30, about: 'How many smoke wisps break off the rising ribbon and drift upward.' },
    curl: { default: 1, min: 0, max: 2, about: 'How strongly the smoke ribbon curls and sways sideways as it rises; 0 rises straight.' },
    drift: { default: 0.5, min: -1, max: 1, about: 'Sideways breeze pushing the rising smoke; positive drifts right, negative drifts left.' },
    height: { default: 2.35, min: 1.2, max: 3.2, about: 'How high the curling smoke ribbon climbs above the barrel tip, in units.' },
    thickness: { default: 0.28, min: 0.12, max: 0.46, about: 'Width of the smoke ribbon near its upper curl, in units.' },
    heat: { default: 1, min: 0, max: 2, about: 'Brightness and size of the warm heat glow on the hot barrel tip during the first half; 0 for none.' },
    embers: { default: 8, min: 0, max: 22, about: 'How many tiny hot ash flecks lift off the barrel tip into the smoke; 0 for none.' },
    puff: { default: 1, min: 0, max: 2, about: 'Strength of the quiet lingering wisp puff leaving the muzzle mouth right after firing; 0 for none.' },
  },
  variants: {
    cordite: {
      about: 'Classic warm gunsmoke: pale ash-grey smoke rising from a glowing amber barrel tip with lingering embers.',
      colors: ['#cfc7bc', '#736d68', '#ff922e'],
      params: { heat: 1.5, embers: 14 },
    },
    overheated: {
      about: 'A scorching overheated barrel: heavy curling smoke, intense red-orange tip heat and a thick lift of embers.',
      colors: ['#ff9c47', '#6c4944', '#ff3b1f'],
      params: { amount: 26, height: 3.0, thickness: 0.38, heat: 2, embers: 20, puff: 1.7 },
    },
    silenced: {
      about: 'A suppressed shot: a slender, slow wisp of cool steel smoke with no tip glow and no embers.',
      colors: ['#63a9de', '#446c8f', '#a6dcff'],
      speed: 0.8,
      glow: 0.75,
      params: { amount: 14, curl: 0.7, height: 2.55, thickness: 0.21, heat: 0, embers: 0, puff: 1.0 },
    },
    plasma: {
      about: 'An energy weapon venting heat: bright cyan-violet vapour curling tightly from a hot emitter.',
      colors: ['#52e5ff', '#7b4dff', '#ff4fd8'],
      glow: 1.5,
      params: { curl: 1.8, embers: 16, heat: 1.6 },
    },
    windy: {
      about: 'Outdoor crosswind: smoke swept sharply sideways into trailing horizontal wisps.',
      params: { drift: 1.0, curl: 1.5, amount: 22, height: 2.1 },
      parts: { heat: { opacity: 0.6 } },
    },
    turfWall: {
      about: 'Peat-grey smoke curls slowly up the face of a turf wall and breaks into pale wisps.',
      colors: ['#887d65', '#c5c5b5', '#aaa88c'],
      speed: 0.65,
      glow: 0,
      params: { amount: 28, curl: 1.2, drift: 0.08, height: 2.8, thickness: 0.3, heat: 0, embers: 0, puff: 0.85 },
      parts: { ribbon: { opacity: 0.68 }, strand: { opacity: 0.58 }, wisps: { size: 1.45, opacity: 0.7 } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
