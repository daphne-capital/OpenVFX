import { defineEffect, ease } from '../../core/index.ts';
import { statue, waxPool, waxRun } from '../../shapes/liquid-melting-statue-puddle.ts';

type Control = 'height' | 'breadth' | 'sag' | 'count' | 'thaw' | 'radius' | 'depth' | 'thickness';
const smooth = (n: number) => ease.smooth(Math.max(0, Math.min(1, n)));

export default defineEffect({
  id: 'liquid.melting-statue-puddle',
  title: 'White statue melting into a puddle',
  category: 'liquid',
  use: 'Place at the foot of a monument as its carved marble bust softens and runs into a glossy pool.',
  find: {
    en: ['melting white statue puddle', 'marble bust melts away', 'liquefying sculpture', 'dripping wax effigy', 'statue dissolves into liquid'],
    zh: ['白色雕像融化成一滩水', '大理石半身像融化', '雕塑液化', '蜡像滴落', '石像消融'],
  },
  events: ['teleport.out'],
  timing: 'once', duration: 2.6,
  extent: 1.62, extentMax: 2.04, center: [0, 0.92],
  kind: 'deform', objects: ['bust'],
  params: {
    height: { default: 1.32, min: 1, max: 1.5, about: 'Half the height of the original sculpture.' },
    breadth: { default: 1.25, min: 1, max: 1.55, about: 'Width of the carved profile and shoulders.' },
    sag: { default: 0.23, min: 0.07, max: 0.37, about: 'How far the softened folds pull down before joining the pool.' },
    count: { default: 6, min: 3, max: 9, about: 'Number of liquid threads along the carved relief.' },
    thaw: { default: 0.72, min: 0.55, max: 0.81, about: 'Fraction of the play before the last curl sinks.' },
    radius: { default: 1.54, min: 1.08, max: 1.98, about: 'Half-width of the pool at its widest.' },
    depth: { default: 0.4, min: 0.24, max: 0.57, about: 'Distance the puddle spreads towards the viewer.' },
    thickness: { default: 0.094, min: 0.055, max: 0.135, about: 'Width of the hanging beads of liquid stone.' },
  },
  variants: {
    porcelain: { about: 'A tall porcelain figurine bleeds fine blue threads into a narrow pool.', colors: ['#e3f6ff', '#193690', '#79afee', '#ffffff'], params: { height: 1.49, breadth: 1.08, thickness: 0.061, radius: 1.12, count: 8 }, speed: 0.82 },
    moltenGold: { about: 'A broad golden idol slumps slowly into a deep pool of bullion.', colors: ['#ffbc35', '#8f3911', '#ffe482', '#fff2bd'], params: { breadth: 1.52, sag: 0.32, thaw: 0.8, thickness: 0.13, depth: 0.55 } },
    iceThaw: { about: 'A small ice carving thaws fast and spreads into a wide shallow slick.', colors: ['#65eaff', '#277fc2', '#1cb5da', '#eaffff'], params: { height: 1.05, thaw: 0.56, radius: 1.96, depth: 0.26, count: 4 }, speed: 1.3 },
  },
  build(fx) {
    const { height, breadth, sag, count, thaw, radius, depth, thickness } = fx.p as Record<Control, number>;
    const phase = fx.rand.next() * 6.28;
    const duration = fx.duration * thaw;
    const melt = (u: number) => smooth((u - 0.11) / 0.89);
    const high = (u: number) => height * (1 - melt(u));
    const pool = (u: number) => (0.26 + 0.74 * smooth((u - 0.04) / thaw)) * (1 - smooth((u - 0.8) / 0.18));
    fx.shape(waxPool, {
      name: 'puddle', space: 'ground', dur: fx.duration,
      size: [u => radius * pool(u), u => depth * pool(u)],
      color: 'core', color2: 'accent', color3: 'secondary', glow: 0,
      p: { wave: u => smooth((u - 0.31) / 0.53), phase, tint: fx.recoloured('puddle') ? 1 : 0 },
    });
    fx.shape(statue, {
      name: 'bust', dur: duration, pos: u => [0, high(u)],
      size: [u => breadth * (1 + 0.19 * melt(u)), high],
      color: 'core', color2: 'primary', color3: 'secondary', glow: 0,
      p: { melt, phase, sag, flute: count, tint: fx.recoloured('bust') ? 1 : 0 },
    });
    const runs = Math.max(2, Math.round(count * Math.sqrt(fx.intensity)));
    for (let i = 0; i < runs; i++) {
      const x = (i / (runs - 1) - 0.5) * 1.02;
      const start = 0.05 + 0.14 * fx.rand.next();
      const span = 0.61 + 0.12 * fx.rand.next() - start - 0.33 * Math.abs(x);
      const length = 0.31 + fx.rand.next() * 0.28 + sag;
      const bead = thickness * (0.78 + 0.46 * fx.rand.next());
      const swell = (u: number) => smooth(u / 0.26) * (1 - smooth((u - 0.71) / 0.29));
      const anchor = (u: number) => height * Math.max(0, 0.86 - 0.37 * Math.abs(x) - 1.91 * melt(start + u * span));
      const reach = (u: number) => Math.min(anchor(u) * 0.58, length * smooth(u / 0.64));
      fx.shape(waxRun, {
        name: 'drips', at: start * duration, dur: span * duration,
        pos: u => [breadth * x, Math.max(0.87 * reach(u), anchor(u) - 0.65 * reach(u))],
        size: [u => bead * swell(u), reach],
        color: 'core', color2: 'accent', color3: 'secondary', glow: 0,
        p: { tint: fx.recoloured('drips') ? 1 : 0 },
      });
    }
    fx.sound('whoosh', { at: duration * 0.21, volume: 0.34, pitch: 0.67 });
    fx.sound('pop', { at: duration * 0.82, volume: 0.44, pitch: 0.69 });
  },
});
