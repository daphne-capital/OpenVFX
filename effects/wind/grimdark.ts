import { clamp01, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { bootHoles } from '../../shapes/wind-bootholes.ts';

type Params = 'sinkDepth' | 'rainDensity' | 'columnLength' | 'pace' | 'holeSize' | 'slant' | 'splash' | 'mist';

// Three seconds: 36 drawings at 12 a second and 45 at 15, and a whole number of every rain drop's life and of every step.
const PERIOD = 3;
const RELEASE = 0.9;
// Gravity the rain and the splashes fall with, in units per second squared.
const G = 14;
// Spacing of the holes, in units.
const GAP = 0.7;
// How far each foot is off the line of march, in units.
const LANE = 0.24;
// The road strip stretches this far past the front of the column.
const LEAD = 0.5;

function march(fx: Fx<Params>, calm: boolean): void {
  const n = fx.intensity;
  const L = fx.p.columnLength;
  // Steps a period: an even number so the feet alternate and the loop closes.
  const steps = calm ? 4 : 2 * Math.round(fx.p.pace / 2);
  const step = PERIOD / steps;
  const inked = fx.look.outline > 0;
  const pix = fx.look.theme.pixel > 0;
  const onDark = fx.look.backdrop !== 'light';
  const sink = { size: (e: number): number => 1 - ease.in(e) };
  // The rain and the mist are grey-white over a dark picture and dark over a light one, unless a game gives them colours.
  const greyOr = (part: string, own: readonly Role[]): readonly Role[] => (fx.recoloured(part) ? own : onDark ? ['light', 'dark'] : ['dark']);

  // The road behind the column: holes stamped at the front, filling with water and closing as the column leaves them.
  fx.shape(bootHoles, {
    name: 'holes', pos: [-L / 2, 0], size: [L / 2 + LEAD, 0.6], space: 'ground', color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.2, close: sink,
    p: { pace: steps, length: L, gap: GAP, hole: 0.22 * fx.p.holeSize * (pix ? 1.2 : 1), narrow: 0.15 * fx.p.holeSize * (pix ? 1.2 : 1), lane: LANE, depth: fx.p.sinkDepth, hw: L / 2 + LEAD, hh: 0.6 },
  });

  // Rain slanting down over the whole column, falling for real, landing in the road.
  const wide = L + 2;
  const aspect = inked ? 3 : 10;
  const slant = fx.p.slant;
  fx.sprites({
    name: 'rain', sprite: inked ? 'disc' : 'streak', rate: fx.p.rainDensity * (wide / 4) * n, life: 0.5,
    from: { shape: 'box', w: wide, h: 1.4, at: [-L / 2 - slant * 3, 2.4] }, dir: -Math.PI / 2 + slant, spread: 0.04, speed: [3, 4], gravity: G,
    size: inked ? [0.06, 0.09] : [0.045, 0.07], aspect: [aspect, aspect * 1.4], rot: 'velocity', color: fx.recoloured('rain') ? ['primary', 'accent'] : onDark ? ['core', 'primary'] : ['primary'],
    alpha: pix ? 1 : 0.75, alphaOver: pix ? undefined : fade(0.1, 0.25), glow: 0.5, close: { alpha: keys([0, 1], [0.7, 1], [1, 0]) },
  });

  if (!calm) {
    // Each footfall at the head of the column throws up a handful of muddy drops, the feet in turn.
    for (const k of [0, 1]) {
      fx.sprites({
        name: 'splash', sprite: 'mote', at: k * step, dur: 2 * step, count: fx.p.splash * n, emit: 0.04, life: [0.3, 0.45], from: { shape: 'box', w: 0.3, h: 0.05, at: [0, 0.05] },
        dir: Math.PI / 2 + (k === 0 ? 0.25 : -0.25), spread: 0.6, speed: [1.8, 3.4], gravity: G, size: [0.045, 0.09], sizeOver: fall(0.6),
        color: ['primary', 'secondary', 'core'], glow: 0.4, close: { size: keys([0, 1], [0.4, 0]) },
      });
    }
    // Low mist hangs over the flooded road and trails behind the column.
    fx.sprites({
      name: 'mist', sprite: 'puff', rate: fx.p.mist * n, life: 1.5, from: { shape: 'box', w: L, h: 0.2, at: [-L / 2, 0.15] },
      dir: Math.PI, spread: 0.5, speed: [0.15, 0.4], gravity: -0.15, drag: 0.3, size: [0.35, 0.6], sizeOver: ramp(0.7, 1.4),
      rot: [0, 6.28], color: greyOr('mist', ['secondary', 'accent']), alpha: 0.4, alphaOver: pix ? undefined : fade(0.3, 0.5), glow: 0.1, close: { size: keys([0, 1], [0.4, 0]) },
    });
  }
  fx.sound('rain', { loop: true, volume: clamp01(0.3 + 0.012 * fx.p.rainDensity) });
}

export default defineEffect({
  id: 'wind.grimdark',
  title: 'Sodden column',
  category: 'wind',
  use: 'A column of soldiers, refugees or monsters marches through rain and flooded road. Play it at the head of the column, facing the way it marches (+x), and stop it when they halt.',
  find: {
    en: ['column marching', 'boot prints', 'flooded road', 'grimdark', 'muddy road', 'rain and mud', 'footprints in water', 'army march', 'wading soldiers', 'sodden'],
    zh: ['行军', '泥泞道路', '积水脚印', '阴郁雨夜', '军队行进', '靴印'],
  },
  events: ['weather.rain'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  extent: 3.6,
  // The longest column trails 6 units behind the head; its rain is two units wider still and leans with the slant.
  center: [-2, 0.8],
  extentMax: 6.5,
  source: 'grimdark/sodden-column-sinks',
  params: {
    sinkDepth: { default: 1, min: 0.3, max: 1.6, about: 'How deep and dark the newest boot holes are, before the water seeps in.' },
    rainDensity: { default: 18, min: 4, max: 40, about: 'How hard it rains over the column: drops a second for each four units of column.' },
    columnLength: { default: 4, min: 2, max: 6, about: 'How far the trail of holes stretches behind the head of the column, in units.' },
    pace: { default: 6, min: 4, max: 10, about: 'Boot steps a period (three seconds), rounded to an even number: how fast the column marches.' },
    holeSize: { default: 1, min: 0.7, max: 1.2, about: 'Size of each boot hole.' },
    slant: { default: 0.12, min: -0.4, max: 0.4, about: 'Slant of the rain in radians: negative leans it forward, positive back along the column; 0 is straight down.' },
    splash: { default: 8, min: 2, max: 24, about: 'Muddy drops thrown up by each footfall.' },
    mist: { default: 6, min: 0, max: 16, about: 'Low mist over the road each second; 0 for none.' },
  },
  variants: {
    quagmire: {
      about: 'A bog: deep, black holes, thick brown mud, slow steps and heavy mist.',
      colors: ['#4a5a3a', '#3a2a18', '#8a7a4a', '#d8d2b0'], params: { sinkDepth: 1.6, pace: 4, holeSize: 1.2, mist: 14 },
    },
    deluge: {
      about: 'A downpour: sheets of rain, fast steps and little else.',
      params: { rainDensity: 40, pace: 10, slant: 0.3, mist: 2 },
    },
    frost: {
      about: 'A freezing march: pale blue water in shallow holes and a thin drizzle.',
      colors: ['#9cc8ff', '#4a6a8a', '#e8f4ff', '#ffffff'], params: { sinkDepth: 0.5, rainDensity: 8, splash: 3 },
    },
    warband: {
      about: 'A long warband: a column twice as long, in blood-red water and a steady slow tread.',
      colors: ['#a01818', '#3a1410', '#d88a2a', '#ffd9c0'], params: { columnLength: 6, pace: 4 },
    },
  },
  build(fx) {
    march(fx, false);
  },
  reduced(fx) {
    march(fx, true);
  },
});
