import { defineEffect, fall } from '../../core/index.ts';

const turn = 2 * Math.PI;
const swell = (u: number) => (0.5 + 0.5 * Math.cos(turn * (u - 0.18))) ** 2;
const close = {
  size: (u: number) => Math.max(0, 1 - 1.4 * u) ** 1.3,
  alpha: (u: number) => Math.min(1, Math.max(0, 2 - 2.8 * u)),
};

export default defineEffect({
  id: 'trail.dimming-energy',
  title: 'Dimming energy trail',
  category: 'trail',
  kind: 'trail',
  objects: [],
  use: 'Attach the bright tip to a moving character or engine to leave a wake that flares and dims on repeat behind it.',
  find: {
    en: ['dimming energy trail repeating', 'pulsing energy wake', 'looping fading light trail', 'braided afterglow', 'thruster pulse'],
    zh: ['循环渐暗能量拖尾', '脉冲光尾', '反复明灭的尾迹', '推进器光带'],
  },
  events: ['dash'],
  timing: 'loop',
  duration: 1,
  release: 0.36,
  elemental: true,
  center: [-1.8, 0],
  extent: 2.15,
  extentMax: 3.15,
  params: {
    length: { default: 3.6, min: 2.5, max: 4.8, about: 'How far the wake reaches behind its tip.' },
    width: { default: 0.38, min: 0.22, max: 0.62, about: 'Full thickness of the bright ribbon at the crest.' },
    spread: { default: 0.34, min: 0.14, max: 0.59, about: 'How far the two curling strands fan out.' },
    turns: { default: 1.2, min: 0.65, max: 1.9, about: 'Number of twists along the wake.' },
    depth: { default: 0.78, min: 0.4, max: 0.92, about: 'How much light drains away between pulses.' },
    count: { default: 15, min: 6, max: 30, about: 'Number of sparks shed each second.' },
    drift: { default: 0.25, min: 0.1, max: 0.44, about: 'Angle through which the loose sparks scatter.' },
  },
  variants: {
    filament: { about: 'A fine, fast strand with a tight twist for a darting shot.', speed: 1.5, params: { width: 0.23, spread: 0.16, turns: 1.8, count: 7 } },
    aurora: { about: 'Wide green and violet folds dim slowly behind a gliding craft.', colors: ['#3affba', '#5c40cd', '#a8f8ff'], speed: 0.7, params: { spread: 0.57, turns: 0.75, width: 0.49 } },
    burnout: { about: 'A short hot exhaust throws a shower of sparks between deep pulses.', colors: ['#ff842b', '#d12253', '#ffe471'], params: { length: 2.6, width: 0.58, depth: 0.91, drift: 0.42, count: 29 } },
  },
  build(fx) {
    const { length, width, spread, turns, depth, count, drift } = fx.p;
    const flat = fx.look.solid > 0;
    const k = Math.sqrt(fx.intensity);
    const light = (u: number) => 1 - depth * (1 - swell(u));
    const reach = (u: number) => length * (0.76 + 0.24 * light(u - 0.19));
    const bend = (s: number, u: number) => spread * Math.sin(Math.PI * s) * Math.sin(turn * (u - turns * (1 - s)));
    const spine = (s: number, u: number): [number, number] => [(s - 1) * reach(u), 0.37 * bend(s, u)];
    const taper = (s: number) => Math.pow(s, 0.9) * Math.min(1, Math.sqrt(12 * (1 - s)));
    fx.ribbon({
      name: 'wake', dur: 1, path: spine, taper, close,
      width: u => width * k * (flat ? 1.25 : 1.8) * (0.32 + 0.68 * light(u - 0.1)),
      color: ['secondary', 'secondary', 'primary'], glow: 0.55,
      alpha: u => flat ? 1 : 0.22 + 0.4 * light(u - 0.1),
    });
    for (const side of [-1, 1]) {
      fx.ribbon({
        name: 'strands', dur: 1, close,
        path: (s, u) => [(s - 1) * reach(u), (0.37 + side) * bend(s, u)],
        taper: s => Math.sin(Math.PI * s) ** 0.7,
        width: u => width * k * 0.33 * (0.32 + 0.68 * light(u - 0.22)),
        color: side > 0 ? ['secondary', 'accent', 'primary'] : ['primary', 'primary', 'accent'],
        alpha: u => flat ? 1 : 0.35 + 0.6 * light(u - 0.22), glow: 0.8,
      });
    }
    fx.ribbon({
      name: 'pulse', dur: 1, path: spine, taper, close,
      width: u => width * k * light(u), color: ['secondary', 'primary', 'accent', 'core'],
      alpha: u => flat ? 1 : Math.sqrt(light(u)), glow: 0.72,
    });
    // A bright knot runs out along the braid and loses its width before the next beat.
    fx.ribbon({
      name: 'crest', dur: 1, close,
      path: (s, u) => spine((1 - 0.78 * u) * (0.7 + 0.3 * s), u),
      taper: s => Math.sin(Math.PI * s), width: u => width * k * 0.94 * Math.sin(Math.PI * u) * (1 - u),
      color: ['accent', 'core', 'core'], glow: 0.9,
    });
    fx.sprites({
      name: 'sparks', sprite: 'spark', rate: count * fx.intensity, life: [0.48, 1],
      dir: Math.PI, spread: drift, speed: [length * 0.62, length * 0.92],
      size: [0.05, 0.087], aspect: [1.6, 3.2], sizeOver: fall(0.24), alphaOver: fall(0.1),
      color: ['core', 'accent', 'secondary'], glow: 0.85, close: { size: u => Math.max(0, 1 - u * 3) },
    });
    fx.sound('hum' as Parameters<typeof fx.sound>[0], { loop: true });
  },
  reduced(fx) {
    const { length, width, spread, turns, depth } = fx.p;
    for (const side of [-1, 0, 1]) {
      fx.ribbon({
        name: side === 0 ? 'wake' : 'strands', dur: 1, close,
        path: s => [(s - 1) * length * 0.86, side * spread * Math.sin(Math.PI * s) * Math.sin(turn * turns * s)],
        width: u => width * (side === 0 ? 0.85 : 0.28) * (1 - depth * 0.25 * (1 - swell(u))),
        taper: s => Math.sqrt(s) * Math.min(1, Math.sqrt(10 * (1 - s))),
        color: side === 0 ? ['secondary', 'primary', 'core'] : ['secondary', 'accent', 'primary'], glow: 0.55,
      });
    }
    fx.sound('hum' as Parameters<typeof fx.sound>[0], { loop: true });
  },
});
