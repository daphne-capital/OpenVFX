import { clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { bedsteadFrame, wobbleShadow } from '../../shapes/ambient-floating-furniture-room.ts';
import { glow } from '../../shapes/basic.ts';

type Params =
  | 'liftHeight'
  | 'boltGlint'
  | 'driftSpeed'
  | 'frameSize'
  | 'tilt'
  | 'dustCount'
  | 'moteCount'
  | 'ribbonWidth';

const UP = Math.PI / 2;
const DOWN = -Math.PI / 2;
// Total one-shot lift-off choreography in seconds.
const DUR = 2.2;
// Floorboard resting height of the bedstead in effect units.
const FLOOR_Y = -0.65;

/** Smooth lift progress over normalized effect time u (0..1): brief unbolt pause, smooth rise, gentle hover. */
function liftCurve(u: number): number {
  if (u < 0.08) return 0;
  return ease.outCubic(clamp01((u - 0.08) / 0.56));
}

/** Shared builder for full and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const lift = fx.p.liftHeight;
  const glint = fx.p.boltGlint;
  const drift = calm ? fx.p.driftSpeed * 0.35 : fx.p.driftSpeed;
  const size = fx.p.frameSize;
  const tilt = calm ? fx.p.tilt * 0.3 : fx.p.tilt;
  const k = fx.intensity;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const onLight = fx.look.backdrop === 'light';

  const hot: Role = onLight ? 'accent' : 'core';
  const boltPaint: readonly Role[] = onLight ? ['accent', 'primary'] : ['core', 'accent', 'primary'];
  const dustPaint: readonly Role[] = ['accent', 'secondary', 'primary'];
  const motePaint: readonly Role[] = onLight ? ['accent', 'primary'] : ['core', 'accent', 'primary'];
  const ribbonPaint: readonly Role[] = onLight ? ['secondary', 'accent', 'primary'] : ['secondary', 'accent', 'core'];

  const span = 1.35 * size;
  const phase = fx.rand.next() * Math.PI * 2;

  // On flat themes, shapes enter & leave cleanly by scale before the final step (no tiny lingering scraps).
  const exitScale = (u: number): number => {
    const enter = ease.outBack(clamp01(u / 0.14));
    const leave = 1 - ease.inCubic(clamp01((u - 0.72) / 0.2));
    const s = enter * leave;
    return flat && s < 0.28 ? 0 : s;
  };
  const softFade = keys([0, 0], [0.07, 1], [0.74, 1], [0.92, 0], [1, 0]);

  // ---- 1. Wobbling cast shadow & warm lamplight pool on the floorboards ----
  const shadowDur = DUR * 0.9;
  fx.shape(wobbleShadow, {
    name: 'shadow', dur: shadowDur, space: 'ground',
    pos: (u) => [
      calm ? 0 : Math.sin(u * Math.PI * 2.2 * drift + phase) * 0.14 * lift,
      FLOOR_Y - 0.22 * size,
    ],
    size: (u) => {
      const s = exitScale(u);
      const grow = 0.86 + 0.26 * liftCurve(u);
      return size * 1.32 * grow * (flat ? s : 1);
    },
    color: 'secondary', color2: 'accent', color3: 'primary',
    glow: soft ? 0.55 : 0,
    alpha: flat ? 1 : softFade,
    p: {
      stretch: (u) => 0.82 + 0.32 * liftCurve(u),
      wobble: (u) => u * Math.PI * 2.4 * drift + phase,
      bloom: soft ? 0.85 : 0,
    },
  });

  // ---- 2. Soft lamplight halo lifting behind the brass bedstead (soft themes only) ----
  if (soft) {
    fx.shape(glow, {
      name: 'lamplight', dur: DUR * 0.92,
      pos: (u) => [0, FLOOR_Y + 0.25 * size + lift * liftCurve(u)],
      size: [1.35 * size, 1.05 * size],
      color: 'accent', color2: hot, glow: 0.9,
      alpha: (u) => (0.24 + 0.08 * glint) * softFade(u),
      p: { power: 1.8 },
    });
  }

  // ---- 3. Levitation draft ribbons curling up beneath the left & right bedstead posts ----
  const ribW = fx.p.ribbonWidth;
  if (ribW > 0) {
    for (const side of [-1, 1] as const) {
      const baseX = side * 0.62 * size;
      fx.ribbon({
        name: 'streams', at: 0.08, dur: DUR * 0.8,
        path: (s, u) => {
          const riseNow = liftCurve(u) * lift + 0.28 * size;
          const sway = calm ? 0 : Math.sin(s * 4.5 - u * 5.2 * drift + side * 1.4 + phase) * 0.14 * size * s;
          return [baseX + sway, FLOOR_Y - 0.12 + s * riseNow];
        },
        head: (u) => ease.outCubic(clamp01(u / 0.45)),
        tail: (u) => ease.inCubic(clamp01((u - 0.48) / 0.48)),
        width: (u) => 0.13 * ribW * size * keys([0, 0], [0.18, 1], [0.75, 0.85], [0.96, 0], [1, 0])(u),
        taper: (s) => Math.sin(s * Math.PI),
        color: ribbonPaint,
        alpha: 0.92,
        glow: soft ? 0.75 : 0,
        segments: 16,
      });
    }
  }

  // ---- 4. The rising brass bedstead catching lamplight ----
  const bedDur = DUR * 0.92;
  fx.shape(bedsteadFrame, {
    name: 'bedstead', dur: bedDur,
    pos: (u) => {
      // Brief unbolt quiver at the start, then smooth levitation and weightless bob.
      const unboltShake = calm || u > 0.18 ? 0 : Math.sin(u * 55) * 0.03 * (1 - u / 0.18);
      const bob = calm ? 0 : Math.sin((u - 0.2) * Math.PI * 2.2 * drift + phase) * 0.08 * lift * clamp01((u - 0.18) / 0.3);
      const swayX = calm ? 0 : Math.cos(u * Math.PI * 1.8 * drift + phase) * 0.07 * size * liftCurve(u);
      return [unboltShake + swayX, FLOOR_Y + 0.32 * size + lift * liftCurve(u) + bob];
    },
    size: (u) => size * (flat ? exitScale(u) : 0.85 + 0.15 * ease.outBack(clamp01(u / 0.16))),
    rot: (u) => {
      const l = liftCurve(u);
      const rock = calm ? 0 : Math.sin(u * Math.PI * 2 * drift + phase) * 0.06;
      return tilt * l + rock * l;
    },
    color: 'primary', color2: 'secondary', color3: hot,
    glow: soft ? 0.72 : 0,
    alpha: flat ? 1 : softFade,
    p: {
      glint,
      sweep: (u) => clamp01((u * 1.15 * (0.7 + 0.3 * drift)) % 1),
      bloom: soft ? 0.9 : 0,
    },
  });

  // ---- 5. Unbolting metallic glints & bolt-head sparks snapping loose from the floorboards ----
  const boltCount = Math.max(8, Math.round((10 + 12 * glint) * k));
  fx.sprites({
    name: 'bolts', at: 0.05, sprite: 'flare', count: boltCount, emit: 0.26, life: [0.38, 0.62],
    from: { shape: 'box', w: span, h: 0.2, at: [0, FLOOR_Y - 0.05] },
    dir: UP, spread: 1.45, speed: [1.2, 2.5], gravity: 5.8, drag: 1.05,
    size: [0.075 * Math.sqrt(glint), 0.13 * Math.sqrt(glint)],
    sizeOver: pix ? keys([0, 0.5], [0.2, 1], [0.75, 0.7], [1, 0]) : keys([0, 0.35], [0.18, 1], [1, 0]),
    rot: [-0.4, 0.4], spin: calm ? 0 : [-4, 4],
    alpha: pix ? 1 : 0.95, alphaOver: pix ? undefined : fade(0.05, 0.42),
    color: boltPaint, glow: soft ? 1 : 0,
  });
  // Second bright glint wave catching the polished brass rails near peak lift.
  fx.sprites({
    name: 'bolts', at: 0.42, sprite: 'spark', count: Math.max(6, Math.round((6 + 8 * glint) * k)), emit: 0.42, life: [0.3, 0.48],
    from: { shape: 'line', from: [-0.7 * size, FLOOR_Y + 0.46 * size + lift * 0.72], to: [0.7 * size, FLOOR_Y + 0.34 * size + lift * 0.72] },
    dir: UP, spread: 2.2, speed: [0.55, 1.25], gravity: 2.6, drag: 1.35,
    size: [0.042 * Math.sqrt(glint), 0.072 * Math.sqrt(glint)], aspect: [1.7, 2.8], rot: 'velocity',
    sizeOver: pix ? keys([0, 0.5], [0.22, 1], [1, 0]) : keys([0, 0.2], [0.25, 1], [1, 0]),
    alphaOver: pix ? undefined : fade(0.08, 0.42),
    color: boltPaint, glow: soft ? 1 : 0,
  });

  // ---- 6. Dust motes falling away beneath the rising bedstead ----
  // Uses real downward gravity so a game's gravity/wind/floor options naturally steer the falling dust.
  const dustCount = Math.round(fx.p.dustCount * k);
  if (dustCount > 0) {
    fx.sprites({
      name: 'dust', at: 0.1, sprite: 'mote', count: dustCount, emit: 0.65, life: [0.55, 0.88],
      from: { shape: 'box', w: span * 0.95, h: 0.34, at: [0, FLOOR_Y + 0.25 + lift * 0.48] },
      dir: DOWN, spread: 0.78, speed: [0.3, 0.85], gravity: 3.1, drag: 1.25,
      wobble: calm ? undefined : { amp: 0.16, freq: 1.35 * drift },
      size: [0.058, 0.105],
      sizeOver: pix ? keys([0, 0.45], [0.18, 1], [0.75, 0.75], [1, 0]) : keys([0, 0.35], [0.18, 1], [0.8, 0.65], [1, 0]),
      alpha: pix ? 1 : 0.9, alphaOver: pix ? undefined : fade(0.1, 0.4),
      color: dustPaint, glow: soft ? 0.72 : 0,
    });
  }

  // ---- 7. Weightless lamplight motes drifting upward around the floating frame ----
  const moteCount = Math.round(fx.p.moteCount * k);
  if (moteCount > 0) {
    fx.sprites({
      name: 'motes', at: 0.14, sprite: 'mote', count: moteCount, emit: 0.65, life: [0.55, 0.88],
      from: { shape: 'box', w: span * 1.05, h: 0.65 * size, at: [0, FLOOR_Y + 0.3 * size + lift * 0.5] },
      dir: UP, spread: 0.95, speed: [0.35 * drift, 0.85 * drift], gravity: -1.35 * drift, drag: 0.95,
      wobble: calm ? undefined : { amp: 0.18, freq: 1.2 * drift },
      size: [0.055, 0.1],
      sizeOver: pix ? keys([0, 0.35], [0.2, 1], [0.78, 0.8], [1, 0]) : keys([0, 0.3], [0.22, 1], [0.75, 0.8], [1, 0]),
      alpha: pix ? 1 : 0.9, alphaOver: pix ? undefined : fade(0.14, 0.42),
      color: motePaint, glow: soft ? 0.85 : 0,
    });
  }

  // ---- 8. Warm lamplight, subtle unbolt feel and sounds ----
  fx.light({
    name: 'light', dur: DUR * 0.92,
    pos: [0, FLOOR_Y + 0.35 * size + lift * 0.65],
    color: 'primary',
    intensity: (u) => (0.9 + 0.25 * glint) * softFade(u),
    radius: 3.2 * size + 1.0,
  });
  fx.feel({ shake: 0.08, zoom: 0.018 });
  fx.sound('pop', { at: 0.06, volume: 0.45 });
  fx.sound('rise', { at: 0.12, volume: 0.65 });
  fx.sound('sparkle', { at: 0.52, volume: 0.4 });
}

export default defineEffect({
  id: 'ambient.floating-furniture-room',
  title: 'Floating Furniture Room',
  category: 'ambient',
  source: 'floating-furniture-room/brass-bedstead-lift-off',
  use: 'A brass bedstead unbolts from the floorboards and floats into the air as dust motes fall away and its rails catch the lamplight. Place it on the floor under a bed or room prop for weightless hauntings and dream sequences.',
  find: {
    en: [
      'floating furniture', 'brass bedstead', 'levitation', 'lift off', 'haunted room', 'weightless',
      'floating bed', 'dust motes', 'lamplight', 'poltergeist', 'dream house', 'zero gravity',
    ],
    zh: ['悬浮家具', '黄铜床架', '漂浮', '失重', '梦境房间', '尘埃', '灯光', '灵异'],
  },
  events: ['spawn', 'teleport.out', 'jump'],
  timing: 'once',
  duration: DUR,
  attack: 0.18,
  extent: 2.6,
  center: [0, 0.15],
  extentMax: 4.8,
  elemental: true,
  params: {
    liftHeight: { default: 0.85, min: 0.3, max: 1.65, about: 'How high the brass bedstead rises off the floorboards, in units.' },
    boltGlint: { default: 1, min: 0.3, max: 2, about: 'Strength of the metallic lamplight sheen on the rails and the unbolting glints.' },
    driftSpeed: { default: 1, min: 0.4, max: 2, about: 'Speed of the weightless sway, cast shadow wobble and drifting lamplight motes.' },
    frameSize: { default: 1.15, min: 0.7, max: 1.75, about: 'Scale of the floating brass bedstead and its wobbling floor shadow.' },
    tilt: { default: 0.16, min: -0.4, max: 0.4, about: 'Peak tilt angle of the levitating bedstead in radians; negative leans the other way, 0 rises level.' },
    dustCount: { default: 28, min: 0, max: 70, about: 'Dust motes falling away beneath the rising bedstead; 0 for none.' },
    moteCount: { default: 20, min: 0, max: 50, about: 'Weightless lamplight motes drifting upward around the frame; 0 for none.' },
    ribbonWidth: { default: 1, min: 0, max: 2, about: 'Width of the rising levitation draft ribbons beneath the posts; 0 for none.' },
  },
  variants: {
    lamplightGold: {
      about: 'Warm antique brass glowing in golden parlour lamplight with bright finial glints and drifting dust.',
      colors: ['#f5c14e', '#8c5218', '#fff0a6'],
      glow: 1.25,
      params: { boltGlint: 1.65, dustCount: 44, moteCount: 32 },
    },
    moonlitDream: {
      about: 'Slow, high midnight levitation in silver moonlight with broad curling draft ribbons.',
      colors: ['#8cb8ff', '#2c3d78', '#e6f2ff'],
      speed: 0.72,
      params: { liftHeight: 1.45, tilt: -0.26, ribbonWidth: 1.65 },
    },
    poltergeistJolt: {
      about: 'A sharp, unstable supernatural jolt with steep tilt, bright bolt sparks and no soft ribbons.',
      colors: ['#ff4f7a', '#6b183a', '#ffd1e0'],
      speed: 1.4,
      params: { boltGlint: 1.9, tilt: 0.36, driftSpeed: 1.8, ribbonWidth: 0 },
    },
    atticDust: {
      about: 'A low, heavy hover shaking loose a thick shower of sunlit attic dust beneath a wide bedstead.',
      colors: ['#d6a66c', '#6e4e2e', '#f7e4c0'],
      params: { liftHeight: 0.42, frameSize: 1.5, dustCount: 64, moteCount: 10 },
    },
    nurseryHover: {
      about: 'A compact, brisk lift suited to a small cot or bedside table with light motes.',
      speed: 1.2,
      params: { frameSize: 0.75, liftHeight: 0.55, dustCount: 12, moteCount: 8, ribbonWidth: 0.6 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
