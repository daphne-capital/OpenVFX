import { bump, defineEffect, ease, fade, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Paint } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { swirlHalo, tidewheelCharm, tilePad } from '../../shapes/pickup-power-up-pickup-swirl.ts';

type Params = 'charmSize' | 'spinRate' | 'bobHeight' | 'facetCount' | 'swirlWidth' | 'glints' | 'droplets' | 'motes';

const UP = Math.PI / 2;
/** Two seconds: a whole number of drawings in both stepped themes (30 at 15 fps, 24 at 12 fps). */
const PERIOD = 2;
/** Seconds the charm takes to unfurl into its hovering loop. */
const OPEN = 0.3;
/** Seconds the collection swirl and vanish take after stop(). */
const RELEASE = 0.52;
/** Share of the release at which standing shapes finish closing cleanly to zero. */
const GONE = 0.74;

/** Closing size curve over the release: lifts and swells on pickup, then snaps shut cleanly to zero. */
function closePop(e: number): number {
  if (e < 0.2) return 1 + 0.18 * ease.out(e / 0.2);
  const x = Math.min(1, (e - 0.2) / (GONE - 0.2));
  return 1.18 * (1 - ease.inCubic(x));
}

/** Shared builder for full motion and reduced motion (`calm`). */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.charmSize;
  const spin = calm ? 0 : Math.round(fx.p.spinRate);
  const spinMag = Math.abs(spin);
  const bob = fx.p.bobHeight;
  const facets = Math.round(fx.p.facetCount);
  const swirlW = fx.p.swirlWidth;
  const n = fx.intensity;
  const k = Math.sqrt(n);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const lightBg = fx.look.backdrop === 'light';
  const chunk = fx.look.chunk;

  const breathe = pulse(1);
  // Resting hover altitude above the floor tile at [0, 0] with clean clearance above the pad.
  const hoverY = 0.86 + 1.1 * bob;
  const bobAmp = calm ? 0.03 * bob : bob;
  const bobPos = (u: number): [number, number] => [0, hoverY + bobAmp * Math.sin(u * TAU)];
  const charmQuad = S * 1.15;
  const haloQuad = S * (1.28 + 0.3 * swirlW);
  const padQuad = S * 1.35;

  const padPool = flat ? 0 : 0.24;
  const padW = Math.max(0.095 * chunk, pix ? 0.11 / Math.max(padQuad, 0.5) : 0);
  const arcW = (0.088 + 0.056 * swirlW) * (flat ? Math.min(chunk, 1.45) : 1);

  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };
  const riseSize = pix ? keys([0, 0.35], [0.16, 1], [0.76, 0.85], [1, 0]) : keys([0, 0.25], [0.16, 1], [0.78, 0.86], [1, 0.18]);
  const riseAlpha = pix ? undefined : fade(0.1, 0.3);
  const dropSize = pix ? keys([0, 0.6], [0.15, 1], [0.72, 0.82], [1, 0]) : keys([0, 0.45], [0.15, 1], [0.75, 0.8], [1, 0.15]);
  const dropAlpha = pix ? undefined : fade(0.08, 0.32);

  // Clean role paints over light backgrounds to prevent dark-core-to-role mid-life muddying.
  const motePaint: Paint = lightBg ? 'primary' : ['core', 'primary', 'primary'];
  const glintPaint: Paint = lightBg ? 'accent' : ['core', 'accent'];
  const dropPaint: Paint = 'secondary';

  // Seamless opening turn arriving at 0 with matching velocity so the hand-off at OPEN is invisible.
  const introTurn = (u: number): number => spin * (u - 1) * (OPEN / PERIOD) - (calm ? 0 : 0.25 * (1 - u) ** 2);
  // Spin-up multiplier during release (multiplies turn=1 into a quick pickup whirl).
  const spinUp = (e: number): number => 1 + (spin === 0 ? (calm ? 0 : 0.6) : spin * 1.2) * (e + 1.8 * e * e);

  // ---- 1. Floor tile pedestal & ripple ring (`pad`) at [0, 0]
  const padParams = {
    radius: 0.74,
    width: padW,
    inner: 0.48,
    fill: padPool,
    turn: calm ? 0 : spin < 0 ? -1 : 1,
    bloom: 0.8,
  };
  fx.shape(tilePad, {
    name: 'pad',
    loop: false,
    dur: OPEN,
    space: 'ground',
    size: (u) => padQuad * (0.25 + 0.75 * ease.outBack(u)),
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    glow: 0.78,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { ...padParams, turn: 0 },
  });
  fx.shape(tilePad, {
    name: 'pad',
    at: OPEN,
    space: 'ground',
    size: padQuad,
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    glow: 0.78,
    p: {
      ...padParams,
      inner: (u) => 0.44 + (calm ? 0.02 : 0.08) * (0.5 - 0.5 * Math.sin(u * TAU)),
    },
    close: flat
      ? {
          size: (e) => (closePop(e) < 0.3 ? 0 : closePop(e)),
          p: { width: (e) => 1 / Math.max(closePop(e), 0.3) },
        }
      : { size: closePop, p: { bloom: keys([0, 1], [0.2, 1.35], [GONE, 0]) } },
  });

  // ---- 2. Soft ambient hover glow behind the charm (`swirl`, soft themes only)
  if (soft) {
    fx.shape(glow, {
      name: 'swirl',
      loop: false,
      dur: OPEN,
      pos: [0, hoverY],
      size: (u) => haloQuad * (0.4 + 0.75 * ease.outCubic(u)),
      color: 'secondary',
      color2: 'accent',
      glow: 0.85,
      alpha: (u) => (u < 1 ? 0.3 * ease.out(u) : 0),
      p: { power: 1.75 },
    });
    fx.shape(glow, {
      name: 'swirl',
      at: OPEN,
      pos: bobPos,
      size: haloQuad * 1.15,
      color: 'secondary',
      color2: 'accent',
      glow: 0.85,
      alpha: (u) => 0.26 + 0.12 * breathe(u),
      p: { power: 1.75 },
      close: { size: closePop, alpha: keys([0, 1], [0.2, 1.35], [GONE, 0]) },
    });
  }

  // ---- 3. Swirling orbital current arcs (`swirl`) wrapping around the floating charm
  const haloSpin = calm ? 0 : spin === 0 ? 1 : spin;
  const haloParams = {
    radius: 0.76,
    width: arcW,
    arcs: 2,
    spin: haloSpin,
    turn: 1,
    bloom: 0.88,
  };
  fx.shape(swirlHalo, {
    name: 'swirl',
    loop: false,
    dur: OPEN,
    pos: (u) => [0, hoverY * (0.45 + 0.55 * ease.outCubic(u))],
    size: (u) => haloQuad * (0.35 + 0.65 * ease.outBack(u)),
    color: 'accent',
    color2: 'secondary',
    color3: 'core',
    glow: 0.9,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { ...haloParams, spin: 0, turn: introTurn },
  });
  fx.shape(swirlHalo, {
    name: 'swirl',
    at: OPEN,
    pos: bobPos,
    size: haloQuad,
    color: 'accent',
    color2: 'secondary',
    color3: 'core',
    glow: 0.9,
    p: {
      ...haloParams,
      radius: (u) => 0.74 + (calm ? 0.01 : 0.04) * breathe(u),
    },
    close: flat
      ? {
          size: (e) => (closePop(e) < 0.3 ? 0 : closePop(e)),
          p: { turn: spinUp, width: keys([0, 1], [0.2, 1.35], [0.65, 0.2], [GONE, 0]) },
        }
      : {
          size: closePop,
          p: { turn: spinUp, width: keys([0, 1], [0.2, 1.4], [GONE, 0]) },
        },
  });

  // ---- 4. The turning faceted tidewheel charm (`charm`) hovering and bobbing above the tile
  const charmParams = {
    radius: 0.74,
    facets,
    twist: 0.72 * (spin < 0 ? -1 : 1),
    spin,
    turn: 1,
    glint: calm ? 0 : Math.max(1, spinMag + 1),
    bloom: 0.78,
  };
  fx.shape(tidewheelCharm, {
    name: 'charm',
    loop: false,
    dur: OPEN,
    pos: (u) => [0, hoverY * (0.38 + 0.62 * ease.outBack(u))],
    size: (u) => charmQuad * (0.25 + 0.75 * ease.outBack(u)),
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: 0.72,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { ...charmParams, spin: 0, turn: introTurn },
  });
  fx.shape(tidewheelCharm, {
    name: 'charm',
    at: OPEN,
    pos: bobPos,
    size: charmQuad,
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: 0.72,
    p: charmParams,
    close: flat
      ? {
          size: (e) => (closePop(e) < 0.32 ? 0 : closePop(e)),
          p: { turn: spinUp },
        }
      : {
          size: closePop,
          p: { turn: spinUp },
        },
  });

  // Charm illumination paired with the `charm` part.
  fx.light({
    name: 'charm',
    loop: false,
    dur: OPEN,
    pos: [0, hoverY],
    color: 'primary',
    intensity: ramp(0.2, 1.0, ease.out),
    radius: 2.5 * S + 1.2,
  });
  fx.light({
    name: 'charm',
    at: OPEN,
    pos: [0, hoverY],
    color: 'primary',
    intensity: (u) => 0.8 + 0.25 * breathe(u),
    radius: 2.5 * S + 1.2,
    close: { alpha: keys([0, 1], [0.2, 1.5], [GONE, 0]) },
  });

  // ---- 5. Facet glints (`glints`) catching light off the turning charm and drifting upward
  const swirlBoost = 0.7 + 0.35 * spinMag;
  if (fx.p.glints > 0) {
    fx.sprites({
      name: 'glints',
      loop: false,
      at: 0.04,
      sprite: 'flare',
      count: Math.max(3, fx.p.glints * 0.45 * k),
      emit: 0.14,
      life: [0.45, 0.72],
      from: { shape: 'ring', r: S * 0.88, at: [0, hoverY] },
      dir: UP,
      spread: 1.05,
      speed: [0.75 * S, 1.45 * S],
      gravity: -1.35,
      drag: 0.9,
      size: [0.1, 0.175],
      sizeOver: bump(0.3),
      alphaOver: riseAlpha,
      spin: calm ? 0 : [-3, 3],
      color: glintPaint,
      glow: 1,
    });
    // Sustained twinkling facet glints lifting gracefully above the charm (max life 1 s divides PERIOD = 2 s).
    fx.sprites({
      name: 'glints',
      sprite: 'flare',
      rate: fx.p.glints * n,
      life: [0.55, 1],
      from: { shape: 'ring', r: S * (0.82 + 0.18 * swirlW), at: [0, hoverY + 0.1] },
      dir: UP,
      spread: 0.8,
      speed: [0.65 * S, 1.3 * S],
      gravity: -1.55,
      drag: 0.4,
      orbit: calm ? 0 : [-0.65 * swirlBoost, 0.65 * swirlBoost],
      wobble: calm ? undefined : { amp: 0.14 * S, freq: 1.4 },
      size: [0.105, 0.185],
      sizeOver: pix ? keys([0, 0.4], [0.25, 1], [0.75, 0.85], [1, 0]) : bump(0.38),
      alphaOver: pix ? undefined : bump(0.38),
      spin: calm ? 0 : [-3.2, 3.2],
      color: glintPaint,
      glow: 1,
      close: shrinkOut,
    });
    // Celebratory pickup sparkle burst on stop().
    fx.sprites({
      name: 'glints',
      when: 'stop',
      sprite: 'flare',
      count: Math.max(4, fx.p.glints * 0.75 * k),
      emit: 0.06,
      life: [0.18, 0.3],
      from: { shape: 'ring', r: S * 0.68, at: [0, hoverY + 0.15] },
      speed: [1.5 * S, 2.9 * S],
      gravity: -1.3,
      drag: 2.1,
      size: [0.11, 0.19],
      sizeOver: keys([0, 1], [0.65, 0.9], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.2),
      spin: calm ? 0 : [-5, 5],
      color: glintPaint,
      glow: 1,
    });
  }

  // ---- 6. Flung brine/tide droplets (`droplets`) spun off the charm rim and falling under real gravity
  if (fx.p.droplets > 0) {
    // Opening flung spray.
    fx.sprites({
      name: 'droplets',
      loop: false,
      at: 0.05,
      sprite: 'shard',
      count: Math.max(3, fx.p.droplets * 0.45 * k),
      emit: 0.14,
      life: [0.32, 0.5],
      from: { shape: 'ring', r: S * 0.85, at: [0, hoverY] },
      dir: UP,
      spread: 2.3,
      speed: [0.95 * S * swirlBoost, 1.85 * S * swirlBoost],
      gravity: 5.0,
      drag: 0.42,
      size: [0.068, 0.118],
      aspect: [1, 1.38],
      rot: 'velocity',
      sizeOver: dropSize,
      alphaOver: dropAlpha,
      color: dropPaint,
      glow: 0.78,
    });
    // Sustained droplets shed from the turning rim (max life 0.5 s divides PERIOD = 2 s).
    fx.sprites({
      name: 'droplets',
      sprite: 'shard',
      rate: fx.p.droplets * n,
      life: [0.34, 0.5],
      from: { shape: 'ring', r: S * 0.88, at: [0, hoverY] },
      dir: UP,
      spread: 2.4,
      speed: [0.85 * S * swirlBoost, 1.7 * S * swirlBoost],
      gravity: 4.8,
      drag: 0.36,
      size: [0.068, 0.115],
      aspect: [1, 1.38],
      rot: 'velocity',
      sizeOver: dropSize,
      alphaOver: dropAlpha,
      color: dropPaint,
      glow: 0.78,
      close: shrinkOut,
    });
    // Closing shed of droplets as the charm is collected.
    fx.sprites({
      name: 'droplets',
      when: 'stop',
      sprite: 'shard',
      count: Math.max(3, fx.p.droplets * 0.55 * k),
      emit: 0.06,
      life: [0.18, 0.28],
      from: { shape: 'ring', r: S * 0.78, at: [0, hoverY] },
      dir: UP,
      spread: 2.5,
      speed: [1.15 * S, 2.3 * S],
      gravity: 5.2,
      drag: 0.55,
      size: [0.07, 0.118],
      aspect: [1, 1.35],
      rot: 'velocity',
      sizeOver: keys([0, 1], [0.65, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.2),
      color: dropPaint,
      glow: 0.8,
    });
  }

  // ---- 7. Rising pickup swirl motes (`motes`) lifting from the floor pad up past the charm
  if (fx.p.motes > 0) {
    fx.sprites({
      name: 'motes',
      loop: false,
      at: 0.04,
      sprite: 'mote',
      count: Math.max(3, fx.p.motes * 0.45 * k),
      emit: 0.16,
      life: [0.5, 0.82],
      from: { shape: 'ring', r: S * 1.05, at: [0, 0.12] },
      dir: UP,
      spread: 0.55,
      speed: [0.8, 1.45],
      gravity: -1.6,
      drag: 0.38,
      size: [0.072, 0.125],
      sizeOver: bump(0.25),
      alphaOver: riseAlpha,
      color: motePaint,
      glow: 0.94,
    });
    // Sustained buoyant swirl motes rising from the tile pad past the charm (max life 1 s divides PERIOD = 2 s).
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      rate: fx.p.motes * n,
      life: [0.65, 1],
      from: { shape: 'box', w: S * (1.75 + 0.35 * swirlW), h: 0.4, at: [0, 0.2] },
      dir: UP,
      spread: 0.42,
      speed: [0.8, 1.45],
      gravity: -1.7,
      drag: 0.3,
      orbit: calm ? 0 : [-0.7 * swirlBoost, 0.7 * swirlBoost],
      wobble: calm ? undefined : { amp: 0.15 * S, freq: 1.35 },
      size: [0.072, 0.128],
      sizeOver: riseSize,
      alphaOver: riseAlpha,
      color: motePaint,
      glow: 0.94,
      close: shrinkOut,
    });
    // Closing collection pull-and-pop burst of motes.
    fx.sprites({
      name: 'motes',
      when: 'stop',
      sprite: 'mote',
      count: Math.max(4, fx.p.motes * 0.65 * k),
      emit: 0.06,
      life: [0.18, 0.28],
      from: { shape: 'ring', r: S * 1.15, at: [0, hoverY] },
      speed: 0,
      orbit: calm ? 0 : [1.8, 3.2],
      pull: { to: [0, hoverY + 0.2], over: (u) => u ** 1.3 },
      size: [0.076, 0.13],
      sizeOver: keys([0, 1], [0.68, 0.9], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.2),
      color: motePaint,
      glow: 1,
    });
  }

  // ---- 8. Pickup flash on stop() (soft themes only)
  if (soft) {
    fx.shape(glow, {
      name: 'charm',
      when: 'stop',
      dur: 0.32,
      pos: (u) => [0, hoverY + 0.32 * ease.outCubic(u)],
      size: (u) => charmQuad * (0.9 + 0.75 * ease.outCubic(u)),
      color: 'accent',
      color2: 'core',
      glow: 1,
      alpha: (u) => 0.52 * bump(0.24)(u),
      p: { power: 1.45 },
    });
  }

  // ---- Audio & camera feel
  fx.sound('sparkle', { volume: 0.55 });
  fx.sound('portal', { loop: true, volume: 0.2 });
  fx.sound('coin', { when: 'stop', volume: 0.75 });
  if (!calm) {
    fx.feel({ zoom: 0.01 });
    fx.feel({ when: 'stop', shake: 0.06, zoom: 0.018 });
  }
}

