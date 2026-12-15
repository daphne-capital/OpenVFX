import { bump, defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { chimneyRow, stackTop } from '../../shapes/ambient-chimney.ts';

type Params = 'chimneys' | 'windAngle' | 'plumeDensity' | 'row' | 'rise' | 'ribbon' | 'sun' | 'puffSize' | 'curl';

const UP = Math.PI / 2;
/** One period: every smoke life divides it, and it is a whole number of frames at 12 and 15 drawings a second. */
const PERIOD = 3;
const RELEASE = 1.2;
/** Half-width of a chimney's quad, in units, and how far its cap rises above the middle of the quad (0.62 of it). */
const STACK = 0.55;
const CAP = 0.62 * STACK;
/** The height the smoke has reached at the end of its life at rise 1, in units, and the drag that gets it there. */
const REACH = 3.1;
const DRAG = 0.5;
/** Smoke ends its life by shrinking away in the flat themes and fading in the soft ones, over the release. */
const ENDING = { size: keys([0, 1], [0.4, 0]) };

/** Where the chimneys stand: x along the row, and the height of the top of each stack. */
function stacks(fx: Fx<Params>): { x: number; top: number }[] {
  const n = Math.max(1, Math.round(fx.p.chimneys));
  const out: { x: number; top: number }[] = [];
  for (let i = 0; i < n; i++) out.push({ x: n === 1 ? 0 : -fx.p.row / 2 + (fx.p.row * i) / (n - 1), top: stackTop(i) });
  return out;
}

/** The whole village, shared by the full and the reduced-motion version. */
function village(fx: Fx<Params>, calm: boolean): void {
  const list = stacks(fx);
  const n = list.length;
  const tilt = Math.tan((fx.p.windAngle * Math.PI) / 180);
  const height = REACH * fx.p.rise;
  // How far sideways the plumes have leaned by the time they reach the ribbon's height, and the sideways push that
  // does it: a smoke particle under drag covers (t - (1 - e^-kt) / k) / k of its push by the end of its life.
  const lean = tilt * height * 0.8;
  const push = lean / ((PERIOD - (1 - Math.exp(-DRAG * PERIOD)) / DRAG) / DRAG);
  const side = fx.p.windAngle >= 0 ? 1 : -1;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const dens = fx.p.plumeDensity * fx.intensity * (calm ? 0.6 : 1);
  const speed = (REACH * DRAG) / (1 - Math.exp(-DRAG * PERIOD)) * fx.p.rise;

  // The sun: a low warm light on the left, where the first rays reach the slates. Flat styles get a plain disc.
  if (fx.p.sun > 0) {
    const at: [number, number] = [-fx.p.row / 2 - 0.9, 0.9];
    if (flat) {
      fx.shape(disc, {
        name: 'sunlight', pos: at, size: 0.6 * Math.min(1, 0.5 + fx.p.sun / 2), color: 'accent', color2: 'core', alpha: 1,
        close: { size: keys([0, 1], [1, 0]) },
      });
    } else {
      fx.shape(glow, {
        name: 'sunlight', pos: at, size: 2.2, color: 'accent', color2: 'core', alpha: 0.5 * Math.min(1, fx.p.sun), glow: 1,
        p: { radius: 1, power: 2.2 }, close: { alpha: keys([0, 1], [1, 0]) },
      });
    }
  }

  // The chimneys and the gabled roofs they stand on, in one shape.
  const gable = n === 1 ? 1 : fx.p.row / (n - 1);
  const span = fx.p.row + 2.0;
  fx.shape(chimneyRow, {
    name: 'chimneys', pos: [0, -0.15], size: [span / 2, 1.0], color: 'accent', color2: 'secondary', color3: 'core',
    p: { n, gap: gable, x0: -fx.p.row / 2, lit: 0.55, hx: span / 2, hy: 1 }, close: { size: keys([0, 1], [0.7, 1], [1, 0]) },
  });

  // Glints of first light on the slates.
  if (fx.p.sun > 0) {
    fx.sprites({
      name: 'glints', sprite: 'spark', rate: (3 + 2 * n) * fx.p.sun * fx.intensity * (calm ? 0.5 : 1), life: [0.5, 1],
      from: { shape: 'box', w: span - 0.4, h: 0.5, at: [0, -0.6] }, speed: 0, size: [0.06, 0.1], aspect: 1,
      sizeOver: bump(0.45), color: ['core', 'accent'], alpha: 0.95, glow: 1, close: ENDING,
    });
  }

  for (const { x, top } of list) {
    const from = { shape: 'point' as const, at: [x, top + 0.04] as const };
    const rise = { dir: UP - side * Math.min(0.35, Math.abs(tilt) * 0.25), drag: DRAG, gravity: [push, 0.25 * fx.p.rise] as const };
    // The thin threads: a fine stream of small marks, the sun's first light still in them, going grey as they climb.
    fx.sprites({
      name: 'threads', sprite: 'mote', rate: 15 * dens, life: [2.2, 3], from, ...rise, spread: 0.16,
      speed: [speed * 0.85, speed], size: [0.06, 0.1], sizeOver: ramp(0.8, 1.9, ease.out), alpha: 0.9,
      alphaOver: fade(0.1, 0.5), color: ['core', 'primary', 'secondary'], glow: 0.5,
      wobble: { amp: 0.07 * fx.p.curl, freq: 1.2 }, close: ENDING,
    });
    // The plume: wider, softer puffs that swell as they climb and give the thread its body.
    fx.sprites({
      name: 'plumes', sprite: 'puff', rate: 3.2 * dens * fx.p.puffSize, life: [2.4, 3], from, ...rise, spread: 0.2,
      speed: [speed * 0.8, speed * 0.95], size: [0.1, 0.18].map((v) => v * fx.p.puffSize * (flat ? 0.6 : 1)) as [number, number],
      sizeOver: ramp(0.7, flat ? 1.8 : 2.6, ease.out), alpha: flat ? 0.9 : 0.45, alphaOver: fade(0.25, 0.6), color: ['primary', 'secondary'],
      glow: 0.3, wobble: { amp: 0.1 * fx.p.curl, freq: 0.8 }, close: ENDING,
    });
  }

  // Above the roofs the plumes have joined: one long ribbon that runs downwind, rising a little and rippling.
  if (fx.p.ribbon > 0) {
    const first = list[0]?.x ?? 0;
    const last = list[n - 1]?.x ?? 0;
    const xa = side > 0 ? first + lean : last + lean;
    const reach = fx.p.row + 1.6 + Math.abs(lean);
    const wide = (flat ? 0.34 : 0.55) * fx.p.ribbon * fx.p.puffSize;
    fx.ribbon({
      name: 'ribbon', segments: 72, head: 1, tail: 0, width: wide, alpha: flat ? 0.9 : 0.5 * Math.min(1, fx.p.ribbon),
      path: (s, u) => [xa + side * reach * s, height * 0.82 + 0.35 * s + 0.12 * fx.p.curl * Math.sin(TAU * (1.5 * s - u))],
      taper: (s) => Math.pow(Math.sin(Math.PI * s), 0.7), color: ['secondary', 'primary'], glow: 0.2,
      close: { size: keys([0, 1], [1, 0]), alpha: keys([0, 1], [0.6, 1], [1, 0]) },
    });
  }

  fx.sound('whoosh', { loop: true, volume: 0.15 });
}

export default defineEffect({
  id: 'ambient.villages',
  title: 'Morning chimney smoke',
  category: 'ambient',
  use: 'A village at first light: play it centred on a row of rooftops and stop it when the scene changes.',
  find: {
    en: ['chimney smoke', 'village', 'morning smoke', 'rural life', 'smoking chimneys', 'cottage chimney', 'hearth smoke', 'rooftops at dawn'],
    zh: ['炊烟', '烟囱', '村庄', '清晨', '乡村', '袅袅炊烟'],
  },
  events: ['ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.4,
  extent: 6,
  center: [0, 1.5],
  extentMax: 17,
  source: 'villages/morning-stovepipes',
  params: {
    chimneys: { default: 5, min: 1, max: 9, about: 'How many chimneys in the row, rounded to a whole number.' },
    windAngle: { default: 22, min: -50, max: 50, about: 'Which way and how far the plumes lean, in degrees from straight up; negative leans left.' },
    plumeDensity: { default: 1, min: 0.3, max: 2, about: 'How much smoke each chimney gives: thin threads at 0.3, thick plumes at 2.' },
    row: { default: 6, min: 4.6, max: 10, about: 'Width of the row of chimneys in units.' },
    rise: { default: 1, min: 0.6, max: 1.5, about: 'How high the smoke climbs before it joins the ribbon, as a share of the usual height.' },
    ribbon: { default: 1, min: 0, max: 1.5, about: 'How thick the long ribbon of merged smoke above the roofs is; 0 for none.' },
    sun: { default: 1, min: 0, max: 1.5, about: 'How strong the first sunlight is, on the slates and in the sky; 0 for none.' },
    puffSize: { default: 1, min: 0.6, max: 1.8, about: 'Size of the soft puffs that give the thread its body, and the ribbon with them.' },
    curl: { default: 0.6, min: 0, max: 1.6, about: 'How much the smoke wavers as it climbs; 0 for dead-straight threads.' },
  },
  variants: {
    frost: {
      about: 'A freezing dawn: pale blue smoke, thicker and straighter in the still, cold air.',
      colors: ['#bfe4ff', '#6aa6d8', '#f2fbff'], params: { plumeDensity: 1.5, windAngle: 6, curl: 0.2 },
    },
    hamlet: {
      about: 'Two lone cottages: few chimneys close together with a short drift of smoke.',
      params: { chimneys: 2, row: 4.6, ribbon: 0.6 },
    },
    gale: {
      about: 'A gusty morning: the smoke streams almost flat to the left and ripples hard.',
      params: { windAngle: -48, curl: 1.4, rise: 0.8 }, speed: 1.2,
    },
    feast: {
      about: 'A festival morning: every hearth lit, heavy golden-grey smoke and a fat ribbon.',
      colors: ['#ffd98a', '#b88a5a', '#fff3d6'], params: { chimneys: 9, row: 9, plumeDensity: 1.6, ribbon: 1.4 },
    },
  },
  build(fx) {
    village(fx, false);
  },
  reduced(fx) {
    village(fx, true);
  },
});
