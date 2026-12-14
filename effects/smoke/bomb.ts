import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { smokeCloud } from '../../shapes/smoke-cloud.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'radius' | 'opacity' | 'height' | 'churn' | 'puffs' | 'gush' | 'puffSize' | 'popSize';

const UP = Math.PI / 2;
// Two seconds: exact whole number of frames at 15 fps (30) and 12 fps (24), so stepped themes loop cleanly.
const PERIOD = 2;
// Opening gush finishes at 0.6 s and hands off seamlessly to the standing cloud.
const OPEN = 0.6;
// Release: thins from the edges and drifts away over 1.5 s.
const RELEASE = 1.5;
const ROOM = 1.2;

/** Both normal and reduced-motion versions share one builder so they stay in step. */
function make(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const k = Math.sqrt(fx.intensity);
  const R = fx.p.radius;
  const rScale = R / 2;
  const H = fx.p.height;
  const op = fx.p.opacity;
  const churn = calm ? 0 : fx.p.churn;
  const puffS = fx.p.puffSize * (soft ? 1.22 : 1 / Math.sqrt(chunk));
  const popS = fx.p.popSize * (0.86 + 0.14 * k);
  const cloudPos: readonly [number, number] = [0, 0.36 * R * H];
  const cloudHalfW = 1.24 * R;
  const cloudHalfH = 0.96 * R * H;

  // ---- 1. Canister pop: brief flash, tight floor ring and ignition light (0..0.22 s).
  if (soft) {
    fx.shape(glow, {
      name: 'pop', loop: false, at: 0, dur: 0.18,
      pos: [0, 0.16], size: 0.7 * popS, color: 'accent', color2: 'core', glow: 1,
      alpha: fall(0.05, ease.out), p: { radius: 0.92, power: 2 },
    });
  } else {
    fx.shape(disc, {
      name: 'pop', loop: false, at: 0, dur: 0.15,
      pos: [0, 0.16], size: (u) => 0.42 * popS * keys([0, 0.4], [0.25, 1], [0.92, 0], [1, 0])(u),
      color: 'accent', color2: 'core', glow: 0.1,
      alpha: keys([0, 1], [0.91, 1], [0.94, 0]),
      p: { radius: 0.74, hole: -0.25, bloom: 0 },
    });
  }
  const popRingHalf = 0.48 * popS * ROOM;
  if (flat) {
    const band = pix ? 0.18 : 0.12 * Math.sqrt(chunk);
    fx.shape(solidRing, {
      name: 'pop', loop: false, space: 'ground', at: 0, dur: 0.16,
      pos: [0, 0.2], size: popRingHalf, color: 'accent', color2: 'core', glow: 0,
      p: {
        radius: ramp(0.16 / ROOM, 0.84 / ROOM, ease.outCubic),
        width: keys([0, band / ROOM], [0.55, band * 0.65 / ROOM], [0.85, 0], [1, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'pop', loop: false, space: 'ground', at: 0, dur: 0.18,
      pos: [0, 0.2], size: popRingHalf, color: 'accent', color2: 'core', glow: 0.6,
      alpha: fall(0.1, ease.out),
      p: {
        radius: ramp(0.16 / ROOM, 0.84 / ROOM, ease.outCubic),
        width: ramp(0.12 / ROOM, 0.03 / ROOM, ease.out),
        bloom: 0.6,
      },
    });
  }
  fx.light({
    name: 'pop', loop: false, at: 0, dur: 0.24, pos: [0, 0.18], color: 'accent',
    intensity: fall(0, ease.out), radius: 1.8 + 0.6 * popS,
  });

  // ---- 2. The main rounded billowing cloud:
  //         Intro grows smoothly from canister core into exact standing cloud state at OPEN (0.6 s).
  const introPhase = (u: number): number => (calm ? 0 : -0.18 * (1 - u) * (1 - u));
  fx.shape(smokeCloud, {
    name: 'cloud', loop: false, at: 0.04, dur: OPEN - 0.04,
    pos: (u) => [0, cloudPos[1] * (0.14 + 0.86 * ease.outCubic(u))],
    size: [cloudHalfW, cloudHalfH],
    color: 'primary', color2: 'secondary', color3: 'dark', glow: 0,
    alpha: flat ? 1 : fade(0.14, 0),
    p: {
      scale: (u) => 0.18 + 0.82 * ease.outCubic(u),
      density: op,
      churn,
      turn: 0,
      phase: introPhase,
      thin: 0.001,
    },
  });

  // Standing cloud: loops seamlessly every 2 s; on stop, `close.p.thin` erodes inward from the edges over 1.5 s.
  fx.shape(smokeCloud, {
    name: 'cloud', at: OPEN,
    pos: cloudPos,
    size: [cloudHalfW, cloudHalfH],
    color: 'primary', color2: 'secondary', color3: 'dark', glow: 0,
    p: {
      scale: 1,
      density: op,
      churn,
      turn: calm ? 0 : 1,
      phase: 0,
      thin: 0.001,
    },
    close: {
      size: keys([0, 1], [0.28, 1.04], [0.9, 0.65], [0.95, 0], [1, 0]),
      alpha: flat ? keys([0, 1], [0.9, 1], [0.94, 0]) : keys([0, 1], [0.72, 0.74], [0.95, 0], [1, 0]),
      p: {
        thin: (e) => 1 + 999 * ease.in(Math.min(1, e / 0.93)),
      },
    },
  });

  // Soft-edge themes use soft feathered discs for velvety smoke billows; flat themes use the themed puff mark.
  const puffMark = soft ? 'disc' : 'puff';

  // ---- 3. Opening gush: dense puffs blast out along the floor and curl upward over the growing cloud (0.02..0.68 s).
  fx.sprites({
    name: 'gush', loop: false, sprite: puffMark, at: 0.02, emit: 0.2, count: fx.p.gush * fx.intensity,
    life: [0.42, 0.62],
    from: { shape: 'box', w: 0.72 * rScale, h: 0.2 * rScale, at: [0, 0.16] },
    dir: UP, spread: 2.95,
    speed: [2.4 * rScale, 4.7 * rScale],
    drag: 2.6,
    gravity: -0.55 * H,
    size: [0.3 * puffS * rScale, 0.54 * puffS * rScale],
    sizeOver: soft ? ramp(0.55, 1.2, ease.outCubic) : keys([0, 0.35], [0.28, 1], [0.78, 0.82], [1, 0]),
    rot: [-3, 3], spin: calm ? [-0.3, 0.3] : [-1.2, 1.2],
    alpha: soft ? Math.min(0.46, 0.2 + 0.26 * op) : Math.min(1, 0.65 + 0.35 * op),
    alphaOver: fade(0.1, 0.42),
    color: ['accent', 'primary', 'secondary', 'dark'],
    glow: 0,
  });

  // ---- 4. Curling outer puffs around the dome while holding (max life 1.0 divides PERIOD = 2 cleanly).
  const shrinkOut = {
    size: keys([0, 1], [0.58, 0]),
    alpha: flat ? keys([0, 1], [0.56, 1], [0.58, 0]) : keys([0, 1], [0.58, 0]),
  };
  fx.sprites({
    name: 'puffs', sprite: puffMark, at: 0.35, rate: fx.p.puffs * fx.intensity,
    life: [0.65, 1],
    from: { shape: 'box', w: 1.55 * R, h: 0.82 * R * H, at: [0, 0.42 * R * H] },
    dir: UP, spread: 1.9,
    speed: [0.22 * rScale, 0.62 * rScale],
    drag: 1.8,
    gravity: -0.45 * H,
    wobble: { amp: calm ? 0.04 : 0.2 * churn, freq: 0.9 },
    size: [0.36 * puffS * rScale, 0.6 * puffS * rScale],
    sizeOver: soft ? ramp(0.65, 1.25, ease.outCubic) : keys([0, 0.3], [0.22, 1], [0.76, 0.85], [1, 0]),
    rot: [-3, 3], spin: calm ? [-0.2, 0.2] : [-0.9 * churn, 0.9 * churn],
    alpha: soft ? Math.min(0.42, 0.18 + 0.24 * op) : Math.min(1, 0.52 + 0.4 * op),
    alphaOver: fade(0.22, 0.42),
    color: ['primary', 'accent', 'secondary', 'dark'],
    glow: 0,
    close: shrinkOut,
  });

  // On stop: soft outer-rim wisps peel off the thinning cloud and drift upward & away over the 1.5 s release.
  fx.sprites({
    name: 'puffs', when: 'stop', sprite: puffMark, at: 0, emit: 0.32,
    count: Math.round(fx.p.puffs * 0.6 * fx.intensity),
    life: [0.55, 0.92],
    from: { shape: 'arc', r: 0.72 * R * Math.min(1.15, H), a0: 0.05, a1: Math.PI - 0.05, at: [0, 0.22 * R * H] },
    dir: UP, spread: 1.5,
    speed: [0.38 * rScale, 0.92 * rScale],
    drag: 1.15,
    gravity: -0.78 * H,
    wobble: { amp: calm ? 0.04 : 0.22, freq: 0.8 },
    size: [0.28 * puffS * rScale, 0.46 * puffS * rScale],
    sizeOver: soft ? ramp(0.7, 1.35, ease.outCubic) : keys([0, 0.55], [0.22, 1], [0.68, 0.5], [0.94, 0], [1, 0]),
    rot: [-3, 3], spin: calm ? [-0.2, 0.2] : [-0.7, 0.7],
    alpha: soft ? Math.min(0.32, 0.12 + 0.2 * op) : Math.min(0.9, 0.44 + 0.36 * op),
    alphaOver: fade(0.14, 0.55),
    color: ['secondary', 'dark', 'primary'],
    glow: 0,
  });

  // ---- 5. Rolling floor smoke hugging the base of the cloud along the ground (never detaching below it).
  fx.sprites({
    name: 'floorRoll', space: 'ground', sprite: puffMark, at: 0.15, rate: fx.p.puffs * 0.5 * fx.intensity,
    life: [0.7, 1],
    from: { shape: 'box', w: 1.6 * R, h: 0.24 * R, at: [0, 0.08 * R] },
    dir: UP, spread: 2.2,
    speed: [0.25 * rScale, 0.62 * rScale],
    drag: 2.2,
    gravity: -0.22,
    size: [0.32 * puffS * rScale, 0.54 * puffS * rScale],
    sizeOver: soft ? ramp(0.65, 1.2, ease.outCubic) : keys([0, 0.35], [0.24, 1], [0.76, 0.78], [1, 0]),
    rot: [-3, 3], spin: calm ? 0 : [-0.65, 0.65],
    alpha: soft ? Math.min(0.36, 0.14 + 0.22 * op) : Math.min(1, 0.45 + 0.38 * op),
    alphaOver: fade(0.2, 0.42),
    color: ['secondary', 'dark', 'primary'],
    glow: 0,
    close: shrinkOut,
  });

  // Subtle camera bump on the canister pop.
  fx.feel({ at: 0, shake: 0.08 });

  // Audio: canister pop, opening hiss, low continuous hiss while holding, soft clearing breeze on stop.
  fx.sound('pop', { at: 0, volume: 0.55, pitch: 0.9 });
  fx.sound('whoosh', { at: 0.04, volume: 0.5, pitch: 0.68 });
  fx.sound('rain', { at: 0.14, loop: true, volume: 0.18, pitch: 0.52 });
  fx.sound('whoosh', { when: 'stop', volume: 0.28, pitch: 0.72 });
}

export default defineEffect({
  id: 'smoke.bomb',
  title: 'Smoke bomb',
  category: 'smoke',
  use: 'A canister pops into a thick, churning smoke cloud that hides an area until the game calls stop() to let it thin and drift away.',
  find: {
    en: ['smoke bomb', 'smoke grenade', 'smokescreen', 'smoke cloud', 'stealth cover', 'ninja smoke', 'concealment cloud'],
    zh: ['烟雾弹', '烟幕', '烟雾遮蔽', '忍术烟雾', '浓烟'],
  },
  events: [],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.08,
  extent: 2.8,
  center: [0, 0.85],
  extentMax: 5.8,
  source: 'teleportation/smoke-bomb-vanish',
  params: {
    radius: { default: 2, min: 1.1, max: 3.2, about: 'Half-width of the rounded smoke cloud in units; 2 makes a cloud about 4 units across.' },
    opacity: { default: 0.92, min: 0.4, max: 1, about: 'Thickness and opacity of the cloud centre; 0.4 is a hazy veil, 1 is dense cover.' },
    height: { default: 1, min: 0.65, max: 1.4, about: 'How tall the rounded smoke dome piles up relative to its width.' },
    churn: { default: 1, min: 0, max: 2.2, about: 'How strongly the smoke lobes roll and curl along the edges; 0 holds the cloud still.' },
    puffs: { default: 14, min: 0, max: 32, about: 'Curling outer smoke puffs emitted per second while holding (0 leaves only the core cloud with no outer puffs or floor roll).' },
    gush: { default: 18, min: 4, max: 36, about: 'Dense puffs gushing outward from the canister when it first pops.' },
    puffSize: { default: 1, min: 0.55, max: 1.6, about: 'Size multiplier for the billowing smoke puffs around the cloud.' },
    popSize: { default: 1, min: 0.4, max: 1.8, about: 'Size of the initial canister pop flash and floor ring at ignition.' },
  },
  variants: {
    tactical: {
      about: 'A dense military grey-white smokescreen: wide, opaque cover with a heavy opening gush.',
      colors: ['#c4ced6', '#697580', '#eef4f8'],
      params: { radius: 2.5, opacity: 1, gush: 28, puffs: 18 },
    },
    ninja: {
      about: 'A brisk violet stealth vanish bomb: loud ignition pop, compact churning cloud and fast timing.',
      colors: ['#8c6ac4', '#31204f', '#dfd0f8'],
      speed: 1.3,
      params: { radius: 1.55, popSize: 1.55, churn: 1.7, gush: 24 },
    },
    signal: {
      about: 'A bright orange rescue or airstrike signal plume: tall, narrow, vigorously churning column of smoke.',
      colors: ['#ff6836', '#a82210', '#ffd2b3'],
      params: { radius: 1.5, height: 1.38, churn: 1.9, puffs: 24 },
    },
    haze: {
      about: 'A thin, calm concealment veil: semi-sheer mist with slow churn, sparse small puffs and no floor roll.',
      params: { opacity: 0.45, churn: 0.4, puffs: 6, puffSize: 0.72 },
      parts: { floorRoll: { off: true } },
    },
    chimney: {
      about: 'A massive dark charcoal ash cloud: wide, towering, heavy slow-rolling billows.',
      colors: ['#7a828c', '#2b3038', '#bec6cf'],
      speed: 0.78,
      params: { radius: 3, height: 1.3, puffSize: 1.4, puffs: 26, gush: 30 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
