import { clamp01, defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { terraceBowl, terraceFoam, terracePool, terraceSpill } from '../../shapes/water-stepped-basin-cascade.ts';

type Param = 'radius' | 'step' | 'drop' | 'width' | 'speed' | 'foam' | 'spray' | 'depth';

function settle(start: number, end: number) {
  return (u: number) => 1 - ease.smooth(clamp01((u - start) / (end - start)));
}

function cascade(calm: boolean) {
  return function build(fx: Fx<Param>) {
    const { radius, step, drop, width, speed, foam, spray, depth } = fx.p as Record<Param, number>;
    const k = Math.sqrt(fx.intensity);
    const cycles = calm ? 1 : Math.round(speed);
    const phase = fx.rand.next();
    const spacing = step * k;
    const height = drop * k;
    const half = width * k;
    const thickness = 0.62 * k;
    const launch = radius * k * 0.43;
    const landing = spacing * 0.77;
    const run = landing - launch;
    const fallHeight = height - 0.245 * thickness;
    const veil = half * 1.32 + run / 2;

    // The water leaves the near edge of each ellipse and lands left of the next centre.
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * spacing - 0.07 * k;
      const y = (1.5 - i) * height + 0.12 * k;
      const r = radius * k * (0.91 + i * 0.065);
      const stagger = 0.075 * i;
      const shut = settle(0.23 + stagger, 0.64 + stagger);
      const offset = phase - i * 0.31 + fx.rand.next() * 0.08;
      const current = (u: number) => offset + cycles * u;
      fx.shape(terraceBowl, {
        name: 'basins', pos: [x, y], size: [r, thickness], color: 'secondary', color2: 'accent', color3: 'primary',
        p: { depth }, close: { size: shut },
      });
      fx.shape(terracePool, {
        name: 'pools', pos: [x, y], size: [r, thickness], color: 'primary', color2: 'secondary', color3: 'core',
        p: { phase: current, inlet: i ? (landing - spacing) / (0.855 * r) : -0.33, waves: calm ? 0.45 : 1 },
        close: { size: shut },
      });
    }

    for (let i = 0; i < 3; i++) {
      const x = (i - 1.5) * spacing - 0.07 * k;
      const y = (1.5 - i) * height + 0.12 * k;
      const footX = x + landing;
      const footY = y - height;
      const offset = phase - i * 0.31 + 0.13 * fx.rand.next();
      const pulse = (u: number) => offset + cycles * u;
      const lag = i * 0.075;
      fx.shape(terraceSpill, {
        name: 'falls', pos: [footX - run / 2, footY + fallHeight / 2], size: [veil, fallHeight * 0.59],
        color: 'primary', color2: 'accent', color3: 'core',
        p: { phase: pulse, span: veil / half, bend: run / (2 * half), froth: foam, drain: 1 },
        close: { p: { drain: settle(lag, 0.32 + lag) }, size: settle(0.27 + lag, 0.38 + lag) },
      });
      fx.shape(terraceFoam, {
        name: 'foam', pos: [footX, footY], size: [1.57 * half * foam, 0.124 * k * foam],
        color: 'core', color2: 'primary', p: { phase: pulse }, close: { size: settle(0.19 + lag,0.45 + lag) },
      });
      // Only the terminal bowl throws loose drops; upstream froth is swept into the next spill.
      if (i === 2) {
        const v = k * (calm ? 0.45 : 1);
        fx.sprites({
          name: 'spray', sprite: 'mote', rate: spray * fx.intensity, life: [0.19, 1 / 3],
          from: { shape: 'line', from: [footX - half, footY], to: [footX + half, footY] },
          dir: Math.PI * 0.5, spread: 1.05, speed: [1.65 * v, 3.45 * v], gravity: 17 * v,
          size: [0.032 * k, 0.062 * k], sizeOver: u => 1 - u * u, color: ['core', 'primary', 'accent'],
          close: { size: settle(0, 0.33) },
        });
      }
    }
    fx.sound('rain', { loop: true, pitch: 0.82, volume: 0.29 });
  };
}

export default defineEffect({
  id: 'water.stepped-basin-cascade',
  title: 'Stepped basin cascade',
  category: 'water',
  use: 'Place midway between the highest and lowest pools to run a garden cascade down four carved basins.',
  find: {
    en: ['water spilling down stepped basins', 'tiered fountain overflow', 'water cascading from bowl to bowl', 'terraced pools', 'stepped waterfall'],
    zh: ['水流逐级溢下阶梯水池', '多层叠水喷泉', '层层跌水', '石钵流水', '梯田瀑布'],
  },
  events: ['weather.rain'],
  kind: 'liquid', objects: ['basins'], elemental: true,
  timing: 'loop', duration: 2, release: 0.72,
  extent: 2.4, extentMax: 2.98,
  params: {
    radius: { default: 0.92, min: 0.75, max: 1.12, about: 'Half width of the bowls and their water surfaces.' },
    step: { default: 0.9, min: 0.72, max: 1.14, about: 'Horizontal distance between successive pools.' },
    drop: { default: 1.05, min: 0.83, max: 1.38, about: 'Height of each step down to the next pool.' },
    width: { default: 0.25, min: 0.14, max: 0.34, about: 'Half width of the sheet curling over each lip.' },
    speed: { default: 4, min: 2, max: 7, about: 'Number of surges moving down the falls per loop.' },
    foam: { default: 1, min: 0.6, max: 1.32, about: 'Size of the frothy crests at the three landings.' },
    spray: { default: 24, min: 8, max: 48, about: 'Droplets kicked up each second in the lowest pool.' },
    depth: { default: 0.92, min: 0.5, max: 1.16, about: 'Depth of the carved wall beneath each rim.' },
  },
  variants: {
    trickle: { about: 'Thin streams link small bowls in a quiet courtyard.', params: { width: 0.14, speed: 2, spray: 9, foam: 0.65, radius: 0.77 }, scale: 0.8 },
    flood: { about: 'Wide foaming curtains spill out of deep pools after heavy rain.', params: { radius: 1.08, width: 0.34, depth: 1.14, foam: 1.25, speed: 6, spray: 46 } },
    jadeSteps: { about: 'Pale jade water descends a long shallow stair in a mineral garden.', colors: ['#4edeba', '#134b65', '#1b938f', '#e5fff2'], params: { step: 1.12, drop: 0.86, depth: 0.62, speed: 3 } },
  },
  build: cascade(false), reduced: cascade(true),
});
