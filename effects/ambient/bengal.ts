import { defineEffect, ease, bump, fall, keys } from '../../core/index.ts';
import { creekMud, creekReflections, creekRoots, creekWater } from '../../shapes/ambient-creek.ts';

type Params = 'drain' | 'roots' | 'rootHeight' | 'lean' | 'sheen' | 'width' | 'reflect' | 'drips' | 'glints' | 'span';

/** The water's height when the tide is in, and how far (in the quad's half-size) a full drain takes it. */
const HIGH = -0.05;
const FALL = 0.38;
/** Seconds the creek takes to drain and fill once. */
const PERIOD = 6;

export default defineEffect({
  id: 'ambient.bengal',
  title: 'Mangrove creek at low tide',
  category: 'ambient',
  kind: 'reflect',
  objects: ['mud', 'roots'],
  use: 'A mangrove creek where the tide runs out: the water drains down its muddy bed, pale roots rise from it one after another and their reflections thin to silver lines. Place it at the middle of the creek bank.',
  find: {
    en: ['mangrove', 'tidal creek', 'low tide', 'tide going out', 'muddy creek', 'swamp roots', 'estuary', 'delta', 'ebb tide'],
    zh: ['红树林', '退潮', '潮汐', '河口', '泥滩', '三角洲'],
  },
  events: ['ambient.dust', 'weather.fog'],
  timing: 'loop',
  duration: PERIOD,
  release: 0.8,
  attack: 0.4,
  extent: 2.6,
  extentMax: 4,
  params: {
    drain: { default: 0.75, min: 0.3, max: 1, about: 'How far the water falls down the bed each tide: 0.3 only wets the roots, 1 leaves the channel nearly dry.' },
    roots: { default: 6, min: 2, max: 8, about: 'Roots standing in the creek. Rounded to a whole number.' },
    rootHeight: { default: 1, min: 0.6, max: 1.5, about: 'How tall the roots grow: 0.6 low stumps, 1.5 tall stilts.' },
    lean: { default: 0.8, min: 0.2, max: 1.6, about: 'How far the roots arch outward as they rise: 0.2 nearly straight, 1.6 a wide flare.' },
    sheen: { default: 1, min: 0.2, max: 2, about: 'How glossy the bare mud is once the water has left it.' },
    width: { default: 0.55, min: 0.35, max: 0.8, about: 'Half the width of the channel floor, as a share of the scene: narrow gullies to a broad creek.' },
    reflect: { default: 1, min: 0.5, max: 1.8, about: 'How far down the silver reflections reach into the water, as a multiple of their usual length.' },
    drips: { default: 8, min: 0, max: 20, about: 'Drops falling from the roots each tide; 0 for none.' },
    glints: { default: 10, min: 0, max: 24, about: 'Glints of light on the wet mud and the water each tide; 0 for none.' },
    span: { default: 2.6, min: 1.6, max: 4, about: 'Half the width of the whole scene in units.' },
  },
  variants: {
    monsoon: {
      about: 'A brown, heavy creek after the rains: the water barely falls and the roots stay half drowned.',
      colors: ['#b58a52', '#5a3b22', '#e8d3a8', '#ffeccd'], params: { drain: 0.4, roots: 5, drips: 14, reflect: 0.7 },
    },
    dryDelta: {
      about: 'A creek run nearly dry: a wide, glossy mud flat and tall roots standing clear of the water.',
      params: { drain: 1, rootHeight: 1.4, sheen: 1.8, width: 0.8, roots: 7, glints: 18 },
    },
    thicket: {
      about: 'A dense thicket of low, tightly arched roots in a narrow gully.',
      params: { roots: 8, rootHeight: 0.7, lean: 1.4, width: 0.36, drips: 12 },
    },
    moonlit: {
      about: 'A cold blue creek under the moon, with long silver reflections and sparkling glints.',
      colors: ['#4f8cff', '#14284f', '#bfe0ff', '#ffffff'], params: { reflect: 1.7, glints: 22, sheen: 1.6 }, brightness: 0.9,
    },
    still: {
      about: 'Just the creek and its roots: no drips and no glints.',
      parts: { drips: { off: true }, glints: { off: true } },
    },
    greenBank: {
      about: 'Bright drops fall from mossy green roots over a glistening creek bank.',
      colors: ['#67d6d0', '#69ac40', '#638f38', '#edffdb'],
      params: { roots: 6, rootHeight: 0.65, lean: 1.35, drain: 0.84, sheen: 1.65, drips: 20, glints: 3, reflect: 0.55 },
      parts: { drips: { size: 2.6, stretch: [0.8, 1.5] }, roots: { brightness: 0.65 }, mud: { brightness: 1.15 } },
    },
    wetSandbar: {
      about: 'Turquoise water recedes to reveal a broad strip of glistening golden sand.',
      colors: ['#24bac5', '#fac170', '#ffe4a6', '#fff6d9'],
      params: { drain: 0.85, width: 0.8, sheen: 1.8, drips: 0, glints: 14 },
      parts: { roots: { off: true }, reflections: { off: true }, glints: { size: 1.6 } },
    },
    wetRockSheen: {
      about: 'Cool sea water recedes from dark coastal slate, leaving a bright glistening wet rock sheen behind.',
      colors: ['#4a90ab', '#7a8e9c', '#cde4f2', '#f5fbff'],
      stretch: [1.15, 0.72],
      glow: 1.2,
      params: { drain: 0.95, width: 0.8, sheen: 2, drips: 0, glints: 24 },
      parts: {
        roots: { off: true },
        reflections: { off: true },
        drips: { off: true },
        mud: { brightness: 1.3 },
        glints: { size: 1.7, brightness: 1.35, offset: [0, -0.32] },
      },
    },
    darkSandTide: {
      about: 'Cool sea water recedes slowly across wet dark sand, leaving a glossy charcoal sheen and faint glints.',
      colors: ['#4da6bd', '#635347', '#c2d8e3', '#f2fbff'],
      stretch: [1.18, 0.78],
      params: { drain: 0.92, width: 0.8, sheen: 1.9, drips: 0, glints: 16 },
      parts: {
        roots: { off: true },
        reflections: { off: true },
        drips: { off: true },
        mud: { brightness: 1.15 },
        glints: { size: 1.5 },
      },
    },
    ebbShallows: {
      about: 'A dark blue-green band spreads across the shallows as the tide draws back.',
      colors: ['#55d8ce', '#146079', '#2c909e', '#bef7ee'],
      stretch: [1.08, 1.25],
      params: { drain: 0.58, width: 0.8, sheen: 0.85, drips: 0, glints: 9 },
      parts: { roots: { off: true }, reflections: { off: true }, glints: { size: 1.35 } },
    },
  },
  source: 'bengal/tidal-creek-drain',
  build(fx) {
    const P = fx.p;
    const Q = P.span;
    const roots = Math.max(1, Math.round(P.roots));
    const flat = fx.look.solid > 0;
    // The tide: out slowly over most of the period, held low a moment, then back in. A function of u alone, so the
    // loop closes.
    const tide = (u: number): number => (u < 0.7 ? ease.smooth(u / 0.7) : u < 0.82 ? 1 : 1 - ease.outCubic((u - 0.82) / 0.18));
    const level = (u: number): number => HIGH - P.drain * FALL * tide(u);
    const base = { width: P.width, roots, rootHeight: P.rootHeight, lean: P.lean, sheen: P.sheen, reflect: P.reflect, play: fx.rand.next() };
    const common = { size: Q, p: { ...base, level } };
    // Closing: the scene shrinks away over the release. Soft themes fade it too.
    const close = { size: keys([0, 1], [0.6, 1], [0.95, 0]) };

    fx.shape(creekMud, { ...common, name: 'mud', color: 'secondary', color2: 'core', color3: 'accent', close });
    fx.shape(creekWater, { ...common, name: 'water', color: 'primary', color2: 'core', color3: 'secondary', close });
    fx.shape(creekReflections, { ...common, name: 'reflections', color: 'core', close });
    fx.shape(creekRoots, { ...common, name: 'roots', color: 'accent', color2: 'core', color3: 'primary', close });

    // Drops fall from the roots while the water is low.
    fx.sprites({
      name: 'drips', at: PERIOD * 0.4, count: P.drips * fx.intensity, emit: PERIOD * 0.45, sprite: 'mote', life: [0.35, 0.5],
      from: { shape: 'box', w: Q * P.width * 1.8, h: Q * 0.12, at: [0, Q * 0.05] }, speed: [0, 0.2], gravity: 5 * Q / 2.6,
      size: [0.05, 0.08], sizeOver: fall(0.5), color: ['primary', 'core'], glow: 0.6,
    });
    // Glints twinkle over the wet mud and the water.
    fx.sprites({
      name: 'glints', count: P.glints * fx.intensity, emit: PERIOD * 0.9, sprite: 'flare', life: [0.3, 0.6],
      from: { shape: 'box', w: Q * 1.7, h: Q * 0.45, at: [0, -Q * 0.38] }, speed: 0, size: [0.08, 0.15], sizeOver: bump(0.4),
      alphaOver: flat ? 1 : bump(0.4), color: ['core', 'accent'], glow: 1,
    });
    fx.sound('rain', { loop: true, volume: 0.25 });
  },
});
