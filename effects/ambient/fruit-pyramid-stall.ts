import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { boardThudRing, pomeloPyramid, stallWoodBoard } from '../../shapes/ambient-fruit-pyramid-stall.ts';

type Params =
  | 'tierCount'
  | 'settleThud'
  | 'dustPuff'
  | 'stallScale'
  | 'fruitSize'
  | 'thudWidth'
  | 'glintCount';

const DURATION = 1.35;
const UP = Math.PI / 2;

/** Both normal and reduced-motion versions share one builder; `calm` softens board thud bounce and omits camera shake. */
function make(fx: Fx<Params>, calm: boolean): void {
  const tiers = Math.round(fx.p.tierCount);
  const thud = fx.p.settleThud * (calm ? 0.45 : 1);
  const S = fx.p.stallScale;
  const fSize = fx.p.fruitSize;
  const tW = fx.p.thudWidth;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Solid open-hold-close envelope finishing cleanly by 1.22 s (spotless empty before 1.35 s).
  const bodyDur = 1.24;
  const openEnv = keys([0, 0.36], [0.08, 1], [0.78, 1], [0.94, 0], [1, 0]);
  const boardDip = (u: number): number => {
    // Soft double thump as base ring lands (~0.20) and upper tier lands (~0.42).
    const da = (u - 0.22) * 14;
    const db = (u - 0.44) * 14;
    const hitA = Math.exp(-(da * da));
    const hitB = tiers > 1 ? Math.exp(-(db * db)) * 0.75 : 0;
    return (hitA + hitB) * thud * 0.85;
  };

  // ---- Flat wooden market stall board underneath the pomelo base ring.
  fx.shape(stallWoodBoard, {
    name: 'board',
    dur: bodyDur,
    pos: [0, -0.66 * S],
    size: [1.50 * S, 0.46 * S],
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    glow: soft ? 0.25 : 0.06,
    p: {
      dip: boardDip,
      settled: keys([0, 0], [0.16, 0.3], [0.35, 1], [0.85, 1], [1, 0]),
      open: openEnv,
      solid: flat ? 1 : 0,
    },
  });

  // ---- Soft-theme warm sunlight pool behind the fruit stack.
  if (soft) {
    fx.shape(glow, {
      name: 'fruit',
      at: 0.12,
      dur: 0.98,
      pos: [0, -0.05 * S],
      size: [1.35 * S, 1.15 * S],
      color: 'primary',
      color2: 'core',
      glow: 0.75,
      alpha: keys([0, 0], [0.22, 0.30], [0.72, 0.26], [1, 0]),
      p: { power: 1.8 },
    });
  }

  // ---- Elliptical settling thud ring rippling across the wooden board when the base ring lands.
  const ringW = Math.min(0.28, 0.11 * tW * (0.72 + 0.28 * thud) * (flat ? Math.max(1.15, chunk * 0.85) : 1));
  fx.shape(boardThudRing, {
    name: 'thudRing',
    at: 0.18,
    dur: 0.52,
    pos: [0, -0.60 * S],
    size: [1.58 * S * (0.85 + 0.12 * thud), 0.48 * S * (0.85 + 0.12 * thud)],
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: soft ? 0.85 : 0.12,
    alpha: flat ? 1 : keys([0, 0.3], [0.18, 0.95], [0.70, 0.8], [1, 0]),
    p: {
      radius: ramp(0.32, 0.85, ease.outCubic),
      width: keys([0, ringW], [0.25, ringW * 0.9], [0.82, 0], [1, 0]),
      solid: flat ? 1 : 0,
    },
  });

  // ---- Touching base ring & stacked tiers of heavy pomelos settling with tactile squash-and-rebound thuds.
  fx.shape(pomeloPyramid, {
    name: 'fruit',
    dur: bodyDur,
    pos: [0, 0.12 * S],
    size: [1.68 * S, 1.48 * S],
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: soft ? 0.35 : 0.06,
    p: {
      tiers,
      fruitSize: fSize,
      thud,
      progress: ramp(0, 1, ease.linear),
      open: keys([0, 0.65], [0.06, 1], [0.78, 1], [0.94, 0], [1, 0]),
      solid: flat ? 1 : 0,
    },
  });

  // ---- Small puffs of pale market dust kicking outward along the wooden board as each fruit settles.
  // Real downward gravity on crumbs & buoyant lift on fine dust motes so `gravity: 0` visibly changes both.
  if (fx.p.dustPuff > 0) {
    const puffScale = flat && !pix ? 0.72 : 1;
    fx.sprites({
      name: 'dust',
      at: 0.14,
      sprite: 'puff',
      count: fx.p.dustPuff * 0.65 * k,
      emit: 0.32,
      life: [0.34, 0.56],
      from: { shape: 'box', w: 1.55 * S, h: 0.18 * S, at: [0, -0.58 * S] },
      dir: UP,
      spread: 2.2,
      speed: [0.65 * S, 1.55 * S],
      gravity: 1.8,
      drag: 3.4,
      size: pix ? [0.07, 0.11] : [0.08 * puffScale, 0.14 * puffScale],
      sizeOver: pix ? keys([0, 0.5], [0.2, 1], [0.8, 0.75], [1, 0]) : keys([0, 0.45], [0.22, 1], [0.8, 0.85], [1, 0.2]),
      alphaOver: pix ? undefined : fade(0.08, 0.45),
      color: ['core', 'accent', 'secondary'],
      glow: soft ? 0.45 : 0.08,
    });
    fx.sprites({
      name: 'dust',
      at: 0.22,
      sprite: 'mote',
      count: Math.max(3, fx.p.dustPuff * 0.4) * k,
      emit: 0.30,
      life: [0.36, 0.58],
      from: { shape: 'box', w: 1.45 * S, h: 0.24 * S, at: [0, -0.45 * S] },
      dir: UP,
      spread: 1.2,
      speed: [0.35 * S, 0.85 * S],
      gravity: -1.1,
      drag: 2.4,
      size: [0.05, 0.085],
      sizeOver: pix ? keys([0, 0.4], [0.2, 1], [0.8, 0.7], [1, 0]) : fall(0.35),
      alphaOver: pix ? undefined : fade(0.1, 0.4),
      color: ['core', 'accent'],
      glow: soft ? 0.75 : 0.12,
    });
  }

  // ---- Crisp sunlit glints popping off the stacked pomelo crowns once the pyramid holds its shape.
  if (fx.p.glintCount > 0) {
    fx.sprites({
      name: 'glints',
      at: 0.46,
      sprite: 'flare',
      count: fx.p.glintCount * k,
      emit: 0.24,
      life: [0.26, 0.42],
      from: { shape: 'box', w: 1.15 * S, h: (0.4 + 0.35 * tiers) * S, at: [0, (-0.1 + 0.16 * tiers) * S] },
      dir: UP,
      spread: 1.0,
      speed: [0.15, 0.45],
      gravity: -0.9,
      drag: 2.2,
      size: pix ? [0.065, 0.10] : [0.08, 0.13],
      sizeOver: pix ? keys([0, 0.4], [0.25, 1], [0.8, 0.65], [1, 0]) : keys([0, 0.2], [0.3, 1], [1, 0]),
      alphaOver: pix ? undefined : fade(0.12, 0.4),
      color: ['core', 'primary', 'accent'],
      glow: soft ? 0.92 : 0.18,
    });
  }

  // ---- Warm stall light blooming gently as the stack lands.
  fx.light({
    name: 'light',
    at: 0.12,
    dur: 0.95,
    color: 'primary',
    intensity: (u) => 0.85 * keys([0, 0], [0.22, 1], [0.75, 0.7], [1, 0])(u),
    radius: 2.5 * S,
  });

  // ---- Soft wooden thud & settling sparkle audio.
  fx.sound('heavy', { at: 0.16, pitch: 0.78, volume: 0.42 });
  fx.sound('pop', { at: 0.36, pitch: 0.95, volume: 0.38 });
  fx.sound('sparkle', { at: 0.56, pitch: 1.2, volume: 0.32 });
  if (!calm) {
    fx.feel({ at: 0.18, shake: 0.03 * Math.min(1.5, thud), zoom: 0.01 });
  }
}

