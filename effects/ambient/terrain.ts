import { clamp01, defineEffect, ease, fall, keys } from '../../core/index.ts';
import { clayPit, clayRidges, clayRim } from '../../shapes/ambient-clay-print.ts';

/** The whole play, in seconds. */
const D = 1.8;
/** Seconds the print takes to fade once its hold is over. */
const LEAVE = 0.42;
/** Seconds the heel takes to sink, and when the foot starts to roll on to its ball and toes, and when its toes drag. */
const SINK = 0.1;
const ROLL = 0.1;
const DRAG = 0.24;

/**
 * A footprint pressed into soft clay. A heel sinks and pushes a crescent of clay up behind it; as the foot rolls
 * forward the ball and toes press in and the toes pull short ridges of clay forward out of the print. Crumbs of clay
 * fly off the heel and the toes, and a little dust lifts. The print holds a moment, the crescent slumps, then the
 * whole mark thins away.
 */
export default defineEffect({
  id: 'ambient.terrain',
  title: 'Footprint in soft clay',
  category: 'ambient',
  kind: 'deform',
  objects: [],
  use: 'A foot presses into soft ground: a footstep in mud or clay, or a creature that leaves tracks. Play it where the heel lands, the toes pointing along +x.',
  find: {
    en: ['footprint', 'footstep', 'foot print', 'clay', 'mud', 'track', 'heel print', 'soft ground', 'terrain', 'muddy step', 'print in the dirt'],
    zh: ['脚印', '泥地脚印', '黏土', '足迹', '踩泥', '泥土'],
  },
  events: ['footstep', 'land'],
  source: 'terrain/heel-in-soft-clay',
  timing: 'once',
  duration: D,
  extent: 1.9,
  // Length 2 with the longest ridges and the tallest crescent on the biggest canvas: the ground shapes reach 3.3
  // units, and the crumbs thrown by a print that size stay well inside 4.2.
  extentMax: 4.2,
  elemental: true,
  params: {
    length: { default: 1, min: 0.6, max: 2, about: 'Length of the print: 1 is a foot about 1.6 units long.' },
    heelDepth: { default: 1, min: 0.2, max: 1.6, about: 'How deep the heel sinks: a wider pit with a darker bottom.' },
    rimHeight: { default: 1, min: 0.3, max: 2, about: 'How high the crescent of clay stands behind the heel.' },
    toeDrag: { default: 1, min: 0.25, max: 1.6, about: 'How far the toes drag clay forward: the length of the ridges.' },
    toes: { default: 5, min: 3, max: 5, about: 'How many toes press in and pull a ridge. Rounded to a whole number.' },
    splay: { default: 0.6, min: 0, max: 1.5, about: 'How far the toe ridges fan out; 0 for ridges that run parallel.' },
    ridgeWidth: { default: 1, min: 0.6, max: 2, about: 'Thickness of the toe ridges, as a share of the usual width.' },
    crumbs: { default: 14, min: 0, max: 40, about: 'How many crumbs of clay fly off the heel and the toes; 0 for none.' },
    dust: { default: 6, min: 0, max: 16, about: 'How many puffs of dust lift from the heel; 0 for none.' },
    hold: { default: 0.8, min: 0.3, max: 1.3, about: 'Seconds the finished print stays before it thins away.' },
  },
  variants: {
    wet: {
      about: 'A print in wet mud: dark brown, a deep pit with a high wall behind it, few crumbs and no dust.',
      colors: { primary: '#7a5232', secondary: '#4a2f18', accent: '#a67c4e', core: '#c9a678' },
      params: { heelDepth: 1.5, rimHeight: 1.6, crumbs: 6, hold: 1.2 }, parts: { dust: { off: true } },
    },
    snow: {
      about: 'A boot in fresh snow: pale blue and white, a shallow pit and a low wall, with powder thrown up.',
      colors: { primary: '#e6f2ff', secondary: '#9cc2e8', accent: '#ffffff', core: '#ffffff' },
      params: { heelDepth: 0.6, rimHeight: 0.5, toeDrag: 0.5, crumbs: 26, dust: 14, hold: 1 },
    },
    dry: {
      about: 'A step in dry sand: golden and shallow, with a low rim, short toe ridges and a cloud of dust.',
      colors: { primary: '#e0b46a', secondary: '#b98544', accent: '#f2d79a', core: '#fff0c8' },
      params: { heelDepth: 0.4, rimHeight: 0.4, toeDrag: 0.4, splay: 1, crumbs: 32, dust: 16, hold: 0.45 },
    },
    stomp: {
      about: 'A heavy stomp: a long, deep print with a tall crescent, long ridges, a shower of clay and a shake.',
      params: { length: 1.6, heelDepth: 1.6, rimHeight: 2, toeDrag: 1.4, crumbs: 36, dust: 14 }, shake: 1.6,
    },
    mini: {
      about: 'A small quick print for a light creature: a tiny, fast, shallow mark with a few crumbs.',
      scale: 0.7, speed: 1.5, glow: 1.8, params: { heelDepth: 0.8, rimHeight: 0.8, crumbs: 10, dust: 6, splay: 1.2 },
    },
    sparklingPowder: {
      about: 'A footprint in white powder: a chalk-white imprint with a billowing powder puff and bright sparkling grains.',
      colors: { primary: '#eceff4', secondary: '#7b8594', accent: '#f5e6b3', core: '#ffffff' },
      glow: 1.6, density: 1.3,
      params: { heelDepth: 0.65, rimHeight: 0.65, toeDrag: 0.55, splay: 0.95, crumbs: 40, dust: 16, hold: 1.1 },
      parts: {
        crumbs: { brightness: 1.7, size: 0.95, speed: 0.78, colors: { primary: '#ffffff', secondary: '#b8d4f0', accent: '#ffea94', core: '#ffffff' } },
        dust: { size: 1.3, speed: 0.85, colors: { primary: '#ffffff', secondary: '#c8d0dc', accent: '#f4f6fa', core: '#ffffff' } },
      },
    },
    glowingWetSand: {
      about: 'A glowing footprint in wet sand: a luminous cyan-aqua imprint rimmed by damp golden-brown sand and glowing spray.',
      colors: { primary: '#9c723e', secondary: '#00c4ff', accent: '#48f4ff', core: '#9efcff' },
      glow: 2.8,
      params: { heelDepth: 0.95, rimHeight: 1.25, toeDrag: 0.95, splay: 0.7, ridgeWidth: 1.15, crumbs: 20, hold: 1.2 },
      parts: {
        print: { brightness: 1.2, saturation: 1.35, colors: { secondary: '#00c4ff', accent: '#56f8ff' } },
        rim: { brightness: 1.1, colors: { primary: '#9a703c', core: '#40f0ff' } },
        toeRidges: { brightness: 1.15, colors: { accent: '#a87e46', core: '#44f2ff' } },
        crumbs: { brightness: 1.3, saturation: 1.25, size: 0.88, speed: 0.85, colors: { primary: '#00dcff', secondary: '#a27842', accent: '#6cf8ff' } },
        dust: { off: true },
      },
    },
  },
  build(fx) {
    const R = fx.p.length;
    const n = fx.intensity;
    const toes = Math.round(fx.p.toes);
    const rimH = fx.p.rimHeight;
    const drag = fx.p.toeDrag;
    const hold = fx.p.hold;
    // Half-size of the quad every ground shape draws in. The shapes are laid out for a foot about two units long;
    // `zoom` widens the canvas, not the foot, so the longest ridges and the tallest crescent are never cut off.
    const reach = Math.max(1, (0.75 + 0.28 * drag * 1.3) / 0.98, (0.83 + 0.1 * rimH) / 0.98);
    const Q = 1.0 * R * reach;
    // Brief shared by the three shapes: seconds into the play -> a curve over a layer that starts at `at`.
    const over = (at: number, f: (t: number) => number) => (u: number): number => f(at + u * (D - at));
    // The mark is whole until its hold is over, then thins away.
    const leave = (t: number): number => 1 - ease.smooth(clamp01((t - hold) / LEAVE));
    const press = (t: number): number => (0.75 + 0.25 * fx.p.heelDepth) * ease.outCubic(clamp01(t / SINK));
    const roll = (t: number): number => ease.outCubic(clamp01((t - ROLL) / 0.3));
    // The pit shades darker the deeper the heel went, the rim slumps a little once the foot lifts.
    const depth = fx.p.heelDepth;
    const slump = (t: number): number => 1 - 0.22 * ease.smooth(clamp01((t - 0.45) / 0.5));
    const flat = fx.look.solid > 0;

    // The pit the foot leaves: the heel first, then the ball and the toe dimples as the foot rolls forward.
    fx.shape(clayPit, {
      name: 'print', space: 'ground', dur: D, size: Q, color: 'secondary', color2: 'accent', glow: 0.3, alpha: over(0, leave),
      p: { press: over(0, press), roll: over(0, roll), depth: flat ? Math.min(depth, 1.2) : depth, toes, zoom: reach },
    });

    // The crescent of clay pushed up behind the heel; it rises with the sink and slumps as the print settles.
    fx.shape(clayRim, {
      name: 'rim', space: 'ground', dur: D, size: Q, color: 'primary', color2: 'core', glow: 0.5, alpha: over(0, leave),
      p: { rise: over(0, (t) => ease.outCubic(clamp01(t / (SINK * 1.4)))), height: over(0, (t) => rimH * slump(t)), press: over(0, press), zoom: reach },
    });

    // The toe ridges, pulled forward out of the print once the foot has rolled on to its toes.
    fx.shape(clayRidges, {
      name: 'toeRidges', space: 'ground', at: DRAG, dur: D - DRAG, size: Q, color: 'accent', color2: 'core', glow: 0.5, alpha: over(DRAG, leave),
      p: {
        drag: over(DRAG, (t) => ease.outCubic(clamp01((t - DRAG) / 0.4))), length: 0.26 * drag, splay: fx.p.splay, toes,
        thickness: 0.05 * fx.p.ridgeWidth * (flat ? 1.25 : 1 + 0.7 * fx.look.edge), zoom: reach,
      },
    });

    // Dust lifting off the heel as it lands.
    if (fx.p.dust >= 1) {
      fx.sprites({
        name: 'dust', sprite: 'puff', count: fx.p.dust * n, emit: 0.12, life: [0.45, 0.8],
        from: { shape: 'box', w: 0.6 * Q, h: 0.3 * Q, at: [-0.45 * Q, 0] }, dir: Math.PI / 2, spread: 1.6, speed: [0.5, 1.3], drag: 1.4, gravity: -0.4,
        size: [0.16 * R, 0.26 * R], sizeOver: keys([0, 0.5], [0.4, 1], [1, 1.35]), rot: [0, 6.28], spin: [-0.8, 0.8],
        color: ['core', 'primary', 'accent'], alpha: 0.55, alphaOver: keys([0, 0], [0.15, 1], [1, 0]), glow: 0.2,
      });
    }

    // Crumbs of clay thrown back off the heel, then a few off the toes as they push away, and a last handful that
    // slides down the crescent as it slumps.
    if (fx.p.crumbs >= 1) {
      const c = fx.p.crumbs * n;
      const sp = Math.sqrt(R);
      fx.sprites({
        name: 'crumbs', sprite: 'shard', count: c * 0.55, emit: 0.07, life: [0.4, 0.7],
        from: { shape: 'box', w: 0.5 * Q, h: 0.3 * Q, at: [-0.62 * Q, 0] }, dir: Math.PI * 0.62, spread: 1, speed: [2.2 * sp, 4.4 * sp], drag: 0.6, gravity: 9 * sp,
        size: [0.05, 0.1], sizeOver: fall(0.4), rot: [0, 6.28], spin: [-6, 6],
        color: ['primary', 'secondary', 'accent', 'primary'], glow: 0.3,
      });
      fx.sprites({
        name: 'crumbs', sprite: 'shard', at: DRAG, count: c * 0.3, emit: 0.1, life: [0.35, 0.6],
        from: { shape: 'box', w: 0.2 * Q, h: 0.6 * Q, at: [0.55 * Q, 0] }, dir: Math.PI * 0.3, spread: 0.9, speed: [1.8 * sp, 3.6 * sp], drag: 0.6, gravity: 9 * sp,
        size: [0.06, 0.11], sizeOver: fall(0.4), rot: [0, 6.28], spin: [-6, 6],
        color: ['accent', 'primary', 'secondary'], glow: 0.3,
      });
      fx.sprites({
        name: 'crumbs', sprite: 'mote', at: 0.5, count: c * 0.15, emit: 0.35, life: [0.25, 0.4],
        from: { shape: 'box', w: 0.4 * Q, h: 0.5 * Q, at: [-0.9 * Q, 0] }, dir: Math.PI, spread: 1.4, speed: [0.4, 1], drag: 1, gravity: 6 * sp,
        size: [0.06, 0.1], sizeOver: fall(0.5), color: ['primary', 'secondary'], glow: 0.2,
      });
    }

    fx.feel({ shake: 0.05 });
    fx.sound('hit', { volume: 0.35 });
  },
});
