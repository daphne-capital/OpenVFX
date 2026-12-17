import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { burst, glow } from '../../shapes/basic.ts';
import { alchemyBar, alchemyBloom } from '../../shapes/arcane-tempered-bar.ts';

type Params = 'length' | 'thickness' | 'bands' | 'heat' | 'reach' | 'bloom' | 'sparks' | 'haze';

/** One slow pass of the heat. 3 s is a whole number of drawings at 12 and 15 a second, so stepped themes loop exactly. */
const PERIOD = 3;
// Seconds the heat front takes to run out along the bar; seconds the bar takes to cool and go out after stop().
const ATTACK = 0.9;
const RELEASE = 0.8;
const UP = Math.PI / 2;
// The glow's quad is this much bigger than the reach it must hold, so its edge never shows as a square.
const ROOM = 1.08;

/** Both versions share one builder; `calm` is the reduced-motion one: the bands hold still, the glint rests. */
function make(fx: Fx<Params>, calm: boolean): void {
  const H = fx.p.length / 2;
  const R = fx.p.thickness;
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  // The hot colour is the near-white core over a dark backdrop. Over a light one every theme turns the core deep, ink
  // on paper, which would draw a dark streak over the bar, so there the main colour is the highlight.
  const hot: Role = fx.look.backdrop === 'light' ? 'primary' : 'core';
  const flow = calm ? 0 : Math.round(fx.p.heat);
  const reach = fx.p.reach;
  const spread = 0.9 * fx.p.bloom + 0.02;

  // The bar and the light it throws, by the number of the heat front: while it runs out (reach from nothing to its
  // standing value) the bands already move at the speed they will keep, so the standing bar takes over seamlessly.
  const bar = (open: boolean): void => {
    const p = {
      half: H, thick: R, bands: fx.p.bands, flow: open ? 0 : flow,
      shift: open ? ramp((-flow * ATTACK) / PERIOD, 0) : 0,
      reach: open ? ramp(0.04, reach, ease.outCubic) : reach,
    };
    const timing = open ? { loop: false, dur: ATTACK } : { at: ATTACK };
    // Flat themes have no fades: the bar cools back to steel and shrinks shut. Soft ones cool and fade.
    const close = flat
      ? { size: (e: number): number => 1 - ease.in(e), p: { reach: ramp(1, 0.3) } }
      : { alpha: fall(0.1, ease.out), p: { reach: ramp(1, 0.3) } };
    if (soft) {
      fx.shape(alchemyBloom, {
        ...timing, name: 'bloom', size: [H + spread * ROOM + 0.1, R + spread * ROOM + 0.1], color: 'primary', color2: 'secondary',
        color3: 'accent', alpha: fx.p.bloom > 0 ? 0.4 : 0, glow: 1, p: { ...p, spread, power: 1 }, close,
      });
    }
    fx.shape(alchemyBar, {
      ...timing, name: 'bar', size: [H + 0.15, R + 0.12], color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.5, p, close,
    });
  };

  // ---- The heat front runs out along the bar, throwing sparks from the hot end.
  bar(true);
  fx.sprites({
    name: 'sparks', loop: false, sprite: 'spark', count: 14 * (fx.p.sparks / 10) * n, emit: ATTACK * 0.6, life: [0.3, 0.55],
    from: { shape: 'box', w: 0.3, h: R * 1.4, at: [-H, 0] }, dir: Math.PI * 0.8, spread: 1.4, speed: [1.4, 3], gravity: 3.5, drag: 1.2,
    size: [0.04, 0.08], aspect: [2, 3.5], sizeOver: fall(0.3), color: [hot, 'primary'], glow: 1,
  });

  // ---- It holds: the bar glows and its bands keep running toward the cold end.
  bar(false);

  // The glint: a bright streak that runs along the top of the bar once a period, from the hot end to the cold.
  const run = (u: number): number => Math.min(1, u * 1.25);
  fx.ribbon({
    name: 'sheen', path: (s) => [-H + 0.3 + s * (2 * H - 0.6), R * 0.45],
    head: calm ? 1 : run, tail: calm ? 0 : (u) => Math.max(0, Math.min(1, u * 1.25 - 0.25)),
    width: R * 0.3, taper: (s) => Math.sin(Math.PI * Math.min(1, Math.max(0, s))) ** 0.5,
    color: hot, alpha: soft ? 0.8 : 1, glow: 0.8, at: ATTACK, close: { size: keys([0, 1], [0.4, 0]), alpha: keys([0, 1], [0.4, 0]) },
  });

  // The hot end: a glare in soft themes, a spiked star in flat ones, which have no glare.
  const at: [number, number] = [-H + 0.2, 0];
  const beat = (u: number): number => 0.5 + 0.5 * Math.cos(u * 2 * Math.PI);
  if (soft) {
    fx.shape(glow, {
      name: 'heat', pos: at, size: [R * 1.6 + 0.25, R * 1.6 + 0.25], color: 'primary', color2: hot, glow: 1,
      alpha: (u) => 0.4 + 0.2 * beat(u), p: { power: 1.6 },
    });
  } else {
    fx.shape(burst, {
      name: 'heat', pos: at, size: R * 1.6 + 0.4, color: 'primary', color2: hot, glow: 0.6,
      p: { radius: 0.9, spikes: 6, sharp: 1.4, inner: 0.35, jitter: 0, }, rot: ramp(0, calm ? 0 : Math.PI / 3),
      close: { size: keys([0, 1], [0.6, 0]) },
    });
  }

  // Sparks thrown off the hot end all the while. The longest life divides the period, so the loop closes.
  fx.sprites({
    name: 'sparks', at: ATTACK, sprite: 'spark', rate: fx.p.sparks * n, life: [0.4, 0.75],
    from: { shape: 'box', w: 0.3, h: R * 1.4, at: [-H, 0] }, dir: Math.PI * 0.8, spread: 1.4, speed: [1.2, 2.6], gravity: 3.5, drag: 1.2,
    size: [0.04, 0.08], aspect: [2, 3.5], sizeOver: fall(0.3), color: [hot, 'primary'], glow: 1, close: { size: keys([0, 1], [0.35, 0]) },
  });

  // Heat shimmer: motes lifting off the part of the bar the heat has reached. Buoyant (a negative gravity, which a
  // game's own gravity scales), so a top-down game gets a gentle drift.
  const lit = Math.min(1, reach);
  fx.sprites({
    name: 'haze', at: ATTACK, sprite: 'mote', rate: fx.p.haze * n, life: [1.5, 3],
    from: { shape: 'box', w: 2 * H * lit * 0.9, h: R * 0.5, at: [-H + H * lit, R] }, dir: UP, spread: 0.5, speed: [0.15, 0.4], gravity: -0.3, drag: 0.2,
    size: [0.05, 0.1], sizeOver: keys([0, 0.3], [0.2, 1], [0.8, 0.8], [1, pix ? 0 : 0.2]), ...(pix ? {} : { alphaOver: fade(0.15, 0.4) }),
    wobble: { amp: 0.08, freq: 0.9 }, color: ['accent', 'secondary'], glow: 1, close: { size: keys([0, 1], [0.4, 0]) },
  });

  fx.light({ name: 'light', pos: at, color: 'primary', intensity: (u) => 0.6 + 0.2 * beat(u), radius: 3 + H });

  // ---- The ending: the bar cools back to steel (its `close` above) while a last shower leaves the hot end.
  fx.sprites({
    name: 'sparks', when: 'stop', sprite: 'spark', count: 14 * (fx.p.sparks / 10) * n, emit: 0.1, life: [0.25, 0.45],
    from: { shape: 'box', w: 0.3, h: R * 1.4, at: [-H, 0] }, dir: Math.PI * 0.8, spread: 2, speed: [1.6, 3.4], gravity: 3.5, drag: 1.6,
    size: [0.04, 0.08], aspect: [2, 3.5], sizeOver: keys([0, 1], [0.7, 0.9], [1, 0]), color: [hot, 'primary'], glow: 1,
  });

  fx.sound('charge', { volume: 0.6 });
  fx.sound('sweep', { when: 'stop', volume: 0.5 });
  if (!calm) fx.feel({ shake: 0.02 });
}