export default defineEffect({
  id: 'ambient.fruit-pyramid-stall',
  title: 'Fruit pyramid stall',
  category: 'ambient',
  kind: 'debris',
  objects: ['board', 'fruit'],
  source: 'fruit-pyramid-stall/pomelo-base-ring',
  use: 'Heavy pomelos settle one by one into a touching base ring and stacked tiers on a flat wooden stall board with soft thuds and pale puffs of market dust; place on a market table, vendor prop or cozy item drop.',
  find: {
    en: [
      'fruit pyramid',
      'market stall',
      'pomelo ring',
      'fruit stack',
      'wooden board',
      'dust puff',
      'settle thud',
      'citrus pile',
      'vendor table',
    ],
    zh: ['水果金字塔', '市场摊位', '柚子底座环', '水果堆叠', '木板台', '尘雾轻扬', '稳重落座'],
  },
  events: ['land', 'spawn', 'item.drop'],
  timing: 'once',
  duration: DURATION,
  extent: 1.78,
  center: [0, -0.06],
  extentMax: 2.95,
  elemental: true,
  params: {
    tierCount: {
      default: 3,
      min: 1,
      max: 3,
      about: 'Number of stacked fruit tiers on the wooden board (1 base ring, 2 mid tier, 3 full pyramid); rounded to a whole number.',
    },
    settleThud: {
      default: 1.0,
      min: 0.3,
      max: 1.8,
      about: 'Weight of each fruit settling onto the board, scaling squash rebound, board dip and thud ripple reach.',
    },
    dustPuff: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Puffs of pale market dust kicking outward along the board as the fruit settle; 0 for none.',
    },
    stallScale: {
      default: 1.0,
      min: 0.65,
      max: 1.4,
      about: 'Overall width and scale of the wooden stall board and pomelo stack, in units.',
    },
    fruitSize: {
      default: 1.0,
      min: 0.72,
      max: 1.32,
      about: 'Plumpness of the individual pomelos stacked on the board.',
    },
    thudWidth: {
      default: 1.0,
      min: 0.5,
      max: 1.8,
      about: 'Thickness of the elliptical settling thud ring spreading across the board.',
    },
    glintCount: {
      default: 6,
      min: 0,
      max: 16,
      about: 'Warm sunlit glints flashing off the stacked fruit crowns once the pyramid settles; 0 for none.',
    },
  },
  variants: {
    goldenPomelo: {
      about: 'Sun-ripened golden pomelos stacked two tiers high on a warm cedar board with bright leafy stems and pale dust.',
      colors: ['#ffd23f', '#8c5533', '#7bd943'],
      params: { tierCount: 2, settleThud: 1.0, dustPuff: 16 },
    },
    rubyTower: {
      about: 'Tall three-tier crimson fruit pyramid landing with heavy thuds, a bold ripple ring and brisk puffs of dust.',
      colors: ['#ff4769', '#5c2c3e', '#ffcf56'],
      params: { tierCount: 3, settleThud: 1.65, fruitSize: 1.12, dustPuff: 26, thudWidth: 1.5 },
    },
    jadeMelon: {
      about: 'Single neat ring of plump dawn-jade melons settling softly on a dark board with crisp crown glints.',
      colors: ['#54e8a6', '#2b4f54', '#d8ff6e'],
      params: { tierCount: 1, settleThud: 0.8, fruitSize: 1.22, glintCount: 12 },
    },
    miniCrate: {
      about: 'Compact single-tier sample tray with a quiet soft landing and no dust puffs or glints.',
      params: { stallScale: 0.72, tierCount: 1, settleThud: 0.5, dustPuff: 0, glintCount: 0 },
      volume: 0.6,
    },
    harvestStack: {
      about: 'Abundant three-tier festival pyramid on an oversized wooden board with plump fruit, bold thuds and lively dust.',
      params: { stallScale: 1.32, tierCount: 3, fruitSize: 1.18, settleThud: 1.4, dustPuff: 28, glintCount: 14 },
      pitch: 0.85,
    },
    woodenBeads: {
      about: 'Small honey-brown wooden beads landing with light clacks and soft dust into a tidy mounded pile on a plain board.',
      colors: ['#c98f52', '#6b4a2d', '#f0c98a'],
      params: { tierCount: 3, stallScale: 0.85, fruitSize: 0.74, settleThud: 0.7, dustPuff: 10, thudWidth: 0.7, glintCount: 3 },
      pitch: 1.2,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
