import { clamp01, defineEffect, ease, fade, fall, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { cinderblockRing, coalBed, flameTongues } from '../../shapes/ambient-campfire-in-ruins.ts';
import { glow } from '../../shapes/basic.ts';

type Param = 'flameHeight' | 'blockGlow' | 'emberCount' | 'pitRadius' | 'blocks' | 'flicker' | 'smoke' | 'coalHeat';

const UP = Math.PI / 2;
// Two seconds: a whole number of drawings at both 15 fps (toon: 30) and 12 fps (pixel: 24), so every loop closes cleanly.
const PERIOD = 2;
// Seconds the fire takes to catch and settle into its standing burn.
const IGNITE = 0.3;
// Seconds the fire takes to die down after stop(): flames sink first, then blocks and coals cool slowly.
const RELEASE = 1.0;

/** Darken and grey a smoke puff's painted colour so recolouring reaches the smoke while keeping it sooty. */
const sooty = (p: Particle, t: number): void => {
  const l = 0.2126 * p.rgb[0] + 0.7152 * p.rgb[1] + 0.0722 * p.rgb[2];
  const k = 1 - 0.48 * t;
  p.rgb[0] = (p.rgb[0] + (l - p.rgb[0]) * 0.58 * t) * k;
  p.rgb[1] = (p.rgb[1] + (l - p.rgb[1]) * 0.58 * t) * k;
  p.rgb[2] = (p.rgb[2] + (l - p.rgb[2]) * 0.58 * t) * k;
};

/** Both normal and reduced-motion versions share one builder so they never drift apart. */
function make(fx: Fx<Param>, calm: boolean): void {
  const R = fx.p.pitRadius;
  const H = fx.p.flameHeight;
  const flk = calm ? fx.p.flicker * 0.12 : fx.p.flicker;
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const seed = fx.rand.next();
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Standing quad dimensions: slab & cinderblocks on the ground, coals inside, flames rising in view space.
  const hearthSize = 1.44 * R;
  const coalSize = 0.64 * R;
  const flameH = 1.04 * R * (0.5 + 0.58 * H);
  const flameW = 0.96 * R * (0.86 + 0.16 * H);
  // Keep the flame base (yBase = -0.78 in quad uv) seated right inside the coal bed at any flameHeight.
  const flameY = 0.78 * flameH - 0.18 * R;
  const blocks = Math.round(fx.p.blocks);

  // Seamless periodic firelight flicker (0..1), syncing block glow, warmth pool and light with the flames.
  const firePulse = (u: number): number => {
    const a = 0.5 + 0.35 * Math.sin(u * TAU * 2 + seed * TAU) + 0.15 * Math.cos(u * TAU * 3 - seed * 5);
    return 0.5 + (a - 0.5) * clamp01(flk * 0.75);
  };
  const gentleBreath = pulse(1);

  // Close curves over the release (0 at stop, 1 at end):
  // 1. Flames sink rapidly in the first ~42% of the release.
  const flameCloseSize = flat
    ? (e: number): number => {
      const s = 1 - ease.in(clamp01(e / 0.42));
      return s < 0.22 ? 0 : s;
    }
    : keys([0, 1], [0.08, 0.92], [0.42, 0]);
  const flameCloseHeight = keys([0, 1], [0.4, 0]);

  // 2. Coals stay dimly lit as flames sink, then cool and shrink cleanly out by e = 0.82 (no lingering pebble).
  const coalCloseSize = flat
    ? (e: number): number => {
      const s = e < 0.56 ? 1 : 1 - ease.in(clamp01((e - 0.56) / 0.26));
      return s < 0.25 ? 0 : s;
    }
    : keys([0, 1], [0.56, 1], [0.84, 0]);
  const coalCloseHeat = keys([0, 1], [0.28, 0.72], [0.62, 0.2], [0.8, 0]);

  // 3. Cinderblocks hold their dull-red edge glow while cooling slowly, then close cleanly by e = 0.85.
  const hearthCloseSize = flat
    ? (e: number): number => {
      const s = e < 0.62 ? 1 : 1 - ease.in(clamp01((e - 0.62) / 0.23));
      return s < 0.28 ? 0 : s;
    }
    : keys([0, 1], [0.62, 1], [0.85, 0]);
  const hearthCloseGlow = keys([0, 1], [0.25, 0.82], [0.62, 0.18], [0.82, 0]);

  const introAlpha = flat ? 1 : fade(0.15, 0);
  const shrinkOut = { size: keys([0, 1], [0.32, 0]) };

  // ---- Warm firelight wash on the broken concrete (soft themes only; flat themes read via inked hearth & coals).
  if (soft) {
    fx.shape(glow, {
      name: 'warmth', loop: false, dur: IGNITE, space: 'ground', pos: [0, 0.08 * R],
      size: (u) => 1.9 * R * (0.45 + 0.55 * ease.outCubic(u)),
      color: 'secondary', color2: 'primary', glow: 0.95,
      alpha: (u) => 0.44 * ease.out(u) * (u < 1 ? 1 : 0), p: { power: 1.75 },
    });
    fx.shape(glow, {
      name: 'warmth', at: IGNITE, space: 'ground', pos: [0, 0.08 * R],
      size: (u) => 1.9 * R * (0.94 + 0.1 * firePulse(u)),
      color: 'secondary', color2: 'primary', glow: 0.95,
      alpha: (u) => (0.34 + 0.16 * firePulse(u)) * (0.72 + 0.28 * clamp01(fx.p.blockGlow)),
      p: { power: 1.75 },
      close: { alpha: keys([0, 1], [0.4, 0.4], [0.82, 0]) },
    });
  }

  // ---- Hearth: cracked concrete slab and ring of cinderblocks glowing dull red-orange at their inner edges.
  const ringBase = { radius: 0.56, thick: 0.24, blocks, slab: 0.9, seed };
  fx.shape(cinderblockRing, {
    name: 'hearth', loop: false, dur: IGNITE, space: 'ground',
    size: (u) => hearthSize * (0.35 + 0.65 * ease.outBack(u)),
    color: 'secondary', color2: 'primary', color3: 'core', glow: 0.2,
    alpha: (u) => (u < 1 ? (typeof introAlpha === 'number' ? introAlpha : introAlpha(u)) : 0),
    p: { ...ringBase, glow: (u) => fx.p.blockGlow * (0.15 + 0.85 * ease.out(u)), pulse: 0.5 },
  });
  fx.shape(cinderblockRing, {
    name: 'hearth', at: IGNITE, space: 'ground', size: hearthSize,
    color: 'secondary', color2: 'primary', color3: 'core', glow: 0.2,
    p: { ...ringBase, glow: fx.p.blockGlow, pulse: firePulse },
    close: flat
      ? { size: hearthCloseSize, p: { glow: hearthCloseGlow } }
      : { size: hearthCloseSize, alpha: keys([0, 1], [0.6, 1], [0.82, 0]), p: { glow: hearthCloseGlow } },
  });

  // ---- Coals: irregular bed of dark char lumps and pulsing glowing veins inside the block ring.
  const coalBase = { radius: 0.8, flicker: flk, seed };
  fx.shape(coalBed, {
    name: 'coals', loop: false, dur: IGNITE, space: 'ground',
    size: (u) => coalSize * (0.3 + 0.7 * ease.outCubic(u)),
    color: 'secondary', color2: 'primary', color3: 'core', glow: 0.58,
    alpha: (u) => (u < 1 ? (typeof introAlpha === 'number' ? introAlpha : introAlpha(u)) : 0),
    p: { ...coalBase, heat: (u) => fx.p.coalHeat * (0.2 + 0.8 * ease.out(u)) },
  });
  fx.shape(coalBed, {
    name: 'coals', at: IGNITE, space: 'ground', size: coalSize,
    color: 'secondary', color2: 'primary', color3: 'core', glow: 0.58,
    p: { ...coalBase, heat: fx.p.coalHeat },
    close: flat
      ? { size: coalCloseSize, p: { heat: coalCloseHeat } }
      : { size: coalCloseSize, alpha: keys([0, 1], [0.54, 1], [0.8, 0]), p: { heat: coalCloseHeat } },
  });

  // ---- Flames: five layered campfire flame tongues anchored to the coal bed, immune to wind drift.
  const flameBase = { height: 0.82, width: 0.64, flicker: flk, seed };
  const flameIntroH = (u: number): number => flameH * (0.2 + 0.8 * ease.outBack(u));
  fx.shape(flameTongues, {
    name: 'flames', loop: false, dur: IGNITE, pos: (u) => [0, 0.78 * flameIntroH(u) - 0.18 * R],
    size: [(u) => flameW * (0.35 + 0.65 * ease.outBack(u)), flameIntroH],
    color: 'secondary', color2: 'primary', color3: 'core', glow: 0.85,
    alpha: (u) => (u < 1 ? (typeof introAlpha === 'number' ? introAlpha : introAlpha(u)) : 0),
    p: flameBase,
  });
  fx.shape(flameTongues, {
    name: 'flames', at: IGNITE, pos: [0, flameY], size: [flameW, flameH],
    color: 'secondary', color2: 'primary', color3: 'core', glow: 0.85,
    p: flameBase,
    close: { size: flameCloseSize, p: { height: flameCloseHeight } },
  });

  // ---- Smoke: lazy soot-darkened wisps rising above the flame tips via buoyant negative gravity.
  const rise = (0.68 + 0.5 * H) * Math.sqrt(R);
  const puffScale = Math.sqrt(R) / Math.sqrt(chunk);
  const smokeRate = fx.p.smoke * n;
  const smokeSizeOver = flat
    ? keys([0, 0.38], [0.22, 1], [0.72, 0.85], [1, 0])
    : keys([0, 0.45], [0.25, 0.95], [1, 1.3]);
  const smokeAlphaOver = pix ? undefined : fade(0.2, 0.45);
  const darkenSmoke = (p: Particle): void => sooty(p, 0.24 + 0.42 * ease.smooth(clamp01(p.u * 1.2)));

  if (smokeRate > 0) {
    fx.sprites({
      name: 'smoke', sprite: 'puff', at: IGNITE * 0.5, rate: smokeRate, life: [0.65, 1.0],
      from: { shape: 'disc', r: 0.3 * R, at: [0, 0.78 * flameH] },
      dir: UP, spread: 0.4, speed: [0.6 * rise, 1.0 * rise], gravity: -1.1 * rise, drag: 0.85,
      size: [0.25 * puffScale, 0.39 * puffScale], sizeOver: smokeSizeOver,
      rot: [0, TAU], spin: calm ? 0 : [-0.8, 0.8],
      wobble: calm ? undefined : { amp: 0.1 * R, freq: 1.1 },
      color: ['primary', 'secondary', 'secondary'], alpha: flat ? 0.74 : 0.44, alphaOver: smokeAlphaOver,
      glow: 0.08, each: darkenSmoke, close: shrinkOut,
    });
    // Dying curl of smoke lifting off the cooling coals as the flames sink.
    fx.sprites({
      name: 'smoke', when: 'stop', at: 0.1, sprite: 'puff', count: Math.max(2, fx.p.smoke * 0.55 * k), emit: 0.22,
      life: [0.34, 0.5], from: { shape: 'disc', r: 0.3 * R, at: [0, 0.22 * R] },
      dir: UP, spread: 0.38, speed: [0.6 * rise, 1.0 * rise], gravity: -0.95 * rise, drag: 1.0,
      size: [0.22 * puffScale, 0.34 * puffScale], sizeOver: keys([0, 0.4], [0.25, 1], [0.75, 0.9], [1, 0]),
      rot: [0, TAU], alpha: flat ? 0.74 : 0.4, alphaOver: pix ? undefined : fade(0.1, 0.4),
      color: 'secondary', glow: 0.05, each: darkenSmoke,
    });
  }

  // ---- Embers: buoyant glowing motes and crackling streaks climbing visibly above the flames.
  const emberRate = fx.p.emberCount * n;
  const emberSizeOver = pix
    ? keys([0, 0.5], [0.15, 1], [0.78, 0.8], [1, 0])
    : keys([0, 0.35], [0.15, 1], [0.78, 0.72], [1, 0.18]);
  const emberAlphaOver = pix ? undefined : fade(0.06, 0.3);

  if (emberRate > 0) {
    // Opening crackle burst as the kindling catches.
    fx.sprites({
      name: 'embers', loop: false, at: 0.05, sprite: 'spark', count: Math.max(4, fx.p.emberCount * 0.45 * k), emit: 0.14,
      life: [0.25, 0.45], from: { shape: 'disc', r: 0.4 * R, at: [0, 0.15 * R] },
      dir: UP, spread: 0.95, speed: [1.1 * rise, 2.1 * rise], gravity: -1.6 * rise, drag: 1.4,
      size: [0.055, 0.088], aspect: [2.2, 3.8], sizeOver: fall(0.35), alphaOver: pix ? undefined : fall(0.42),
      color: ['core', 'primary', 'secondary'], glow: 1,
    });
    // Standing buoyant ember motes climbing well clear of the flame tips.
    fx.sprites({
      name: 'embers', sprite: 'mote', rate: emberRate * 0.72, life: [0.6, 1.0],
      from: { shape: 'disc', r: 0.48 * R, at: [0, 0.22 * flameH] },
      dir: UP, spread: 0.52, speed: [0.75 * rise, 1.35 * rise], gravity: -2.0 * rise, drag: 0.65,
      size: [0.068, 0.115], sizeOver: emberSizeOver, alphaOver: emberAlphaOver,
      wobble: calm ? undefined : { amp: 0.14 * R, freq: 1.5 },
      color: ['core', 'primary', 'secondary'], glow: 1, close: shrinkOut,
    });
    // Crisp crackling streaks popping upward out of the fire pit.
    fx.sprites({
      name: 'embers', sprite: 'spark', rate: emberRate * 0.28, life: [0.32, 0.5],
      from: { shape: 'disc', r: 0.38 * R, at: [0, 0.2 * flameH] },
      dir: UP, spread: 0.8, speed: [1.15 * rise, 2.0 * rise], gravity: -2.1 * rise, drag: 1.15,
      size: [0.05, 0.08], aspect: [2.2, 4.0], sizeOver: pix ? keys([0, 0.5], [0.2, 1], [1, 0]) : fall(0.3),
      alphaOver: pix ? undefined : fade(0.05, 0.32),
      color: ['core', 'primary', 'secondary'], glow: 1, close: shrinkOut,
    });
    // Last small lift of embers as the flames sink down into the coals.
    fx.sprites({
      name: 'embers', when: 'stop', at: 0.04, sprite: 'mote', count: Math.max(4, fx.p.emberCount * 0.4 * k), emit: 0.18,
      life: [0.24, 0.38], from: { shape: 'disc', r: 0.38 * R, at: [0, 0.12 * R] },
      dir: UP, spread: 0.65, speed: [0.9 * rise, 1.65 * rise], gravity: -1.4 * rise, drag: 1.2,
      size: [0.06, 0.1], sizeOver: keys([0, 1], [0.65, 0.85], [1, 0]),
      color: ['core', 'primary', 'secondary'], glow: 1,
    });
  }

  // ---- Dynamic world light, breathing and flickering in sync with the fire and cooling slowly at stop.
  fx.light({
    name: 'light', loop: false, dur: IGNITE, pos: [0, 0.4 * R], color: 'primary',
    intensity: ramp(0.2, 1.0, ease.out), radius: 3.4 * R + 0.8,
  });
  fx.light({
    name: 'light', at: IGNITE, pos: [0, 0.4 * R], color: 'primary',
    intensity: (u) => (0.85 + 0.32 * firePulse(u) + 0.1 * gentleBreath(u)) * (0.75 + 0.25 * H),
    radius: 3.4 * R + 0.8,
    close: { alpha: keys([0, 1], [0.42, 0.4], [0.85, 0]) },
  });

  // ---- Sound & subtle ignition feel.
  fx.sound('whoosh', { volume: 0.45, pitch: 0.85 });
  fx.sound('rain', { loop: true, volume: 0.26, pitch: 0.65 });
  fx.sound('pop', { when: 'stop', volume: 0.35, pitch: 0.7 });
  if (!calm) {
    fx.feel({ shake: 0.03 });
  }
}

export default defineEffect({
  id: 'ambient.campfire-in-ruins',
  title: 'Campfire in the Ruins',
  category: 'ambient',
  use: 'A low campfire burns inside a ring of cracked cinderblocks on a broken concrete slab, warming the ruins with flickering light, rising embers and slow-cooling blocks.',
  find: {
    en: ['campfire', 'fire pit', 'cinderblock fire', 'ruins fire', 'wasteland campfire', 'brazier', 'shelter hearth', 'bonfire', 'glowing coals'],
    zh: ['篝火', '废墟篝火', '火堆', '火坑', '炭火', '营火'],
  },
  events: ['fire.burn'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: IGNITE,
  extent: 2.45,
  center: [0, 0.65],
  // At pitRadius 1.75 and flameHeight 1.8 the tallest flames and rising smoke/embers stay within 5.4 units of center.
  extentMax: 5.4,
  elemental: true,
  source: 'campfire-in-ruins/cinderblock-ring-fire-pit',
  params: {
    flameHeight: { default: 1, min: 0.45, max: 1.8, about: 'Height of the dancing flame tongues and how high the embers rise.' },
    blockGlow: { default: 1, min: 0, max: 2, about: 'How brightly the inner cinderblock edges and concrete cracks glow with heat; 0 for cold unlit blocks.' },
    emberCount: { default: 16, min: 0, max: 36, about: 'Buoyant embers and crackling sparks rising per second; 0 for none.' },
    pitRadius: { default: 1, min: 0.55, max: 1.75, about: 'Radius of the cinderblock ring and coal bed in units.' },
    blocks: { default: 7, min: 4, max: 12, about: 'Number of cracked cinderblocks forming the ring; rounded to a whole number.' },
    flicker: { default: 1, min: 0, max: 2, about: 'How strongly the flames sway and the coals and firelight pulse; 0 holds them steady.' },
    smoke: { default: 5, min: 0, max: 14, about: 'Smoke puffs curling upward from the fire per second; 0 for none.' },
    coalHeat: { default: 1, min: 0.35, max: 1.8, about: 'Brightness and coverage of the glowing coal veins inside the pit.' },
  },
  variants: {
    dying: {
      about: 'A smouldering fire nearly down to ash: low flames, dull coals, sparse embers and thick curling smoke.',
      colors: ['#ff5a1f', '#7a1c0a', '#ffad42'], speed: 0.75,
      params: { flameHeight: 0.5, blockGlow: 0.65, emberCount: 5, coalHeat: 0.7, smoke: 10 },
    },
    bonfire: {
      about: 'A roaring wasteland bonfire: a wide cinderblock ring, tall leaping flames, blazing edges and a shower of sparks.',
      colors: ['#ff8c1a', '#b82500', '#ffe875'], volume: 1.25,
      params: { pitRadius: 1.45, flameHeight: 1.65, blockGlow: 1.8, emberCount: 32, coalHeat: 1.6, flicker: 1.6 },
    },
    chemical: {
      about: 'An eerie scavenged-fuel burn: acid-green flames inside a tight five-block ring with fierce flicker and dense smoke.',
      colors: ['#6bff2e', '#1a6614', '#d8ff66'],
      params: { blocks: 5, flameHeight: 1.35, blockGlow: 1.5, flicker: 1.8, smoke: 11 },
    },
    shelter: {
      about: 'A small quiet cooking fire tucked in a shelter corner: compact ring, steady low flame and no smoke.',
      params: { pitRadius: 0.65, flameHeight: 0.6, flicker: 0.25, emberCount: 4, smoke: 0 }, volume: 0.5,
    },
    blueGas: {
      about: 'A hot clean gas-line flare in broken rubble: electric-blue flames, bright heated blocks and zero smoke.',
      colors: ['#2ea8ff', '#0e348a', '#9ce6ff'], speed: 1.25,
      params: { flameHeight: 1.45, blockGlow: 1.75, coalHeat: 1.5, emberCount: 22, smoke: 0 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
