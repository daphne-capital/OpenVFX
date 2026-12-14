import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { frostTrail, iceSpikeRow } from '../../shapes/ice-spikes.ts';

type Params = 'length' | 'count' | 'height' | 'width' | 'lean' | 'hold' | 'mist' | 'shards';

const UP = Math.PI / 2;
const DURATION = 1.5;
/** Seconds between consecutive spikes erupting along the +x frost line. */
const STAGGER = 0.04;

/** Shared builder for normal and reduced-motion (`calm`) versions so both stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const L = fx.p.length;
  const H = fx.p.height;
  const count = Math.round(fx.p.count);
  const width = fx.p.width;
  const lean = fx.p.lean;
  const hold = fx.p.hold;
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;

  // Exact world bounds of the spike line so tips, forward/backward lean and soft halos never clip their quad.
  const x0 = 0.28;
  const x1 = L;
  const padL = Math.max(0, -lean) * H + 0.34 * width + 0.32;
  const padR = Math.max(0, lean) * H + 0.34 * width + 0.32;
  const spCx = (x0 - padL + x1 + padR) * 0.5;
  const spHw = (x1 + padR - (x0 - padL)) * 0.5;
  const spCy = H * 0.54;
  const spHh = H * 0.62 + 0.24;

  const startX = (x0 - spCx) / spHw;
  const endX = (x1 - spCx) / spHw;
  const floorY = -spCy / spHh;
  const topY = (H - spCy) / spHh;

  const lastStab = (count - 1) * STAGGER;
  const spikeEnd = Math.min(DURATION - 0.1, lastStab + 0.1 + hold + 0.34);

  // ---- 1. Ground frost line racing along +x ahead of the spikes (space: 'ground')
  const frostDur = Math.min(DURATION - 0.14, lastStab + 0.16 + hold + 0.38);
  const frostHw = L * 0.58 + 0.45;
  const frostHh = 0.58 + 0.16 * width;
  const frostCx = L * 0.5;
  const frostLead = Math.min(0.45, (lastStab + 0.14) / frostDur);

  fx.shape(frostTrail, {
    name: 'frost', space: 'ground', dur: frostDur, pos: [frostCx, 0], size: [frostHw, frostHh],
    color: 'primary', color2: 'core', color3: 'secondary', glow: soft ? 0.72 : 0.2,
    // Flat themes stay opaque 1.0 and vanish via solid shrink (`life -> 0`) so no faint beige sliver ever appears.
    alpha: flat ? 1 : keys([0, 0.85], [0.15, 1], [0.72, 0.9], [1, 0]),
    p: {
      head: (u) => 0.04 + 0.94 * ease.outCubic(Math.min(1, u / Math.max(0.08, frostLead))),
      tail: (u) => (u < 0.66 ? 0.02 : 0.02 + 0.94 * ease.in(Math.min(1, (u - 0.66) / 0.28))),
      band: 0.44,
      life: (u) => (u < 0.68 ? 1 : Math.max(0, 1 - ease.in(Math.min(1, (u - 0.68) / 0.26)))),
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2. Row of sharp leaning crystal spikes stabbing up sequentially and crumbling tip-down (part: 'spikes')
  fx.shape(iceSpikeRow, {
    name: 'spikes', dur: spikeEnd, pos: [spCx, spCy], size: [spHw, spHh],
    color: 'primary', color2: 'core', color3: 'secondary', glow: soft ? 0.62 : 0.15,
    alpha: flat ? 1 : keys([0, 1], [0.94, 1], [1, 0]),
    p: {
      time: (u) => u * spikeEnd,
      count,
      stagger: STAGGER,
      hold,
      lean,
      width,
      ratio: spHw / spHh,
      startX,
      endX,
      floorY,
      topY,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 3. Cold frost mist puffing around the bases in front of the spikes as each erupts (part: 'mist')
  const mistCount = Math.round(fx.p.mist * n);
  if (mistCount > 0) {
    fx.sprites({
      name: 'mist', sprite: 'puff', at: 0.02, count: mistCount, emit: lastStab + 0.14, life: [0.32, 0.54],
      from: { shape: 'line', from: [x0, 0.12], to: [x1, 0.12] },
      dir: UP, spread: 2.2, speed: calm ? [0.25, 0.7] : [0.48, 1.35], gravity: 0.75, drag: 2.5,
      size: [0.18, 0.35], sizeOver: keys([0, 0.3], [0.22, 1], [1, 1.35]),
      alphaOver: keys([0, 0], [0.16, soft ? 0.52 : 0.76], [0.66, soft ? 0.28 : 0.48], [1, 0]),
      color: ['core', 'primary', 'secondary'], glow: soft ? 0.52 : 0,
    });
  }

  // ---- 4. Sharp star-glints flashing on the leaning tips as spikes lock into height (part: 'glints')
  const glintCount = Math.max(count, Math.round(count * 1.5 * k));
  const glintEmit = Math.max(0.08, lastStab + 0.14);
  const glintLife = Math.min(0.36, Math.max(0.22, hold * 0.78));
  fx.sprites({
    name: 'glints', sprite: 'flare', at: 0.08, count: glintCount, emit: glintEmit,
    life: [glintLife * 0.7, glintLife], speed: 0,
    size: pixel ? [0.09, 0.13] : [0.15, 0.24], sizeOver: keys([0, 0], [0.22, 1.15], [0.58, 0.8], [1, 0]),
    alphaOver: fade(0.14, 0.32), spin: calm ? 0 : [-1.8, 1.8],
    color: ['core', 'primary'], glow: 1,
    each: (p: Particle) => {
      const idx = p.i % count;
      const frac = count > 1 ? idx / (count - 1) : 0.5;
      const wave = 0.52 + 0.48 * Math.sin(frac * 2.35 + 0.35);
      const tipH = H * wave * (0.84 + 0.2 * p.r[0]);
      const baseX = x0 + (x1 - x0) * frac;
      p.x = baseX + tipH * (lean + (p.r[1] - 0.45) * 0.14);
      p.y = tipH * (0.92 + 0.08 * p.r[2]);
    },
  });

  // ---- 5. Glittering crystal shards & icy dust crumbling from the tips down under real gravity (part: 'shards')
  const shardStart = 0.1 + hold * 0.88;
  const shardEmit = Math.min(lastStab + 0.2, Math.max(0.12, DURATION - 0.42 - shardStart));
  const shardLifeHi = Math.min(0.38, Math.max(0.18, DURATION - 0.14 - shardStart - shardEmit));
  const shardLifeLo = shardLifeHi * 0.62;
  const shardBoxCx = (x0 + x1) * 0.5 + lean * H * 0.45;
  const shardBoxW = Math.max(0.4, (x1 - x0) * 0.92);

  fx.sprites({
    name: 'shards', sprite: 'shard', at: shardStart, count: fx.p.shards * n, emit: shardEmit,
    life: [shardLifeLo, shardLifeHi],
    from: { shape: 'box', w: shardBoxW, h: H * 0.62, at: [shardBoxCx, H * 0.58] },
    dir: UP, spread: 2.6, speed: calm ? [0.4, 1.1] : [0.8, 2.4], gravity: 9.2, drag: 1.6,
    size: [0.065, 0.12], aspect: [1.5, 2.6], rot: [0, TAU], spin: calm ? 0 : [-10, 10],
    sizeOver: keys([0, 0.35], [0.12, 1], [0.76, 0.82], [1, 0]), alphaOver: fall(0.45),
    color: ['core', 'primary', 'secondary'], glow: soft ? 0.85 : 0.2,
  });

  fx.sprites({
    name: 'shards', sprite: 'mote', at: shardStart + 0.02, count: fx.p.shards * 0.45 * n, emit: shardEmit,
    life: [shardLifeLo * 0.9, shardLifeHi],
    from: { shape: 'box', w: shardBoxW, h: H * 0.72, at: [shardBoxCx, H * 0.62] },
    dir: UP, spread: 2.2, speed: [0.25, 0.95], gravity: 3.4, drag: 2.2,
    size: [0.045, 0.08], sizeOver: keys([0, 0.2], [0.18, 1], [0.8, 0.75], [1, 0]), alphaOver: fade(0.1, 0.35),
    color: ['core', 'primary'], glow: 1,
  });

  // ---- 6. Cold floor light sweeping and fading with the crystals (part: 'light')
  fx.light({
    name: 'light', dur: spikeEnd, pos: [L * 0.5, 0.45], color: 'primary',
    intensity: keys([0, 0], [0.16, 1.5], [0.55, 1.05], [1, 0]),
    radius: L * 1.35 + 2,
  });

  // ---- Sound & camera feel
  fx.sound('sweep', { volume: 0.45, pitch: 1.35 });
  fx.sound('pop', { at: 0.05, volume: 0.55, pitch: 1.5 });
  fx.sound('hit', { at: 0.16, volume: 0.42, pitch: 1.65 });
  fx.sound('sparkle', { at: shardStart, volume: 0.6, pitch: 1.25 });
  if (!calm) {
    fx.feel({ at: 0.05, shake: 0.14, zoom: 0.02, hitstop: 25 });
    fx.feel({ at: shardStart, shake: 0.08 });
  }
}

export default defineEffect({
  id: 'ice.spikes',
  title: 'Ice spikes',
  category: 'ice',
  use: 'A line of frost races across the floor along +x and sharp translucent ice spikes burst upward one after another before cracking and crumbling into glittering shards. Play it at the caster\'s feet aimed along +x.',
  find: {
    en: ['ice spikes', 'frost spikes', 'ice shards', 'icicle line', 'glacial spikes', 'frozen lance', 'frost wave', 'ice eruption'],
    zh: ['冰刺', '寒冰尖刺', '冰柱突刺', '冰霜突起', '寒冰冲击', '冰棱'],
  },
  events: ['spell.cast'],
  timing: 'once',
  duration: DURATION,
  extent: 2.75,
  // The line starts at the origin and reaches along +x while spikes rise upward, so framing centres mid-line above floor.
  center: [2.1, 0.75],
  // At length 7.2, height 3.2, width 1.6 and lean 0.48 together, the forward tip overhang and shards stay within 6.4 units.
  extentMax: 6.4,
  elemental: true,
  params: {
    length: { default: 4.2, min: 2, max: 7.2, about: 'How far the frost line and crystal spikes reach along +x, in units.' },
    count: { default: 6, min: 3, max: 8, about: 'Number of sharp crystal spikes bursting up along the line; rounded to a whole number.' },
    height: { default: 1.85, min: 0.9, max: 3.2, about: 'Peak height of the tallest ice spikes, in units.' },
    width: { default: 1, min: 0.55, max: 1.6, about: 'Thickness of each crystal prism: 0.55 is needle-thin, 1.6 is broad glacial spires.' },
    lean: { default: 0.22, min: -0.35, max: 0.48, about: 'Forward tilt of the spikes along +x; 0 stands straight up, negative tilts back.' },
    hold: { default: 0.4, min: 0.15, max: 0.65, about: 'Seconds each spike stands whole before cracking and crumbling from the tip down.' },
    mist: { default: 18, min: 0, max: 40, about: 'Puffs of cold frost mist bursting around the bases of the spikes.' },
    shards: { default: 32, min: 6, max: 64, about: 'Glittering crystal shards crumbling off the tips as the spikes shatter.' },
  },
  variants: {
    glacial: {
      about: 'Deep glacial ice in crisp cyan and cobalt: tall, broad crystal spires with heavy frost mist and showers of shards.',
      colors: ['#84f0ff', '#1d66e8', '#f2fdff'],
      params: { height: 2.6, width: 1.35, mist: 32, shards: 52 },
    },
    needles: {
      about: 'A rapid salvo of eight razor-thin, steeply leaning frost needles with sharp star glints and light mist.',
      colors: ['#b5f7ff', '#3a90ff', '#ffffff'],
      speed: 1.35,
      pitch: 1.25,
      params: { count: 8, width: 0.6, lean: 0.42, height: 2.1, mist: 8 },
    },
    glacierWall: {
      about: 'A short, dense barricade of massive upright crystal pillars that hold longer before shattering heavily.',
      colors: ['#6be3ff', '#1649b8', '#e6fbff'],
      shake: 1.8,
      pitch: 0.78,
      params: { length: 2.6, count: 5, height: 2.9, width: 1.55, lean: 0, hold: 0.62, shards: 56 },
    },
    magmaCrystal: {
      about: 'Volcanic glass spires glowing molten orange-crimson with no frost mist and fierce ember shards.',
      colors: ['#ff5a1f', '#8a1200', '#ffe878'],
      parts: { mist: { off: true } },
      params: { count: 7, lean: 0.3, height: 2.2, shards: 48 },
    },
    frostbite: {
      about: 'A long creeping amethyst-ice snare of low jagged spikes with thick ground frost and heavy mist.',
      colors: ['#a970ff', '#3c1b9e', '#efe0ff'],
      parts: { glints: { off: true } },
      params: { length: 5.5, count: 7, height: 1.05, width: 0.9, mist: 38, shards: 18 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
