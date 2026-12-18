import { clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  archSunHalos,
  caravanseraiArcade,
  courtyardFlagstones,
  hangingOilLamps,
} from '../../shapes/light-coin-weighing-balance.ts';

type Params =
  | 'lampCount'
  | 'flickerDepth'
  | 'warmTint'
  | 'arcadeWidth'
  | 'archHeight'
  | 'poolReach'
  | 'embers'
  | 'motes';

const UP = Math.PI / 2;
const DOWN = -Math.PI / 2;
// Two seconds: exact whole drawings in both stepped themes (30 at 15 fps toon, 24 at 12 fps pixel).
const PERIOD = 2;
const OPEN = 0.28;
const RELEASE = 0.6;
const GONE = 0.84;

/** Smooth close curve over release: warm last breath, then clean shrink to zero (zero crumbs on flat themes). */
function closeScale(flat: boolean): (e: number) => number {
  return (e) => {
    if (e < 0.14) return 1 + 0.04 * ease.out(e / 0.14);
    const x = clamp01((e - 0.14) / (GONE - 0.14));
    const s = 1.04 * (1 - ease.in(x));
    return flat && s < 0.24 ? 0 : s;
  };
}

/** Shared builder for standard and reduced-motion versions so parts, timings and sounds stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const count = Math.round(fx.p.lampCount);
  const flicker = calm ? fx.p.flickerDepth * 0.2 : fx.p.flickerDepth;
  const warm = fx.p.warmTint;
  const W = fx.p.arcadeWidth;
  const H = fx.p.archHeight;
  const reach = fx.p.poolReach;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  const closeOut = closeScale(flat);
  const introScale = (u: number): number => 0.35 + 0.65 * ease.outCubic(u);
  const introAlpha = flat ? 1 : fade(0.18, 0);

  // Courtyard architecture layout: stone arcade and flagstone terrace overlap cleanly along the ground seam
  // so opening and closing stay visually connected without splitting apart.
  const wallPos: readonly [number, number] = [0, 0.28 * H];
  const wallSize: readonly [number, number] = [W * 1.12, H * 1.02];
  const floorPos: readonly [number, number] = [0, -0.34 * H - 0.14 * reach];
  const floorSize: readonly [number, number] = [W * 1.16, 0.64 * reach + 0.26];
  const haloSize: readonly [number, number] = [W * 1.24, H * 1.16];
  const lampY = wallPos[1] + 0.02 * H;

  // ---- OPENING (loop: false, dur: OPEN): twilight courtyard appears and lamps kindle smoothly into the loop.
  fx.shape(courtyardFlagstones, {
    name: 'flagstones',
    loop: false,
    dur: OPEN,
    pos: (u) => [0, floorPos[1] * introScale(u)],
    size: [(u) => floorSize[0] * introScale(u), (u) => floorSize[1] * introScale(u)],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.24 : 0,
    alpha: introAlpha,
    p: { count, flicker: 0, warm: (u) => warm * (0.35 + 0.65 * ease.out(u)), reach },
  });
  fx.shape(caravanseraiArcade, {
    name: 'arches',
    loop: false,
    dur: OPEN,
    pos: (u) => [0, wallPos[1] * introScale(u)],
    size: [(u) => wallSize[0] * introScale(u), (u) => wallSize[1] * introScale(u)],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.16 : 0,
    alpha: introAlpha,
    p: { count, flicker: 0, warm: (u) => warm * (0.35 + 0.65 * ease.out(u)) },
  });
  fx.shape(hangingOilLamps, {
    name: 'lamps',
    loop: false,
    dur: OPEN,
    pos: (u) => [0, wallPos[1] * introScale(u)],
    size: [(u) => wallSize[0] * introScale(u), (u) => wallSize[1] * introScale(u)],
    color: 'core',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.72 : 0.08,
    alpha: introAlpha,
    p: { count, flicker: 0, warm: (u) => warm * (0.35 + 0.65 * ease.out(u)) },
  });

  // ---- STANDING SUSTAINED LOOP (at: OPEN, period: 2 s): oil lamps flicker softly under the arches,
  // casting warm golden pools across the flagstones and making the arched bays glow like a row of small suns.
  fx.shape(courtyardFlagstones, {
    name: 'flagstones',
    at: OPEN,
    pos: floorPos,
    size: floorSize,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.28 : 0,
    p: { count, flicker, warm, reach },
    close: { size: closeOut },
  });

  fx.shape(caravanseraiArcade, {
    name: 'arches',
    at: OPEN,
    pos: wallPos,
    size: wallSize,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.18 : 0,
    p: { count, flicker, warm },
    close: { size: closeOut },
  });

  fx.shape(hangingOilLamps, {
    name: 'lamps',
    at: OPEN,
    pos: wallPos,
    size: wallSize,
    color: 'core',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.78 : 0.10,
    p: { count, flicker, warm },
    close: { size: closeOut },
  });

  // Miniature-sun halos radiating softly around each glowing arch bay.
  fx.shape(archSunHalos, {
    name: 'sunHalos',
    at: OPEN,
    pos: wallPos,
    size: haloSize,
    color: 'core',
    color2: 'accent',
    color3: 'primary',
    glow: soft ? 0.94 : 0.12,
    alpha: flat ? 1 : (u) => clamp01((0.55 + 0.35 * warm) * (0.88 + 0.12 * Math.sin(u * Math.PI * 4))),
    p: { count, flicker, warm, scale: 1 },
    close: { size: closeOut, p: { scale: keys([0, 1], [GONE - 0.08, 0]) } },
  });

  // Warm courtyard lamp light synced with sunHalos.
  fx.light({
    name: 'sunHalos',
    at: OPEN,
    pos: [0, lampY],
    color: 'primary',
    intensity: (u) => (0.65 + 0.45 * warm) * (1 + 0.12 * flicker * Math.sin(u * Math.PI * 4)),
    radius: W * 2.6,
    close: { alpha: keys([0, 1], [GONE, 0]) },
  });

  // ---- STANDING PARTICLES: max life 1 s divides PERIOD = 2 s so the loop closes seamlessly.
  const shrinkOut = { size: keys([0, 1], [0.32, 0]) };

  // Rising golden lamp sparks drifting up beneath the glowing arches (real negative buoyant gravity).
  const emberRate = fx.p.embers * k;
  fx.sprites({
    name: 'embers',
    sprite: 'spark',
    at: OPEN,
    rate: emberRate,
    life: [0.55, 1.0],
    from: { shape: 'box', w: W * 1.35, h: 0.22, at: [0, lampY] },
    dir: UP,
    spread: calm ? 0.3 : 0.75,
    speed: calm ? [0.22, 0.42] : [0.35, 0.75],
    gravity: -0.92,
    drag: 0.9,
    rot: 'velocity',
    wobble: calm ? { amp: 0.02, freq: 0.6 } : { amp: 0.07, freq: 1.4 },
    size: [0.048, 0.082],
    aspect: [1.5, 2.4],
    sizeOver: pix ? keys([0, 0.4], [0.18, 1], [0.76, 0.85], [1, 0]) : keys([0, 0.3], [0.18, 1], [0.78, 0.8], [1, 0.12]),
    alphaOver: pix ? undefined : fade(0.12, 0.32),
    color: ['core', 'accent', 'primary'],
    glow: soft ? 0.95 : 0.1,
    close: shrinkOut,
  });

  // Evening courtyard dust motes drifting downward through the warm lamp pools onto the flagstones (real positive gravity).
  const moteRate = fx.p.motes * k;
  fx.sprites({
    name: 'motes',
    sprite: 'mote',
    at: OPEN,
    rate: moteRate,
    life: [0.65, 1.0],
    from: { shape: 'box', w: W * 1.45, h: 0.32, at: [0, wallPos[1] - 0.15 * H] },
    dir: DOWN,
    spread: calm ? 0.35 : 0.85,
    speed: calm ? [0.18, 0.36] : [0.24, 0.52],
    gravity: 0.95,
    drag: 0.95,
    wobble: calm ? { amp: 0.03, freq: 0.5 } : { amp: 0.08, freq: 1.1 },
    size: [0.048, 0.082],
    sizeOver: pix ? keys([0, 0.4], [0.18, 1], [0.76, 0.85], [1, 0]) : keys([0, 0.25], [0.2, 1], [0.78, 0.8], [1, 0.15]),
    alphaOver: pix ? undefined : fade(0.14, 0.34),
    color: ['core', 'primary', 'accent'],
    glow: soft ? 0.86 : 0.1,
    close: shrinkOut,
  });

  // ---- STOP ENDING (when: 'stop'): brief warm ember lift as the rest-house lamps dim for the night.
  if (fx.p.embers > 0) {
    fx.sprites({
      name: 'embers',
      when: 'stop',
      sprite: 'spark',
      count: Math.max(4, Math.round(fx.p.embers * 0.5 * k)),
      emit: 0.08,
      life: [0.18, 0.28],
      from: { shape: 'box', w: W * 1.25, h: 0.18, at: [0, lampY] },
      dir: UP,
      spread: 0.9,
      speed: [0.65, 1.35],
      gravity: -1.1,
      drag: 1.4,
      rot: 'velocity',
      size: [0.05, 0.085],
      aspect: [1.6, 2.5],
      sizeOver: keys([0, 1], [0.7, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.35),
      color: ['core', 'accent', 'primary'],
      glow: soft ? 0.95 : 0.1,
    });
  }

  // ---- Gentle twilight ambience feel & sounds.
  fx.feel({ at: 0.04, zoom: 0.01 });
  fx.sound('sparkle', { at: 0.04, pitch: 0.82, volume: 0.26 * Math.min(1.2, warm) });
  fx.sound('portal', { loop: true, pitch: 0.65, volume: 0.22 });
  fx.sound('whoosh', { when: 'stop', pitch: 0.72, volume: 0.32 });
}

export default defineEffect({
  id: 'light.coin-weighing-balance',
  title: 'Coin Weighing Balance',
  category: 'light',
  kind: 'glow',
  objects: ['flagstones', 'arches', 'lamps'],
  source: 'coin-weighing-balance/tessul-lamp-arch-glow',
  use: 'Oil lamps hang beneath the stone arches of a dusk rest-house courtyard, pooling warm flickering light onto the flagstones until the arched bays glow like a row of small suns.',
  find: {
    en: ['courtyard lamps', 'arch glow', 'oil lamps', 'caravanserai', 'flagstone pools', 'dusk lanterns', 'rest house'],
    zh: ['拱门油灯', '驿站庭院', '石板暖光', '灯火摇曳', '黄昏灯笼'],
  },
  events: ['ambient.fireflies', 'fire.burn'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  center: [0, 0.05],
  extent: 2.2,
  // At arcadeWidth 2.25, archHeight 1.45, poolReach 1.5: haloSize reaches x ~2.79, flagstones down to -2.05,
  // arches & buoyant embers up to ~2.95.
  extentMax: 3.25,
  elemental: true,
  params: {
    lampCount: {
      default: 3,
      min: 2,
      max: 5,
      about: 'Number of arched courtyard bays and hanging oil lamps in the row; rounded to a whole number.',
    },
    flickerDepth: {
      default: 0.65,
      min: 0,
      max: 1.2,
      about: 'How deeply the hanging lamp flames and flagstone light pools flicker; 0 holds them steady.',
    },
    warmTint: {
      default: 1,
      min: 0.35,
      max: 1.6,
      about: 'Warmth and spread of the glowing sun-like halos inside the arches and across the flagstones.',
    },
    arcadeWidth: { default: 1.55, min: 1.05, max: 2.25, about: 'Half-width of the rest-house arched wall and flagstone yard in units.' },
    archHeight: { default: 1.05, min: 0.72, max: 1.45, about: 'Height of the stone courtyard arches in units.' },
    poolReach: { default: 1, min: 0.55, max: 1.5, about: 'How far the warm flagstone light pools reach forward from the arches.' },
    embers: { default: 10, min: 0, max: 26, about: 'Tiny rising oil-lamp flame sparks drifting up under the arches per second; 0 for none.' },
    motes: { default: 12, min: 0, max: 28, about: 'Evening dust motes drifting downward through the warm lamp pools per second; 0 for none.' },
  },
  variants: {
    amberDusk: {
      about: 'Warm Silk-Road sunset arcade with three glowing amber oil lamps, deep sandstone arches and golden flagstones.',
      colors: ['#ff9e2c', '#593326', '#ffe680'],
      params: { lampCount: 3, warmTint: 1.35, flickerDepth: 0.85 },
    },
    grandCaravanserai: {
      about: 'Wide five-arch rest-house courtyard ablaze with five lively golden sun-lamps and thick rising embers.',
      colors: ['#ff8426', '#4a251c', '#fff0a3'],
      params: { lampCount: 5, arcadeWidth: 2.15, warmTint: 1.45, embers: 22, motes: 22 },
    },
    moonlitBlue: {
      about: 'Quiet silver-blue night arcade lit by two steady cool-flame courtyard lamps with tall arches and no embers.',
      colors: ['#74b9ff', '#213254', '#e6f4ff'],
      params: { lampCount: 2, archHeight: 1.38, flickerDepth: 0.1, embers: 0, warmTint: 0.85 },
      speed: 0.75,
    },
    saffronShrine: {
      about: 'Compact four-arch saffron courtyard with deep stone pools, bright glowing halos and no drifting motes.',
      colors: ['#ffb81c', '#612a18', '#ffeb99'],
      params: { lampCount: 4, arcadeWidth: 1.25, poolReach: 1.4, motes: 0, warmTint: 1.5 },
    },
    quietCloister: {
      about: 'Two low calm rest-house arches under soft rose-gold twilight lamps with no sun halos or embers.',
      colors: ['#f08a6c', '#452b36', '#ffd9c2'],
      params: { lampCount: 2, archHeight: 0.82, flickerDepth: 0.25, embers: 0, motes: 8 },
      parts: { sunHalos: { off: true } },
    },
    brickAfterglow: {
      about: 'Two pools of amber light fade across rows of red brick paving.',
      colors: ['#ff8738', '#783123', '#ffca78'],
      params: {
        lampCount: 2, arcadeWidth: 1.9, archHeight: 0.72, poolReach: 1.25,
        warmTint: 0.92, flickerDepth: 1.1, embers: 0, motes: 0,
      },
      parts: { arches: { off: true }, lamps: { off: true }, sunHalos: { off: true } },
      speed: 0.4,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
