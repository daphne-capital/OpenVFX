import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst, disc, glow } from '../../shapes/basic.ts';
import { scorchMark } from '../../shapes/surface-hit.ts';

type Params = 'chips' | 'dust' | 'dustSize' | 'chipSize' | 'chipSpeed' | 'spread' | 'scorch' | 'sparks';

const DURATION = 0.72;

/** Both normal and reduced-motion versions share one builder. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const chunk = fx.look.chunk;
  const phase = fx.rand.next();

  // Puffs are already large; damp the flat-theme chunk multiplier so dust reads as distinct billowing puffs, not one blob.
  const dustScale = fx.p.dustSize / Math.sqrt(chunk);
  const chipS = fx.p.chipSize;
  const topSpeed = fx.p.chipSpeed * (calm ? 0.55 : 1);
  const scorchS = fx.p.scorch * k;

  // ---- 1. Small dark scorch / bullet crater at the strike point (x = 0); cools immediately and fades over the second half.
  // Flat themes hold solid and shrink away cleanly over the second half so they never leave a grey smudge or checkerboard.
  const scorchFlat = keys([0, 0.5], [0.08, 1.05], [0.48, 1], [0.92, 0]);
  fx.shape(scorchMark, {
    name: 'scorch', dur: 0.68, pos: [0.0, 0],
    size: flat
      ? [(u) => 0.34 * scorchS * scorchFlat(u), (u) => 0.44 * scorchS * scorchFlat(u)]
      : [ramp(0.26 * scorchS, 0.38 * scorchS, ease.outCubic), ramp(0.32 * scorchS, 0.48 * scorchS, ease.outCubic)],
    color: 'secondary', color2: 'core', color3: fx.recoloured('scorch') ? 'primary' : 'dark', glow: 0,
    alpha: flat ? 1 : keys([0, 0.96], [0.48, 0.90], [1, 0]),
    p: { radius: 0.58, heat: calm ? 0 : keys([0, 0.95], [0.16, 0]), phase, solid: flat ? 1 : 0 },
  });

  // ---- 2. Tiny tight impact flash flattened against the surface for ~2 frames (long enough for 1 stepped frame in toon/pixel).
  if (!calm) {
    if (soft) {
      fx.shape(glow, {
        name: 'flash', dur: 0.085, pos: [0.06, 0],
        size: [ramp(0.24 * k, 0.46 * k, ease.outExpo), ramp(0.28 * k, 0.50 * k, ease.outExpo)],
        color: 'primary', color2: 'core', alpha: fall(0.25, ease.out), glow: 1, p: { power: 2.0 },
      });
      fx.shape(disc, {
        name: 'flash', dur: 0.075, pos: [0.05, 0],
        size: [ramp(0.14 * k, 0.22 * k, ease.outExpo), ramp(0.20 * k, 0.32 * k, ease.outExpo)],
        color: 'core', color2: 'core', alpha: fall(0.35), glow: 1, p: { radius: 0.64, bloom: 0.5 },
      });
    } else {
      fx.shape(burst, {
        name: 'flash', dur: 0.085, pos: [0.08, 0], size: ramp(0.36 * k, 0.09 * k, ease.out), rot: fx.rand.angle(),
        color: 'primary', color2: 'core', glow: 0.4,
        p: { radius: 0.76, spikes: 5, sharp: 2.1, inner: 0.28, jitter: 0.4 },
      });
    }
  }

  // ---- 3. Dust puff blooming out of the hole along +x, drifting gently and thinning by 0.6 s.
  // Wide velocity spread separates the leading wisps from the core plume so flat themes show layered puffs, not one ball.
  const dustN = fx.p.dust * n;
  const puffSizeCurve = flat
    ? keys([0, 0.36], [0.28, 1.22], [0.70, 1.02], [1, 0])
    : keys([0, 0.34], [0.35, 1.38], [0.85, 1.48], [1, 0.9]);
  const puffAlphaCurve = flat
    ? keys([0, 0.3], [0.1, 1], [0.80, 0.95], [1, 0])
    : keys([0, 0], [0.12, 1], [0.50, 0.78], [1, 0]);
  fx.sprites({
    name: 'dust', sprite: 'puff', at: 0.01, count: Math.max(2, Math.round(dustN * 0.4)), emit: 0.05,
    life: [0.30, 0.52], from: { shape: 'disc', r: 0.08, at: [0.18, 0] },
    dir: 0.06, spread: 1.05, speed: [1.4 * dustScale, 4.2 * dustScale], drag: 2.8, gravity: -0.5,
    size: [0.22 * dustScale, 0.38 * dustScale], sizeOver: puffSizeCurve,
    rot: [0, TAU], spin: calm ? [-0.5, 0.5] : [-1.8, 1.8],
    color: fx.recoloured('dust') ? ['secondary', 'secondary', 'primary'] : ['dark', 'secondary', 'dark'], alpha: flat ? 0.95 : 0.74,
    alphaOver: puffAlphaCurve, glow: 0.02,
  });
  fx.sprites({
    name: 'dust', sprite: 'puff', at: 0.02, count: Math.max(2, Math.round(dustN * 0.65)), emit: 0.08,
    life: [0.34, 0.58], from: { shape: 'disc', r: 0.14, at: [0.26, 0] },
    dir: 0.08, spread: 1.2, speed: [1.6 * dustScale, 5.2 * dustScale], drag: 2.7, gravity: -0.55,
    wobble: { amp: 0.06, freq: 2.2 },
    size: [0.22 * dustScale, 0.44 * dustScale], sizeOver: puffSizeCurve,
    rot: [0, TAU], spin: calm ? [-0.4, 0.4] : [-1.4, 1.4],
    color: fx.recoloured('dust') ? ['accent', 'primary', 'secondary'] : ['light', 'core', 'core', 'primary', 'dark'], alpha: flat ? 0.96 : 0.82,
    alphaOver: puffAlphaCurve, glow: 0.05,
  });

  // ---- 4. Material chips & fine grit kicked cleanly back out along +x (surface normal), arcing down under real gravity.
  const chipN = fx.p.chips * n;
  fx.sprites({
    name: 'chips', sprite: 'shard', at: 0.01, count: chipN, emit: 0.025, life: [0.28, 0.54],
    from: { shape: 'line', from: [0.06, -0.10], to: [0.06, 0.10] },
    dir: 0.28, spread: fx.p.spread, speed: [topSpeed * 0.48, topSpeed], drag: 0.75, gravity: 13.5,
    size: [0.095 * chipS, 0.155 * chipS], aspect: [1.15, 1.85], rot: [0, TAU],
    spin: calm ? [-3, 3] : [-14, 14],
    sizeOver: keys([0, 0.9], [0.14, 1], [0.78, 0.85], [1, 0]), alphaOver: fall(0.78),
    color: ['core', fx.recoloured('chips') ? 'accent' : 'light', 'primary', 'secondary'], glow: 0.12,
  });
  fx.sprites({
    name: 'chips', sprite: 'shard', at: 0.01, count: Math.max(2, Math.round(chipN * 0.65)), emit: 0.03, life: [0.22, 0.44],
    from: { shape: 'line', from: [0.06, -0.08], to: [0.06, 0.08] },
    dir: 0.24, spread: fx.p.spread * 1.1, speed: [topSpeed * 0.32, topSpeed * 0.82], drag: 1.0, gravity: 11.5,
    size: [0.06 * chipS, 0.095 * chipS], aspect: [1.0, 1.35], rot: [0, TAU],
    spin: calm ? [-2, 2] : [-11, 11],
    sizeOver: keys([0, 0.9], [0.75, 0.8], [1, 0]), alphaOver: fall(0.75),
    color: fx.recoloured('chips') ? ['accent', 'primary', 'secondary'] : ['light', 'core', 'primary', 'dark'], glow: 0.08,
  });

  // ---- 5. Almost no sparks by default (2 brief glint flecks); games can dial up for metal or off for stone/wood.
  if (fx.p.sparks > 0) {
    fx.sprites({
      name: 'sparks', sprite: 'spark', count: fx.p.sparks * n, emit: 0.015, life: [0.14, 0.24],
      from: { shape: 'point', at: [0.06, 0] },
      dir: 0.18, spread: Math.min(1.5, fx.p.spread * 0.85), speed: [topSpeed * 0.7, topSpeed * 1.15],
      drag: 3.0, gravity: 8.5, size: [0.055, 0.08], aspect: [2.2, 3.4], rot: 'velocity',
      sizeOver: fall(0.3), alphaOver: fade(0.05, 0.45), color: ['core', 'primary'], glow: 1,
    });
  }

  // ---- Light, feel, sound
  fx.light({ name: 'light', dur: 0.12, pos: [0.08, 0], color: 'core', intensity: fall(0, ease.out), radius: 2.0 * k });
  if (!calm) {
    fx.feel({ shake: 0.09, hitstop: 15 });
  }
  fx.sound('hit', { volume: 0.8, pitch: 0.88 });
}

export default defineEffect({
  id: 'impact.surface-hit',
  title: 'Bullet impact',
  category: 'impact',
  use: 'A bullet strikes a wall, crate or floor and digs in. Place it at the strike point and point +x along the surface normal back toward the shooter.',
  find: {
    en: ['bullet impact', 'surface hit', 'wall hit', 'bullet hole', 'debris', 'chips', 'dust puff', 'gunshot impact', 'concrete hit', 'crate hit'],
    zh: ['弹着点', '子弹击中', '墙面命中', '弹孔', '碎屑', '灰尘喷溅', '表面打击'],
  },
  events: ['bullet.impact'],
  timing: 'once',
  duration: DURATION,
  extent: 1.7,
  center: [0.85, -0.35],
  extentMax: 3.6,
  source: 'weapon-impacts/limestone-chip-puff',
  params: {
    chips: { default: 9, min: 3, max: 24, about: 'Number of surface chips and grit kicked back out of the hole.' },
    dust: { default: 10, min: 4, max: 26, about: 'Amount of dust puffs blooming out of the strike point.' },
    dustSize: { default: 1.0, min: 0.5, max: 1.8, about: 'Size of the blooming dust cloud, as a share of the usual puff size.' },
    chipSize: { default: 1.0, min: 0.6, max: 1.8, about: 'Chunkiness of the kicked-out chips and grit.' },
    chipSpeed: { default: 6.5, min: 3.0, max: 12.0, about: 'Top kickback speed of the chips along +x in units per second; faster chips arc further.' },
    spread: { default: 1.15, min: 0.4, max: 2.2, about: 'Width of the chip spray cone in radians around +x.' },
    scorch: { default: 1.0, min: 0.4, max: 2.0, about: 'Size of the pitted dark scorch mark left on the surface.' },
    sparks: { default: 2, min: 0, max: 10, about: 'Tiny brief glint flecks at the strike point; 0 for none, 10 suits metal.' },
  },
  variants: {
    concrete: {
      about: 'Heavy masonry impact: a thick pale grey dust cloud, chunky stone chips, a wide crater and no sparks.',
      colors: ['#c4c9cf', '#7b828a', '#eef2f5'],
      params: { chips: 16, dust: 20, dustSize: 1.45, chipSize: 1.35, scorch: 1.5, sparks: 0 },
    },
    wood: {
      about: 'A bullet chewing into a crate or timber: warm tan splinters kicked wide with light sawdust and no sparks.',
      colors: ['#d49a5a', '#7d4a1e', '#f2d3a8'],
      shapes: { shard: 'streak' },
      params: { chips: 14, chipSize: 1.4, spread: 1.7, dust: 6, dustSize: 0.75, scorch: 0.85, sparks: 0 },
    },
    metal: {
      about: 'A round denting steel plate: crisp hot sparks, fast fine chips, a tight burn mark and minimal dust.',
      colors: ['#ffd24a', '#ff6e24', '#fff5cc'],
      params: { chips: 6, chipSize: 0.7, chipSpeed: 10.0, dust: 4, dustSize: 0.55, sparks: 10, scorch: 1.2 },
      pitch: 1.35,
    },
    dirt: {
      about: 'A bullet digging into earth or sand: a broad earthy plume, heavy slow clods and no flash.',
      colors: ['#b58a5e', '#5e4026', '#dfc3a3'],
      params: { chips: 12, chipSpeed: 4.5, dust: 18, dustSize: 1.5, spread: 1.5, sparks: 0, scorch: 1.3 },
      parts: { flash: { off: true } },
      pitch: 0.78,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