export default defineEffect({
  id: 'arcane.alchemy',
  title: 'Alchemy',
  category: 'arcane',
  kind: 'glow',
  objects: ['bar'],
  use: 'A metal bar or blade is being heated, forged or transmuted: play it on the item, with the hot end on the left, and stop it when the work is done.',
  find: {
    en: ['alchemy', 'tempering', 'temper colors', 'heated metal', 'forge', 'blacksmith', 'heat bands', 'transmutation', 'hot steel', 'crafting'],
    zh: ['炼金', '回火', '热处理', '加热金属', '锻造', '铁匠', '炼金术', '嬗变'],
  },
  events: ['buff.attack', 'charge.gather'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: ATTACK,
  // The bar, the glow round it and the sparks off the hot end.
  extent: 3.6,
  // At length 8 the bar reaches 4 units each way, with the glow at its widest and the sparks beyond the hot end.
  extentMax: 6.8,
  params: {
    length: { default: 4, min: 1.5, max: 8, about: 'Length of the bar, in units; the hot end is on the left.' },
    thickness: { default: 0.3, min: 0.12, max: 0.6, about: 'Half the thickness of the bar, in units: 0.3 is a bar 0.6 units thick.' },
    bands: { default: 5, min: 2, max: 10, about: 'Colour bands along the bar: 2 shows broad bands, 10 narrow ones.' },
    heat: {
      default: 1, min: -2, max: 4,
      about: 'Colour cycles (three bands each) the heat carries along the bar every 3 s; 0 holds the bands still, negative runs them back toward the hot end. Rounded to a whole number.',
    },
    reach: { default: 0.9, min: 0.3, max: 1.3, about: 'How far along the bar the heat has reached, as a share of its length: past it the bar is bare steel.' },
    bloom: { default: 1, min: 0, max: 2, about: 'How far the bar\'s light spreads round it; 0 for none.' },
    sparks: { default: 10, min: 0, max: 30, about: 'Sparks thrown off the hot end each second, and in the burst as it lights and goes out; 0 for none.' },
    haze: { default: 6, min: 0, max: 16, about: 'Heat motes lifting off the bar each second; 0 for none.' },
  },
  variants: {
    temper: {
      about: 'Straw, purple and blue bands, as on a tempered steel blade.',
      colors: ['#e8c25a', '#7a3fc8', '#2d5fe0', '#fff0c0'], params: { bands: 6, reach: 1.1 },
    },
    forge: {
      about: 'A white-hot orange bar in the forge, running fast and throwing sparks.',
      colors: ['#ff7a1a', '#ff3d1a', '#ffc23a', '#fff2c8'], params: { heat: 3, sparks: 24, bloom: 1.6, haze: 12 },
    },
    quench: {
      about: 'Cold blue steel cooling in water: slow, the light close in, no sparks.',
      colors: ['#7fd8ff', '#3f7bff', '#b8f0ff'], params: { heat: -1, reach: 0.6, sparks: 0, bloom: 0.5, haze: 3 }, speed: 0.7,
    },
    needle: {
      about: 'A long slim rod with many fine bands, for a wand or a rapier.',
      params: { length: 7, thickness: 0.12, bands: 9, bloom: 0.6, sparks: 5 },
    },
    ingot: {
      about: 'A short thick ingot with a few broad bands and a heavy glow.',
      params: { length: 2, thickness: 0.5, bands: 3, heat: 1, bloom: 1.5, haze: 10 },
    },
    fretboard: {
      about: 'A long glowing guitar fretboard bar with warm golden fret stripes and a sliding sheen.',
      colors: ['#ffb338', '#4d200d', '#ffe89e', '#fff8dc'],
      params: { length: 6.6, thickness: 0.34, bands: 10, heat: 0, reach: 1.3, bloom: 0.6, sparks: 0, haze: 0 },
      parts: { heat: { off: true } },
    },
  },
  source: 'alchemy/temper-colors-climb',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
