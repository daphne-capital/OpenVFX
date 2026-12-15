import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { stompCrack, tremorRing } from '../../shapes/stomp-tremor.ts';

type Params = 'radius' | 'pebbles' | 'dust' | 'hopHeight' | 'waveReach' | 'cracks' | 'pebbleSize' | 'grit';

const DUR = 0.72;

/** Shared builder for normal and reduced-motion plays; calm removes shake/hitstop and softens the burst. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const hop = fx.p.hopHeight;
  const ps = fx.p.pebbleSize;
  const phase = fx.rand.next();

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // ---- Ground impact under the giant foot: radial fractures + compression rim.
  const crackQuad = R * 0.78 + 0.35;
  const crackBaseW = ((pix ? 0.030 : flat ? 0.028 : 0.022) * Math.sqrt(chunk)) / Math.max(0.85, crackQuad / 2.2);
  fx.shape(stompCrack, {
    name: 'impact', space: 'ground', dur: 0.46, size: crackQuad,
    color: 'secondary', color2: 'primary', color3: 'accent',
    glow: flat ? 0 : 0.75,
    alpha: flat ? 1 : keys([0, 0.98], [0.55, 0.85], [1, 0]),
    p: {
      reach: ramp(0.28, 0.82, ease.outExpo),
      rim: ramp(0.16, 0.26, ease.outCubic),
      cracks: Math.round(fx.p.cracks),
      width: flat ? keys([0, crackBaseW * 1.15], [0.55, crackBaseW], [0.92, 0]) : ramp(crackBaseW * 1.2, crackBaseW * 0.45, ease.out),
      phase,
      solid: flat ? 1 : 0,
    },
  });
  if (soft && !calm) {
    fx.shape(glow, {
      name: 'impact', space: 'ground', dur: 0.16, size: R * 0.65,
      color: 'primary', color2: 'core', glow: 1, alpha: ramp(0.68, 0, ease.out), p: { power: 1.6 },
    });
  }

  // ---- Thin seismic ring travelling further along the ground past the hopping pebbles.
  const waveReach = R * fx.p.waveReach;
  const waveQuad = waveReach / 0.86;
  const waveW = (pix ? 0.026 : flat ? 0.026 : 0.021) * (2.6 / Math.max(2.0, waveQuad));
  fx.shape(tremorRing, {
    name: 'wave', space: 'ground', at: 0.01, dur: calm ? 0.64 : 0.60, size: waveQuad,
    color: 'primary', color2: 'accent', color3: 'core',
    glow: flat ? 0 : 0.9,
    alpha: flat ? 1 : keys([0, 0.98], [0.45, 0.84], [1, 0]),
    p: {
      radius: ramp(0.12, 0.86, ease.outCubic),
      width: flat ? keys([0, waveW * 1.25], [0.58, waveW * 0.85], [0.92, 0]) : ramp(waveW * 1.2, waveW * 0.38, ease.out),
      trailGap: ramp(0.08, 0.16, ease.out),
      solid: flat ? 1 : 0,
    },
  });

  // ---- Wide, low ring of dust bursting outward along the floor from under the foot.
  if (fx.p.dust > 0) {
    const dustPuff = (0.22 + 0.038 * R) / Math.sqrt(chunk);
    // Continuous expanding ring of floor-hugging dust puffs.
    fx.sprites({
      name: 'dust', space: 'ground', sprite: 'puff', count: fx.p.dust * 0.68 * n, emit: 0.03,
      life: [0.34, 0.54], from: { shape: 'ring', r: R * 0.18 },
      speed: calm ? [1.0 * R, 1.6 * R] : [1.5 * R, 2.5 * R], drag: 4.5,
      size: [dustPuff * 0.78, dustPuff * 1.28],
      sizeOver: flat ? keys([0, 0.55], [0.22, 1.1], [0.70, 0.92], [1, 0]) : keys([0, 0.42], [0.24, 1.18], [1, 0.7]),
      rot: [0, TAU], spin: calm ? 0 : [-1.8, 1.8],
      alpha: flat ? 1 : 0.85,
      alphaOver: flat ? undefined : fade(0.06, 0.50),
      color: ['primary', 'secondary', 'secondary'],
      glow: flat ? 0 : 0.42,
    });
    // Low billowing dust collar lifting slightly off the floor around the foot.
    fx.sprites({
      name: 'dust', sprite: 'puff', at: 0.02, count: fx.p.dust * 0.32 * n, emit: 0.05,
      life: [0.30, 0.50], from: { shape: 'box', w: R * 1.15, h: 0.24 },
      dir: Math.PI / 2, spread: 1.5, speed: [0.55, 1.35], drag: 3.5, gravity: 1.8,
      size: [dustPuff * 0.62, dustPuff * 1.05],
      sizeOver: flat ? keys([0, 0.5], [0.22, 1.05], [0.68, 0.82], [1, 0]) : keys([0, 0.4], [0.24, 1.1], [1, 0.65]),
      rot: [0, TAU], spin: calm ? 0 : [-1.4, 1.4],
      alpha: flat ? 1 : 0.78,
      alphaOver: flat ? undefined : fade(0.08, 0.52),
      color: ['secondary', 'primary', 'secondary'],
      glow: flat ? 0 : 0.36,
    });
  }

  // ---- Small pebbles and stone debris hopping up all around within `radius`, even far from the foot.
  if (fx.p.pebbles > 0) {
    // Near-foot heavy chunks launched higher by the direct stomp.
    fx.sprites({
      name: 'pebbles', sprite: 'shard', at: 0.01, count: fx.p.pebbles * 0.34 * n, emit: 0.03,
      life: [0.34, 0.50], from: { shape: 'disc', r: R * 0.38 },
      dir: Math.PI / 2, spread: 0.72,
      speed: calm ? [2.0 * hop, 3.2 * hop] : [2.8 * hop, 4.6 * hop],
      drag: 0.7, gravity: 16,
      size: [0.115 * ps, 0.18 * ps], aspect: [1.05, 1.5], rot: [0, TAU], spin: calm ? 0 : [-9, 9],
      sizeOver: flat ? keys([0, 0.8], [0.72, 1], [1, 0]) : keys([0, 0.8], [0.75, 1], [1, 0.2]),
      alphaOver: flat ? undefined : fall(0.72),
      color: ['core', 'accent', 'secondary'],
      glow: flat ? 0 : 0.6,
    });
    // Far-field pebbles hopping up all around the 3-unit circular area as the ground trembles under them.
    fx.sprites({
      name: 'pebbles', sprite: 'shard', at: 0.04, count: fx.p.pebbles * 0.66 * n, emit: 0.10,
      life: [0.28, 0.44], from: { shape: 'disc', r: R * 0.90 },
      dir: Math.PI / 2, spread: 0.38,
      speed: calm ? [1.5 * hop, 2.5 * hop] : [2.1 * hop, 3.8 * hop],
      drag: 0.5, gravity: 15,
      size: [0.095 * ps, 0.155 * ps], aspect: [1.0, 1.45], rot: [0, TAU], spin: calm ? 0 : [-7, 7],
      sizeOver: flat ? keys([0, 0.75], [0.70, 1], [1, 0]) : keys([0, 0.75], [0.75, 1], [1, 0.2]),
      alphaOver: flat ? undefined : fall(0.70),
      color: ['accent', 'primary', 'secondary'],
      glow: flat ? 0 : 0.55,
    });
  }

  // ---- Sharp shock grit & kinetic flecks flicked off the floor at impact.
  if (fx.p.grit > 0) {
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: 0.015, count: fx.p.grit * k, emit: 0.01,
      life: [0.16, 0.34], from: { shape: 'ring', r: R * 0.22 },
      speed: calm ? [1.0 * R, 1.8 * R] : [1.8 * R, 3.2 * R], drag: 5.5, gravity: 6.5,
      size: [0.06, 0.10], aspect: [2.2, 3.8],
      sizeOver: flat ? keys([0, 1], [0.65, 0.85], [1, 0]) : fall(0.28),
      alphaOver: flat ? undefined : fall(0.45),
      color: ['core', 'accent', 'primary'],
      glow: flat ? 0 : 1,
    });
  }

  // ---- Light, deep thud and heavy short shake.
  fx.light({
    name: 'light', dur: 0.24, color: 'primary',
    intensity: keys([0, 1.8], [0.22, 1.1], [1, 0]), radius: R * 2.4,
  });
  fx.sound('heavy', { pitch: 0.68, volume: 0.95 });
  fx.sound('explosion', { at: 0.02, pitch: 0.55, volume: 0.42 });
  if (!calm) {
    fx.feel({ shake: 0.34, hitstop: 35, zoom: 0.02 });
  }
}

export default defineEffect({
  id: 'footstep.stomp-tremor',
  title: 'Giant footstep',
  category: 'footstep',
  use: 'A giant, mech or boss takes a heavy step and shakes the ground: play it under the foot as it lands.',
  find: {
    en: ['giant footstep', 'stomp tremor', 'boss stomp', 'ground shake', 'heavy step', 'titan step', 'shockwave step'],
    zh: ['巨人脚步', '重踏震动', 'Boss踩踏', '地面震颤', '重步冲击'],
  },
  events: ['footstep', 'land.heavy'],
  timing: 'once',
  duration: DUR,
  extent: 3.7,
  center: [0, 0.15],
  extentMax: 7.4,
  elemental: true,
  params: {
    radius: { default: 3, min: 1.5, max: 4.5, about: 'Reach of the tremor across the ground in units; pebbles hop up all around within this radius.' },
    pebbles: { default: 28, min: 0, max: 56, about: 'Small pebbles and stone chips hopping up across the ground; 0 for none.' },
    dust: { default: 24, min: 0, max: 40, about: 'Low dust puffs bursting outward along the floor from under the foot; 0 for none.' },
    hopHeight: { default: 1, min: 0.5, max: 1.8, about: 'How high the pebbles and debris hop off the floor, as a share of the usual bounce.' },
    waveReach: { default: 1.12, min: 0.75, max: 1.4, about: 'How far the thin seismic ring travels along the ground, as a multiple of radius.' },
    cracks: { default: 7, min: 0, max: 12, about: 'Radial ground cracks splitting out from under the foot; 0 leaves the impact rim only. Rounded to a whole number.' },
    pebbleSize: { default: 1, min: 0.6, max: 1.8, about: 'Size of the hopping pebbles and stone chips.' },
    grit: { default: 12, min: 0, max: 28, about: 'Sharp shock flecks flicked off the floor at impact; 0 for none.' },
  },
  variants: {
    colossus: {
      about: 'A colossal boss footstep: wide reach, a storm of big hopping boulders, dense cracks and a thunderous shake.',
      params: { radius: 4.2, pebbles: 48, dust: 34, hopHeight: 1.4, cracks: 10, pebbleSize: 1.4 },
      shake: 1.7, pitch: 0.78,
    },
    magma: {
      about: 'A molten titan stomp: glowing crimson-and-gold fissures with searing sparks and scorched dust.',
      colors: ['#ff5a1f', '#9c1c1c', '#ffd84a'],
      params: { cracks: 11, grit: 26, pebbles: 30, dust: 16 },
    },
    frost: {
      about: 'A frost giant step: crisp icy blue tremor ring and hopping crystal shards with no dust cloud.',
      colors: ['#63e6ff', '#2b6cb0', '#e6fbff'],
      params: { waveReach: 1.35, pebbles: 36, dust: 0, cracks: 8, grit: 20 },
      parts: { dust: { off: true } },
    },
    heavy: {
      about: 'A compact brute stomp: tighter footprint with a thick low ring of dust and chunky tumbling stones.',
      params: { radius: 2.0, dust: 38, pebbles: 34, pebbleSize: 1.5, waveReach: 0.9 },
      shake: 1.3,
    },
    distant: {
      about: 'A distant off-screen giant step: small pebbles hopping gently along a far thin tremor ring with no impact cracks or dust.',
      params: { radius: 3.4, pebbles: 24, dust: 0, cracks: 0, grit: 0, hopHeight: 0.7, pebbleSize: 0.75 },
      parts: { impact: { off: true }, dust: { off: true }, sparks: { off: true } },
      volume: 0.55, shake: 0.45,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
