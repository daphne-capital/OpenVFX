import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { pipeGlass, pipeCurrent, pipeCoupling } from '../../shapes/glowing-pipe-stack.ts';

type Control = 'pipes' | 'length' | 'diameter' | 'spacing' | 'waves' | 'speed' | 'wake' | 'breadth' | 'cuff';

function run(fx: Fx<Control>, calm: boolean) {
  const p = fx.p;
  const count = Math.round(p.pipes);
  const phase = fx.rand.next();
  const power = Math.sqrt(fx.intensity);
  const close = { size: keys([0, 1], [.24, .85], [.78, 0], [1, 0]) };
  for (let i = 0; i < count; i++) {
    const y = (i - (count - 1) / 2) * p.diameter * p.spacing;
    const tube = {
      size: [p.length / 2, p.diameter] as const,
      pos: [0, y] as const, dur: 3, close,
    };
    fx.shape(pipeGlass, {
      ...tube, name: 'glass', color: 'secondary', color2: 'primary', color3: 'core', glow: 0,
    });
    // Whole wave intervals keep the flow continuous at the loop boundary.
    const current = {
      phase: phase + i * .39, waves: p.waves, cycles: calm ? 0 : Math.round(p.speed),
      breadth: p.breadth * Math.min(1.19, power), wake: p.wake, power,
    };
    fx.shape(pipeCurrent, {
      ...tube, name: 'flow', color: 'accent', color2: 'primary', color3: 'core', glow: .12, p: current,
    });
    if (fx.look.edge > .2) {
      fx.shape(pipeCurrent, {
        ...tube, name: 'flow', color: 'primary', color2: 'primary', glow: 1, p: { ...current, spill: 1 },
      });
    }
    fx.shape(pipeCoupling, {
      ...tube, name: 'couplings', color: 'secondary', color2: 'accent', color3: 'core', glow: 0,
      p: { span: p.cuff },
    });
  }
  fx.sound('portal', { loop: true, pitch: .72, volume: .22 });
}

export default defineEffect({
  id: 'tech.glowing-pipe-stack',
  title: 'Glowing pipe stack',
  category: 'tech',
  use: 'Centre on a bank of machinery to show luminous coolant moving from left to right through parallel pipes.',
  find: {
    en: ['glowing flow through stacked pipes', 'luminous coolant tubes', 'light flowing through glass pipes'],
    zh: ['发光管道', '多层管道流光', '冷却液流动'],
  },
  events: ['charge.gather'],
  timing: 'loop',
  duration: 3,
  release: .48,
  extent: 3,
  extentMax: 4.35,
  kind: 'pathpulse',
  objects: ['glass', 'couplings'],
  elemental: true,
  params: {
    pipes: { default: 3, min: 1, max: 4, about: 'Number of parallel glass pipes in the stack.' },
    length: { default: 6, min: 4, max: 8, about: 'Span of each pipe in world units.' },
    diameter: { default: .78, min: .58, max: 1.12, about: 'Outside width of the glass in world units.' },
    spacing: { default: 1.59, min: 1.4, max: 1.87, about: 'Distance between centres in pipe diameters.' },
    waves: { default: 2.3, min: 1.3, max: 4, about: 'Number of wave intervals along one pipe.' },
    speed: { default: 4, min: 1, max: 7, about: 'Number of surges passing each point per loop.' },
    wake: { default: .53, min: .26, max: .76, about: 'Fraction of each interval lit by the trailing light.' },
    breadth: { default: .29, min: .23, max: .35, about: 'Half-width of the bright flow in pipe diameters.' },
    cuff: { default: .2, min: .12, max: .26, about: 'Length of each fitting as a fraction of half the span.' },
  },
  variants: {
    warmPipe: {
      about: 'A single wide pipe carries slow amber light into a heater.',
      colors: ['#ff9f32', '#8c351d', '#ff5720', '#fff1a5'],
      params: { pipes: 1, diameter: 1.12, waves: 1.6, speed: 2, wake: .73 },
    },
    coolant: {
      about: 'Four narrow blue coolant lines pulse rapidly under heavy load.',
      colors: ['#43d8ff', '#3345c7', '#38ffd8'],
      params: { pipes: 4, diameter: .58, speed: 7, waves: 3.6, wake: .32 },
    },
    twinFeed: {
      about: 'Two short violet tubes feed a compact power cell through chunky fittings.',
      colors: ['#c17aff', '#713eab', '#ff77d3'],
      params: { pipes: 2, length: 4.3, diameter: .98, cuff: .24, breadth: .34 },
    },
  },
  build(fx) { run(fx, false); },
  reduced(fx) { run(fx, true); },
});
