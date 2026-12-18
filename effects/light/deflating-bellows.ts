import { defineEffect } from '../../core/index.ts';
import { forgeBellows, pressureSplit } from '../../shapes/forge-bellows.ts';

function smooth(n: number) {
  const t = Math.min(1, Math.max(0, n));
  return t * t * (3 - 2 * t);
}

export default defineEffect({
  id: 'light.deflating-bellows',
  title: 'Deflating bellows with light cracks',
  category: 'light',
  use: 'Play at a failing forge or air pump as the handles close and light leaks through the pleats.',
  find: {
    en: ['deflating bellows with light cracks', 'collapsing forge bellows', 'glowing split in accordion folds', 'leaking air pump', 'last puff of forge air'],
    zh: ['漏光的风箱', '风箱泄气', '折叠风箱收缩', '发光裂缝', '锻炉吹气'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.5, extent: 2.15, extentMax: 2.6,
  kind: 'glow', objects: ['bellows'], elemental: true,
  params: {
    opening: { default: 0.54, min: 0.31, max: 0.62, about: 'Initial separation of the two boards at the back of the sack.' },
    folds: { default: 4, min: 3, max: 7, about: 'Number of pleats in the bellows.' },
    depth: { default: 0.067, min: 0.025, max: 0.13, about: 'Depth of the notches between pleats.' },
    grip: { default: 0.22, min: 0.1, max: 0.31, about: 'Length of the handles behind the boards.' },
    squeeze: { default: 0.55, min: 0.33, max: 0.69, about: 'Share of the play taken by the closing stroke.' },
    seam: { default: 0.027, min: 0.013, max: 0.054, about: 'Width of the luminous split across the folds.' },
    reach: { default: 0.69, min: 0.34, max: 1.08, about: 'Distance the escaping air curls past the nozzle.' },
    streams: { default: 3, min: 2, max: 5, about: 'Number of separate wisps in the final breath.' },
  },
  variants: {
    furnace: { about: 'A quick blast of hot air through a broad molten tear.', colors: ['#fb782f', '#722135', '#ffd878'], speed: 1.25, params: { squeeze: 0.36, seam: 0.048, reach: 1.05, streams: 5 } },
    frostLeak: { about: 'An icy slow leak from a densely folded chamber.', colors: ['#63cfff', '#343984', '#adefdf'], speed: 0.8, params: { folds: 6, grip: 0.29, squeeze: 0.67, seam: 0.017 } },
    pocket: { about: 'A small hand pump gives one short double puff.', scale: 0.68, params: { opening: 0.37, folds: 3, streams: 2, reach: 0.4, grip: 0.12 } },
  },
  build(fx) {
    const { opening, folds, depth, grip, squeeze, seam, reach, streams } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const size = (u: number) => 2 * k * (1 - smooth((u - 0.74) / 0.23));
    const close = (u: number) => smooth((u - 0.06) / squeeze);
    const open = (u: number) => opening * (1 - 0.89 * close(u));
    const heat = (u: number) => (0.3 + 0.7 * smooth(u / 0.19)) * (1 - smooth((close(u) - 0.32) / 0.68));
    fx.shape(forgeBellows, {
      name: 'bellows', dur: 1.5, size, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { open, folds: Math.round(folds), depth, grip },
    });
    fx.shape(pressureSplit, {
      name: 'cracks', dur: 1.5, size, color: 'core', color2: 'accent', color3: 'secondary', glow: 0.12,
      p: { open, seam, heat },
    });
    const n = Math.round(streams);
    for (let i = 0; i < n; i++) {
      const wing = 2 * i / (n - 1) - 1;
      const length = reach * (1 - 0.18 * Math.abs(wing));
      fx.ribbon({
        name: 'breath', at: 0.12 + 0.035 * i, dur: 1.5 * squeeze, color: ['core', 'primary', 'accent'], glow: 0.34,
        path: (s, u) => [k * (1.32 + length * s), k * s * (0.36 * wing + 0.095 * Math.sin(6 * s - 5 * u + i))],
        head: u => 1 - (1 - u) ** 3, tail: u => smooth((u - 0.36) / 0.64),
        width: u => k * 0.115 * Math.sin(Math.PI * u), taper: s => 0.28 + 0.72 * Math.sin(Math.PI * s),
      });
    }
    fx.sound('whoosh');
  },
});
