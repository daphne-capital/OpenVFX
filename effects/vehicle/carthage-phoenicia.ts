import { clamp01, defineEffect, ease, fall, keys, lerp } from '../../core/index.ts';
import type { Role, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { murexBasin, murexShells } from '../../shapes/vehicle-murex.ts';

/** Seconds the whole thing takes. */
const DUR = 1.7;
/** When the pestle lands on the shells. */
const HIT = 0.35;
/** When the pestle has lifted away. */
const LIFTED = 1.05;
const UP = Math.PI / 2;

export default defineEffect({
  id: 'vehicle.carthage-phoenicia',
  title: 'Shell crush pestle',
  category: 'vehicle',
  use: 'Shellfish are ground for dye, oil or a potion: a stone pestle comes down on a row of spiny shells in a stone basin and a pale fluid seeps out and pools. Place it at the middle of the basin.',
  find: {
    en: ['pestle', 'mortar', 'crush shells', 'murex', 'purple dye', 'dye vat', 'grind', 'crafting', 'alchemy', 'brew', 'basin', 'ancient trader'],
    zh: ['研杵', '捣碎', '贝壳', '紫色染料', '炼金', '研磨', '石盆', '腓尼基'],
  },
  events: ['break.stone'],
  timing: 'once',
  duration: DUR,
  extent: 2.4,
  center: [0, 0.7],
  extentMax: 4,
  params: {
    crushForce: { default: 1, min: 0.5, max: 2, about: 'How hard the pestle comes down: how far the pieces and droplets fly, how deep it presses and how much the camera shakes.' },
    shellCount: { default: 4, min: 1, max: 8, about: 'Spiny shells lying under the pestle. Rounded to a whole number.' },
    basinWidth: { default: 1.4, min: 0.8, max: 2.2, about: 'Half the width of the stone basin, in units; the shells and the pestle follow it.' },
    pool: { default: 0.85, min: 0.3, max: 1, about: 'How much of the basin\'s floor the fluid ends up covering.' },
    seep: { default: 12, min: 3, max: 30, about: 'Drops of fluid that seep out of the broken glands and fall into the basin.' },
    spines: { default: 0.6, min: 0, max: 1, about: 'Length of the shells\' spines; 0 for smooth shells.' },
    spatter: { default: 10, min: 0, max: 24, about: 'Droplets thrown up by the blow; 0 for none.' },
    pestleSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of the stone pestle.' },
  },
  variants: {
    purple: {
      about: 'Royal dye: a deep purple fluid from lilac shells, pooling thick.',
      colors: ['#8e3ccb', '#5b2a86', '#e0b0ff', '#ffffff'], params: { pool: 1, seep: 20 },
    },
    heavy: {
      about: 'A heavy blow of a big pestle on many shells, throwing fragments and fluid wide.',
      params: { crushForce: 1.8, shellCount: 7, pestleSize: 1.4, spatter: 22, basinWidth: 1.9 }, shake: 1.5,
    },
    gentle: {
      about: 'A light press on two shells, which only seep: no spatter and a small pool.',
      params: { crushForce: 0.6, shellCount: 2, spatter: 0, pool: 0.5, seep: 6, basinWidth: 1 },
    },
    brine: {
      about: 'A blue-green brine from smooth shells, with no spines and a gentle splash.',
      colors: ['#2fd6c0', '#1b7f93', '#c9fff4'], params: { spines: 0, spatter: 4, pool: 1 },
    },
  },
  source: 'carthage-phoenicia/shell-crush-pestle',
  build(fx) {
    const B = fx.p.basinWidth;
    const force = fx.p.crushForce;
    const ps = fx.p.pestleSize;
    const n = fx.intensity;
    const shells = Math.round(fx.p.shellCount);
    const flat = fx.look.solid > 0;
    const chunk = fx.look.chunk;
    // Unrecoloured, the fluid is the healing-green's pale yellow-green and its gold highlight; given colours (the whole
    // effect or a part), the main colour is the fluid and the hot core the highlight, so every colour of a list shows.
    const fluid = (part: string): Role => (fx.recoloured(part) ? 'primary' : 'good');
    const shine = (part: string): Role => (fx.recoloured(part) ? 'core' : 'gold');
    const rowY = 0.14;
    const ink = 1 / DUR;
    const at = (t: number): number => t * ink;

    // The stone basin and the pool filling it. The pool starts as the glands break and spreads over the floor.
    fx.shape(murexBasin, {
      name: 'basin', pos: [0, 0], size: [B, 0.5 * B], color: 'secondary', color2: fluid('basin'), color3: shine('basin'), glow: 0.2,
      alpha: keys([0, 0], [at(0.1), 1], [at(1.45), 1], [1, 0]),
      p: {
        level: keys([0, 0], [at(HIT), 0], [at(HIT + 0.1), 0.12 * fx.p.pool], [at(1.3), fx.p.pool], [1, fx.p.pool]),
        ripple: keys([0, 0], [at(HIT), 0], [at(HIT + 0.2), 1], [at(1.4), 0]),
      },
    });

    // The shells, whole until the blow, then crushed flat with their glands showing, and gone before the end.
    fx.shape(murexShells, {
      name: 'shells', pos: [0, rowY], size: 0.9 * B, color: 'accent', color2: fluid('shells'), color3: 'core', glow: 0.25,
      alpha: keys([0, 0], [at(0.08), 1], [at(1.0), 1], [at(1.3), 0]),
      p: { n: shells, size: 0.24, spike: fx.p.spines, crush: keys([0, 0], [at(HIT), 0], [at(HIT + 0.12), 1], [1, 1]) },
    });

    // Fluid seeping from the broken glands and falling into the basin.
    fx.sprites({
      name: 'seep', sprite: 'drop', at: HIT + 0.05, count: fx.p.seep * n, emit: 0.8, life: [0.25, 0.45],
      from: { shape: 'line', from: [-0.55 * B, rowY], to: [0.55 * B, rowY] }, dir: -UP, spread: 0.3, speed: [0.2, 0.7], gravity: 4,
      size: [0.04, 0.075], aspect: [1.2, 1.8], rot: -UP, sizeOver: fall(0.35), color: [fluid('seep'), shine('seep')], glow: 0.6,
    });

    // The stone pestle: it comes down, presses, then lifts clear and thins away.
    const tip = (u: number): Vec2 => {
      const t = u * DUR;
      const rest = rowY + 0.12;
      if (t < HIT) return [0, lerp(1.3, rest, ease.in(t / HIT))];
      if (t < LIFTED) {
        const press = rest - 0.08 * force * ease.out(clamp01((t - HIT) / 0.1));
        const lift = clamp01((t - (HIT + 0.3)) / (LIFTED - HIT - 0.3));
        return [0.03 * Math.sin((t - HIT) * 50) * clamp01(1 - (t - HIT) / 0.25), lerp(press, 1.5, ease.out(lift))];
      }
      return [0, 1.5];
    };
    fx.ribbon({
      name: 'pestle', path: (s, u): Vec2 => {
        const [x, y] = tip(u);
        return [x + 0.3 * ps * s, y + 1.3 * ps * s];
      },
      width: (u) => 0.55 * ps * (1 - clamp01((u * DUR - 0.9) / 0.2)), taper: (s) => 1 - 0.4 * s, alpha: keys([0, 1], [at(1.0), 1], [at(1.1), 0], [1, 0]),
      color: ['accent', 'accent', 'core'], glow: 0.2, segments: 6,
    });

    // The blow: pieces of shell, a spatter of fluid and a quick ring.
    fx.sprites({
      name: 'fragments', sprite: 'shard', at: HIT, count: (2 + shells * 3) * n, emit: 0.03, life: [0.35, 0.7],
      from: { shape: 'line', from: [-0.55 * B, rowY], to: [0.55 * B, rowY] }, dir: UP, spread: 2.2, speed: [1.8 * force, 4.5 * force], gravity: 9, drag: 0.6,
      size: [0.04 * Math.max(1, 0.7 * chunk), 0.09 * Math.max(1, 0.7 * chunk)], aspect: [1, 2], rot: [0, 6.28], spin: [-9, 9], sizeOver: fall(0.3),
      color: ['accent', 'core'], glow: 0.4,
    });
    fx.sprites({
      name: 'spatter', sprite: 'mote', at: HIT + 0.01, count: fx.p.spatter * force * n, emit: 0.04, life: [0.3, 0.65],
      from: { shape: 'line', from: [-0.4 * B, rowY], to: [0.4 * B, rowY] }, dir: UP, spread: 1.5, speed: [1.5 * force, 3.8 * force], gravity: 9, drag: 0.4,
      size: [0.035, 0.075], sizeOver: fall(0.3), color: [fluid('spatter'), shine('spatter')], glow: 0.7,
    });
    if (flat) {
      fx.shape(ring, {
        name: 'impact', at: HIT, dur: 0.16, space: 'ground', size: 0.8 * B, color: 'core', color2: fluid('impact'), glow: 0,
        p: { radius: (u) => 0.25 + 0.6 * ease.outCubic(u), width: (u) => 0.12 * (1 - u), bloom: 0 },
      });
    } else {
      fx.shape(ring, {
        name: 'impact', at: HIT, dur: 0.22, space: 'ground', size: 0.8 * B, color: 'core', color2: fluid('impact'), glow: 0.9, alpha: fall(0.2, ease.out),
        p: { radius: (u) => 0.2 + 0.65 * ease.outCubic(u), width: (u) => 0.14 * (1 - 0.8 * u) },
      });
    }

    fx.feel({ at: HIT, shake: 0.14 * force, hitstop: 30 * force });
    fx.sound('hit', { at: HIT, pitch: 0.7, volume: 0.8 });
    fx.sound('pop', { at: HIT + 0.1, volume: 0.5, pitch: 0.8 });
  },
});
