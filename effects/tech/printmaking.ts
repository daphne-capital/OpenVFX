import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { typeBite, typeHalo, typeSlug } from '../../shapes/tech-printmaking.ts';

// Seconds the slug takes to fall onto the paper, and to be lifted away again by the platen.
const DROP = 0.12;
const LIFT = 0.24;

export default defineEffect({
  id: 'tech.printmaking',
  title: 'Type bite',
  category: 'tech',
  use: 'A letterpress stamp lands: a cast lead letter drops on damp paper and leaves a dark crater with a thin halo of ink. Play it where the mark is made: a rune pressed into a page, a stamped seal, a typewriter-style reveal.',
  find: {
    en: ['letterpress', 'type bite', 'printing press', 'stamp', 'movable type', 'ink stamp', 'print mark', 'emboss', 'typeset'],
    zh: ['活字印刷', '凸版印刷', '印章', '盖章', '压印', '墨迹', '活字'],
  },
  events: ['ui.confirm', 'achievement'],
  timing: 'once',
  duration: 1.2,
  source: 'printmaking/type-bite',
  extent: 1.6,
  extentMax: 4.6,
  elemental: false,
  params: {
    typeSize: { default: 0.8, min: 0.45, max: 1.5, about: 'Size of the letter: its half-height is about 0.8 of this, in units.' },
    weight: { default: 0.1, min: 0.05, max: 0.18, about: 'Boldness of the letter: thin hairline strokes to heavy slab strokes.' },
    pressure: { default: 1, min: 0.4, max: 1.6, about: 'How hard the platen presses: a shallow pale bite and a soft thud up to a deep dark crater with a high ridge, a hard thud and a kick of paper fibres.' },
    inkSpread: { default: 1, min: 0.4, max: 2, about: 'How far the squeezed-out ink creeps from the bite as the platen lifts: a tight film to a wide halo.' },
    droplets: { default: 12, min: 0, max: 30, about: 'How many beads of ink are squeezed out round the letter; 0 for none.' },
    fibres: { default: 8, min: 0, max: 24, about: 'How many flecks of paper are kicked up by the blow; 0 for none.' },
    hold: { default: 0.18, min: 0.05, max: 0.35, about: 'Seconds the platen holds the letter down before it lifts away.' },
    dropHeight: { default: 1.7, min: 1.2, max: 2.2, about: 'How high the slug falls from: it starts this many times larger, as if nearer the eye.' },
  },
  variants: {
    bold: {
      about: 'A heavy wood-block poster letter, pressed hard: bold strokes, a deep crater, a high ridge and a firm thud.',
      params: { typeSize: 1.2, weight: 0.16, pressure: 1.5, hold: 0.28 }, shake: 1.8,
    },
    fine: {
      about: 'A small fine-type mark, lightly pressed: a thin letter with a shallow bite and a thin tight film of ink.',
      params: { typeSize: 0.55, weight: 0.06, pressure: 0.55, inkSpread: 0.6, droplets: 4, fibres: 2 }, shake: 0.3,
    },
    flooded: {
      about: 'An over-inked red-oxide press: ink floods out of the bite in a wide halo with beads of ink all round.',
      colors: ['#c2281d', '#7a1410', '#ff9d7a', '#ffe9dd'],
      params: { inkSpread: 2, droplets: 30, pressure: 1.2 },
    },
    dry: {
      about: 'A starved, dry press: a pale crisp crater and almost no ink spreading, but dust kicked from the paper.',
      colors: ['#8a8f99', '#3d4350', '#d8cfae', '#ffffff'],
      params: { inkSpread: 0.4, droplets: 0, fibres: 20, hold: 0.07 }, parts: { halo: { opacity: 0.5 } },
    },
    slow: {
      about: 'A slow hand press: the letter is held down a long beat before the platen creeps away.',
      params: { hold: 0.35, pressure: 1.3 }, speed: 0.75,
    },
  },
  build(fx) {
    const S = fx.p.typeSize * Math.sqrt(fx.intensity);
    const w = fx.p.weight;
    const press = fx.p.pressure;
    const tHit = DROP;
    const tUp = DROP + fx.p.hold;

    // The slug: the cast lead letter falls from the eye, is held under the platen, then lifts away.
    const slugLife = DROP + fx.p.hold + LIFT;
    const u1 = DROP / slugLife;
    const u2 = (DROP + fx.p.hold) / slugLife;
    const Q = S * 1.3;
    const big = fx.p.dropHeight;
    fx.shape(typeSlug, {
      name: 'slug', dur: slugLife,
      size: keys([0, big * Q], [u1 * 0.5, (1 + (big - 1) * 0.3) * Q], [u1, Q], [u2, Q * 0.98], [1, Q * 1.5]),
      rot: keys([0, 0.28], [u1, 0], [1, -0.04]),
      color: 'secondary', color2: 'core', color3: 'primary',
      alpha: keys([0, 0], [u1 * 0.4, 1], [u2, 1], [1, 0]), glow: 0.4,
      p: { zoom: 1.3, weight: w, ink: 1 },
    });

    // The bite: the sunk letter, deepest at the blow, relaxing as the damp paper recovers.
    fx.shape(typeBite, {
      name: 'bite', at: tHit, dur: 1.1 - tHit, size: ramp(S * 1.5 * 1.1, S * 1.5, ease.outExpo), rot: 0,
      color: 'secondary', color2: 'primary', color3: 'core',
      alpha: keys([0, 0], [0.03, 1], [0.7, 1], [1, 0]), glow: 0.3,
      p: {
        zoom: 1.5, weight: w, ridge: 0.025 + 0.035 * press, sheen: 0.7,
        depth: keys([0, Math.min(1, 0.55 * press + 0.2)], [0.6, Math.min(1, 0.4 * press + 0.1)], [1, 0.2]),
      },
    });

    // The thud: a quick ring of shock through the paper as the platen lands.
    fx.shape(ring, {
      name: 'shock', at: tHit, dur: 0.22, size: S * (1.4 + 0.5 * press), color: 'accent', color2: 'core',
      alpha: fall(0.15, ease.out), glow: 0.6, p: { radius: ramp(0.35, 0.95, ease.outCubic), width: ramp(0.1, 0.015, ease.out) },
    });

    // The halo: ink squeezed from the bite creeps out in a thin film as the platen lifts. A second, fainter film follows.
    const spread = fx.p.inkSpread;
    fx.shape(typeHalo, {
      name: 'halo', at: tUp - 0.05, dur: 0.6, size: S * 2.4, color: 'primary', color2: 'accent',
      alpha: keys([0, 0], [0.08, 0.95], [0.6, 0.8], [1, 0]), glow: 0.5,
      p: { zoom: 2.4, weight: w, reach: ramp(0.04, 0.33 * spread, ease.outCubic), width: ramp(0.13, 0.04 + 0.015 * spread, ease.out) },
    });
    fx.shape(typeHalo, {
      name: 'halo', at: tUp + 0.03, dur: 0.6, size: S * 2.4, color: 'accent', color2: 'primary',
      alpha: keys([0, 0], [0.1, 0.7], [0.55, 0.5], [1, 0]), glow: 0.4,
      p: { zoom: 2.4, weight: w, reach: ramp(0.03, 0.2 * spread, ease.outCubic), width: ramp(0.09, 0.03, ease.out) },
    });

    // Beads of ink squeezed out round the letter as it lifts.
    if (fx.p.droplets >= 1) {
      fx.sprites({
        name: 'droplets', sprite: 'mote', at: tUp - 0.03, count: fx.p.droplets * fx.intensity, emit: 0.2, life: [0.3, 0.6],
        from: { shape: 'ring', r: 0.55 * S }, speed: [0.3 * S * spread, 1.3 * S * spread], drag: 3.5,
        size: [0.05 * Math.max(1, S), 0.1 * Math.max(1, S)], sizeOver: keys([0, 0.3], [0.2, 1], [1, 0.4]),
        color: ['primary', 'primary', 'accent', 'secondary'], alphaOver: fall(0.5), glow: 0.5,
      });
    }

    // Flecks of paper thrown up by the blow, falling back.
    if (fx.p.fibres >= 1) {
      fx.sprites({
        name: 'fibres', sprite: 'shard', at: tHit, count: fx.p.fibres * fx.intensity, emit: 0.04, life: [0.3, 0.6],
        from: { shape: 'ring', r: 0.4 * S }, dir: Math.PI / 2, spread: 3.2, speed: [1 * press, 3 * press], gravity: 8, drag: 1.5,
        size: [0.05, 0.09], sizeOver: fall(0.4), rot: [0, 6.28], spin: [-6, 6], color: ['accent', 'core', 'accent'], alphaOver: fall(0.5), glow: 0.3,
      });
    }

    // Wet glints on the new ridge as the platen lets go.
    fx.sprites({
      name: 'sheen', sprite: 'spark', at: tUp, count: 5 * fx.intensity, emit: 0.1, life: [0.2, 0.4],
      from: { shape: 'ring', r: 0.5 * S }, speed: [0.2, 0.7], drag: 4,
      size: [0.05, 0.08], aspect: [1.5, 2.5], sizeOver: bump01(), color: ['core', 'core', 'accent'], glow: 1,
    });

    fx.light({ name: 'light', at: tHit, dur: 0.2, color: 'primary', intensity: fall(0), radius: 2.5 * S });
    fx.feel({ at: tHit, shake: 0.1 + 0.1 * press, hitstop: 30 });
    fx.sound('hit', { at: tHit, volume: 0.5 + 0.3 * press });
    fx.sound('pop', { at: tUp, volume: 0.4 });
  },
});

function bump01(): (u: number) => number {
  return (u) => Math.sin(Math.PI * Math.min(1, Math.max(0, u)));
}
