import { defineEffect } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { rollingBead } from '../../shapes/rolling-bead.ts';

const duration = 1.85;
const smooth = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};

function roll(fx: Fx, calm: boolean) {
  const p = fx.p;
  const n = Math.round(p.count!);
  const radius = p.radius! * Math.sqrt(fx.intensity);
  const dy = 1.7 * p.stagger!;
  // Keep neighbouring centres a diameter apart as the two ranks become one line.
  const dx = Math.sqrt(4.04 - dy * dy);
  const half = (n - 1) / 2;
  const flat = fx.look.solid > 0;
  const coloured = fx.recoloured('beads');
  const beads = Array.from({ length: n }, (_, i) => {
    const index = i - half;
    const lane = i % 2 ? 1 : -1;
    const distance = index / half;
    const start = 0.008 + Math.abs(distance) * 0.039;
    const contact = p.rollTime! * (0.72 + 0.28 * Math.abs(distance));
    const angle = fx.rand.range(-3.14, 3.14);
    const run = (calm ? 0.14 : 1) * p.travel! * radius * distance;
    const remaining = (u: number) => {
      const t = (u - start) / (contact - start);
      if (t < 1) return 1 - Math.max(0, t) * (1.48 - 0.48 * Math.max(0, t));
      const s = (t - 1) * 5;
      return p.recoil! * Math.abs(Math.sin(3.14 * s)) * Math.exp(-2.9 * s);
    };
    const pos = (u: number): [number, number] => [radius * dx * index + run * remaining(u), radius * lane * dy / 2];
    const size = (u: number) => radius * 1.14 * smooth((u - start) / 0.069) * (1 - smooth((u - 0.72 - start * 0.55) / 0.19));
    const turn = (u: number) => angle + run * remaining(u) / radius;
    return { pos, size, turn, lane };
  }).sort((a, b) => b.lane - a.lane);

  for (const { pos, size } of beads) {
    fx.ribbon({
      name: 'contact', dur: duration, glow: 0,
      color: fx.recoloured('contact') ? ['secondary', 'secondary', 'accent'] : ['bad', 'bad', 'gold'],
      path: (s, u) => {
        const [x, y] = pos(u);
        const r = size(u) / 1.14;
        return [x + (1.96 * s - 0.84) * r, y - 0.89 * r];
      },
      width: u => 0.29 * size(u), taper: s => Math.sqrt(4 * s * (1 - s)),
      head: u => 0.5 + 0.5 * (1 - smooth((u - 0.75) / 0.14)),
      tail: u => 0.5 * smooth((u - 0.75) / 0.14),
      alpha: u => 1 - smooth((u - 0.8) / 0.09),
    });
  }
  for (const { pos, size, turn } of beads) {
    fx.shape(rollingBead, {
      name: 'beads', dur: duration, pos, size, color: coloured ? 'primary' : 'gold',
      color2: coloured ? 'secondary' : 'bad', color3: coloured ? 'accent' : 'gold', glow: 0,
      p: { layer: 1, turn, bore: p.hole!, glass: flat ? 0 : p.glass! },
    });
    fx.shape(rollingBead, {
      name: 'reflections', dur: duration, pos, size, color: fx.recoloured('reflections') ? 'core' : 'light', glow: 0.18,
      p: { layer: 2, shine: p.shine! },
    });
  }
  fx.sound('pop', { at: duration * p.rollTime! * 0.8, pitch: 1.35, volume: 0.34 });
  fx.sound('pop', { at: duration * p.rollTime!, pitch: 1.7, volume: 0.26 });
}

export default defineEffect({
  id: 'ambient.rolling-beads',
  title: 'Rolling orange beads',
  category: 'ambient',
  use: 'Place at the centre of a puzzle match as loose amber beads roll together and settle into a cluster.',
  find: {
    en: ['rolling orange beads settling together', 'amber beads rolling together', 'marbles gathering', 'beads clicking into place'],
    zh: ['橙色珠子滚到一起停下', '琥珀珠聚拢', '玻璃弹珠滚动', '珠子归位'],
  },
  events: ['pickup.coin'],
  timing: 'once', duration, extent: 2.42, extentMax: 4.65,
  kind: 'debris', objects: [],
  params: {
    count: { default: 5, min: 3, max: 7, about: 'Number of beads that roll into place.' },
    radius: { default: 0.37, min: 0.25, max: 0.43, about: 'Radius of each glass bead in scene units.' },
    travel: { default: 3.05, min: 1.5, max: 3.65, about: 'Distance rolled by the outside beads in radii.' },
    stagger: { default: 1, min: 0, max: 1, about: 'Depth of the staggered ranks, with 0 for a straight line.' },
    rollTime: { default: 0.52, min: 0.38, max: 0.63, about: 'Fraction of the play before the outer beads touch.' },
    recoil: { default: 0.21, min: 0.05, max: 0.39, about: 'Strength of the little roll back after contact.' },
    hole: { default: 0.235, min: 0.11, max: 0.29, about: 'Width of the rotating thread hole relative to the bead.' },
    shine: { default: 1, min: 0.65, max: 1.45, about: 'Size of the curved window reflections on the glass.' },
    glass: { default: 0.22, min: 0, max: 0.92, about: 'Transmission in soft styles, with 0 for opaque beads.' },
  },
  variants: {
    glassLine: { about: 'Clear blue glass beads roll into a single straight row for a completed sequence.',
      colors: ['#81edff', '#185592', '#b8fff7', '#ffffff'], params: { stagger: 0, glass: 0.89, radius: 0.3, travel: 2.5, shine: 1.25 } },
    garnet: { about: 'Three large garnet beads bump together for a weighty match of three.',
      colors: ['#ee375f', '#630028', '#ffa570'], params: { count: 3, radius: 0.43, recoil: 0.38, rollTime: 0.59, hole: 0.26 } },
    seedPearls: { about: 'A quick spill of small green seed pearls gathers into a tight double row.',
      colors: ['#4fd597', '#0e7568', '#dfef91'], params: { count: 7, radius: 0.26, rollTime: 0.39, hole: 0.12, travel: 3.6 }, speed: 1.2 },
  },
  build(fx) { roll(fx, false); },
  reduced(fx) { roll(fx, true); },
});
