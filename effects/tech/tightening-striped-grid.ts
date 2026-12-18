import { defineEffect } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { stripedLatch } from '../../shapes/striped-latch.ts';

function smooth(t: number) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

type Control = 'radius' | 'cells' | 'bands' | 'weight' | 'slope' | 'squeeze' | 'lockTime';

function lattice(calm: boolean) {
  return function build(fx: Fx<Control>) {
    const { radius, cells, bands, weight, slope, squeeze, lockTime } = fx.p as Record<Control, number>;
    const phase = fx.rand.next();
    const reach = radius * Math.sqrt(fx.intensity);
    const travel = (u: number) => smooth((u - 0.12) / (lockTime - 0.12));
    const size = (u: number) => reach * (1 - squeeze * (calm ? 0.55 + 0.18 * travel(u) : travel(u)))
      * (1 - smooth((u - 0.78) / 0.19));
    const grid = {
      count: Math.round(cells), bands, weight, slope, phase,
      travel: calm ? 0.7 : travel,
      closure: (u: number) => u < 0.2 ? 0.76 * (1 - smooth(u / 0.2)) : 0.78 * Math.max(0, (u - 0.67) / 0.3),
    };
    fx.shape(stripedLatch, {
      name: 'stripes', size, dur: 1.4, color: 'primary', color2: 'secondary', glow: 0.15,
      p: { ...grid, pass: 0 },
    });
    fx.shape(stripedLatch, {
      name: 'rims', size, dur: 1.4, color: 'accent', color2: 'primary', glow: 0.25,
      p: { ...grid, pass: 1 },
    });
    fx.shape(stripedLatch, {
      name: 'brackets', dur: 1.4, color: 'secondary', color2: 'core', glow: 0.2,
      size: u => 1.16 * size(u) * (0.82 + 0.18 * smooth(u / 0.1)) * (1 - smooth((u - 0.72) / 0.18)),
      p: { pass: 2 },
    });
    fx.sound('hit', { at: lockTime * 1.4, volume: 0.32 });
  };
}

export default defineEffect({
  id: 'tech.tightening-striped-grid',
  title: 'Tightening striped grid',
  category: 'tech',
  use: 'Center on a selected area to pull a grid of striped cells tightly together as the selection locks.',
  find: {
    en: ['tightening striped grid cells', 'contracting hatch pattern', 'striped tile lock', 'shrinking selection lattice'],
    zh: ['收紧的条纹网格', '斜纹方格收拢', '网格锁定', '选区收缩'],
  },
  events: ['ui.select'],
  timing: 'once',
  duration: 1.4,
  extent: 2.4,
  extentMax: 3.2,
  kind: 'hud',
  objects: [],
  params: {
    radius: { default: 2.4, min: 1.5, max: 3.2, about: 'Starting half-width of the selection in units.' },
    cells: { default: 5, min: 3, max: 6, about: 'Number of cells along each edge.' },
    bands: { default: 2.5, min: 1.8, max: 3.2, about: 'Stripe repetitions across one grid spacing.' },
    weight: { default: 0.56, min: 0.43, max: 0.74, about: 'Share of each stripe occupied by paint.' },
    slope: { default: 0.82, min: 0.12, max: 1.4, about: 'Horizontal lean per unit of stripe height.' },
    squeeze: { default: 0.39, min: 0.18, max: 0.56, about: 'Fraction of the starting width drawn inward.' },
    lockTime: { default: 0.56, min: 0.36, max: 0.67, about: 'Fraction of the play when the grid locks.' },
  },
  variants: {
    barricade: { about: 'Three broad amber hazard tiles per side snap shut quickly.', colors: ['#ffb81c', '#ed5f17', '#fff09a'], params: { cells: 3, bands: 2, lockTime: 0.38, weight: 0.65 } },
    scanner: { about: 'A fine mint grid with nearly vertical bars narrows slowly.', colors: ['#32ffcd', '#0b98be', '#b3ffea'], params: { cells: 6, slope: 0.13, lockTime: 0.66, squeeze: 0.23 } },
    pincher: { about: 'A small violet four-by-four reticle clamps down to a tight square.', colors: ['#fa69ea', '#874eee', '#edafff'], params: { radius: 1.85, cells: 4, squeeze: 0.55, slope: 1.3 } },
  },
  build: lattice(false),
  reduced: lattice(true),
});
