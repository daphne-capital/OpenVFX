import { defineEffect, fade, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { lanternGlow, lanternRow, lanternShadow } from '../../shapes/cosmic-lantern.ts';

type Params =
  | 'count' | 'spacing' | 'size' | 'cord' | 'tassel' | 'sag' | 'swingArc' | 'swingRate' | 'lag' | 'glow' | 'shadow' | 'motes';

// One cycle of the gust: a multiple of 1/3 s so stepped themes close the loop.
const PERIOD = 3;
const tau = Math.PI * 2;

/** Both versions share one builder; `calm` is the reduced-motion one: the lanterns hang almost still, swaying a few degrees. */
function make(fx: Fx<Params>, calm: boolean): void {
  const n = Math.round(fx.p.count);
  const { spacing, size, cord, tassel, sag, lag } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const arc = ((calm ? Math.min(fx.p.swingArc, 8) : fx.p.swingArc) * Math.PI) / 180;
  const cycles = Math.max(1, Math.round(fx.p.swingRate));

  // Geometry of one lantern, in units. The quad's top edge is where the cord is tied to the string.
  const rx = 0.36 * size;
  const ry = 0.44 * size;
  const ch = 0.075 * size;
  const tl = tassel * size * 0.7;
  const Hh = (cord + 1.8 * ry + 4 * ch + tl) / 2;
  const cy = Hh - cord - 2 * ch - 0.9 * ry;

  // The string runs a little past the first and last lantern and sags between its two ends.
  const half = ((n - 1) / 2) * spacing;
  const Xe = half + 0.7 * spacing;
  const stringY = (x: number): number => -sag * (1 - (x / Xe) ** 2);
  const shut = keys([0, 1], [0.5, 1], [0.85, 0]);
  const dim = keys([0, 1], [0.6, 1], [0.85, 0]);
  // The row's quad reaches from just above the string to under the lowest tassel, and sideways past the widest swing.
  const Hr = (0.2 + sag + 2 * Hh + 0.3) / 2;
  const cqy = 0.2 - Hr;
  const Wr = half + Hh * Math.sin(Math.min(arc, 0.7)) + rx * 1.3 + 0.3;
  const R = 1.0 * size * fx.p.glow;
  const Wg = half + Hh * Math.sin(Math.min(arc, 0.7)) + R + 0.2;
  const groundY = cqy - Hr - 0.35 * size;
  const row = { n, spacing, sag, xe: Xe, cq: -cqy, arc, cycles, lag, calm: calm ? 1 : 0, hh: Hh, cy, rx, ry };

  // ---- the shadows on the lane below: dark pools that slide to and fro as each lantern swings.
  fx.shape(lanternShadow, {
    name: 'shadow', space: 'ground', size: [Wr + 1.2, 0.7 * size], pos: [0, groundY], color: 'dark', glow: 0,
    alpha: (flat ? 0.3 : 0.5) * fx.p.shadow, p: { ...row, sr: 0.55 * size }, close: { alpha: dim, p: { sr: shut } },
  });

  // ---- the glow each lantern pours into the air round it.
  fx.shape(lanternGlow, {
    name: 'glow', size: [Wg, Hr + R], pos: [0, cqy], color: 'secondary', color2: 'primary', glow: flat ? 0 : 1,
    alpha: flat ? 0.42 : 0.62, p: { ...row, r: R }, close: { alpha: dim, p: { r: shut } },
  });
  fx.light({ name: 'glow', color: 'primary', radius: 2.4 * fx.p.glow * size + half, pos: [0, -Hh], intensity: 0.9 });

  // ---- the string the lanterns hang from. It shivers a little with the gust.
  fx.ribbon({
    name: 'string', dur: PERIOD, color: 'secondary', glow: 0, segments: 16,
    path: (s, u) => {
      const x = (s * 2 - 1) * Xe;
      return [x, stringY(x) + (calm ? 0 : 0.035 * Math.sin(tau * (cycles * u + s * 1.5)) * Math.sin(Math.PI * s))];
    },
    head: 1, tail: 0, width: 0.09 * Math.max(0.8, size * 0.8), taper: () => 1, alpha: 1,
    close: { size: keys([0, 1], [0.5, 1], [0.8, 0]), alpha: keys([0, 1], [0.8, 0]) },
  });

  // ---- the lanterns: one shape for the whole row, each tied at the string and swinging about its tie point.
  fx.shape(lanternRow, {
    name: 'lanterns', size: [Wr, Hr], pos: [0, cqy], color: 'primary', color2: 'accent', color3: 'core', glow: 0.7,
    p: { ...row, ch, tl }, close: { alpha: dim, p: { k: shut } },
  });

  // ---- luck motes: warm specks that drift up off the lanterns on the same air that sways them.
  fx.sprites({
    name: 'motes', sprite: 'mote', rate: fx.p.motes * k, life: [0.5, 1],
    from: { shape: 'box', w: half * 2 + spacing, h: 0.5 * size, at: [0, cqy] }, dir: Math.PI / 2, spread: 0.9, speed: [0.1, 0.4], gravity: -0.5,
    size: [0.04, 0.08], sizeOver: fall(0.3), alphaOver: fade(0.15, 0.5), color: ['core', 'accent', 'primary'], glow: 1,
    close: { size: keys([0, 1], [0.4, 0]) },
  });

  fx.sound('whoosh', { volume: 0.2 });
}

export default defineEffect({
  id: 'cosmic.lunar-new-year',
  title: 'Lunar New Year',
  category: 'cosmic',
  use: 'A festival lane at night: a row of red paper lanterns on a string that a gust sets swaying out of step, glowing and throwing shadows that slide across the ground.',
  find: {
    en: ['lanterns', 'lunar new year', 'red lanterns', 'paper lanterns', 'chinese new year', 'festival lights', 'lantern festival', 'string of lanterns'],
    zh: ['红灯笼', '春节', '新年', '灯笼', '元宵', '挂灯'],
  },
  events: ['buff.luck'],
  timing: 'sustained',
  duration: PERIOD,
  release: 0.6,
  attack: 0.06,
  extent: 4.1,
  center: [0, -1.6],
  extentMax: 7.5,
  elemental: true,
  params: {
    count: { default: 5, min: 3, max: 7, about: 'How many lanterns hang on the string. Rounded to a whole number.' },
    spacing: { default: 1.3, min: 0.9, max: 1.4, about: 'Distance between neighbouring lanterns in units, and so how far their glows overlap.' },
    size: { default: 1.15, min: 0.6, max: 1.4, about: 'Size of each lantern: 0.6 small tea lanterns, 1.5 big gate lanterns.' },
    cord: { default: 0.5, min: 0.25, max: 0.8, about: 'Length of the cord each lantern hangs from; a longer cord swings wider.' },
    tassel: { default: 0.7, min: 0.3, max: 1.4, about: 'Length of the tassel under each lantern.' },
    sag: { default: 0.3, min: 0, max: 0.7, about: 'How far the string droops in the middle: 0 for a taut string.' },
    swingArc: { default: 20, min: 5, max: 38, about: 'How far the lanterns swing to each side at the height of the gust, in degrees.' },
    swingRate: { default: 2, min: 1, max: 4, about: 'Swings each lantern makes in every 3 s cycle. Rounded to a whole number.' },
    lag: { default: 0.7, min: 0, max: 1.5, about: 'How far out of step the lanterns sway: 0 swings them all together, 1.5 makes each its own rhythm.' },
    glow: { default: 1, min: 0.5, max: 1.5, about: 'Size of the pool of light round each lantern.' },
    shadow: { default: 1, min: 0, max: 1.5, about: 'Strength of the shadows sliding on the ground below: 0 for none.' },
    motes: { default: 6, min: 0, max: 14, about: 'Warm specks drifting up off the lanterns each second: 0 for none.' },
  },
  variants: {
    gale: {
      about: 'A hard wind: lanterns thrown wide and fast, jostling out of step.',
      params: { swingArc: 36, swingRate: 3, lag: 1.3, motes: 12 },
    },
    gate: {
      about: 'Two or three big lanterns on long cords, slow and stately, for a temple gate.',
      params: { count: 3, size: 1.4, cord: 0.8, spacing: 1.4, swingArc: 11, swingRate: 1, tassel: 1.3, glow: 1.4 },
    },
    garland: {
      about: 'A long, low garland of small lanterns on a drooping string, glinting with motes.',
      params: { count: 7, size: 0.65, spacing: 1, sag: 0.6, cord: 0.3, motes: 12, tassel: 0.6 },
    },
    jade: {
      about: 'Cool green-white lanterns for a moonlit garden festival.',
      colors: ['#58e0a8', '#1e8f78', '#f4fff0'], params: { glow: 1.3, swingArc: 14 },
    },
    still: {
      about: 'A windless lane: lanterns hang almost still, with only the glow and the shadows to show.',
      params: { swingArc: 5, lag: 0.3, motes: 3 }, speed: 0.7,
    },
  },
  source: 'lunar-new-year/lantern-row-in-the-wind',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