export default defineEffect({
  id: 'pickup.power-up-pickup-swirl',
  title: 'Power-Up Pickup Swirl',
  source: 'power-up-pickup-swirl/tidewheel-charm-hover-turn',
  category: 'pickup',
  use: 'A hovering power-up token waiting to be collected: place on a floor tile while the faceted tidewheel charm turns, bobs and swirls motes until collected on stop.',
  find: {
    en: [
      'power-up pickup swirl',
      'power up',
      'pickup',
      'charm',
      'tidewheel',
      'floating token',
      'collectible',
      'spinning relic',
      'item hover',
      'pickup aura',
    ],
    zh: ['强化拾取', '道具光环', '悬浮道具', '旋转护符', '收集物', '潮轮护符', '增益道具'],
  },
  events: ['objective', 'buff.luck', 'absorb'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.25,
  center: [0, 1.15],
  extentMax: 3.9,
  elemental: true,
  params: {
    charmSize: {
      default: 0.72,
      min: 0.45,
      max: 1.25,
      about: 'Radius of the hovering tidewheel charm and floor tile pad, in units.',
    },
    spinRate: {
      default: 1,
      min: -3,
      max: 3,
      about: 'Whole turns the tidewheel charm and swirl make per 2 s loop; negative turns the other way, 0 holds still. Rounded to a whole number.',
    },
    bobHeight: {
      default: 0.22,
      min: 0.05,
      max: 0.55,
      about: 'Hover lift and up-and-down bob amplitude of the charm above the floor tile, in units.',
    },
    facetCount: {
      default: 6,
      min: 4,
      max: 10,
      about: 'Number of beveled tidewheel facets around the charm; rounded to a whole number.',
    },
    swirlWidth: {
      default: 1,
      min: 0.35,
      max: 1.85,
      about: 'Thickness and reach of the swirling orbital current arcs wrapping the charm.',
    },
    glints: {
      default: 12,
      min: 0,
      max: 28,
      about: 'Facet sparkle glints rising off the turning charm per second; 0 for none.',
    },
    droplets: {
      default: 12,
      min: 0,
      max: 28,
      about: 'Tidewheel droplets flung outward and falling toward the floor tile per second; 0 for none.',
    },
    motes: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Luminous swirl motes rising from the floor pad around the charm per second; 0 for none.',
    },
  },
  variants: {
    goldenRelic: {
      about: 'A radiant golden treasure charm with eight crisp facets, a high buoyant hover and rich glints.',
      colors: ['#ffd24a', '#b86b14', '#fff4a3'],
      params: { facetCount: 8, bobHeight: 0.42, glints: 24, spinRate: 2 },
    },
    abyssTide: {
      about: 'A deep sea-cyan tidewheel spinning in reverse with heavy flung droplets and a wide swirling current.',
      colors: ['#2ee6d6', '#1b4f9c', '#9efcff'],
      params: { spinRate: -2, swirlWidth: 1.65, droplets: 24, facetCount: 5 },
    },
    miniToken: {
      about: 'A compact, quick-spinning pickup token hovering low over its tile with light motes.',
      params: { charmSize: 0.5, bobHeight: 0.1, spinRate: 2, glints: 6, droplets: 6, motes: 8 },
      speed: 1.3,
      volume: 0.7,
    },
    royalPrism: {
      about: 'A large ten-faceted violet-magenta power crystal floating serene and slow with no falling drops.',
      colors: ['#e040fb', '#5e23b8', '#70f8ff'],
      params: { charmSize: 1.05, facetCount: 10, bobHeight: 0.38, droplets: 0, glints: 22 },
      parts: { droplets: { off: true } },
      speed: 0.75,
    },
    overcharge: {
      about: 'A fierce crimson-amber surge pickup spinning rapidly with broad swirling arcs and dense motes.',
      colors: ['#ff4757', '#a81c2e', '#ffd166'],
      params: { spinRate: 3, swirlWidth: 1.75, motes: 28, glints: 22, droplets: 20 },
      shake: 1.6,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
