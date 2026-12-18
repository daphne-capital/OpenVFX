import { defineEffect, ease, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { gialloDoor, gialloHaze, gialloLight, gialloSeam } from '../../shapes/tech-giallo.ts';

type Params = 'hall' | 'width' | 'density' | 'haze' | 'reach' | 'sweeps' | 'seam' | 'slant' | 'tile' | 'door' | 'dust';

// Three seconds is a whole number of drawings at 15 and at 12 a second, so the stepped styles loop without a stutter.
const PERIOD = 3;
// Seconds the ending takes after stop(): the gels draw back into their doors.
const RELEASE = 0.6;
// Margin round the hall inside each quad, in units, for the ink outline and the soft bloom.
const PAD = 0.3;
// How far the door's wedge of light reaches along the floor, as a share of the hall (and the least it reaches, in units).
const WEDGE = 0.3;

/** Both versions share one builder; `calm` is the reduced-motion one: the seam rests where it is and the haze holds still. */
function make(fx: Fx<Params>, calm: boolean): void {
  const lh = fx.p.hall / 2;
  const hw = fx.p.width / 2;
  const size: [number, number] = [lh + PAD, hw + PAD];
  const sweeps = Math.round(fx.p.sweeps);
  const slant = fx.p.slant;
  const seamW = fx.p.seam;
  // The seam must leave the far end completely at its farthest: its edge clears the wall, however slanted.
  const gone = 1 + (seamW * 0.5 + Math.abs(slant) * hw + 0.6) / (2 * lh);
  const near = 1 - fx.p.reach;
  // 0 with the gel out of the hall, 1 with it drawn as far toward the door as it goes, `sweeps` times per period.
  const slide = (u: number): number => ease.smooth(Math.min(1, 2.4 * (0.5 - 0.5 * Math.cos(TAU * sweeps * u))));
  const front = calm ? (gone + near) / 2 + 0.1 : (u: number): number => gone + (near - gone) * slide(u);
  const shared = { lh, hw, front, slant };
  const drift = calm ? 0 : 1;
  // The gels draw back into their doors when stopped, the seam and haze vanish on the way.
  const draw = (e: number): number => 1 - ease.smooth(Math.min(1, e / 0.65));
  const goes = keys([0, 1], [0.5, 1], [0.8, 0]);

  // ---- The red: light from the open door, filling the hall as far as the seam.
  fx.shape(gialloLight, {
    name: 'redLight', size, color: 'primary', color2: 'core', color3: 'accent', glow: 0.75, close: { alpha: goes, p: { cover: draw } },
    p: { ...shared, dir: 1, tile: fx.p.tile, dens: fx.p.density, cover: 1, fall: 1.25 },
  });
  // ---- The blue: the gel that slides in from the far end, lit from the far wall, ending in the seam.
  fx.shape(gialloLight, {
    name: 'blueGel', size, color: 'secondary', color2: 'core', color3: 'accent', glow: 0.75, close: { alpha: goes, p: { cover: draw } },
    p: { ...shared, dir: -1, tile: fx.p.tile, dens: fx.p.density, cover: 1, fall: 1.6 },
  });
  // ---- Haze hanging in whichever light it is in.
  if (fx.p.haze > 0) {
    fx.shape(gialloHaze, {
      name: 'haze', size, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.8, close: { alpha: keys([0, 1], [0.5, 0]), p: { cover: draw } },
      p: { ...shared, level: fx.p.haze, w: seamW, scale: 1, drift, cover: 1 },
    });
  }
  // ---- The hard seam, hot along its middle.
  fx.shape(gialloSeam, {
    name: 'seam', size, color: 'accent', color2: 'core', glow: 0.9, close: { alpha: keys([0, 1], [0.45, 0]) },
    p: { ...shared, w: seamW },
  });
  // ---- The open door in the end wall, with its wedge of light.
  const reachW = Math.max(1.2, fx.p.hall * WEDGE);
  fx.shape(gialloDoor, {
    name: 'door', size: [reachW / 2 + 0.2, hw + PAD], pos: [-lh + reachW / 2 + 0.2, 0], color: 'primary', color2: 'core', glow: 0.9,
    close: { size: keys([0, 1], [0.3, 1], [0.75, 0]), alpha: keys([0, 1], [0.6, 0]) },
    p: { hw, door: fx.p.door, thick: 0.22, reach: reachW, flare: 0.5 },
  });

  // ---- Dust turning in the beams. Its longest life is half the period, so a baked loop closes exactly.
  const area = (fx.p.hall * fx.p.width) / (6 * 1.8);
  fx.sprites({
    name: 'dust', sprite: 'mote', rate: fx.p.dust * area * fx.intensity, life: [1, 1.5], from: { shape: 'box', w: lh * 2, h: hw * 2 },
    dir: 0, spread: TAU, speed: calm ? 0 : [0.05, 0.3], gravity: -0.08, size: [0.04, 0.08], sizeOver: keys([0, 0], [0.3, 1], [0.75, 1], [1, 0]),
    alphaOver: keys([0, 0], [0.3, 1], [0.7, 1], [1, 0]), color: ['core', 'primary', 'secondary', 'accent'], glow: 1,
    close: { size: keys([0, 1], [0.4, 0]) },
  });

  fx.sound('sweep', { volume: 0.45 });
  fx.sound('sweep', { when: 'stop', volume: 0.3, pitch: 0.7 });
}

export default defineEffect({
  id: 'tech.giallo',
  title: 'Giallo corridor',
  category: 'tech',
  kind: 'lightcast',
  objects: ['door'],
  use: 'A thriller scene in a long hall: red light from an open door, a blue gel sliding in from the far end and a hard violet seam crossing the floor. Play it on the floor of the corridor, centred, and stop it when the scene ends.',
  find: {
    en: ['giallo', 'red blue gel', 'corridor light', 'thriller corridor', 'hallway lighting', 'neon noir', 'gel light', 'colour seam', 'open door light'],
    zh: ['意大利恐怖片灯光', '红蓝灯光走廊', '走廊灯光', '惊悚走廊', '彩色滤光片', '霓虹黑色电影'],
  },
  events: ['ambient.dust', 'weather.fog', 'objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.3,
  source: 'giallo/red-gel-corridor',
  extent: 3.4,
  // At the longest hall of 10 units, with the margin round it.
  extentMax: 5.4,
  params: {
    hall: { default: 6, min: 3, max: 10, about: 'Length of the corridor in units; 6 is a hall about six characters long.' },
    width: { default: 1.8, min: 1, max: 3, about: 'Width of the corridor in units.' },
    density: { default: 1, min: 0.4, max: 1.5, about: 'How dense the gels are: thin gels fade quickly along the floor, dense ones stay bright to the seam.' },
    haze: { default: 1, min: 0, max: 1.5, about: 'How much haze hangs in the light; 0 for clear air.' },
    reach: { default: 0.85, min: 0.3, max: 1, about: 'How far toward the door the blue gel slides, as a share of the hall.' },
    sweeps: { default: 1, min: 1, max: 3, about: 'Times the blue gel slides in and out every 3 s. Rounded to a whole number.' },
    seam: { default: 0.45, min: 0.14, max: 0.9, about: 'Width of the violet seam in units.' },
    slant: { default: 0.35, min: -0.8, max: 0.8, about: 'How far the seam leans across the floor: negative leans the other way, 0 is square to the walls.' },
    tile: { default: 0.6, min: 0.3, max: 1.5, about: 'Size of the floor tiles whose joins catch the light.' },
    door: { default: 0.6, min: 0.25, max: 1, about: 'How much of the end wall the open door spans.' },
    dust: { default: 10, min: 0, max: 30, about: 'Specks of dust per second turning in the light; 0 for none.' },
  },
  variants: {
    giallo: {
      about: 'The classic look: a red door light, a deep blue gel and a violet seam between them.',
      colors: ['#ff1830', '#2447ff', '#a62bff', '#ffe4da'],
    },
    morgue: {
      about: 'A cold, clinical hall of small white tiles with a pale green door light and thin haze, for a morgue or a lab.',
      colors: ['#8dffe0', '#3c86ff', '#d9fff4', '#f4fffb'], params: { tile: 0.35, haze: 0.4, density: 0.7, door: 0.35, dust: 4 },
    },
    smoky: {
      about: 'A hall thick with haze and swirling dust, so the gels glow as heavy clouds rather than clear floor light.',
      colors: ['#ff4f6e', '#4a6bff', '#c84bff', '#fff0e8'], params: { haze: 1.5, dust: 28, density: 0.6, slant: 0 },
    },
    longWalk: {
      about: 'A very long, narrow passage that the seam takes the whole length of to reach you.',
      params: { hall: 9.5, width: 1.1, door: 0.45, reach: 1, tile: 0.4 }, speed: 0.8,
    },
    crossfire: {
      about: 'Thin gels that slide in and out three times a period, with a narrow hard seam leaning the other way.',
      params: { sweeps: 3, seam: 0.18, slant: -0.6, density: 1.3, haze: 0.3 },
    },
    hullReflection: {
      about: 'A slanted turquoise reflection slides across the blue panels of a polished hull.',
      colors: ['#15263d', '#215d84', '#25edfa', '#e4ffff'],
      params: { hall: 5.6, width: 1.5, reach: 0.82, seam: 0.52, slant: -0.6, haze: 0, dust: 0, tile: 1.4, density: 0.85 },
      parts: { door: { off: true }, seam: { stretch: [1, 0.76] } },
      glow: 0.5, speed: 0.75,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
