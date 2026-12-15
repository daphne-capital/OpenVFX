import { clamp01, defineEffect, ease, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { swellLine, whale } from '../../shapes/water-whale.ts';

type Param = 'arcHeight' | 'spin' | 'splashWidth' | 'span' | 'whaleSize' | 'hang' | 'spray' | 'sheets' | 'ripples' | 'swell' | 'bend';

/** Seconds: when the whale starts to surface, how long it is in the air, how long it takes to sink out of sight. */
const START = 0.1;
const FLY = 1.5;
const SINK = 0.45;
const LIFE = FLY + SINK;
/** The share of the whale's own time it spends in the air; after it the whale sinks. */
const AIR = FLY / LIFE;
/** Where in the flight (0 launch, 1 landing) the whale's flank first meets the water. */
const SLAM = 0.93;
const DURATION = 3.2;

/** The path of one breach, worked out from the parameters alone. */
interface Course {
  /** Half-length of the whale, in units. */
  S: number;
  /** Greatest height of the whale's middle above the surface. */
  H: number;
  span: number;
  hang: number;
  /** Radians the body rolls about its length from launch to landing. */
  spin: number;
  /** How far the nose is brought down to the flat at the landing, 0 to 1. */
  flat: number;
}

const DEEP_UP = 1.15;
const DEEP_DOWN = 0.05;

/** The whale's middle at a point of the flight, 0 at the launch and 1 at the landing. */
function flight(c: Course, f: number): Vec2 {
  const w = 2 * f - 1;
  const wa = Math.abs(w) ** (1 + c.hang);
  const up = DEEP_UP * c.S;
  const down = DEEP_DOWN * c.S;
  const y = -up + (up - down) * f + (c.H + (up + down) / 2) * (1 - wa * wa);
  return [-c.span / 2 + c.span * f, y];
}

/** The whale's middle at layer time u (0..1 over its whole life): through the air, then sinking. */
function place(c: Course, u: number): Vec2 {
  if (u <= AIR) return flight(c, u / AIR);
  const [x, y] = flight(c, 1);
  const z = ease.smooth(clamp01((u - AIR) / (1 - AIR)));
  return [x + 0.35 * c.S * z, y - 0.75 * c.S * z];
}

/** The whale's turn about the picture: nose up at the launch, level at the top, flat to the water at the landing. */
function heading(c: Course, u: number): number {
  const f = clamp01(u / AIR);
  const e = 0.01;
  const f0 = Math.min(1 - e, Math.max(e, f));
  const a = flight(c, f0 - e);
  const b = flight(c, f0 + e);
  const slope = Math.atan2(b[1] - a[1], b[0] - a[0]);
  return slope * (1 - c.flat * ease.smooth(clamp01((f - 0.45) / 0.55)));
}

/** How far the body has rolled about its length: the pale throat faces the viewer at the top of the arc. */
function rolled(c: Course, u: number): number {
  return Math.PI / 2 + c.spin * (ease.inOut(clamp01(u / AIR)) - 0.5);
}

/** The point at `along` half-lengths from the whale's middle, on its own axis. */
function onBody(c: Course, u: number, along: number): Vec2 {
  const [x, y] = place(c, u);
  const r = heading(c, u);
  return [x + Math.cos(r) * along * c.S, y + Math.sin(r) * along * c.S];
}

/**
 * The breach. `calm` is the reduced-motion version: the same whale lifts and settles, lower and slower to read, with
 * no flash, no shake and a gentler spray.
 */
function breach(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const S = 2.2 * fx.p.whaleSize;
  const course: Course = {
    S, H: fx.p.arcHeight * (calm ? 0.65 : 1), span: fx.p.span, hang: fx.p.hang,
    spin: (fx.p.spin * Math.PI) / 180 * (calm ? 0.6 : 1), flat: 0.8,
  };
  const x0 = -course.span / 2;
  const xc = flight(course, SLAM)[0];
  const sw = fx.p.splashWidth;
  const reach = Math.sqrt(course.H / 3.2);
  const flat = fx.look.solid > 0;
  const spray = fx.p.spray * (calm ? 0.6 : 1);
  const tCrash = START + SLAM * FLY;
  const tLaunch = START + 0.07 * FLY;
  const A = 0.55 * fx.p.swell;

  // The surface: a swell that heaves up where the whale will break out, and a trough that opens where it lands.
  const room = course.span / 2 + 1.1 * S + 1;
  const high = 0.5 + 1.5 * A;
  fx.shape(swellLine, {
    name: 'swell', size: [room, high], color: 'primary', color2: 'core', color3: 'secondary',
    alpha: keys([0, 0], [0.03, 1], [0.9, 1], [1, 0]),
    p: {
      left: x0, right: xc, amp: A, chop: calm ? 0.4 : 1, width: 1,
      up: keys([0, 0], [0.04, 0.9], [0.09, 1], [0.25, 0.3], [0.4, 0]),
      dip: keys([0, 0], [0.42, 0], [0.5, 1], [0.6, 0.55], [0.72, 0.8], [0.84, 0.2], [0.95, 0]),
    },
  });

  // Water pouring off the whale: a band of white water along its path, and drips from its belly as it hangs.
  fx.ribbon({
    name: 'sheets', at: START, dur: LIFE, color: ['accent', 'core', 'primary'], glow: 0.5, alpha: 0.9,
    path: (s, u) => {
      const t = Math.max(0, u - (1 - s) * 0.1);
      const [x, y] = onBody(course, t, -0.1);
      return [x, Math.max(0.03, y - 0.5 * S * (1 - s) * (1 - s) * 0.5)];
    },
    head: 1,
    tail: keys([0, 0], [0.55, 0], [AIR, 0.95], [1, 1]),
    width: (u) => fx.p.sheets * S * 0.3 * Math.sin(Math.PI * clamp01((u - 0.02) / (AIR - 0.02))) ** 0.8 * (u > AIR ? 0 : 1),
    segments: 28,
  });
  const drips = Math.max(2, Math.round(spray * 0.22)) * k;
  for (const f of [0.38, 0.5, 0.62]) {
    const u = f * AIR;
    const a = onBody(course, u, -0.7);
    const b = onBody(course, u, 0.7);
    fx.sprites({
      name: 'sheets', sprite: 'mote', at: START + u * LIFE, count: drips, emit: 0.2, life: [0.5, 0.8],
      from: { shape: 'line', from: a, to: b }, dir: -Math.PI / 2, spread: 0.7, speed: [0.3, 1.6], gravity: 9 * reach,
      size: [0.06, 0.12], sizeOver: ramp(1, 0.6), color: ['core', 'primary', 'primary'], alphaOver: keys([0, 1], [0.7, 1], [1, 0]), glow: 0.5,
    });
  }

  // The whale itself, cut off below the water so that it surfaces and dives through it.
  const lim = (u: number): number => -place(course, u)[1] / S;
  fx.shape(whale, {
    name: 'whale', at: START, dur: LIFE, size: S, color: 'primary', color2: 'core', color3: 'accent',
    pos: (u) => place(course, u), rot: (u) => heading(course, u),
    p: {
      roll: (u) => rolled(course, u),
      bend: (u) => fx.p.bend * Math.sin(Math.PI * clamp01(u / AIR)) ** 0.7,
      pleats: 9,
      fluke: (u) => 0.55 + 0.45 * Math.sin(Math.PI * clamp01(u / AIR) * 1.5),
      flip: (u) => 0.4 + 0.6 * ease.out(clamp01(u / (0.5 * AIR))),
      ns: (u) => Math.sin(heading(course, u)),
      nc: (u) => Math.cos(heading(course, u)),
      lim,
    },
  });
  // The pale throat flashes as it turns to the sky: a soft light on soft themes.
  if (!calm && fx.look.edge > 0.2) {
    fx.shape(glow, {
      name: 'whale', at: START, dur: LIFE, size: 0.5 * S, color: 'core', color2: 'primary',
      pos: (u) => onBody(course, u, 0.45), alpha: (u) => 0.6 * Math.max(0, Math.sin(rolled(course, u))) ** 4 * ease.smooth(clamp01((place(course, u)[1] + 0.2 * S) / (0.5 * S))),
      glow: 1, p: { power: 1.8 },
    });
  }

  // The launch: the sea bursts up where the whale surfaces.
  const lean = Math.PI / 2 - 0.2;
  fx.sprites({
    name: 'spray', sprite: 'mote', at: tLaunch, count: spray * 0.5 * k, emit: 0.12, life: [0.7, 1.2],
    from: { shape: 'line', from: [x0 - 0.6, 0], to: [x0 + 0.6, 0] }, dir: lean, spread: 1.5, speed: [3, 7 * reach], gravity: 13 * reach, drag: 0.4,
    size: [0.07, 0.15], sizeOver: ramp(1, 0.5), color: ['core', 'accent', 'primary', 'secondary'], alphaOver: keys([0, 1], [0.8, 1], [1, 0]), glow: 0.6,
  });
  fx.sprites({
    name: 'spray', sprite: 'puff', at: tLaunch, count: spray * 0.28 * k, emit: 0.14, life: [0.6, 0.95],
    from: { shape: 'line', from: [x0 - 0.8, 0.1], to: [x0 + 0.8, 0.1] }, dir: Math.PI / 2, spread: 1.7, speed: [1, 3.5], drag: 1.6, gravity: 2,
    size: [0.3, 0.6], sizeOver: ramp(0.6, 1.3, ease.outCubic), rot: [0, 6.28], color: ['core', 'accent', 'primary'], alphaOver: keys([0, 0.9], [0.5, 0.7], [1, 0]),
    glow: 0.3,
  });

  // The landing: the whale falls on its flank and throws a wall of water up and back.
  const hw = 0.9 * S * sw;
  fx.sprites({
    name: 'crash', sprite: 'spark', at: tCrash, count: spray * 0.6 * k, emit: 0.1, life: [0.5, 0.9],
    from: { shape: 'line', from: [xc - hw, 0.05], to: [xc + hw, 0.05] }, dir: Math.PI / 2 + 0.15, spread: 1.5, speed: [4 * reach, 9 * reach], gravity: 16 * reach, drag: 0.3,
    size: [0.06, 0.11], aspect: [2.5, 4.5], sizeOver: ramp(1, 0.4), color: ['core', 'accent', 'secondary'], alphaOver: keys([0, 1], [0.8, 1], [1, 0]), glow: 0.7,
  });
  fx.sprites({
    name: 'crash', sprite: 'mote', at: tCrash, count: spray * 0.65 * k, emit: 0.14, life: [0.8, 1.3],
    from: { shape: 'line', from: [xc - hw, 0.05], to: [xc + hw, 0.05] }, dir: Math.PI / 2, spread: 1.7, speed: [3, 7 * reach], gravity: 12 * reach, drag: 0.7,
    size: [0.08, 0.17], sizeOver: ramp(1, 0.5), color: ['core', 'accent', 'primary', 'secondary'], alphaOver: keys([0, 1], [0.8, 1], [1, 0]), glow: 0.6,
  });
  fx.sprites({
    name: 'crash', sprite: 'puff', at: tCrash, count: (spray * 0.4 + 8) * k * Math.sqrt(sw), emit: 0.16, life: [0.8, 1.3],
    from: { shape: 'box', w: 2 * hw, h: 0.3, at: [xc, 0.15] }, dir: Math.PI / 2, spread: 1.6, speed: [2.5, 6.5 * reach * Math.sqrt(sw)], drag: 1.8, gravity: 4,
    size: [0.6, 1.15], sizeOver: ramp(0.6, 1.4, ease.outCubic), rot: [0, 6.28], spin: [-0.8, 0.8], color: ['core', 'accent', 'primary'],
    alphaOver: keys([0, 0.95], [0.55, 0.75], [1, 0]), glow: 0.3,
  });
  if (!calm && fx.look.edge > 0.2) {
    fx.shape(glow, {
      name: 'crash', at: tCrash, dur: 0.3, size: ramp(1.2 * sw * S * 0.5, 2.2 * sw * S * 0.5, ease.outCubic), pos: [xc, 0.5], color: 'core', color2: 'primary',
      alpha: keys([0, 0.9], [1, 0]), glow: 1, p: { power: 1.6 },
    });
  }
  fx.light({ name: 'crash', at: tCrash, dur: 0.7, color: 'primary', radius: 5 * sw * Math.sqrt(S / 2.2), pos: [xc, 0.5], intensity: keys([0, 1.6], [0.2, 1.1], [1, 0]) });

  // Rings run out over the water from the landing, and a small one from the launch.
  const rings = Math.round(fx.p.ripples);
  for (let i = 0; i < rings; i += 1) {
    const wide = (1.7 + 0.8 * i) * sw * S * 0.5;
    fx.shape(ring, {
      name: 'ripples', space: 'ground', at: tCrash + 0.06 + 0.1 * i, dur: 1.15, size: wide, pos: [xc, 0], color: 'secondary', color2: 'primary',
      alpha: keys([0, 0.9], [0.6, 0.6], [1, 0]), glow: 0.6,
      p: { radius: ramp(0.1, 0.84, ease.outCubic), width: ramp(0.16, 0.025, ease.out) },
    });
  }
  fx.shape(ring, {
    name: 'ripples', space: 'ground', at: tLaunch, dur: 0.9, size: 0.9 * S, pos: [x0, 0], color: 'secondary', color2: 'primary',
    alpha: keys([0, 0.9], [0.6, 0.6], [1, 0]), glow: 0.6,
    p: { radius: ramp(0.15, 0.84, ease.outCubic), width: ramp(0.16, 0.025, ease.out) },
  });

  if (!calm) fx.feel({ at: tCrash, shake: 0.35 * Math.min(1.6, 0.6 + sw * 0.4), zoom: 0.02 });
  fx.sound('whoosh', { at: tLaunch, pitch: 0.6, volume: 0.8 });
  fx.sound('heavy', { at: tCrash, pitch: 0.55 });
}

export default defineEffect({
  id: 'water.sea-giants',
  title: 'Whale breach',
  category: 'water',
  source: 'sea-giants/humpback-breach',
  use: 'A great whale leaps from the sea and crashes back on its side, as a sea boss appears or a voyage meets a wonder; play it at the water line, left to right.',
  find: {
    en: ['whale breach', 'whale', 'humpback', 'breaching whale', 'sea monster', 'leviathan', 'whale jump', 'big splash', 'ocean giant'],
    zh: ['鲸鱼跃出水面', '鲸鱼', '座头鲸', '破浪', '海怪', '巨浪'],
  },
  events: ['water.splash'],
  timing: 'once',
  duration: DURATION,
  extent: 6.2,
  center: [0, 1.9],
  extentMax: 15,
  params: {
    arcHeight: { default: 3.2, min: 1.6, max: 5, about: 'How high the whale\'s middle climbs above the surface, in units.' },
    spin: { default: 140, min: 40, max: 320, about: 'Degrees the whale rolls about its length in the air; the pale throat faces the sky at the top of the leap.' },
    splashWidth: { default: 1, min: 0.5, max: 2, about: 'Width of the splash where the whale lands, and of its rings.' },
    span: { default: 5.4, min: 3.5, max: 7, about: 'Distance in units from where the whale leaves the sea to where it lands.' },
    whaleSize: { default: 1, min: 0.6, max: 1.35, about: 'Size of the whale: 1 is a body about four and a half units long.' },
    hang: { default: 0.7, min: 0, max: 1.4, about: 'How long the whale hangs at the top of the leap: 0 is a plain arc, more holds it there before it falls.' },
    spray: { default: 34, min: 10, max: 70, about: 'How many drops and streaks of water the leap and the landing throw up.' },
    sheets: { default: 1, min: 0.3, max: 2, about: 'Thickness of the water streaming off the whale\'s back as it rises.' },
    ripples: { default: 3, min: 1, max: 5, about: 'Rings that run out over the water from the landing. Rounded to a whole number.' },
    swell: { default: 1, min: 0.3, max: 2, about: 'How high the sea heaves where the whale breaks out and how deep the trough opens where it lands.' },
    bend: { default: 0.5, min: 0, max: 1, about: 'How far the whale arches its back in the air; 0 holds it straight.' },
  },
  variants: {
    calf: {
      about: 'A young whale\'s playful hop: small, quick and low, with a light spray and a lazy roll.',
      params: { whaleSize: 0.65, arcHeight: 2, span: 3.8, spray: 18, spin: 260, hang: 0.3, splashWidth: 0.7, ripples: 2 }, speed: 1.2,
    },
    leviathan: {
      about: 'A colossal whale hangs at the top of a huge leap and lands like a wall, shaking the screen.',
      params: { whaleSize: 1.35, arcHeight: 4.8, span: 6.8, hang: 1.2, spray: 60, splashWidth: 1.8, ripples: 5, swell: 1.8 }, shake: 1.8,
      colors: { primary: '#7fd0e8', secondary: '#162a52', accent: '#a5b8d8', core: '#eef6ff' },
    },
    ghost: {
      about: 'A spectral whale of pale blue-violet light that drifts through the leap with no thundering splash.',
      colors: { primary: '#35b8ff', secondary: '#5a5cff', accent: '#a67cff', core: '#e4f8ff' },
      params: { hang: 1.3, spin: 80, sheets: 1.6, splashWidth: 0.6, spray: 20, bend: 0.9 }, shake: 0.3,
    },
    storm: {
      about: 'A whale in a gale: a heaving sea, a flat low leap and a long, wide, violent crash.',
      colors: { primary: '#9fb6a8', secondary: '#26332f', accent: '#d9e3d0', core: '#f2f6ee' },
      params: { swell: 2, arcHeight: 2.2, hang: 0, splashWidth: 1.9, ripples: 5, span: 7, spray: 66 }, speed: 1.15, shake: 1.4,
    },
    spinner: {
      about: 'A whale that corkscrews through a tight turn: almost a full roll, a short hang and a lot of streaming water.',
      params: { spin: 320, hang: 0.1, sheets: 1.8, arcHeight: 4.2, span: 4, bend: 1 },
    },
  },
  build(fx) {
    breach(fx, false);
  },
  reduced(fx) {
    breach(fx, true);
  },
});
