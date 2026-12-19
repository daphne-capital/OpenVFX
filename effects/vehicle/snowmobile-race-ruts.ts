import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { snowStartRuts, startGateLamps } from '../../shapes/vehicle-snowmobile-race-ruts.ts';

type Param =
  | 'lampCount'
  | 'lampGap'
  | 'holdTime'
  | 'gateWidth'
  | 'snowCount'
  | 'snowHeight'
  | 'sprayCount'
  | 'rutCount';

const DURATION = 1.25;
const GO_AT = 0.52;
const UP = Math.PI / 2;

/**
 * Shared builder for normal and reduced-motion plays. `calm` softens the launch snow kick, removes camera shake,
 * and keeps the left-to-right lamp countdown, green go flash and sounds crisp and readable.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const W = fx.p.gateWidth * k;
  const lamps = Math.round(fx.p.lampCount);
  const gap = fx.p.lampGap;
  const hold = fx.p.holdTime;
  const snowH = fx.p.snowHeight * k;
  const ruts = Math.round(fx.p.rutCount);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const puffBase = 1 / Math.sqrt(chunk);
  const lightSoft = soft && fx.look.backdrop === 'light';
  const snowCore: Role = lightSoft ? 'accent' : 'core';

  // The first lamp starts lit. Reserve the last socket for the launch cue.
  const lampStep = (GO_AT * 0.94) / (lamps - 0.85);
  const lampsOffAt = GO_AT + hold;
  const gantryDur = Math.min(DURATION - 0.06, lampsOffAt + 0.18);

  // ---- 1. Overhead Start-Gate Lamp Gantry (`gantry`).
  const gantryOpen = flat
    ? keys([0, 0.55], [0.08, 1], [0.8, 1], [0.91, 0.36], [0.92, 0], [1, 0])
    : keys([0, 0.6], [0.1, 1], [0.85, 1], [1, 0.85]);
  fx.shape(startGateLamps, {
    name: 'gantry', pos: [0, 0.72], dur: gantryDur, size: [W * 1.12, 0.88 * k],
    color: 'primary', color2: 'secondary', color3: 'accent', glow: soft ? 0.88 : 0,
    alpha: flat ? 1 : keys([0, 0.5], [0.06, 1], [0.82, 1], [1, 0]),
    p: {
      count: lamps,
      gap,
      progress: (u) => (u * gantryDur) / lampStep,
      go: (u) => (u * gantryDur >= GO_AT ? 1 : 0),
      dark: (u) => (u * gantryDur >= lampsOffAt ? 1 : 0),
      open: gantryOpen,
    },
  });

  // ---- 2. Packed Snow Starting Line & Parallel Race Ruts (`ruts`).
  const rutsDur = DURATION - 0.08;
  const rutsOpen = flat
    ? keys([0, 0.55], [0.08, 1], [0.78, 1], [0.89, 0.38], [0.9, 0], [1, 0])
    : keys([0, 0.65], [0.1, 1], [0.85, 1], [1, 0.9]);
  fx.shape(snowStartRuts, {
    name: 'ruts', pos: [0, -0.52], dur: rutsDur, size: [W * 1.14, 0.82 * k],
    color: 'primary', color2: 'secondary', color3: 'accent', glow: soft ? 0.32 : 0,
    alpha: flat ? 1 : keys([0, 0.45], [0.07, 1], [0.75, 1], [1, 0]),
    p: {
      ruts,
      carve: (u) => ease.outCubic(Math.min(1, Math.max(0, (u * rutsDur - GO_AT) / 0.3))),
      open: rutsOpen,
    },
  });

  // ---- 3. Launch Snow Fan / Rooster-Tail Powder Plumes (`roosterTail`): kicks up when the last lamp turns green.
  const launchDur = DURATION - GO_AT - 0.06;
  fx.sprites({
    name: 'roosterTail', sprite: 'puff', at: GO_AT, emit: calm ? 0.14 : 0.09,
    count: fx.p.snowCount * n,
    life: [Math.max(0.28, launchDur * 0.55), Math.max(0.38, launchDur * 0.82)],
    from: { shape: 'line', from: [-W * 0.8, -0.34], to: [W * 0.8, -0.34] },
    dir: UP, spread: calm ? 1.15 : 1.75,
    speed: calm ? [1.5 * snowH, 2.6 * snowH] : [2.6 * snowH, 4.6 * snowH],
    drag: 3.3,
    gravity: (calm ? 3.0 : 5.4) * snowH,
    size: [0.27 * puffBase, 0.44 * puffBase],
    sizeOver: flat
      ? keys([0, 0.48], [0.2, 1.12], [0.68, 0.62], [0.72, 0])
      : keys([0, 0.35], [0.22, 1.18], [1, 0.32]),
    rot: [0, 6.28],
    spin: calm ? [-0.8, 0.8] : [-2.4, 2.4],
    alpha: soft ? 0.9 : 1,
    alphaOver: flat ? fade(0, 0) : fade(0.08, 0.46),
    color: [snowCore, 'primary', 'secondary', 'secondary'],
    glow: soft ? 0.5 : 0,
  });

  // ---- 4. Track-Lug Ice Spray & Snow Crystals (`spray`): crisp high-speed launch fan.
  if (fx.p.sprayCount >= 1) {
    const sparkSize = pix ? [0.066, 0.095] as const : [0.06, 0.1] as const;
    fx.sprites({
      name: 'spray', sprite: 'spark', at: GO_AT, emit: calm ? 0.12 : 0.08,
      count: fx.p.sprayCount * n,
      life: [Math.max(0.24, launchDur * 0.48), Math.max(0.36, launchDur * 0.78)],
      from: { shape: 'line', from: [-W * 0.84, -0.32], to: [W * 0.84, -0.32] },
      dir: UP, spread: calm ? 1.25 : 1.95,
      speed: calm ? [2.1 * snowH, 3.4 * snowH] : [3.6 * snowH, 5.8 * snowH],
      drag: 4.5,
      gravity: (calm ? 3.8 : 7.0) * snowH,
      size: sparkSize,
      aspect: calm ? [1.7, 2.8] : [2.3, 4.0],
      sizeOver: flat
        ? keys([0, 0.55], [0.18, 1], [0.68, 0.58], [0.72, 0])
        : keys([0, 0.4], [0.16, 1], [1, 0.18]),
      alphaOver: flat ? fade(0, 0) : fade(0.06, 0.38),
      color: [snowCore, 'accent', 'primary'],
      glow: 1,
    });
  }

  // ---- 5. Twin Launch Powder Wake Arcs (`tracks`): bold rooster-tail ribbons arcing outward at launch.
  const wakeDur = Math.min(0.42, launchDur * 0.68);
  const wakeW = (0.13 + 0.04 * snowH) * (flat ? Math.sqrt(chunk) : 1);
  for (const side of [-1, 1] as const) {
    fx.ribbon({
      name: 'tracks', at: GO_AT + 0.01, dur: wakeDur,
      path: (s, u) => {
        const arc = ease.outCubic(u);
        const x = side * (W * (0.26 + 0.48 * s) + 0.42 * snowH * arc * s);
        const y = -0.34 + Math.sin(s * Math.PI * 0.82) * (0.98 * snowH * (0.62 + 0.38 * arc));
        return [x, y];
      },
      head: ramp(0.2, 1, ease.outCubic),
      tail: ramp(0, 1, ease.inCubic),
      width: flat
        ? keys([0, wakeW * 0.45], [0.2, wakeW], [0.76, wakeW * 0.48], [0.9, 0], [1, 0])
        : keys([0, wakeW * 0.35], [0.22, wakeW], [0.74, wakeW * 0.32], [0.92, 0], [1, 0]),
      taper: (s) => Math.sin(s * Math.PI),
      color: ['secondary', 'accent', snowCore],
      alpha: flat ? keys([0, 1], [0.899, 1], [0.9, 0]) : fall(0.45, ease.out),
      glow: soft ? 0.88 : 0,
      segments: 14,
    });
  }

  // ---- 6. Gantry Countdown & Launch Light, Feel & Sound.
  fx.light({
    name: 'light', pos: [0, 0.4], dur: Math.min(DURATION - 0.04, lampsOffAt + 0.12), color: 'primary',
    intensity: (u) => {
      const t = u * Math.min(DURATION - 0.04, lampsOffAt + 0.12);
      if (t < GO_AT) return 0.45 + 0.65 * (t / GO_AT);
      if (t < lampsOffAt) return calm ? 1.1 : 1.7;
      return Math.max(0, 1 - (t - lampsOffAt) / 0.12) * 0.8;
    },
    radius: W * 2.4,
  });
  fx.feel(calm ? { hitstop: 0 } : { at: GO_AT, shake: 0.14, zoom: 0.02 });
  // Stepped styles show the midpoint of each frame, but audio runs on the unstepped clock.
  const fps = fx.look.theme.fps;
  for (let i = 0; i < lamps - 1; i++) {
    const onset = i * lampStep;
    const at = fps > 0 ? Math.ceil(onset * fps - 0.5) / fps : onset;
    const rise = i / (lamps - 2);
    fx.sound('pop', { at, volume: 0.38 + 0.08 * rise, pitch: 0.92 + 0.24 * rise });
  }
  fx.sound('sparkle', { at: GO_AT, volume: 0.58, pitch: 1.38 });
  fx.sound('whoosh', { at: GO_AT + 0.01, volume: 0.72, pitch: 0.95 });
}

export default defineEffect({
  id: 'vehicle.snowmobile-race-ruts',
  title: 'Snowmobile Race Ruts',
  category: 'vehicle',
  kind: 'lamprow',
  source: 'snowmobile-race-ruts/snowmobile-start-gate-lamp-count',
  use: 'A snowmobile race starting gate counts down its row of overhead lamps from left to right and kicks up a fan of pale snow across the packed ruts on green: play on the starting line.',
  find: {
    en: ['snowmobile', 'start gate', 'race start', 'countdown lamps', 'snow ruts', 'rooster tail', 'snow launch', 'winter race', 'green light'],
    zh: ['雪地摩托', '起跑灯', '雪道车辙', '发车倒计时', '雪花喷射', '竞速起跑'],
  },
  events: ['level.start', 'dash'],
  timing: 'once',
  duration: DURATION,
  extent: 2.35,
  center: [0, 0.05],
  // At max params (gateWidth 2.1, snowHeight 1.65, sprayCount 36) the gantry, snow fan and spray reach ~2.9 units.
  extentMax: 3.1,
  elemental: true,
  params: {
    lampCount: { default: 4, min: 3, max: 6, about: 'Number of starting-gate lamps lighting one at a time from left to right; rounded to a whole number.' },
    lampGap: { default: 1.0, min: 0.6, max: 1.5, about: 'Horizontal spacing between adjacent lamps along the overhead gantry.' },
    holdTime: { default: 0.24, min: 0.08, max: 0.42, about: 'How long the final green launch lamp holds lit before every lamp snaps dark, in seconds.' },
    gateWidth: { default: 1.45, min: 0.85, max: 2.1, about: 'Half-width of the overhead starting gantry and snow-packed line in units.' },
    snowCount: { default: 18, min: 4, max: 36, about: 'How many billowing snow puffs kick up in the launch fan behind the starting line.' },
    snowHeight: { default: 1.0, min: 0.5, max: 1.65, about: 'Launch power and arc height of the kicked-up snow fan and ice spray.' },
    sprayCount: { default: 16, min: 0, max: 36, about: 'How many crisp snow crystals and ice sparks spray out on launch; 0 for none.' },
    rutCount: { default: 4, min: 2, max: 6, about: 'Number of parallel snowmobile track ruts carved across the starting strip; rounded to a whole number.' },
  },
  variants: {
    snowcross: {
      about: 'Classic stadium snowcross start: warm amber countdown lamps flipping to vivid green over a huge powder fan.',
      colors: ['#ffaa24', '#2a3d5e', '#3bff7c', '#f5fff8'],
      params: { lampCount: 5, snowCount: 28, snowHeight: 1.35, sprayCount: 28, rutCount: 5 },
      shake: 1.6,
    },
    blizzardStart: {
      about: 'Night race in a fierce blizzard: icy cyan-blue lamps over deep snow ruts with a tall whiteout kick.',
      colors: ['#68d4ff', '#1b3566', '#e0f7ff', '#ffffff'],
      params: { gateWidth: 1.85, snowCount: 32, snowHeight: 1.5, sprayCount: 30, holdTime: 0.34 },
    },
    quickHeat: {
      about: 'A snappy three-lamp sprint heat: tight gantry, brief green hold and compact powder kick with no ice spray.',
      scale: 0.82,
      speed: 1.25,
      params: { lampCount: 3, lampGap: 0.75, holdTime: 0.12, snowCount: 10, sprayCount: 0 },
      parts: { spray: { off: true } },
    },
    duskHillclimb: {
      about: 'Dusk mountain hillclimb: wide six-lamp crimson-gold gantry launching heavy snow plumes across six carved ruts.',
      colors: ['#ff5c38', '#4f1e42', '#ffe047', '#fff8e0'],
      params: { lampCount: 6, lampGap: 1.25, gateWidth: 1.9, rutCount: 6, snowCount: 26, snowHeight: 1.3 },
      speed: 0.9,
    },
    iceOval: {
      about: 'Fast frozen-lake oval track: four closely spaced lamps kicking up razor-sharp ice crystal shards with light powder.',
      colors: ['#a0e8ff', '#274c78', '#52ffda', '#ffffff'],
      params: { lampCount: 4, lampGap: 0.72, snowCount: 6, sprayCount: 34, snowHeight: 1.4, rutCount: 3 },
      speed: 1.15,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
