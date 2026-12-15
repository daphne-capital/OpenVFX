import { bump, defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { fernFronds, fernStairs } from '../../shapes/cosmic-fernstair.ts';

type Param = 'steps' | 'stepSize' | 'frondLen' | 'unfurl' | 'lean' | 'curve' | 'stripes' | 'sunAngle' | 'damp' | 'pollen';

/** One cycle: every frond on the stair unrolls once, holds, and draws in again. A whole number of 1/3 s. */
const PERIOD = 3;
const RELEASE = 0.6;

function stair(fx: Fx<Param>): void {
  const k = Math.sqrt(fx.intensity);
  const n = Math.round(fx.p.steps);
  // One step is a unit wide and half a unit high, times the size; a frond is that many step widths long.
  const run = fx.p.stepSize;
  const rise = 0.5 * fx.p.stepSize;
  const len = fx.p.frondLen * run;
  // The quad holds the stair and its tallest frond with a margin, with the stair's middle at the quad's middle.
  const boxW = n * run + 0.5 * len;
  const boxH = n * rise + len + 1.2 * rise;
  const S = (Math.max(boxW, boxH) / 2) * 1.08;
  const x0 = (-boxW / 2) / S;
  const y0 = (-boxH / 2 + 1.2 * rise) / S;
  const layout = { steps: n, x0, y0, run: run / S, rise: rise / S, unfurl: fx.p.unfurl };
  const sun = Math.tan(fx.p.sunAngle);
  const wide = (Math.max(boxW, boxH) * k) / 2;

  // The morning light: a pale band slides across the landing from the sun's side, and is gone by the cycle's end.
  // Soft themes only: a flat theme turns a faint band into a grey strip, and shows the light on its sunlit treads.
  if (fx.look.edge > 0.2) {
    const a = 0.5 + fx.p.sunAngle;
    const dx = Math.sin(a), dy = -Math.cos(a);
    const reach = Math.max(boxW, boxH) * 0.75;
    fx.ribbon({
      name: 'sunbeam', dur: PERIOD,
      path: (s, u) => {
        const sweep = (u - 0.5) * boxW * 0.4;
        return [sweep + (s - 0.5) * reach * dx, (s - 0.5) * reach * dy];
      },
      width: () => 0.9 * run, color: 'core', alpha: (u) => 0.25 * bump(0.5)(u), glow: 1,
    });
  }

  fx.shape(fernStairs, {
    name: 'steps', size: S, color: 'secondary', color2: 'accent', color3: 'primary', glow: 0.3,
    p: { ...layout, tread: 0.6 * (rise / S), stripes: fx.p.stripes, sun, shadow: 0.6, damp: fx.p.damp, ybot: y0 - 1.2 * (rise / S) },
    close: { size: keys([0, 1], [0.45, 1], [0.8, 0]) },
  });
  fx.shape(fernFronds, {
    name: 'fronds', size: S, color: 'primary', color2: 'accent', color3: 'secondary', glow: 0.5,
    p: { ...layout, len: len / S, curve: fx.p.curve, lean: fx.p.lean, width: 0.42 * (run / S), leaves: 7 },
    close: { size: keys([0, 1], [0.7, 1], [0.75, 0]), p: { grow: keys([0, 1], [0.7, 0]) } },
  });

  // Pollen and spores drifting up through the light. Their longest life divides the period.
  if (fx.p.pollen > 0) {
    fx.sprites({
      name: 'pollen', sprite: 'mote', rate: fx.p.pollen * fx.intensity, life: [1, 1.5], from: { shape: 'box', w: boxW * 0.9, h: boxH * 0.5, at: [0, 0] },
      speed: [0, 0.2], gravity: -0.15, size: [0.025 * wide, 0.045 * wide], sizeOver: bump(0.4), alphaOver: bump(0.4),
      color: ['core', 'accent'], glow: 1, close: { size: keys([0, 1], [0.4, 0]) },
    });
  }
  fx.light({ name: 'sun', color: 'core', radius: 1.5 * boxW, intensity: (u) => 0.6 + 0.25 * Math.sin(u * TAU) });
  fx.sound('sparkle', { volume: 0.5 });
}

export default defineEffect({
  id: 'cosmic.solarpunk',
  title: 'Fern stair',
  category: 'cosmic',
  use: 'A green, hopeful place: a stairwell where ferns unroll one at a time in the morning light. Play it in the middle of the stair and stop it when the scene changes.',
  find: {
    en: ['fern stair', 'ferns', 'overgrown stairs', 'green stairwell', 'solarpunk', 'plants growing', 'unfurling fern', 'sunlit steps', 'garden stairs'],
    zh: ['蕨类楼梯', '蕨叶', '绿色楼梯', '植物生长', '太阳朋克', '晨光'],
  },
  events: ['ambient.fireflies'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.4,
  extent: 2.6,
  // At six steps a unit and a half wide the stair and its longest fronds fill a box 11 units across.
  extentMax: 6.2,
  params: {
    steps: { default: 4, min: 2, max: 6, about: 'How many steps the stair has, and so how many ferns; rounded to a whole number.' },
    stepSize: { default: 1, min: 0.6, max: 1.5, about: 'Width of one step in units: the whole stair and its ferns grow with it.' },
    frondLen: { default: 1.6, min: 0.8, max: 2, about: 'How long each frond grows, in step widths.' },
    unfurl: { default: 0.35, min: 0.15, max: 0.6, about: 'How much of the cycle each frond takes to unroll: small snaps open, large uncurls slowly.' },
    lean: { default: 1.15, min: 0.6, max: 1.6, about: 'The angle fronds leave their step at, in radians: low leans over the tread, high stands up.' },
    curve: { default: 1.1, min: 0.3, max: 2, about: 'How far an open frond still bends over, in radians: 0.3 is nearly straight.' },
    stripes: { default: 2, min: 1, max: 5, about: 'How many stripes of shadow a frond throws across its step.' },
    sunAngle: { default: 0.5, min: -0.8, max: 0.8, about: 'Where the morning sun is, in radians: it slants the shadow stripes and the band of light.' },
    damp: { default: 0.7, min: 0, max: 1, about: 'How dark the damp stone goes under a growing frond; 0 for dry stone.' },
    pollen: { default: 6, min: 0, max: 16, about: 'Specks of pollen drifting up per second; 0 for none.' },
  },
  variants: {
    jungle: {
      about: 'An overgrown stair: more steps, long dense fronds and heavy damp.',
      colors: ['#2fbf4a', '#8ad63a', '#2b4a2a', '#e8ffb0'], params: { steps: 6, frondLen: 1.8, damp: 1, unfurl: 0.5 },
    },
    dawn: {
      about: 'A golden dawn: warm light low across the steps with long stripes of shadow.',
      colors: ['#f2b84a', '#ffd98a', '#8a5a2a', '#fff3c8'], params: { sunAngle: -0.7, stripes: 4, pollen: 14 },
    },
    frost: {
      about: 'A frosty stair: pale blue fronds that stand tall and unroll quickly, with no pollen.',
      colors: ['#8fd8ff', '#d6f3ff', '#3a5a8a', '#ffffff'], params: { lean: 1.5, curve: 0.5, unfurl: 0.2, pollen: 0, damp: 0.2 },
    },
    tiny: {
      about: 'A little planter stair: two small steps and short curled ferns.',
      params: { steps: 2, stepSize: 0.6, frondLen: 1, curve: 1.8 },
    },
  },
  build(fx) {
    stair(fx);
  },
});
