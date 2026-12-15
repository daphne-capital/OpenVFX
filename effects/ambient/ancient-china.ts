import { defineEffect, ease, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { paperLantern, trenchFigures, trenchPool, trenchShadows } from '../../shapes/ambient-trench.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'figures' | 'rows' | 'passes' | 'shadowLength' | 'glowRadius' | 'lanternSize' | 'flicker' | 'dust';

/** Seconds one period takes: the lantern goes along the trench and back `passes` times in it. */
const PERIOD = 6;
/** Where the front row stands on the ground, and how high the lantern hangs above it. */
const GROUND = -0.7;
const HANG = 1.25;
/** Half-height of the trench's drawing area, and the room left past the end figures for light and shadow. */
const HEIGHT = 2;
const MARGIN = 1.85;

/** Both versions share one builder; `calm` is the reduced-motion one: the lantern rests and the air holds still. */
function make(fx: Fx<Params>, calm: boolean): void {
  const n = Math.round(fx.p.figures);
  const rows = Math.round(fx.p.rows);
  const passes = Math.round(fx.p.passes);
  const half = ((n - 1) / 2);
  const width = half + MARGIN;
  const reach = fx.p.glowRadius;
  const flat = fx.look.solid > 0;
  const k = Math.sqrt(fx.intensity);
  // The lantern swings along the whole row and a little beyond it, and back, `passes` times a period. At rest it
  // stands left of the middle, so the light and the shadows still show where it has stopped.
  const reachX = half + 0.9;
  const lanternX = (u: number): number => (calm ? -reachX * 0.35 : -reachX * Math.cos(TAU * passes * u));
  const lanternY = (u: number): number => GROUND + HANG + (calm ? 0 : 0.05 * Math.sin(TAU * passes * 3 * u));
  const sway = (u: number): number => (calm ? 0 : 0.1 * Math.sin(TAU * passes * 2 * u));
  // The flame wavers by whole turns of two quick beats a period, so the loop closes.
  const waver = (u: number): number => (calm ? 0 : 0.5 * Math.sin(TAU * 17 * u) + 0.5 * Math.sin(TAU * 29 * u + 1));
  const common = {
    n, rows, gap: 1, reach, len: fx.p.shadowLength, solid: flat ? 1 : 0, yb: GROUND,
  };
  // What the release does to the lit parts: the lantern goes out and the figures sink back into the dark.
  const out = { p: { fade: fall(0, ease.out) }, size: keys([0, 1], [0.7, 1], [1, 0]), alpha: keys([0, 1], [0.7, 1], [1, 0]) };

  // ---- The light on the packed earth, then the shadows laid over it, then the figures the light lifts out.
  fx.shape(trenchPool, {
    name: 'pool', size: [width, HEIGHT], color: 'primary', color2: 'core', color3: 'secondary', glow: 0.7, close: out,
    p: { ...common, lx: (u) => lanternX(u), ly: (u) => lanternY(u), fade: 1, grain: 1 },
  });
  fx.shape(trenchShadows, {
    name: 'shadows', size: [width, HEIGHT], color: 'secondary', color2: 'secondary', color3: 'secondary', glow: 0, close: out,
    p: { ...common, lx: (u) => lanternX(u), ly: (u) => lanternY(u), fade: 1 },
  });
  fx.shape(trenchFigures, {
    name: 'figures', size: [width, HEIGHT], color: 'secondary', color2: 'accent', color3: 'core', glow: 0.35, close: out,
    p: { ...common, lx: (u) => lanternX(u), ly: (u) => lanternY(u), fade: 1 },
  });

  // ---- The lantern: a halo of its light and the paper lantern itself, swaying a little as it is carried.
  const size = 0.62 * fx.p.lanternSize;
  const flick = fx.p.flicker;
  const wavering = (u: number): number => 1 + 0.12 * flick * waver(u);
  if (flat) {
    fx.shape(solidRing, {
      name: 'halo', size: (u) => size * 2.1 * wavering(u), pos: (u) => [lanternX(u), lanternY(u)], color: 'primary', color2: 'core', glow: 0,
      p: { radius: 0.8, width: 0.07 }, close: { size: ramp(1, 0, ease.in) },
    });
  } else {
    fx.shape(glow, {
      name: 'halo', size: (u) => size * (1 + reach * 0.4) * wavering(u), pos: (u) => [lanternX(u), lanternY(u)], color: 'primary', color2: 'core', glow: 1,
      alpha: 0.5, p: { power: 1.4 }, close: { alpha: fall(0, ease.out) },
    });
  }
  fx.shape(paperLantern, {
    name: 'lantern', size: (u) => size * (1 + 0.03 * flick * waver(u)), pos: (u) => [lanternX(u), lanternY(u)], rot: (u) => sway(u),
    color: 'primary', color2: 'core', color3: 'secondary', glow: 0.8, close: { size: keys([0, 1], [0.7, 0.6], [1, 0]) },
    p: { flame: (u) => 1 + 0.35 * flick * waver(u), solid: flat ? 1 : 0 },
  });

  // ---- Dust in the lantern's light. Each mote only shows while the lantern is near it, so the beam seems to carry
  // the dust along. A mote's birth time is known from its number (births are spread over the period).
  const reachDust = reach * 0.8;
  fx.sprites({
    name: 'dust', sprite: 'mote', count: fx.p.dust * k, emit: PERIOD, life: [2, 3.5],
    from: { shape: 'box', w: 2 * (half + 0.6), h: 1.6, at: [0, GROUND + 0.7] },
    speed: calm ? 0 : [0.02, 0.1], dir: Math.PI / 2, spread: 1.2, gravity: -0.05, drag: 0.4,
    size: [0.035, 0.07], sizeOver: fall(0.6), color: ['core', 'primary', 'accent'], glow: 1,
    each(p) {
      const t = ((((p.i + 0.5) / p.n) * PERIOD + p.age) % PERIOD) / PERIOD;
      const d = Math.hypot(p.x - lanternX(t), p.y - lanternY(t));
      const near = Math.max(0, 1 - d / reachDust);
      p.alpha *= near * near;
    },
  });

  fx.sound('sweep', { loop: true, volume: 0.35 });
}

export default defineEffect({
  id: 'ambient.ancient-china',
  title: 'Lantern along the trench',
  category: 'ambient',
  use: 'An excavation scene of buried clay figures: a lantern is carried along the trench and lifts each row of faces out of the dark, throwing their shadows across the earth. Place it at the middle of the trench floor.',
  find: {
    en: ['lantern', 'excavation', 'archaeology', 'trench', 'terracotta army', 'clay soldiers', 'tomb', 'ancient china', 'torch light', 'shadows', 'museum pit'],
    zh: ['灯笼', '兵马俑', '考古', '发掘', '陪葬坑', '古代中国', '陶俑', '影子', '秦始皇陵'],
  },
  events: ['objective', 'ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: 0.9,
  attack: 0.6,
  extent: 5.4,
  center: [0, 0],
  extentMax: 8,
  params: {
    figures: { default: 7, min: 3, max: 9, about: 'Clay figures standing in each row of the trench. Rounded to a whole number.' },
    rows: { default: 2, min: 1, max: 3, about: 'Rows of figures, each behind the last. Rounded to a whole number.' },
    passes: { default: 1, min: 1, max: 3, about: 'Times the lantern is carried along the trench and back every 6 s; 3 is a hurried sweep. Rounded to a whole number.' },
    shadowLength: { default: 1, min: 0.3, max: 2, about: 'How far each shadow stretches across the floor; 0.3 is a short stub, 2 is a long streak.' },
    glowRadius: { default: 2.2, min: 1.2, max: 3.5, about: 'How far the lantern light reaches, in units: a small value lights one figure at a time, a large one lights a whole stretch.' },
    lanternSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of the lantern and its halo; 1.6 is a big festival lantern.' },
    flicker: { default: 0.5, min: 0, max: 1, about: 'How much the flame wavers; 0 for a steady flame.' },
    dust: { default: 30, min: 0, max: 60, about: 'Specks of dust hanging in the light each period; 0 for none.' },
  },
  variants: {
    moonlit: {
      about: 'A cold blue lantern that crawls slowly along a wide, quiet trench with long shadows, for a night-time dig.',
      colors: ['#7fb8ff', '#3a5fd0', '#d8ecff'], speed: 0.6, params: { shadowLength: 1.6, flicker: 0, glowRadius: 3 },
    },
    ember: {
      about: 'A small red lantern that hurries back and forth with a nervous flame, for a tense, haunted dig.',
      colors: ['#ff4a2a', '#a31a14', '#ffd27a'], params: { passes: 3, flicker: 1, glowRadius: 1.5, lanternSize: 0.8, shadowLength: 1.4 },
    },
    crowd: {
      about: 'Three full rows of figures lit by a wide lantern, the whole army in the pit, with dust thick in the light.',
      params: { figures: 9, rows: 3, glowRadius: 3, dust: 55, shadowLength: 0.8 },
    },
    jade: {
      about: 'A green-lit trench with a big steady lantern and short shadows, for a tomb of jade and bronze.',
      colors: ['#6bff9a', '#1f8a5b', '#e6fff0'], params: { lanternSize: 1.4, flicker: 0.1, shadowLength: 0.6, dust: 15 },
    },
    bare: {
      about: 'Only the figures and their shadows: no halo, no dust, no pool of light on the earth, for a quiet museum scene.',
      parts: { halo: { off: true }, dust: { off: true }, pool: { off: true } }, params: { flicker: 0.1 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
