import { defineEffect, ease, keys, ramp } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { tadpole } from '../../shapes/ambient-tadpole.ts';

/** The whole play, in seconds. */
const DURATION = 2.8;
// When the tadpole darts away, and when its last bit has shrunk out of sight.
const DART = 2.1;

const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);

export default defineEffect({
  id: 'ambient.amphibians',
  title: 'Gill fade',
  category: 'ambient',
  use: 'A tadpole becomes a froglet, or any creature outgrows a young stage: its feathery gills shrink, its fins and body drain to a pale wet green and it darts away. Play it on the creature.',
  find: {
    en: ['tadpole', 'gill fade', 'metamorphosis', 'frog', 'amphibian', 'evolve', 'growing up', 'froglet', 'salamander', 'pond', 'transform'],
    zh: ['蝌蚪', '变态发育', '鳃消退', '青蛙', '两栖动物', '进化', '池塘'],
  },
  events: ['levelup'],
  timing: 'once',
  duration: DURATION,
  extent: 2.1,
  // A longer tail and a bigger body reach about 2.2 units from the centre; the dart carries it up to 3 more.
  extentMax: 4.4,
  center: [0.5, 0],
  source: 'amphibians/gill-fade',
  params: {
    gills: { default: 3, min: 0, max: 3, about: 'Gill fronds on each side of the head; 0 for none. Rounded to a whole number.' },
    gillLength: { default: 1, min: 0.6, max: 1.5, about: 'Length of the feathery gills at the start, as a share of the usual length.' },
    fadeSpeed: { default: 1, min: 0.6, max: 2, about: 'How fast the gills shrink and the colour drains; 2 is twice as fast.' },
    size: { default: 1, min: 0.6, max: 1.6, about: 'Size of the tadpole, as a share of the usual size.' },
    tailLength: { default: 0.62, min: 0.35, max: 0.85, about: 'Length of the swimming tail, as a share of the tadpole\'s picture; 0.35 is stubby, 0.85 long.' },
    wag: { default: 1, min: 0, max: 1.8, about: 'How far the tail swings from side to side; 0 holds it straight.' },
    finWidth: { default: 1, min: 0.4, max: 1.6, about: 'Width of the tail fins, as a share of the usual width.' },
    bubbles: { default: 8, min: 0, max: 18, about: 'Bubbles that rise as the skin thickens; 0 for none.' },
    dart: { default: 1.4, min: 0.5, max: 3, about: 'How far the froglet darts off at the end, in units.' },
  },
  variants: {
    axolotl: {
      about: 'An axolotl that keeps its long pink gills: three big fronds that barely shrink, with a slow drain.',
      colors: ['#ff8fb8', '#d1558a', '#fff0f6'], params: { gills: 3, gillLength: 1.5, fadeSpeed: 0.6, dart: 0.5 },
    },
    bullfrog: {
      about: 'A fat bullfrog tadpole: a large, round body with a short tail and many bubbles.',
      colors: ['#7cc23a', '#3f7a1d', '#e6ffb8'], params: { size: 1.5, tailLength: 0.42, bubbles: 16, wag: 0.7 },
    },
    poisonDart: {
      about: 'A poison-dart tadpole: bright blue with yellow gills, wide fins and no bubbles.',
      colors: ['#2de2ff', '#1a2bd6', '#ffe14a'], params: { gills: 2, finWidth: 1.5, bubbles: 0 },
    },
    swift: {
      about: 'A quick change: the gills and colour go in under a second and the froglet bolts a long way off.',
      params: { fadeSpeed: 2, dart: 3, wag: 1.6 }, speed: 1.2,
    },
    still: {
      about: 'A tadpole that stays: no darting away, a stiff tail and no ripples, for a pond scene that keeps it.',
      params: { dart: 0.5, wag: 0.3 }, parts: { ripple: { off: true } },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    const Q0 = 1.4 * fx.p.size;
    const rate = fx.p.fadeSpeed;
    const dart = fx.p.dart;
    const gills = Math.round(fx.p.gills);

    /** Seconds into the play at the layer time u. */
    const sec = (u: number): number => u * DURATION;
    // The gills shrink first, the colour drains a little behind them.
    const gillLeft = (u: number): number => 1 - ease.smooth(clamp01(((sec(u) - 0.35) * rate) / 1.5));
    const drained = (u: number): number => ease.smooth(clamp01(((sec(u) - 0.5) * rate) / 1.7));
    // It pops in, then at the end darts forward and shrinks out of sight.
    const grow = (u: number): number => ease.outBack(clamp01(sec(u) / 0.3)) * (1 - ease.in(clamp01((sec(u) - 2.3) / 0.5)));
    const quad = (u: number): number => Math.max(0.001, Q0 * grow(u));
    const pos = (u: number): Vec2 => [dart * ease.in(clamp01((sec(u) - DART) / 0.7)), 0.05 * Math.sin(sec(u) * 5)];
    const turn = (u: number): number => 0.1 * Math.sin(sec(u) * 3.2);
    const common = { size: quad, pos, rot: turn, glow: 0.5 } as const;
    const base = { tail: fx.p.tailLength, wag: fx.p.wag, fin: fx.p.finWidth, gills, glen: fx.p.gillLength };

    // ---- the pond: ripples spread from the tadpole's place on the water
    if (flat) {
      fx.shape(solidRing, {
        name: 'ripple', space: 'ground', pos: [0.2 * Q0, -0.15 * Q0], dur: 1.1, size: 1.35 * Q0, color: 'primary', color2: 'core', glow: 0,
        p: { radius: ramp(0.2, 0.9, ease.outCubic), width: ramp(0.07 * chunk, 0) },
      });
      fx.shape(solidRing, {
        name: 'ripple', space: 'ground', pos: [0.2 * Q0, -0.15 * Q0], at: 1.1, dur: 1.1, size: 1.35 * Q0, color: 'primary', color2: 'core', glow: 0,
        p: { radius: ramp(0.2, 0.9, ease.outCubic), width: ramp(0.07 * chunk, 0) },
      });
    } else {
      fx.shape(ring, {
        name: 'ripple', space: 'ground', pos: [0.2 * Q0, -0.15 * Q0], dur: 1.2, size: 1.35 * Q0, color: 'primary', color2: 'core', glow: 0.6,
        alpha: keys([0, 0], [0.12, 0.7], [1, 0]), p: { radius: ramp(0.2, 0.9, ease.outCubic), width: ramp(0.07, 0.02), bloom: 0.6 },
      });
      fx.shape(ring, {
        name: 'ripple', space: 'ground', pos: [0.2 * Q0, -0.15 * Q0], at: 1.1, dur: 1.2, size: 1.35 * Q0, color: 'primary', color2: 'core', glow: 0.6,
        alpha: keys([0, 0], [0.12, 0.6], [1, 0]), p: { radius: ramp(0.2, 0.9, ease.outCubic), width: ramp(0.07, 0.02), bloom: 0.6 },
      });
    }

    // ---- the tadpole: fins at the back, then gills, then the body over their roots
    fx.shape(tadpole, {
      name: 'fins', ...common, color: 'accent', color2: 'good', color3: 'core',
      p: { ...base, part: 2, drain: drained },
    });
    fx.shape(tadpole, {
      name: 'gills', ...common, color: 'accent', color2: 'primary', color3: 'core',
      p: { ...base, part: 1, gill: gillLeft, drain: drained },
    });
    fx.shape(tadpole, {
      name: 'body', ...common, color: 'secondary', color2: 'good', color3: 'core',
      p: { ...base, part: 0, drain: drained },
    });

    // ---- bubbles rise from the head as the skin thickens over the gills
    fx.sprites({
      name: 'bubbles', sprite: 'mote', at: 0.4, count: fx.p.bubbles * n, emit: 1.5, life: [0.7, 1.2],
      from: { shape: 'disc', r: 0.3 * Q0, at: [0.3 * Q0, 0.1] }, dir: Math.PI / 2, spread: 0.8, speed: [0.2, 0.6], gravity: -0.6, drag: 0.8,
      size: [0.04, 0.09], sizeOver: pix || flat ? keys([0, 0.4], [0.2, 1], [0.75, 0.9], [1, 0]) : bumpy, alphaOver: flat ? undefined : fadeBubble,
      wobble: { amp: 0.06, freq: 1.4 }, color: ['core', 'primary'], glow: 1,
    });

    fx.light({ name: 'light', pos: [0.3, 0], color: 'good', intensity: keys([0, 0], [0.2, 0.5], [0.75, 0.5], [1, 0]), radius: 2.2 * Q0 + 0.5 });

    fx.sound('pop', { at: 0.15, volume: 0.5 });
    fx.sound('sparkle', { at: 1.2, volume: 0.35 });
    fx.sound('whoosh', { at: DART, volume: 0.4 });
  },
});

/** A bubble swells to full size at once and holds it to the end of its life. */
function bumpy(u: number): number {
  return u < 0.15 ? u / 0.15 : 1;
}

/** A bubble comes in over the first sixth of its life and leaves over the last third. */
function fadeBubble(u: number): number {
  return Math.min(clamp01(u / 0.15), clamp01((1 - u) / 0.35));
}
