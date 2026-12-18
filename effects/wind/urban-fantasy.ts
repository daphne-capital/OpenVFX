import { bump, defineEffect, fade, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { stallBody, stallLamp, stallReflection } from '../../shapes/wind-stalls.ts';

type Param =
  | 'stalls' | 'spacing' | 'height' | 'sweep' | 'wake' | 'linger' | 'order' | 'flare' | 'puddle' | 'street' | 'rattle' | 'gust' | 'debris' | 'rain';

/** The whole effect. The last stall wakes at `sweep` (0.8 at most), is up 0.45 of `wake` (0.7 at most) later, stays `linger` (0.3 at most) and sinks away in 0.24. */
const DURATION = 1.7;

/**
 * A gust of wind runs along a row of night-market stalls under a bridge: it rattles each shutter up in turn, each lamp
 * flares as its stall wakes, and the puddle's reflections spread and join into one warm street. `calm` is the
 * reduced-motion version: the same stalls waking in turn, with the shutters still and no streaks of wind.
 */
function market(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const count = Math.round(fx.p.stalls);
  const W = (count * fx.p.spacing) / 2;
  const Hs = fx.p.height;
  const sweep = fx.p.sweep;
  const rattle = calm ? 0 : fx.p.rattle;
  const row = { count, sweep: sweep / DURATION, life: fx.p.wake / DURATION, end: (sweep + 0.45 * fx.p.wake + fx.p.linger) / DURATION, order: fx.p.order, height: Hs, rattle };
  const room = Hs * 0.5 + 0.3;
  const reach = fx.p.puddle;
  const rd = reach / 2 + 0.15;
  const alpha = keys([0, 1], [0.97, 1], [1, 0]);

  // The puddle: below the floor, drawn first.
  fx.shape(stallReflection, {
    name: 'reflections', size: [W + 0.3, rd], pos: [0, 0.1 - rd], color: 'core', color2: 'primary', color3: 'accent', alpha, glow: 0.7,
    p: { ...row, reach, street: fx.p.street },
  });

  // Rain falling into the lamplight; each drop lands on the floor as it dies.
  if (fx.p.rain >= 1) {
    const fallH = Hs + 1;
    fx.sprites({
      name: 'rain', sprite: 'spark', count: fx.p.rain * n, emit: 1, life: [0.5, 0.5],
      from: { shape: 'line', from: [-W, fallH], to: [W, fallH] }, dir: -Math.PI / 2, spread: 0.05, speed: [0, 0.5],
      gravity: (2 * fallH) / 0.25, size: [0.05, 0.08], aspect: [5, 8], alphaOver: fade(0.1, 0.3), sizeOver: fall(0.7),
      color: ['accent', 'core', 'primary'], alpha: 0.8, glow: 0.8,
    });
  }

  // The lit windows and their lamps, then the shutters over them.
  fx.shape(stallLamp, {
    name: 'lamps', size: [W, room], pos: [0, room - 0.3], color: 'core', color2: 'primary',
    alpha, glow: 0.9, p: { ...row, flare: fx.p.flare },
  });
  fx.shape(stallBody, {
    name: 'stalls', size: [W, room], pos: [0, room - 0.3], color: 'accent', color2: 'secondary', color3: 'primary',
    alpha, glow: 0.2, p: row,
  });

  // The gust: streaks of wind racing along the row, or out from its middle both ways.
  if (!calm && fx.p.gust >= 1) {
    const centre = fx.p.order > 0.5;
    const dirs = centre ? [0, Math.PI] : [0];
    // The longest streak (1.5 times the speed, for 0.5 s) just reaches the far end of the row, or of its half.
    const run = ((centre ? W : 2 * W) + 1.5) / 0.75;
    for (const dir of dirs) {
      const x0 = centre ? 0 : -W - 1.5;
      fx.sprites({
        name: 'gust', sprite: 'spark', count: (fx.p.gust * n) / dirs.length, emit: sweep * 0.9 + 0.1, life: [0.3, 0.5],
        from: { shape: 'line', from: [x0, 0.4], to: [x0, Hs + 0.8] }, dir, spread: 0.05,
        speed: [run, run * 1.5], size: [0.07, 0.11], aspect: [8, 14],
        alphaOver: bump(0.3), sizeOver: fall(0.3), color: ['core', 'accent', 'primary'], alpha: 1, glow: 0.7,
      });
    }
  }

  // Scraps of paper and leaves lifted by the gust, tumbling down again.
  if (fx.p.debris >= 1) {
    const at = 0.15;
    const emit = sweep * 0.7;
    const L = DURATION - 0.05 - at - emit;
    fx.sprites({
      name: 'debris', sprite: 'shard', at, count: fx.p.debris * (calm ? 0.5 : 1) * n, emit, life: [L * 0.6, L],
      from: { shape: 'line', from: [-W, 0.2], to: [W, 0.6] }, dir: 0.7, spread: 0.9, speed: [1.5, 4], drag: 1.5, gravity: 4,
      size: [0.1, 0.2], aspect: [1, 2], spin: [-8, 8], rot: [0, 6.28], sizeOver: fall(0.5), alphaOver: fade(0.05, 0.3),
      color: ['secondary', 'accent', 'primary'], glow: 0.2,
    });
  }

  fx.light({
    name: 'light', dur: 1.6, pos: [0, Hs * 0.5], color: 'primary', radius: W + 3,
    intensity: keys([0, 0], [0.25, 0.8], [0.5, 1.8], [0.75, 1.4], [1, 0]),
  });
  fx.feel(calm ? {} : { shake: 0.1 });
  fx.sound('whoosh', { pitch: 0.8, volume: 0.7 });
  fx.sound('sparkle', { at: 0.25, pitch: 0.7, volume: 0.5 });
}

export default defineEffect({
  id: 'wind.urban-fantasy',
  title: 'Lamp stalls wake',
  category: 'wind',
  kind: 'lamprow',
  objects: ['lamps', 'stalls'],
  use: 'A gust of wind wakes a night market under a bridge: shutters rattle up and lamps flare in turn. Play it at the middle of the row of stalls, on the street.',
  find: {
    en: ['night market', 'lamp stalls', 'shutters rattle', 'gust of wind', 'street lamps', 'market wakes', 'bazaar', 'puddle reflection', 'urban fantasy'],
    zh: ['夜市', '摊位', '卷帘门', '阵风', '街灯', '积水倒影', '都市奇幻'],
  },
  events: ['level.start', 'scene.change', 'reward.big'],
  timing: 'once',
  duration: DURATION,
  extent: 6.5,
  center: [0, 0.4],
  // 9 stalls 2.4 units apart are 10.8 units to a side; the gust starts 1.5 before them and the litter lands 3 beyond.
  extentMax: 14.5,
  elemental: true,
  params: {
    stalls: { default: 6, min: 3, max: 9, about: 'How many stalls stand in the row. Rounded to a whole number.' },
    spacing: { default: 1.8, min: 1.3, max: 2.4, about: 'Distance between neighbouring stalls, in units.' },
    height: { default: 2.2, min: 1.6, max: 3, about: 'How tall each stall stands, in units.' },
    sweep: { default: 0.5, min: 0.2, max: 0.8, about: 'Seconds the waking takes to pass along the row: a tiny number wakes them nearly together.' },
    wake: { default: 0.5, min: 0.3, max: 0.7, about: 'Seconds each stall takes to wake: its shutter shivers, rolls up and the lamp flares.' },
    linger: { default: 0.25, min: 0.1, max: 0.3, about: 'Seconds the whole row stays lit, with its reflections joined, before the stalls sink away.' },
    order: { default: 0, min: 0, max: 1, about: 'Which stall wakes first: 0 runs from the left end to the right, 1 wakes the middle first and spreads out both ways.' },
    flare: { default: 1, min: 0.5, max: 1.6, about: 'How big each lamp flares as its stall wakes.' },
    puddle: { default: 1.6, min: 0.8, max: 2.5, about: 'How deep the reflections reach into the puddle, in units.' },
    street: { default: 1, min: 0, max: 1, about: 'How far the reflections spread sideways to join into one warm street; 0 keeps them apart.' },
    rattle: { default: 1, min: 0, max: 1.6, about: 'How hard the shutters shiver in the wind before they go up, and how much the puddle ripples; 0 for still.' },
    gust: { default: 18, min: 0, max: 40, about: 'How many streaks of wind race along the row; 0 for none.' },
    debris: { default: 10, min: 0, max: 30, about: 'How many scraps of paper and leaves the gust lifts; 0 for none.' },
    rain: { default: 24, min: 0, max: 60, about: 'How many raindrops fall through the lamplight; 0 for none.' },
  },
  variants: {
    gale: {
      about: 'A hard gale: the wind tears along the row, shutters bang up almost together and the street is full of litter.',
      params: { sweep: 0.3, rattle: 1.6, gust: 40, debris: 30, rain: 40 }, shake: 2,
    },
    hush: {
      about: 'A quiet night: a faint breeze wakes a few stalls slowly, with a drizzle and nothing thrown about.',
      params: { stalls: 4, sweep: 0.8, wake: 0.7, linger: 0.3, rattle: 0.3, gust: 5, debris: 0, rain: 14 },
    },
    carnival: {
      about: 'A carnival bazaar: bright pink, cyan and gold stalls, big flares and a long wake from the middle out.',
      colors: ['#ff2d95', '#2de2ff', '#ffd23c', '#fff3c4'], params: { flare: 1.5, order: 1, stalls: 8, spacing: 1.5 },
    },
    midnight: {
      about: 'A cold midnight market: blue lamps in a deep puddle, no litter and a tall quiet street.',
      colors: ['#6aa8ff', '#2b3fbf', '#a6e6ff', '#eef6ff'], params: { puddle: 2.4, height: 2.8, debris: 0, gust: 8 },
    },
    ceramicTiles: {
      about: 'A neat row of glazed ceramic square tiles lighting up one after another with a clean porcelain sheen.',
      colors: ['#3ea8be', '#225e6e', '#9ee6f2', '#f4fdff'],
      glow: 0.7,
      shake: 0,
      params: { stalls: 6, spacing: 2.0, height: 1.83, sweep: 0.78, wake: 0.55, linger: 0.3, flare: 0.6, rattle: 0, gust: 0, debris: 0, rain: 0 },
      parts: { reflections: { off: true }, stalls: { off: true }, lamps: { offset: [0, -0.45] } },
    },
    buttonRow: {
      about: 'A compact row of illuminated panel buttons flashing on sequentially across a control strip.',
      colors: ['#e6681a', '#8c3108', '#ffc44d', '#fff8d6'],
      glow: 1.2,
      shake: 0,
      params: { stalls: 6, spacing: 2.0, height: 1.75, sweep: 0.8, wake: 0.48, linger: 0.28, flare: 1.1, rattle: 0, gust: 0, debris: 0, rain: 0 },
      parts: { reflections: { off: true }, stalls: { off: true }, lamps: { stretch: [1, 0.52], offset: [0, -0.2] } },
    },
    flickeringStalls: {
      about: 'Warm night-market stalls whose lamps flare and flicker along the row in a still evening.',
      colors: ['#ffb838', '#4d220d', '#f08c28', '#fffbe6'],
      glow: 1.4,
      shake: 0,
      params: { stalls: 7, spacing: 1.6, height: 2.0, sweep: 0.75, wake: 0.36, linger: 0.16, flare: 1.6, puddle: 0.9, street: 0.15, rattle: 1.6, gust: 0, debris: 0, rain: 0 },
      parts: { lamps: { glow: 1.5 }, reflections: {} },
    },
    moonlitLanterns: {
      about: 'Amber lanterns light from the middle out over a row of moonlit stalls and their silver-blue reflections.',
      colors: ['#89afff', '#1e2d64', '#b6d9ff', '#e6f5ff'],
      speed: 0.68,
      shake: 0,
      params: { stalls: 7, spacing: 1.6, height: 2.35, order: 1, sweep: 0.7, wake: 0.58, linger: 0.3, flare: 1.35, puddle: 2.35, street: 0.85, rattle: 0.18, gust: 0, debris: 0, rain: 5 },
      parts: {
        lamps: { colors: ['#fff1b8', '#ff982d'], stretch: [1, 0.8], offset: [0, 0.77] },
        stalls: { colors: ['#daefff', '#365699', '#7baaff'], brightness: 1.35 },
        reflections: { colors: ['#a4dbff', '#3758ca', '#478dff'], offset: [0, 0.32], glow: 1.2 },
      },
    },
    silverThreadLamps: {
      about: 'A line of lanterns lighting up sequentially as shimmering silver threads weave across the row.',
      colors: ['#c0c0c0', '#6d7a8c', '#e8f0fa', '#ffffff'],
      intensity: 1.8,
      glow: 1.25,
      shake: 0,
      params: { stalls: 6, spacing: 2.0, height: 1.75, sweep: 0.8, wake: 0.45, linger: 0.3, flare: 1.3, puddle: 0.8, street: 1, rattle: 0.5, gust: 40, debris: 0, rain: 0 },
      parts: {
        stalls: { off: true },
        reflections: { stretch: [1.0, 0.42], offset: [0, 0.45], glow: 1.3 },
        lamps: { stretch: [0.85, 0.7], offset: [0, -0.25], colors: ['#fffaf0', '#f5c26b'], glow: 1.25 },
        gust: { stretch: [1.1, 0.65], offset: [1.8, -0.72], glow: 1.5, brightness: 1.25 },
      },
    },
  },
  build(fx) {
    market(fx, false);
  },
  reduced(fx) {
    market(fx, true);
  },
});
