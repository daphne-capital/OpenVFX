import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { beamMist, mothBeacon, nightMoth } from '../../shapes/moths-around-light.ts';

type Params = 'count' | 'radius' | 'size' | 'depth' | 'turns' | 'fog' | 'sourceSize' | 'flame';

function gather(fx: Fx<Params>, calm: boolean) {
  const { radius, size, depth, turns, fog, sourceSize, flame } = fx.p;
  const soft = fx.look.edge > 0.2;
  const k = Math.sqrt(fx.intensity);
  const phase = fx.rand.next() * TAU;
  const close = { size: keys([0, 1], [0.18, 1.05], [0.72, 0]) };
  const cycle = (u: number) => phase + TAU * u;
  fx.shape(beamMist, {
    name: 'mist', size: fog * k * (soft ? 1 : 0.81), color: 'secondary', color2: 'primary', glow: soft ? 0.45 : 0,
    p: { phase: u => cycle(u) * (calm ? 1 : 2) }, close,
  });
  if (soft) {
    fx.shape(glow, {
      name: 'shine', size: 1.8 * sourceSize * k, color: 'primary', color2: 'core',
      glow: 1, alpha: 0.74, p: { power: 2.1 }, close,
    });
  }
  fx.shape(mothBeacon, {
    name: 'light', size: u => sourceSize * k * (1 + (calm ? 0.02 : 0.06) * Math.sin(3 * cycle(u))),
    color: 'primary', color2: 'accent', color3: 'core', glow: soft ? 0.5 : 0,
    p: { flame, curl: u => (calm ? 1 : 7) * cycle(u) }, close,
  });
  // Match the number of insects to the circumference so their wings stay distinct.
  const n = Math.max(3, Math.round(fx.p.count * k));
  for (let i = 0; i < n; i++) {
    const base = phase + TAU * (i + 0.45 * fx.rand.next()) / n;
    const offset = fx.rand.next() * TAU;
    const span = radius * k * (0.7 + 0.25 * fx.rand.next());
    const pitch = depth * (0.7 + 0.28 * fx.rand.next());
    const laps = Math.round(turns) + (i % 4 === 2 ? 1 : 0);
    const beat = calm ? 2 : 17 + i % 6;
    const angle = (u: number) => base + (calm ? 0.12 * Math.sin(cycle(u) + offset)
      : u * TAU * laps + 0.19 * Math.sin(u * TAU * 4 + offset));
    fx.shape(nightMoth, {
      name: 'moths', color: 'accent', color2: i % 3 === 0 ? 'core' : 'primary', color3: 'secondary',
      pos: u => {
        const a = angle(u);
        const r = span * (1 + (calm ? 0.03 : 0.12) * Math.sin(cycle(u) * 5 + offset));
        return [r * Math.cos(a), r * pitch * Math.sin(a) + radius * k * 0.16 * Math.sin(offset + a * 2)];
      },
      size: u => size * k * (fx.look.theme.pixel > 0 ? 1.37 : soft ? 1 : 1.23) * (1.04 - 0.18 * Math.sin(angle(u))),
      rot: u => angle(u) + 0.26 * Math.sin(cycle(u) * (calm ? 1 : 7) + offset),
      glow: 0, p: { opening: u => 0.79 + (calm ? 0.07 : 0.21) * Math.sin(TAU * beat * u + offset) },
      close: { size: keys([0, 1], [0.15, 0.85], [0.36 + 0.24 * fx.rand.next(), 0]) },
    });
  }
  fx.sound('charge', { loop: true, volume: 0.12, pitch: 1.45 });
}

export default defineEffect({
  id: 'ambient.moths-around-light',
  title: 'Moths around a misty light',
  category: 'ambient',
  use: 'Place at a night light to draw moths weaving in and out of the illuminated fog.',
  find: {
    en: ['insects circling foggy light', 'moths around light', 'bugs in lamplight', 'misty lamp swarm'],
    zh: ['飞蛾绕灯', '雾中灯光', '飞虫围绕灯光', '夜晚虫群'],
  },
  events: ['ambient.fireflies'],
  timing: 'loop', duration: 4, release: 0.55,
  extent: 2.1, extentMax: 2.8,
  kind: 'orbit', objects: [], elemental: true,
  params: {
    count: { default: 10, min: 4, max: 12, about: 'Number of moths drawn to the light.' },
    radius: { default: 1.65, min: 1.1, max: 2.12, about: 'Outer flight radius in units.' },
    size: { default: 0.27, min: 0.16, max: 0.31, about: 'Half span of a moth with open wings.' },
    depth: { default: 0.84, min: 0.42, max: 1, about: 'Height of the orbit relative to its width.' },
    turns: { default: 2, min: 1, max: 3, about: 'Whole turns per loop for the slower insects.' },
    fog: { default: 1.86, min: 0.95, max: 2.46, about: 'Reach of the banks of illuminated mist.' },
    sourceSize: { default: 0.63, min: 0.4, max: 0.85, about: 'Scale of the central light and its bloom.' },
    flame: { default: 0, min: 0, max: 1, about: 'Stretch into a flickering flame, with 0 for a round light.' },
  },
  variants: {
    candleFlame: {
      about: 'Small insects circle a slender, flickering flame.',
      colors: ['#ffa027', '#8f321b', '#ffe882'], params: { flame: 1, fog: 0.95, size: 0.18, radius: 1.3 },
    },
    moonMist: {
      about: 'A few broad silver moths glide through cold moonlit fog.',
      colors: ['#82cdff', '#375699', '#e9fff6'], params: { count: 5, turns: 1, size: 0.31, fog: 2.25 },
    },
    gnats: {
      about: 'A busy swarm of tiny gnats skims a low ellipse around the glow.',
      params: { count: 12, size: 0.16, turns: 3, depth: 0.46, sourceSize: 0.43 },
    },
  },
  build(fx) { gather(fx, false); },
  reduced(fx) { gather(fx, true); },
});
