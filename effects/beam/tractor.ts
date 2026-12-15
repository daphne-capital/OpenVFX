import { bump, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { tractorCone, tractorFloor, tractorRings } from '../../shapes/tractor.ts';

type Params = 'width' | 'height' | 'liftSpeed' | 'rings' | 'ringWidth' | 'rays' | 'motes' | 'debris';

const UP = Math.PI / 2;
// Two seconds: 30 drawings at 15 fps (toon) and 24 at 12 fps (pixel), so stepped themes loop cleanly.
const PERIOD = 2;
// Opening duration: just past `attack` (0.2 s) so standing layers hand off at full opacity with no flat-theme fade.
const OPEN = 0.24;
// Release duration after stop(): cone narrows to a line, floor circle contracts shut, then the line retracts upward.
const RELEASE = 0.6;

// Cone quad proportions: extra margin around the cone walls and caps keeps soft glow from clipping at quad edges.
const QUAD_W = 1.32;
const QUAD_H = 0.62;
const TOP_Y = 0.5 / QUAD_H;
const BOT_Y = -0.5 / QUAD_H;
const BOT_W = 1 / QUAD_W;
const TOP_W = 0.22 / QUAD_W;
const FLOOR_ROOM = 1.45;
// Perspective vertical squash of the elliptical floor ring so it stays locked to the bottom of the cone in every view.
const FLOOR_TILT = 0.36;

// Closing curves over the release (e = 0 at stop, 1 at release end):
// First third: cone narrows to a vertical line while floor ring shuts. Remaining span: line retracts straight up to (0, 0).
const closePinch = (e: number): number => {
  if (e < 0.34) return 1 - 0.88 * ease.inOut(e / 0.34);
  if (e < 0.76) return 0.12;
  return 0.12 * (1 - ease.in(Math.min(1, (e - 0.76) / 0.08)));
};

const closeReach = (e: number): number => {
  if (e < 0.26) return 1;
  return 1 - ease.inCubic(Math.min(1, (e - 0.26) / 0.52));
};

// Once the cone and rings have retracted to reach = 0 (at e = 0.84), collapse the unseen quad size to 0 before release ends.
const closeConeQuad = (e: number): number => (e < 0.84 ? 1 : 1 - ease.in(Math.min(1, (e - 0.84) / 0.1)));

const closeFloor = (e: number): number => {
  if (e < 0.08) return 1 + 0.06 * ease.out(e / 0.08);
  return 1.06 * (1 - ease.inCubic(Math.min(1, (e - 0.08) / 0.3)));
};

const closeEmitter = (e: number): number => {
  if (e < 0.64) return 1 + 0.18 * bump(0.5)(e / 0.64);
  return 1 - ease.in(Math.min(1, (e - 0.64) / 0.16));
};

/** Shared builder for normal and reduced-motion (`calm`) versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const W = fx.p.width;
  const H = fx.p.height;
  const lift = fx.p.liftSpeed;
  const k = Math.sqrt(fx.intensity);
  const ringCount = Math.round(fx.p.rings);
  // Whole ring-spacings travelled upward per 2 s period so the rising rings loop seamlessly; 0 holds them still in reduced motion.
  const ringCycles = calm ? 0 : Math.max(1, Math.round(lift * 2));
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;

  const conePos: readonly [number, number] = [0, -H * 0.5];
  const coneSize: readonly [number, number] = [W * QUAD_W, H * QUAD_H];
  const floorPos: readonly [number, number] = [0, -H];
  const floorW = W * FLOOR_ROOM;
  const floorH = floorW * FLOOR_TILT;

  const sharedCone = {
    topW: TOP_W,
    botW: BOT_W,
    topY: TOP_Y,
    botY: BOT_Y,
    solid: flat ? 1 : 0,
  };
  const coneParams = {
    ...sharedCone,
    rays: fx.p.rays,
    pulse: calm ? 0 : 0.12,
  };
  const ringParams = {
    ...sharedCone,
    count: ringCount,
    cycles: ringCycles,
    thick: (flat ? 0.044 * Math.sqrt(chunk) : 0.032) * fx.p.ringWidth,
    tilt: 0.2,
  };
  const floorParams = {
    radius: 1 / FLOOR_ROOM,
    width: (flat ? 0.12 * Math.sqrt(chunk) : 0.1) * fx.p.ringWidth,
    inner: 0.54,
    pulse: calm ? 0 : 0.03,
    solid: flat ? 1 : 0,
  };

  // ---- Opening (0..OPEN): the emitter lights up, the beam shoots downward to the floor and widens into a cone,
  // and the bright elliptical floor circle snaps open.
  const openReach = (u: number): number => ease.outCubic(u);
  const openPinch = (u: number): number => 0.22 + 0.78 * ease.outCubic(u);
  const openEmitSize = (u: number): number => W * 0.28 * (0.25 + 0.75 * ease.outBack(u));

  fx.shape(tractorCone, {
    name: 'cone', loop: false, dur: OPEN, pos: conePos, size: coneSize,
    color: 'primary', color2: 'secondary', color3: 'core', glow: soft ? 0.85 : 0,
    p: { ...coneParams, reach: openReach, pinch: openPinch },
  });
  fx.shape(tractorRings, {
    name: 'rings', loop: false, dur: OPEN, pos: conePos, size: coneSize,
    color: 'accent', color2: 'core', color3: 'primary', glow: soft ? 0.95 : 0,
    p: { ...ringParams, reach: openReach, pinch: openPinch },
  });
  fx.shape(disc, {
    name: 'emitter', loop: false, dur: OPEN, pos: [0, 0], size: openEmitSize,
    color: 'primary', color2: 'core', glow: soft ? 0.95 : 0,
    p: { radius: 0.8, bloom: soft ? 1 : 0 },
  });
  if (soft) {
    fx.shape(glow, {
      name: 'emitter', loop: false, dur: OPEN, pos: [0, 0], size: (u) => W * 0.58 * ease.out(u),
      color: 'accent', color2: 'core', glow: 1, alpha: keys([0, 0.2], [0.4, 0.9], [1, 0.6]), p: { power: 1.6 },
    });
  }

  // Floor ring snaps open as the beam touches down halfway through the opening.
  const touchAt = OPEN * 0.42;
  const touchDur = OPEN - touchAt;
  fx.shape(tractorFloor, {
    name: 'floorRing', loop: false, at: touchAt, dur: touchDur, pos: floorPos,
    size: [(u) => floorW * (0.2 + 0.8 * ease.outBack(u)), (u) => floorH * (0.2 + 0.8 * ease.outBack(u))],
    color: 'primary', color2: 'secondary', color3: 'core', glow: soft ? 0.85 : 0,
    p: floorParams,
  });
  if (flat) {
    fx.shape(solidRing, {
      name: 'floorRing', loop: false, at: touchAt, dur: 0.26, pos: floorPos,
      size: [W * 1.38, W * 1.38 * FLOOR_TILT], color: 'accent', color2: 'core', glow: 0,
      p: { radius: ramp(0.28, 0.92, ease.outCubic), width: ramp(0.16, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'floorRing', loop: false, at: touchAt, dur: 0.3, pos: floorPos,
      size: [W * 1.38, W * 1.38 * FLOOR_TILT], color: 'accent', color2: 'core', glow: 0.95, alpha: fall(0.2, ease.out),
      p: { radius: ramp(0.28, 0.92, ease.outCubic), width: ramp(0.16, 0.04, ease.out) },
    });
  }
  // Brief floor touch-down sparks.
  fx.sprites({
    name: 'motes', loop: false, at: touchAt, sprite: 'mote', count: Math.round(fx.p.motes * 0.5) * k, emit: 0.08,
    life: [0.22, 0.38], from: { shape: 'box', w: W * 1.5, h: W * 0.32, at: floorPos },
    dir: UP, spread: 0.65, speed: [0.6 * lift, 1.3 * lift], gravity: -0.55 * H * lift, drag: 1.6,
    size: [0.07, 0.115], sizeOver: keys([0, 0.4], [0.2, 1], [1, 0]), alphaOver: flat ? undefined : fade(0.08, 0.35),
    color: ['core', 'accent', 'primary'], glow: 1,
  });

  // ---- Standing (at: OPEN, looping seamlessly every PERIOD = 2 s)
  const coneClose = { size: closeConeQuad, p: { pinch: closePinch, reach: closeReach } };

  fx.shape(tractorFloor, {
    name: 'floorRing', at: OPEN, pos: floorPos, size: [floorW, floorH],
    color: 'primary', color2: 'secondary', color3: 'core', glow: soft ? 0.85 : 0,
    p: floorParams, close: { size: closeFloor },
  });
  fx.shape(tractorCone, {
    name: 'cone', at: OPEN, pos: conePos, size: coneSize,
    color: 'primary', color2: 'secondary', color3: 'core', glow: soft ? 0.85 : 0,
    p: { ...coneParams, reach: 1, pinch: 1 }, close: coneClose,
  });
  fx.shape(tractorRings, {
    name: 'rings', at: OPEN, pos: conePos, size: coneSize,
    color: 'accent', color2: 'core', color3: 'primary', glow: soft ? 0.95 : 0,
    p: { ...ringParams, reach: 1, pinch: 1 }, close: coneClose,
  });
  fx.shape(disc, {
    name: 'emitter', at: OPEN, pos: [0, 0], size: W * 0.28,
    color: 'primary', color2: 'core', glow: soft ? 0.95 : 0,
    p: { radius: (u) => 0.78 + (calm ? 0 : 0.06 * Math.sin(u * TAU)), bloom: soft ? 1 : 0 },
    close: { size: closeEmitter },
  });
  if (soft) {
    fx.shape(glow, {
      name: 'emitter', at: OPEN, pos: [0, 0], size: W * 0.58,
      color: 'accent', color2: 'core', glow: 1,
      alpha: (u) => 0.6 + (calm ? 0 : 0.14 * Math.sin(u * TAU)),
      p: { power: 1.6 }, close: { size: closeEmitter, alpha: keys([0, 1], [0.68, 1.1], [0.86, 0]) },
    });
  }

  // Rising motes: real buoyant negative gravity pulls them upward from the floor ring toward the emitter
  // while swaying side-to-side. Longest life (1 s) divides PERIOD (2 s) for exact loop closure.
  const riseSize = flat
    ? keys([0, 0.45], [0.14, 1], [0.8, 0.85], [1, 0])
    : keys([0, 0.25], [0.14, 1], [0.82, 0.78], [1, 0]);
  const shrinkClose = { size: keys([0, 1], [0.3, 0]) };
  const liftScale = calm ? lift * 0.45 : lift;

  fx.sprites({
    name: 'motes', at: OPEN, sprite: 'mote', rate: fx.p.motes * fx.intensity, life: [0.68, 1],
    from: { shape: 'box', w: W * 1.45, h: H * 0.16, at: [0, -H * 0.9] },
    dir: UP, spread: 0.16, speed: [0.32 * H * liftScale, 0.48 * H * liftScale],
    gravity: -1.1 * H * liftScale, drag: 0.58,
    pull: { to: [0, -H * 0.03], over: (u) => 0.48 * u * u },
    wobble: calm ? undefined : { amp: 0.12 * W, freq: 1.4 },
    size: [0.075, 0.125], sizeOver: riseSize, alphaOver: flat ? undefined : fade(0.1, 0.25),
    color: ['accent', 'core', 'primary'], glow: 1, close: shrinkClose,
  });

  // Rising small debris: tumbling shards lifted off the floor, slightly heavier and swaying in the beam.
  fx.sprites({
    name: 'debris', at: OPEN, sprite: 'shard', rate: fx.p.debris * fx.intensity, life: [0.74, 1],
    from: { shape: 'box', w: W * 1.25, h: H * 0.18, at: [0, -H * 0.88] },
    dir: UP, spread: 0.14, speed: [0.28 * H * liftScale, 0.42 * H * liftScale],
    gravity: -0.98 * H * liftScale, drag: 0.54,
    pull: { to: [0, -H * 0.04], over: (u) => 0.5 * u * u },
    wobble: calm ? undefined : { amp: 0.1 * W, freq: 1.05 },
    size: [0.085, 0.14], aspect: [1.1, 1.8], rot: [0, TAU], spin: calm ? 0 : [-4.5, 4.5],
    sizeOver: riseSize, alphaOver: flat ? undefined : fade(0.12, 0.25),
    color: ['secondary', 'primary'], glow: 0.65, close: shrinkClose,
  });

  // Lights at the floor target and upper beam.
  fx.light({
    name: 'light', at: OPEN, pos: floorPos, color: 'primary',
    intensity: (u) => 0.9 + (calm ? 0 : 0.15 * Math.sin(u * TAU)), radius: W * 3.2,
    close: { alpha: keys([0, 1], [0.4, 0]) },
  });
  fx.light({
    name: 'light', at: OPEN, pos: [0, -H * 0.2], color: 'accent',
    intensity: (u) => 0.7 + (calm ? 0 : 0.12 * Math.cos(u * TAU)), radius: W * 2.6,
    close: { alpha: keys([0, 1], [0.8, 0]) },
  });

  // ---- Ending (when: 'stop'): besides the cone narrowing and retracting upward via `close`, released debris
  // drops back down under gravity and a brief pinch flash marks the beam shutting off at the emitter.
  fx.sprites({
    name: 'debris', when: 'stop', at: 0.04, sprite: 'shard', count: Math.round(fx.p.debris * 0.65) * k, emit: 0.06,
    life: [0.22, 0.32], from: { shape: 'box', w: W * 0.75, h: H * 0.35, at: [0, -H * 0.45] },
    dir: -UP, spread: 0.7, speed: [0.4, 1.0], gravity: 5.5, drag: 0.8,
    size: [0.08, 0.13], aspect: [1.1, 1.7], rot: [0, TAU], spin: calm ? 0 : [-5, 5],
    sizeOver: keys([0, 1], [0.65, 0.85], [1, 0]), alphaOver: flat ? undefined : fall(0.5),
    color: ['secondary', 'primary'], glow: 0.4,
  });
  if (soft) {
    fx.shape(glow, {
      name: 'emitter', when: 'stop', at: RELEASE * 0.62, dur: RELEASE * 0.24, pos: [0, 0], size: W * 0.55,
      color: 'accent', color2: 'core', glow: 1, alpha: keys([0, 0], [0.35, 0.95], [1, 0]), p: { power: 1.4 },
    });
  }

  // ---- Sound & camera feel
  fx.sound('rise', { volume: 0.65 });
  fx.sound('portal', { at: OPEN * 0.5, loop: true, volume: 0.75, pitch: 1.15 });
  fx.sound('whoosh', { when: 'stop', volume: 0.65, pitch: 1.25 });
  if (!calm) {
    fx.feel({ shake: 0.05, zoom: 0.015 });
    fx.feel({ when: 'stop', shake: 0.04 });
  }
}

export default defineEffect({
  id: 'beam.tractor',
  title: 'Tractor beam',
  category: 'beam',
  use: 'A widening cone of light projects downward from above to lift objects or characters from a bright floor circle; place at the overhead emitter and stop when the pull ends.',
  find: {
    en: ['tractor beam', 'abduction beam', 'ufo beam', 'lift beam', 'gravity beam', 'pull beam', 'levitate', 'beam cone', 'absorb beam'],
    zh: ['牵引光束', '牵引波束', '引力光束', '飞碟光束', '吸取光束', '悬浮光柱'],
  },
  events: ['absorb'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 2.15,
  center: [0, -1.4],
  extentMax: 4.0,
  elemental: true,
  params: {
    width: { default: 1.1, min: 0.55, max: 1.9, about: 'Radius of the tractor cone and bright ring at the floor, in units; 1.1 frames a character.' },
    height: { default: 2.8, min: 1.6, max: 4.2, about: 'Distance from the overhead emitter at the origin down to the floor circle, in units.' },
    liftSpeed: { default: 1, min: 0.5, max: 1.6, about: 'How fast the horizontal rings, motes and debris rise up the cone; 0.5 is a gentle float, 1.6 a brisk pull.' },
    rings: { default: 4, min: 2, max: 7, about: 'Number of horizontal rings travelling upward inside the cone; rounded to a whole number.' },
    ringWidth: { default: 1, min: 0.5, max: 2, about: 'Thickness of the rising horizontal rings and the bright floor ring.' },
    rays: { default: 0.85, min: 0, max: 1.4, about: 'Strength of the inner rays streaming down inside the cone; 0 for none.' },
    motes: { default: 14, min: 0, max: 36, about: 'Glowing motes rising and swaying inside the beam per second; 0 for none.' },
    debris: { default: 7, min: 0, max: 20, about: 'Small tumbling debris shards lifted from the floor per second; 0 for none.' },
  },
  variants: {
    abduction: {
      about: 'Classic alien saucer beam: vivid emerald green, wide floor circle, tall reach and dense rising rings.',
      colors: ['#3dff9a', '#0e8f58', '#d9ff70'],
      params: { width: 1.5, height: 3.5, rings: 6, motes: 24 },
    },
    cargo: {
      about: 'Heavy industrial tether: amber-orange beam with thick rings, slow pull and heavy rising debris.',
      colors: ['#ff9829', '#b84208', '#ffe67a'],
      params: { liftSpeed: 0.6, ringWidth: 1.7, debris: 18, rays: 1.2 },
    },
    arcane: {
      about: 'Mystical levitation cone: violet-magenta beam with diamond motes, soft rays and no debris.',
      colors: ['#c05cff', '#5c18b8', '#ff85d8'],
      shapes: { mote: 'diamond' },
      params: { motes: 28, rays: 0.4 },
      parts: { debris: { off: true } },
    },
    compact: {
      about: 'A short, tight tractor beam for lifting a single item or drone, with a lighter hum.',
      params: { width: 0.65, height: 1.8, rings: 3, motes: 8, debris: 4 },
      volume: 0.7,
      shake: 0.5,
    },
    overdrive: {
      about: 'High-power salvage beam: fast upward pull, dense thick rings, strong inner rays and heavier shake.',
      speed: 1.35,
      params: { liftSpeed: 1.5, rings: 6, ringWidth: 1.5, rays: 1.35, motes: 30, debris: 16 },
      shake: 2,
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
