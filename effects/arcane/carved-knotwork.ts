import { defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { carvedHalo, carvedPits, carvedStone, knotWeave } from '../../shapes/carved-knotwork.ts';

type Params = 'radius' | 'lobes' | 'grooveWidth' | 'weaveDepth' | 'pitSize' | 'pulseStrength' | 'glowBloom' | 'motes';

/** 3 s is a whole number of drawings in every stepped theme (45 at 15 fps, 36 at 12 fps) and divides mote life 0.75 s cleanly. */
const PERIOD = 3;
const OPEN = 0.42;
const RELEASE = 0.5;
const OUTER_RIM = 0.66;
const INNER_RIM = 0.29;

function make(fx: Fx<Params>, calm: boolean): void {
  const { radius: R, grooveWidth, weaveDepth, pitSize, pulseStrength, glowBloom } = fx.p;
  const lobes = Math.round(fx.p.lobes);
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const solid = fx.look.solid > 0.2 ? 1 : 0;
  const seed = fx.rand.next();

  // Quad half-size gives enough margin around the 0.90 stone rim and soft bloom so nothing clips at the quad edge.
  const quad = R * 1.15;
  const baseWidth = 0.036 * grooveWidth * (soft ? 1 : 1 + 0.2 * (fx.look.chunk - 1));

  // Seamless periodic phase 0..1 over PERIOD; held calm in reduced motion.
  const phase = calm ? 0.25 : (u: number): number => u;
  const reveal = (u: number): number => 0.28 + 0.72 * ease.outCubic(u);
  const stoneRecol = fx.recoloured('stone') || fx.recoloured() ? 1 : 0;

  // Flat themes end by shrinking size to zero before release finishes, with alpha held solid until gone.
  const closeShape = soft
    ? { size: keys([0, 1], [0.65, 0.86], [0.82, 0]), alpha: keys([0, 1], [0.62, 0]) }
    : { size: keys([0, 1], [0.68, 0]), alpha: keys([0, 1], [0.7, 1], [0.74, 0]) };
  const closeHalo = soft
    ? { size: keys([0, 1], [0.72, 0.72], [0.85, 0]), alpha: keys([0, 1], [0.58, 0]) }
    : { size: keys([0, 1], [0.65, 0]), alpha: keys([0, 1], [0.67, 1], [0.71, 0]) };
  const closeMotes = { size: keys([0, 1], [0.35, 0]) };

  // ---- 1. Ambient dark-scene glow pool (soft themes) / crisp radiating rim ticks (flat themes)
  fx.shape(carvedHalo, {
    name: 'halo',
    dur: PERIOD,
    size: quad * 1.24 * k,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 1 : 0.25,
    alpha: soft ? (calm ? 0.65 : 0.9) : 1,
    p: { lobes, phase, bloom: glowBloom, solid, seed },
    close: closeHalo,
  });

  // ---- 2. Carved dark stone relief slab (the effect's `stone` object part; off when objects: false)
  fx.shape(carvedStone, {
    name: 'stone',
    loop: false,
    dur: OPEN,
    size: (u) => quad * (0.78 + 0.22 * ease.outCubic(u)),
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: soft ? keys([0, 0], [0.55, 1], [1, 1]) : 1,
    glow: 0,
    p: { radius: 0.90, lobes, bevel: 0.085, seed, solid, recol: stoneRecol },
  });
  fx.shape(carvedStone, {
    name: 'stone',
    at: OPEN,
    dur: PERIOD,
    size: quad,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: 1,
    glow: 0,
    p: { radius: 0.90, lobes, bevel: 0.085, seed, solid, recol: stoneRecol },
    close: closeShape,
  });

  // ---- 3. Recessed carved stone pits glowing from deep inside the loop eyes and outer margin
  const pitCommon = {
    name: 'pits',
    color: 'accent' as const,
    color2: 'core' as const,
    color3: 'secondary' as const,
    glow: soft ? 0.95 : 0.35,
  };
  fx.shape(carvedPits, {
    ...pitCommon,
    loop: false,
    dur: OPEN,
    size: quad,
    alpha: soft ? keys([0, 0.5], [0.55, 1], [1, 1]) : 1,
    p: { radius: OUTER_RIM, lobes, pitSize, phase: 0, bloom: glowBloom, reveal, solid, seed },
  });
  fx.shape(carvedPits, {
    ...pitCommon,
    at: OPEN,
    dur: PERIOD,
    size: quad,
    alpha: 1,
    p: { radius: OUTER_RIM, lobes, pitSize, phase, bloom: glowBloom, reveal: 1, solid, seed },
    close: closeShape,
  });

  // ---- 4. Interlaced over-and-under carved knotwork grooves glowing in the dark
  const knotCommon = {
    name: 'knotwork',
    color: fx.recoloured('knotwork', true) ? ('primary' as const) : ('primary' as const),
    color2: 'core' as const,
    color3: 'secondary' as const,
    glow: soft ? 0.95 : 0.35,
  };
  fx.shape(knotWeave, {
    ...knotCommon,
    loop: false,
    dur: OPEN,
    size: quad,
    alpha: soft ? keys([0, 0.25], [0.5, 1], [1, 1]) : 1,
    p: {
      radius: OUTER_RIM,
      inner: INNER_RIM,
      weave: weaveDepth,
      width: baseWidth,
      lobes,
      phase: 0,
      pulse: pulseStrength,
      bloom: glowBloom,
      reveal,
      mode: 0,
      solid,
      seed,
    },
  });
  fx.shape(knotWeave, {
    ...knotCommon,
    at: OPEN,
    dur: PERIOD,
    size: quad,
    alpha: 1,
    p: {
      radius: OUTER_RIM,
      inner: INNER_RIM,
      weave: weaveDepth,
      width: baseWidth,
      lobes,
      phase,
      pulse: pulseStrength,
      bloom: glowBloom,
      reveal: 1,
      mode: 0,
      solid,
      seed,
    },
    close: closeShape,
  });

  // ---- 5. Travelling luminous energy veins gliding smoothly through the carved knotwork channels
  fx.shape(knotWeave, {
    name: 'pulse',
    at: OPEN * 0.45,
    dur: PERIOD,
    size: quad,
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: soft ? 1 : 0.4,
    alpha: soft ? (calm ? 0.65 : 0.95) : 1,
    p: {
      radius: OUTER_RIM,
      inner: INNER_RIM,
      weave: weaveDepth,
      width: baseWidth * 0.9,
      lobes,
      phase,
      pulse: calm ? pulseStrength * 0.55 : pulseStrength,
      bloom: glowBloom,
      reveal: 1,
      mode: 1,
      solid,
      seed,
    },
    close: closeShape,
  });

  // ---- 6. Buoyant luminous dust motes drifting up off the glowing carvings (real negative gravity respects gravity & wind)
  if (fx.p.motes > 0) {
    fx.sprites({
      name: 'motes',
      at: OPEN * 0.5,
      dur: PERIOD,
      sprite: 'mote',
      rate: fx.p.motes * fx.intensity,
      // Max life 0.75 s divides PERIOD (3 s) evenly so the looping stream closes seamlessly.
      life: [0.45, 0.75],
      from: { shape: 'ring', r: R * 0.76 },
      dir: Math.PI / 2,
      spread: 2.2,
      speed: calm ? [0.1, 0.28] : [0.28, 0.85],
      gravity: calm ? -0.55 : -2.0,
      drag: 2.8,
      size: [0.06, 0.105],
      sizeOver: keys([0, 0.35], [0.18, 1], [0.75, 0.8], [1, 0]),
      alphaOver: fade(0.15, 0.35),
      color: ['core', 'accent', 'primary'],
      glow: 0.95,
      close: closeMotes,
    });
  }

  // ---- 7. Dynamic light pulsing with the carved grooves, plus awakening and settling audio
  fx.light({
    name: 'halo',
    dur: PERIOD,
    color: 'primary',
    intensity: (u) => (calm ? 0.95 : 1.05 + 0.3 * Math.sin(u * Math.PI * 2)) * glowBloom * k,
    radius: R * 2.6 + 0.6,
    close: { alpha: keys([0, 1], [0.8, 0]) },
  });

  fx.sound('sparkle', { at: 0.02, pitch: 0.85, volume: 0.45 });
  fx.sound('portal', { at: 0.05, pitch: 0.75, volume: 0.28, loop: true });
  fx.sound('whoosh', { when: 'stop', pitch: 0.7, volume: 0.35 });
}

export default defineEffect({
  id: 'arcane.carved-knotwork',
  title: 'Carved knotwork',
  category: 'arcane',
  use: 'Ancient carved knotwork and stone hollows glowing luminously in the dark; place it on a ruin wall, standing stone, altar or cavern floor and stop it when the carving dims.',
  find: {
    en: [
      'carved knotwork glowing in dark',
      'glowing carved knotwork',
      'celtic knot glow',
      'glowing stone carving',
      'luminous relief',
      'ancient knotwork runes',
      'glowing carved stone',
      'wind carved pits glowing brightly',
    ],
    zh: ['黑暗中发光的雕刻绳结', '发光石雕纹样', '凯尔特结发光', '古代浮雕发光', '风蚀发光石坑'],
  },
  events: ['objective', 'portal.open', 'ui.target'],
  timing: 'sustained',
  duration: PERIOD,
  attack: 0.25,
  release: RELEASE,
  extent: 2.3,
  extentMax: 3.3,
  elemental: true,
  kind: 'glyph',
  objects: ['stone'],
  params: {
    radius: {
      default: 1.55,
      min: 1.0,
      max: 2.2,
      about: 'Outer radius of the carved stone medallion and knotwork, in units.',
    },
    lobes: {
      default: 4,
      min: 3,
      max: 6,
      about: 'Number of woven symmetry folds in the interlaced knotwork. Rounded to a whole number.',
    },
    grooveWidth: {
      default: 1.0,
      min: 0.6,
      max: 1.5,
      about: 'Width of the carved glowing knotwork channels.',
    },
    weaveDepth: {
      default: 1.0,
      min: 0.55,
      max: 1.35,
      about: 'Amplitude of the over-and-under braid curves; low makes tight bands, high makes wide open loops.',
    },
    pitSize: {
      default: 0.65,
      min: 0.35,
      max: 1.45,
      about: 'Size and prominence of the glowing recessed carved pits nestled in the stone.',
    },
    pulseStrength: {
      default: 0.9,
      min: 0.25,
      max: 1.5,
      about: 'Strength of the luminous energy veins gliding through the carved grooves.',
    },
    glowBloom: {
      default: 1.0,
      min: 0.4,
      max: 1.6,
      about: 'How strongly the dark carvings radiate luminescence into the surrounding space.',
    },
    motes: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Rate of luminous dust motes drifting up from the glowing carvings per second; 0 for none.',
    },
  },
  variants: {
    windPits: {
      about: 'Wind-carved stone pits glowing brightly with wind-swept luminous dust and the knotwork switched off.',
      colors: ['#ffcf4a', '#ff7418', '#fff1a8', '#ffffff'],
      stretch: [1.28, 0.78],
      wind: 10,
      glow: 1.35,
      parts: { knotwork: { off: true }, pulse: { off: true } },
      params: { pitSize: 1.45, lobes: 5, glowBloom: 1.5, motes: 26 },
    },
    ancientGold: {
      about: 'Warm gold temple knotwork with wide carved grooves, six dense folds and an ember-rich steady glow.',
      colors: ['#ffbd3b', '#c45b0e', '#ffe994', '#fff8d6'],
      speed: 0.7,
      params: { lobes: 6, grooveWidth: 1.35, weaveDepth: 0.75, pitSize: 0.9, pulseStrength: 0.6, glowBloom: 1.2, motes: 18 },
    },
    moonlit: {
      about: 'Cool silver-blue knotwork glowing quietly in deep shadow, with fine three-fold braids and sparse dust.',
      colors: ['#6ee7ff', '#1e4fa8', '#b8f4ff', '#ffffff'],
      params: { lobes: 3, grooveWidth: 0.72, weaveDepth: 1.25, pitSize: 0.45, pulseStrength: 1.35, glowBloom: 1.4, motes: 8 },
    },
    cursedVoid: {
      about: 'Deep violet-magenta abyssal knotwork with heavy pulse surges, five folds and intense drifting sparks.',
      colors: ['#d938ff', '#4e0d8c', '#ff5cc8', '#ffe0ff'],
      speed: 1.35,
      params: { radius: 1.85, lobes: 5, grooveWidth: 1.25, weaveDepth: 1.15, pitSize: 1.05, pulseStrength: 1.45, motes: 24 },
    },
    wovenCrown: {
      about: 'Floating golden woven circle crown with crisp interlaced glowing loops, warm drifting sparks and no stone slab.',
      colors: ['#ffcf4d', '#b8560c', '#ffe994', '#fffbe6'],
      glow: 1.0,
      parts: {
        stone: { off: true },
        pits: { off: true },
        pulse: { colors: ['#ffba26', '#d96b0b', '#fff0a6', '#ffffff'] },
      },
      params: { lobes: 6, grooveWidth: 0.82, weaveDepth: 1.35, pitSize: 0.5, pulseStrength: 1.05, glowBloom: 1.05, motes: 16 },
    },
    bronzeLoops: {
      about: 'Warm glints travel over and under interlocking bronze loops.',
      colors: ['#98532a', '#361b11', '#ffcb80', '#db9149'],
      glow: 0.2,
      parts: {
        stone: { off: true },
        pits: { colors: ['#945629', '#51280e', '#b16b32', '#ffcd82'] },
        halo: { off: true },
        pulse: { colors: ['#eda153', '#783b1e', '#ffdd9d', '#fff8df'] },
      },
      params: { radius: 1.85, lobes: 3, grooveWidth: 1.4, weaveDepth: 1.3, pitSize: 0.5, pulseStrength: 1.5, glowBloom: 0.55, motes: 0 },
    },
    colorfulStone: {
      about: 'Vibrant multi-colored circle of magenta, cyan, violet and gold light glowing brightly on a carved stone slab.',
      colors: ['#ff1e8a', '#555c6b', '#00e5ff', '#ffe066'],
      glow: 0.9,
      parts: {
        stone: { colors: ['#8e96a6', '#525866', '#a8b0bf', '#cbd2de'], saturation: 0.12, brightness: 1.18 },
        knotwork: { colors: ['#ff1e8a', '#6b1fd6', '#ffb703', '#ff94c8'] },
        pulse: { colors: ['#00e5c8', '#0088ff', '#00e5ff', '#70fff0'] },
        pits: { colors: ['#ffbe0b', '#ff5400', '#ffd166', '#fff099'] },
        halo: { colors: ['#ff1e8a', '#5e2bff', '#00e5ff', '#a8f0ff'], brightness: 0.75 },
        motes: { colors: ['#ff1e8a', '#38ff9c', '#00e5ff', '#ffd166'] },
      },
      params: { lobes: 6, grooveWidth: 0.95, weaveDepth: 0.65, pitSize: 1.1, pulseStrength: 0.95, glowBloom: 0.88, motes: 22 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
