import { bump, defineEffect, fade, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { boardGhosts, swappedHull } from '../../shapes/ambient-philosophy-visualized.ts';

type Params = 'planks' | 'overlap' | 'rise' | 'drift' | 'ghost' | 'weather' | 'hullLength' | 'waves' | 'dust' | 'glints';

/** Seconds the whole play takes: the hull appears, every plank is swapped, the new wood rests and the ship is gone. */
const DURATION = 3.2;
/** The swap runs between these shares of the play. */
const FROM = 0.1;
const TO = 0.78;
/** The waterline and the hull's height, in units from the effect's origin. */
const BASE = -0.2;
const HEIGHT = 1.1;

function make(fx: Fx<Params>, calm: boolean): void {
  const len = fx.p.hullLength;
  const rise = calm ? fx.p.rise * 0.55 : fx.p.rise;
  const k = fx.intensity;
  const soft = 1 + 0.5 * fx.look.edge;
  // The quad is a square round the hull, the boards flying off it and the mast; its centre sits above the waterline.
  const Q = Math.max(len + 0.65, 0.95 + rise * 0.65);
  const cy = (0.5 + rise) / 2;
  const swap = calm ? keys([0, 0], [0.15, 0], [0.72, 1], [1, 1]) : keys([0, 0], [FROM, 0], [TO, 1], [1, 1]);
  const common = {
    scale: keys([0, 0.6], [0.1, 1]), swap, count: () => Math.round(fx.p.planks), over: () => fx.p.overlap, len: () => len,
    height: () => HEIGHT, base: () => BASE, sheer: () => 0.14, rise: () => rise, drift: () => (calm ? 0.15 : fx.p.drift),
    wear: () => fx.p.weather, cy: () => cy,
  };

  // ---- the hull: old planks lifted out one by one, new boards slid in, the water at its foot.
  fx.shape(swappedHull, {
    name: 'hull', size: Q, pos: [0, cy], alpha: keys([0, 0], [0.06, 1], [0.85, 1], [0.96, 0]),
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.4,
    p: { ...common, wave: (u) => u * (calm ? 5 : 14), amp: () => (calm ? fx.p.waves * 0.35 : fx.p.waves) },
  });

  // ---- the old boards' outlines, left on the new wood until the hull begins to fade.
  fx.shape(boardGhosts, {
    name: 'ghosts', size: Q, pos: [0, cy], alpha: keys([0, 0], [0.76, 1], [0.85, 0]),
    color: fx.recoloured('ghosts', true) ? 'primary' : 'core', glow: 0.35,
    p: { ...common, line: () => 0.016 * (0.6 + 0.4 * fx.p.ghost), strength: () => fx.p.ghost * 0.85 },
  });

  // ---- splinters and dust shaken off as each old board leaves, rising and drifting away.
  const dustStart = FROM * DURATION;
  const dustEmit = 1.5;
  const hull = { shape: 'box', w: len * 1.6, h: HEIGHT * 0.8, at: [0, BASE + HEIGHT * 0.5] } as const;
  fx.sprites({
    name: 'dust', sprite: 'mote', at: dustStart, emit: dustEmit, count: fx.p.dust * k, life: [0.45, 0.85], from: hull,
    dir: Math.PI / 2, spread: 2, speed: [0.15, 0.55], drag: 1.5, gravity: -0.5, size: [0.055 * soft, 0.11 * soft],
    sizeOver: keys([0, 0.6], [0.2, 1], [1, 0]), alphaOver: fade(0.1, 0.6), color: ['secondary', 'accent', 'core'], glow: 0.5,
  });
  // ---- glints on the fresh wood as the boards settle.
  fx.sprites({
    name: 'glints', sprite: 'flare', at: (FROM + 0.08) * DURATION, emit: 1.5, count: fx.p.glints * k, life: [0.35, 0.6], from: hull,
    speed: [0, 0.2], size: [0.08 * soft, 0.15 * soft], sizeOver: bump(0.4), spin: [-2, 2], rot: [0, TAU],
    color: ['core', 'primary', 'accent'], glow: 1,
  });

  fx.sound('sweep', { at: FROM * DURATION, volume: 0.35 });
  fx.sound('pop', { at: TO * DURATION - 0.2, volume: 0.45, pitch: 0.8 });
  fx.sound('sparkle', { at: TO * DURATION - 0.1, volume: 0.35 });
}

export default defineEffect({
  id: 'ambient.philosophy-visualized',
  title: 'Ship of Theseus',
  category: 'ambient',
  kind: 'debris',
  objects: ['hull'],
  use: 'Play where a ship, gear set or party member is rebuilt piece by piece: a wooden hull swaps every old plank for a new board while faint outlines of the old ones linger.',
  find: {
    en: ['ship of theseus', 'replace planks', 'repair', 'renewal', 'identity', 'swap parts', 'rebuild', 'thought experiment', 'ghost outline'],
    zh: ['忒修斯之船', '换木板', '修复', '更新', '身份', '思想实验', '重建'],
  },
  events: ['respawn', 'levelup'],
  source: 'philosophy-visualized/hull-swapped-slowly',
  timing: 'once',
  duration: DURATION,
  extent: 2,
  center: [0, 0.75],
  // At the longest hull the quad is 2.3 units to a side of the centre and the quad rises with the boards.
  extentMax: 2.9,
  params: {
    planks: { default: 5, min: 4, max: 8, about: 'Boards in the hull, stacked from the waterline. Rounded to a whole number.' },
    overlap: { default: 0.3, min: 0, max: 0.85, about: 'How much each swap overlaps the next: 0 swaps one board at a time, 0.85 nearly all at once.' },
    rise: { default: 1, min: 0.4, max: 1.6, about: 'How high the old boards are lifted before they float away, in units.' },
    drift: { default: 0.6, min: 0, max: 1, about: 'How far the old boards drift sideways as they leave: 0 lifts them straight up.' },
    ghost: { default: 0.8, min: 0, max: 1, about: 'How strongly the old boards\' outlines linger on the new wood; 0 for none.' },
    weather: { default: 1, min: 0, max: 1.5, about: 'How worn the old boards look: grain, knots and darkening; 0 is clean new-looking wood.' },
    hullLength: { default: 1.4, min: 0.9, max: 1.8, about: 'Half the length of the hull, in units.' },
    waves: { default: 1, min: 0, max: 2, about: 'Height of the waves at the waterline; 0 is still water.' },
    dust: { default: 18, min: 0, max: 40, about: 'Splinters and dust shaken off as the old boards leave; 0 for none.' },
    glints: { default: 8, min: 0, max: 20, about: 'Glints on the new wood as the boards settle; 0 for none.' },
  },
  variants: {
    driftwood: {
      about: 'Grey, salt-bleached boards swapped slowly, one at a time, with strong ghosts and little dust.',
      colors: ['#c9c2b0', '#6e6759', '#9fb4a8'], params: { overlap: 0, ghost: 1, dust: 6 }, speed: 0.8,
    },
    flotilla: {
      about: 'A long hull of eight boards that are all swapped at once in a flurry of dust.',
      params: { planks: 8, overlap: 0.8, hullLength: 1.7, dust: 36, rise: 0.7 },
    },
    gilded: {
      about: 'A royal hull: gold new boards on dark old wood, bold ghosts and bright glints.',
      colors: ['#ffc83a', '#6b3f1a', '#7fd0ff'], params: { ghost: 1, glints: 18, weather: 1.5 },
    },
    ghostly: {
      about: 'A pale spirit ship: only faint outlines and drifting dust, with the boards barely weathered.',
      colors: ['#bfe9ff', '#5a7fb0', '#f4fbff'], params: { weather: 0.2, ghost: 1, drift: 1, rise: 1.4 }, speed: 0.9,
    },
    clean: {
      about: 'Only the hull swapping: no outlines, dust or glints.',
      parts: { ghosts: { off: true }, dust: { off: true }, glints: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
