import { defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { brochureRack } from '../../shapes/ambient-brochure-rack-spin.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param =
  | 'rackHeight'
  | 'spinSpeed'
  | 'tierCount'
  | 'wobbleAmount'
  | 'rackWidth'
  | 'sheenStrength'
  | 'motes'
  | 'slips';

// Two seconds: exact whole number of frames at 15 fps (toon: 30) and 12 fps (pixel: 24), so stepped themes never stutter.
const PERIOD = 2;
const OPEN = 0.24;
const RELEASE = 0.5;
const UP = Math.PI / 2;

/**
 * Carousel spin curve over `u` in 0..1 advancing by `turns` whole revolutions with a charming end-of-turn
 * settle swing and brief rest: starts at 0 and ends cleanly at `turns` (exact periodic join at u = 0 / 1!).
 */
function carouselSpin(u: number, turns: number, wobble: number): number {
  if (u < 0.72) {
    return turns * ease.inOut(u / 0.72);
  }
  const t = (u - 0.72) / 0.28;
  // Tiny damped back-and-forth rattle swing settling to 0 by t = 1 so u = 1 === u = 0 seamlessly.
  const rattle = Math.sin(t * TAU) * Math.sin(t * Math.PI) * (0.045 + 0.14 * wobble);
  return turns + rattle;
}

/** Smooth periodic spindle wobble angle: 0 at both u = 0 and u = 1, peaking with a tiny rattle near u = 0.78. */
function spindleWobble(u: number, wobble: number): number {
  const sway = Math.sin(u * TAU) * wobble * 0.55;
  const rattleEnv = u > 0.65 ? Math.sin(((u - 0.65) / 0.35) * Math.PI) : 0;
  const rattle = Math.sin(u * TAU * 4) * rattleEnv * wobble * 0.85;
  return sway + rattle;
}

/** Smooth close curve over release (0..1): shrinks cleanly to 0 before release ends. */
function closeScale(e: number): number {
  if (e < 0.12) return 1 + 0.04 * ease.out(e / 0.12);
  return 1.04 * (1 - ease.in(Math.min(1, (e - 0.12) / 0.52)));
}

/**
 * Shared builder for normal and reduced-motion plays.
 * In calm (reduced motion), the carousel turns gently without spindle rattle or brisk air streaks,
 * keeping all four tiers of brochures, window-light sheen and sounds intact.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const H = fx.p.rackHeight * k;
  const widthScale = fx.p.rackWidth;
  const quadH = H * 1.15;
  const quadW = H * 0.86 * (0.55 + 0.45 * widthScale);
  const tiers = Math.round(fx.p.tierCount);
  const turns = calm ? 1 : Math.round(fx.p.spinSpeed);
  const wobble = calm ? fx.p.wobbleAmount * 0.2 : fx.p.wobbleAmount;
  const sheen = fx.p.sheenStrength;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const rackParams = {
    tiers,
    width: widthScale,
    sheen,
    bloom: soft ? 1.0 : 0,
  };

  // ---- 1. Opening settle-in copy of the tall wire brochure rack, handing off seamlessly to the loop at OPEN.
  fx.shape(brochureRack, {
    name: 'carouselRack',
    loop: false,
    dur: OPEN,
    size: [quadW, quadH],
    rot: 0,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.42 : 0.05,
    alpha: flat ? 1 : keys([0, 0.55], [0.5, 1], [1, 1]),
    p: {
      ...rackParams,
      spin: 0,
      open: (u) => (flat ? 0.34 + 0.66 * ease.outBack(u) : 0.55 + 0.45 * ease.outCubic(u)),
    },
  });

  // Standing looping carousel rack, spinning by `turns` full revolutions with a gentle end-of-turn rattle.
  fx.shape(brochureRack, {
    name: 'carouselRack',
    at: OPEN,
    size: [quadW, quadH],
    rot: (u) => spindleWobble(u, wobble),
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.45 : 0.05,
    p: {
      ...rackParams,
      spin: (u) => carouselSpin(u, turns, wobble),
      open: 1,
    },
    close: flat
      ? {
        size: (e) => (closeScale(e) < 0.25 ? 0 : closeScale(e)),
        p: { open: (e) => Math.max(0, 1 - ease.in(Math.min(1, e / 0.56))) },
      }
      : {
        size: closeScale,
        alpha: keys([0, 1], [0.64, 0]),
      },
  });

  // ---- 2. Spin sheen arc: curved horizontal window-light sweep gliding across the turning leaflet tiers.
  // Width drops cleanly to 0 at u = 0/1 (during the rattle rest) and on release before alpha drops to 0.
  const ribbonW = (0.11 + 0.06 * sheen) * (flat ? Math.sqrt(chunk) : 1) * k;
  const arcRX = quadW * 0.72 * widthScale;
  const arcYBase = (u: number): number => H * (0.48 - 0.96 * ease.inOut(Math.min(1, u / 0.72)));
  fx.ribbon({
    name: 'spinArc',
    at: OPEN,
    segments: 18,
    path: (s, u): Vec2 => {
      const a = (s - 0.5) * 2.1;
      const x = Math.sin(a) * arcRX;
      const y = arcYBase(u) - Math.cos(a) * H * 0.1;
      return [x, y];
    },
    width: (u) => {
      if (u > 0.74) return 0;
      return ribbonW * Math.sin((u / 0.74) * Math.PI);
    },
    taper: (s) => 0.14 + 0.86 * Math.sin(s * Math.PI),
    color: ['accent', 'core', 'accent'],
    alpha: 1,
    glow: soft ? 0.9 : 0.2,
    close: { size: keys([0, 1], [0.24, 0]), alpha: keys([0, 1], [0.24, 1], [0.27, 0]) },
  });

  // ---- 3. Bearing glint: crisp ring pulsing neatly around the brass pedestal bearing at the base of the rack.
  const basePos: Vec2 = [0, -H * 0.84];
  const baseSize = quadW * 0.68;
  if (flat) {
    fx.shape(solidRing, {
      name: 'bearingGlint',
      at: OPEN,
      space: 'ground',
      pos: basePos,
      size: baseSize,
      color: 'accent',
      color2: 'core',
      glow: 0,
      p: {
        radius: (u) => 0.24 + 0.68 * ease.outCubic(Math.min(1, u / 0.68)),
        width: (u) => {
          if (u < 0.04 || u > 0.68) return 0;
          return 0.14 * chunk * (1 - (u - 0.04) / 0.64);
        },
      },
      close: { size: keys([0, 1], [0.3, 0]) },
    });
  } else {
    fx.shape(ring, {
      name: 'bearingGlint',
      at: OPEN,
      space: 'ground',
      pos: basePos,
      size: baseSize * 1.15,
      color: 'accent',
      color2: 'core',
      glow: 0.85,
      alpha: (u) => {
        if (u > 0.72) return 0;
        return (calm ? 0.45 : 0.78) * Math.sin((u / 0.72) * Math.PI);
      },
      p: {
        radius: (u) => (0.24 + 0.68 * ease.outCubic(Math.min(1, u / 0.72))) / 1.15,
        width: (u) => (0.14 - 0.1 * Math.min(1, u / 0.72)) / 1.15,
        bloom: 0.9,
      },
      close: { size: keys([0, 1], [0.3, 0]) },
    });
  }

  fx.light({
    name: 'bearingGlint',
    at: OPEN,
    color: 'accent',
    radius: H * 2.2,
    intensity: (u) => 0.55 + 0.45 * Math.sin(Math.min(1, u / 0.74) * Math.PI),
    close: { alpha: keys([0, 1], [0.6, 0]) },
  });

  // ---- 4. Lobby dust motes: gentle sunlit motes drifting upward in the visitor-centre air under buoyancy.
  // Max life 1.0 s divides PERIOD (2 s) cleanly.
  const shrinkOut = { size: keys([0, 1], [0.32, 0]) };
  if (fx.p.motes >= 1) {
    fx.sprites({
      name: 'lobbyMotes',
      sprite: 'mote',
      rate: fx.p.motes * n,
      life: [0.5, 1.0],
      from: { shape: 'box', w: quadW * 1.5, h: H * 1.4 },
      dir: UP,
      spread: 0.8,
      speed: calm ? [0.15, 0.4] : [0.28, 0.75],
      drag: 1.5,
      gravity: -1.25,
      wobble: { amp: calm ? 0.02 : 0.08, freq: 1.4 },
      size: [0.055, 0.095],
      sizeOver: pix
        ? keys([0, 0.45], [0.16, 1], [0.7, 0.85], [1, 0])
        : keys([0, 0.35], [0.16, 1], [0.75, 0.78], [1, 0]),
      alphaOver: pix ? undefined : fade(0.1, 0.35),
      color: ['secondary', 'secondary', 'primary'],
      glow: soft ? 0.78 : 0.15,
      close: shrinkOut,
    });
  }

  // ---- 5. Rattle slips: crisp glossy paper slips / leaflet glints shaken free by the rattle, falling under gravity.
  // Max life 1.0 s divides PERIOD (2 s) cleanly.
  if (fx.p.slips >= 1) {
    fx.sprites({
      name: 'rattleSlips',
      sprite: 'shard',
      rate: fx.p.slips * n,
      life: [0.45, 1.0],
      from: { shape: 'box', w: quadW * 1.15, h: H * 1.2 },
      speed: calm ? [0.3, 0.7] : [0.65, 1.6],
      drag: 2.1,
      gravity: 2.8,
      wobble: { amp: calm ? 0.03 : 0.12, freq: 2.2 },
      rot: pix ? 0 : [0, 6.28],
      spin: calm || pix ? 0 : [-4.5, 4.5],
      size: [0.07, 0.12],
      aspect: pix ? [1.0, 1.3] : [1.3, 1.9],
      sizeOver: pix
        ? keys([0, 0.45], [0.16, 1], [0.7, 0.85], [1, 0])
        : keys([0, 0.35], [0.16, 1], [0.76, 0.76], [1, 0]),
      alphaOver: pix ? undefined : fade(0.08, 0.36),
      color: ['accent', 'core', 'secondary'],
      glow: soft ? 0.8 : 0.15,
      close: shrinkOut,
    });
  }

  // ---- 6. Draft wisps: subtle rotational air streaks orbiting the spinning wire rack.
  // Max life 1.0 s divides PERIOD (2 s) cleanly.
  fx.sprites({
    name: 'draftWisps',
    sprite: 'spark',
    rate: (calm ? 5 : 11) * n,
    life: [0.4, 1.0],
    from: { shape: 'ring', r: quadW * 0.72 },
    speed: 0,
    orbit: calm ? [0.6, 1.1] : [1.8 * turns, 3.0 * turns],
    gravity: -0.65,
    size: [0.048, 0.082],
    aspect: calm ? [1.8, 2.5] : [2.4, 3.8],
    sizeOver: pix
      ? keys([0, 0.45], [0.16, 1], [0.7, 0.85], [1, 0])
      : keys([0, 0.35], [0.16, 1], [0.75, 0.75], [1, 0]),
    alphaOver: pix ? undefined : fade(0.1, 0.36),
    color: ['core', 'primary', 'accent'],
    glow: soft ? 0.85 : 0.2,
    close: shrinkOut,
  });

  // ---- Ending when stopped: brief settling glint burst as the rack comes to rest.
  fx.sprites({
    name: 'lobbyMotes',
    when: 'stop',
    sprite: 'mote',
    count: (calm ? 5 : 9) * n,
    emit: 0.05,
    life: [0.12, 0.2],
    from: { shape: 'box', w: quadW * 1.1, h: H * 0.9 },
    dir: UP,
    spread: 1.0,
    speed: [0.5, 1.4],
    drag: 2.4,
    gravity: -1.1,
    size: [0.05, 0.085],
    sizeOver: keys([0, 1], [0.7, 0.9], [1, 0]),
    alphaOver: pix ? undefined : fade(0.05, 0),
    color: ['core', 'accent', 'secondary'],
    glow: soft ? 0.8 : 0.15,
  });

  // ---- Sound: quiet repeating turntable sweep and a clean metallic click on stop.
  fx.sound('whoosh', { loop: true, volume: 0.28, pitch: 1.18 });
  fx.sound('pop', { when: 'stop', volume: 0.45, pitch: 1.1 });
}

export default defineEffect({
  id: 'ambient.brochure-rack-spin',
  title: 'Brochure Rack Spin',
  category: 'ambient',
  use: 'A tall revolving wire carousel rack turns slowly, sliding its stacked tiers of glossy leaflets past the light with a gentle end-of-turn rattle. Play it on a visitor-centre prop, kiosk or lobby display.',
  find: {
    en: ['brochure rack', 'leaflet carousel', 'spinning rack', 'pamphlet stand', 'wire carousel', 'visitor centre', 'kiosk display', 'flyer spinner'],
    zh: ['宣传册转架', '旋转资料架', '铁丝展架', '旅游折页架', '大厅旋转架', '传单架'],
  },
  events: ['ambient.dust', 'objective', 'ui.target'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.5,
  center: [0, 0],
  // At rackHeight 2.55, rackWidth 1.2, and falling slips/rising motes, reach stays within ~3.8 units.
  extentMax: 4.0,
  elemental: true,
  source: 'brochure-rack-spin/merrowdell-carousel-spin',
  params: {
    rackHeight: {
      default: 1.85,
      min: 1.05,
      max: 2.55,
      about: 'Half-height of the tall revolving wire brochure rack in units; 1.85 stands beside a character.',
    },
    spinSpeed: {
      default: 1,
      min: 1,
      max: 3,
      about: 'Full revolutions the carousel makes per 2 s cycle; rounded to a whole number so the loop never jumps.',
    },
    tierCount: {
      default: 4,
      min: 2,
      max: 6,
      about: 'Number of stacked horizontal leaflet tiers along the wire spindle; rounded to a whole number.',
    },
    wobbleAmount: {
      default: 0.08,
      min: 0.01,
      max: 0.22,
      about: 'Amplitude of the spindle wobble and end-of-turn settling rattle swing in radians.',
    },
    rackWidth: {
      default: 0.78,
      min: 0.48,
      max: 1.2,
      about: 'Width of the cylindrical wire carousel as a share of the default radius.',
    },
    sheenStrength: {
      default: 1.0,
      min: 0.35,
      max: 1.75,
      about: 'Brightness and thickness of the sweeping window-light sheen across the turning leaflets.',
    },
    motes: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Sunlit lobby dust motes drifting upward around the spinning rack per second; 0 for none.',
    },
    slips: {
      default: 10,
      min: 0,
      max: 26,
      about: 'Loose glossy slips and glints shaken free by the end-of-turn rattle per second; 0 for none.',
    },
  },
  variants: {
    touristLobby: {
      about: 'A bright visitor-centre carousel: teal and terracotta brochures with golden header stripes and sunlit lobby motes.',
      colors: ['#2bb8b8', '#c95c34', '#ffd359', '#fff9e6'],
      params: { tierCount: 4, sheenStrength: 1.3, motes: 24 },
    },
    briskBrowse: {
      about: 'A rapidly spun kiosk spinner: triple-revolution blur of magenta and lime flyers with lively rattle slips.',
      colors: ['#ff4d8d', '#4f2299', '#a6ff47', '#ffffff'],
      speed: 1.2,
      params: { spinSpeed: 3, wobbleAmount: 0.16, slips: 22 },
    },
    libraryQuiet: {
      about: 'A tall slow archival pamphlet stand: six narrow slate-and-amber tiers turning calmly with almost no wobble or loose slips.',
      colors: ['#6b8fad', '#2d3f54', '#f2be63', '#fff7e8'],
      speed: 0.72,
      params: { tierCount: 6, wobbleAmount: 0.02, slips: 0 },
      parts: { rattleSlips: { off: true } },
    },
    counterTop: {
      about: 'A compact two-tier reception desk spinner: small wide coral-gold rack with no floor bearing glint.',
      colors: ['#ff7a59', '#7a2b3d', '#ffe066', '#fff6db'],
      scale: 0.74,
      params: { rackHeight: 1.2, tierCount: 2, rackWidth: 1.05 },
      parts: { bearingGlint: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
