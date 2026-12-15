import { bump, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { clocheDome, servingPlatter } from '../../shapes/ambient-room-service-cloche-reveal.ts';

type Params =
  | 'liftHeight'
  | 'rimGlint'
  | 'liftSpeed'
  | 'domeSize'
  | 'tiltAngle'
  | 'steamAmount'
  | 'sparkles'
  | 'ringSpread';

const UP = Math.PI / 2;
const DURATION = 1.8;
const ROOM = 1.25;

/** Shared builder for normal and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const liftH = fx.p.liftHeight;
  const glint = fx.p.rimGlint;
  const speed = fx.p.liftSpeed;
  const domeR = fx.p.domeSize;
  const tiltMax = calm ? fx.p.tiltAngle * 0.35 : fx.p.tiltAngle;
  const ringR = fx.p.ringSpread * domeR;
  const n = fx.intensity;
  const k = Math.sqrt(n);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const softBoost = soft ? 1.45 : 1;
  const seedShift = (fx.rand.next() - 0.5) * 0.25;

  // Phase timings strictly inside DURATION (1.8 s): rest -> hinged rise & tilt -> reveal crest -> clean exit.
  const liftStart = 0.14;
  const liftDur = Math.min(0.88, Math.max(0.36, 0.68 / speed));
  const liftEnd = liftStart + liftDur;
  const revealAt = liftStart + liftDur * 0.4;
  const clearStart = Math.min(1.28, liftEnd + 0.32);
  const clearEnd = 1.66;

  const plateY = -0.52 * domeR;
  const plateQuad = domeR / 0.72;
  const domeQuad = domeR / 0.64;
  const restDomeY = plateY + 0.24 * domeR;

  // Smooth rise and exit envelopes.
  const liftProgress = (t: number): number => {
    if (t <= liftStart) return 0;
    if (t >= liftEnd) return 1;
    return ease.inOut((t - liftStart) / liftDur);
  };
  const exitScale = (t: number): number => {
    if (t < 0.12) return 0.45 + 0.55 * ease.outCubic(t / 0.12);
    if (t <= clearStart) return 1;
    if (t >= clearEnd) return 0;
    const s = 1 - ease.in((t - clearStart) / (clearEnd - clearStart));
    return flat && s < 0.28 ? 0 : s;
  };
  const exitAlpha = (t: number): number => {
    if (flat) return 1;
    if (t <= clearStart) return 1;
    if (t >= clearEnd) return 0;
    return 1 - ease.in((t - clearStart) / (clearEnd - clearStart));
  };

  // ---- 1. Hotel serving platter (`platter`): sits steady at the base and warms brightly as the cloche uncovers it.
  fx.shape(servingPlatter, {
    name: 'platter',
    dur: DURATION,
    pos: [0, plateY],
    size: (u) => plateQuad * exitScale(u * DURATION),
    color: 'accent',
    color2: 'secondary',
    color3: 'core',
    glow: soft ? 0.3 : 0,
    alpha: (u) => exitAlpha(u * DURATION),
    p: {
      rx: 0.72,
      ry: 0.22,
      uncover: (u) => liftProgress(u * DURATION),
      rimGlint: glint,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2. Soft reveal shimmer ring (`ring`): foreshortened horizontal ellipse matching the platter rim perspective.
  const ringDur = Math.min(0.52, Math.max(0.3, clearEnd - revealAt - 0.08));
  if (flat) {
    fx.shape(solidRing, {
      name: 'ring',
      at: revealAt,
      dur: ringDur,
      pos: [0, plateY + 0.03],
      size: [ringR * 1.32, ringR * 0.44],
      color: 'accent',
      color2: 'core',
      glow: 0,
      p: { radius: ramp(0.38, 0.94, ease.outCubic), width: ramp(0.15 * chunk, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'ring',
      at: revealAt,
      dur: ringDur,
      pos: [0, plateY + 0.03],
      size: [ringR * 1.28 * ROOM, ringR * 0.44 * ROOM],
      color: 'accent',
      color2: 'core',
      glow: 0.9,
      alpha: keys([0, 0.2], [0.22, 0.94], [1, 0]),
      p: { radius: ramp(0.34 / ROOM, 0.92 / ROOM, ease.outCubic), width: ramp(0.14 / ROOM, 0.035 / ROOM, ease.out) },
    });
    fx.shape(glow, {
      name: 'ring',
      at: revealAt,
      dur: Math.min(0.48, ringDur),
      pos: [0, plateY + 0.14 * domeR],
      size: [domeR * 1.18, domeR * 0.56],
      color: 'accent',
      color2: 'core',
      glow: 0.9,
      alpha: (u) => (calm ? 0.3 : 0.55) * bump(0.25)(u),
      p: { power: 1.6 },
    });
  }

  // ---- 3. Warm aroma steam curls (`steam`): buoyant puffs lifting out from beneath the rising dome (negative gravity).
  if (fx.p.steamAmount > 0) {
    const steamAt = liftStart + liftDur * 0.18;
    const steamEmit = Math.min(0.74, Math.max(0.32, clearStart - steamAt - 0.06));
    const steamMaxLife = Math.min(0.56, Math.max(0.26, clearEnd - steamAt - steamEmit));
    const liftMult = calm ? 0.5 : 1;
    fx.sprites({
      name: 'steam',
      sprite: 'puff',
      at: steamAt,
      count: fx.p.steamAmount * n,
      emit: steamEmit,
      life: [steamMaxLife * 0.62, steamMaxLife],
      from: { shape: 'box', w: domeR * 0.98, h: 0.18 * domeR, at: [0, plateY + 0.16 * domeR] },
      dir: UP,
      spread: 0.65,
      speed: [0.42 * liftMult, 0.95 * liftMult],
      gravity: -1.9 * liftMult,
      drag: 0.95,
      size: [0.16 * softBoost, 0.28 * softBoost],
      sizeOver: pix ? keys([0, 0.35], [0.22, 1], [0.72, 0.85], [1, 0]) : keys([0, 0.3], [0.25, 1], [1, 0.2]),
      alphaOver: pix ? undefined : fade(0.14, 0.4),
      wobble: calm ? undefined : { amp: 0.11, freq: 2.1 },
      color: ['core', 'secondary', 'primary'],
      glow: soft ? 0.68 : 0.05,
    });
  }

  // ---- 4. Rising Pewter Cloche Dome (`cloche`): climbs smoothly, tilts back on its hinge, catches the lamp, then clears.
  const domePos = (u: number): [number, number] => {
    const t = u * DURATION;
    const p = liftProgress(t);
    const sc = exitScale(t);
    // Hinged arc: stays seated flush on the platter during arrival, then climbs and swings slightly right as it tilts back.
    const tiltP = Math.max(0, (p - 0.22) / 0.78);
    const x = (calm ? 0.18 : 0.34) * domeR * ease.inOut(tiltP);
    const seatedOffset = 0.24 * domeR * (t < liftStart ? sc : 1);
    const y = plateY + seatedOffset + liftH * p;
    return [x, y];
  };
  const domeRot = (u: number): number => {
    const t = u * DURATION;
    const p = liftProgress(t);
    const tiltP = Math.max(0, (p - 0.25) / 0.75);
    // Negative rotation tilts the right side down / dome face back cleanly on a right-side trolley hinge.
    return -tiltMax * ease.inOut(tiltP);
  };
  fx.shape(clocheDome, {
    name: 'cloche',
    dur: DURATION,
    pos: domePos,
    rot: domeRot,
    size: (u) => domeQuad * exitScale(u * DURATION),
    color: 'secondary',
    color2: 'primary',
    color3: 'core',
    glow: soft ? 0.42 : 0,
    alpha: (u) => exitAlpha(u * DURATION),
    p: {
      width: 0.64,
      height: 0.5,
      glintPos: (u) => {
        const p = liftProgress(u * DURATION);
        return -0.55 + seedShift + 1.15 * p;
      },
      rimGlint: glint,
      underLit: (u) => {
        const p = liftProgress(u * DURATION);
        return Math.sin(p * Math.PI) * 0.6 + p * 0.4;
      },
      solid: flat ? 1 : 0,
    },
  });

  // ---- 5. Rim-glint stars & buoyant chandelier sparkles (`sparkles`): twinkle along the rising rim and uncovered dish.
  if (fx.p.sparkles > 0) {
    const spAt = liftStart + 0.04;
    const spEmit = Math.min(0.8, Math.max(0.32, clearStart - spAt - 0.06));
    const spMaxLife = Math.min(0.46, Math.max(0.22, clearEnd - spAt - spEmit));
    const liftMult = calm ? 0.5 : 1;
    fx.sprites({
      name: 'sparkles',
      sprite: 'flare',
      at: spAt,
      count: fx.p.sparkles * 0.55 * k,
      emit: spEmit,
      life: [spMaxLife * 0.6, spMaxLife],
      from: { shape: 'box', w: domeR * 1.25, h: 0.35 * domeR + liftH * 0.45, at: [0.1 * domeR, restDomeY + liftH * 0.3] },
      speed: [0.12, 0.38],
      drag: 2.8,
      size: [0.11 * softBoost, 0.19 * softBoost],
      sizeOver: bump(0.3),
      alphaOver: pix ? undefined : bump(0.3),
      spin: calm ? 0 : [-2.4, 2.4],
      color: ['core', 'accent', 'primary'],
      glow: 1,
    });
    const moteEmit = Math.min(0.62, Math.max(0.25, clearEnd - revealAt - 0.44));
    const moteMaxLife = Math.min(0.44, Math.max(0.22, clearEnd - revealAt - moteEmit));
    fx.sprites({
      name: 'sparkles',
      sprite: 'mote',
      at: revealAt,
      count: fx.p.sparkles * 0.5 * n,
      emit: moteEmit,
      life: [moteMaxLife * 0.6, moteMaxLife],
      from: { shape: 'box', w: domeR * 1.15, h: 0.25 * domeR, at: [0, plateY + 0.2 * domeR] },
      dir: UP,
      spread: 0.6,
      speed: [0.42 * liftMult, 0.98 * liftMult],
      gravity: -2.1 * liftMult,
      drag: 0.65,
      size: [0.068 * softBoost, 0.118 * softBoost],
      sizeOver: pix ? keys([0, 0.4], [0.2, 1], [0.75, 0.85], [1, 0]) : keys([0, 0.3], [0.2, 1], [1, 0.18]),
      alphaOver: pix ? undefined : fade(0.1, 0.35),
      wobble: calm ? undefined : { amp: 0.08, freq: 2.5 },
      color: ['core', 'accent', 'primary'],
      glow: 0.95,
    });
  }

  // ---- 6. Tray settling glint flecks (`crumbs`): tiny bright rim flecks arcing downward as the cloche clears the plate.
  const fleckAt = revealAt * 0.95;
  const fleckEmit = 0.18;
  const fleckMaxLife = Math.min(0.38, Math.max(0.2, clearEnd - fleckAt - fleckEmit));
  fx.sprites({
    name: 'crumbs',
    sprite: 'spark',
    at: fleckAt,
    count: Math.max(6, Math.round((8 + glint * 5) * k)),
    emit: fleckEmit,
    life: [fleckMaxLife * 0.6, fleckMaxLife],
    from: { shape: 'line', from: [-domeR * 0.72, plateY + 0.08], to: [domeR * 0.72, plateY + 0.08] },
    dir: UP,
    spread: 1.8,
    speed: [calm ? 0.35 : 0.75, calm ? 0.75 : 1.55],
    gravity: 2.6,
    drag: 1.5,
    size: [0.058 * softBoost, 0.092 * softBoost],
    aspect: [1.5, 2.6],
    sizeOver: pix ? keys([0, 0.5], [0.2, 1], [1, 0]) : fall(0.35),
    alphaOver: pix ? undefined : fade(0.08, 0.4),
    color: ['core', 'accent', 'secondary'],
    glow: 0.9,
  });

  // ---- 7. Warm dining-lamp reveal light (`light`), soft metallic ring & chime sounds, gentle camera polish.
  fx.light({
    name: 'light',
    dur: clearEnd,
    pos: [0, plateY + 0.35 * domeR],
    color: 'accent',
    intensity: (u) => {
      const t = u * clearEnd;
      const rev = liftProgress(t);
      if (t <= clearStart) return 0.4 + 0.9 * rev;
      return 1.3 * (1 - ease.in((t - clearStart) / Math.max(0.05, clearEnd - clearStart)));
    },
    radius: domeR * 3.4,
  });

  fx.sound('sweep', { at: liftStart, volume: 0.4, pitch: 1.15 });
  fx.sound('sparkle', { at: revealAt, volume: 0.6, pitch: 1.25 });
  fx.sound('coin', { at: liftEnd, volume: 0.35, pitch: 1.35 });
  if (!calm) {
    fx.feel({ at: revealAt, zoom: 0.015 });
  }
}

export default defineEffect({
  id: 'ambient.room-service-cloche-reveal',
  title: 'Room Service Cloche Reveal',
  category: 'ambient',
  source: 'room-service-cloche-reveal/pewter-dome-slow-rise',
  use: 'A pewter serving cloche rises smoothly off a hotel platter on a hinged arc, catching the lamp along its rim while warm steam and sparkles unveil the dish beneath.',
  find: {
    en: [
      'room service cloche reveal',
      'serving cloche',
      'silver dome lift',
      'platter reveal',
      'dish unveil',
      'pewter dome',
      'banquet reveal',
      'food steam',
      'reward reveal',
    ],
    zh: ['客房服务掀盖', '银质餐罩揭幕', '餐盘热气揭晓', '美食掀盖特效', '精致餐罩升起', '奖励揭幕'],
  },
  events: ['chest.open', 'reward.big', 'pickup.item'],
  timing: 'once',
  duration: DURATION,
  attack: 0.25,
  extent: 2.4,
  center: [0.18, 0.38],
  extentMax: 3.9,
  elemental: true,
  params: {
    liftHeight: {
      default: 0.95,
      min: 0.45,
      max: 1.55,
      about: 'How high the pewter cloche dome rises above the serving platter, in units.',
    },
    rimGlint: {
      default: 1,
      min: 0.3,
      max: 2,
      about: 'Brightness and breadth of the dining-lamp catchlight sweeping across the dome and rim.',
    },
    liftSpeed: {
      default: 1,
      min: 0.6,
      max: 1.75,
      about: 'How swiftly the cloche lifts and tilts back off the plate before settling.',
    },
    domeSize: {
      default: 1.18,
      min: 0.65,
      max: 1.55,
      about: 'Radius of the pewter cloche dome and matching serving platter, in units.',
    },
    tiltAngle: {
      default: 0.48,
      min: 0.1,
      max: 0.9,
      about: 'Angle the dome tilts back on its hinge once the rim clears the plate, in radians.',
    },
    steamAmount: {
      default: 16,
      min: 0,
      max: 36,
      about: 'Warm buoyant aroma steam puffs lifting out from beneath the dome; 0 for none.',
    },
    sparkles: {
      default: 16,
      min: 0,
      max: 36,
      about: 'Chandelier rim-glint stars and rising aroma sparkles shimmering above the platter; 0 for none.',
    },
    ringSpread: {
      default: 1.15,
      min: 0.65,
      max: 1.7,
      about: 'Reach of the soft celebratory reveal shimmer ring expanding around the platter rim.',
    },
  },
  variants: {
    silverBanquet: {
      about: 'Gleaming sterling silver cloche lifting high in a grand banquet reveal with rich chandelier sparkles.',
      colors: ['#e8f1ff', '#5b6b82', '#ffd966'],
      params: { liftHeight: 1.35, rimGlint: 1.8, domeSize: 1.35, sparkles: 30, ringSpread: 1.5 },
    },
    copperChef: {
      about: 'Warm burnished copper dome tipping briskly off a piping hot course with thick rising steam.',
      colors: ['#ff9e5e', '#6e2c14', '#ffe48f'],
      params: { liftSpeed: 1.55, tiltAngle: 0.78, steamAmount: 34, rimGlint: 1.35 },
    },
    chilledDessert: {
      about: 'Cool frost-silver dome rising slowly with crisp ice-blue rim shimmer and no hot steam.',
      colors: ['#8ee8ff', '#1b4f72', '#e0fbff'],
      params: { liftSpeed: 0.68, tiltAngle: 0.25, steamAmount: 0, sparkles: 28, rimGlint: 1.6 },
      parts: { steam: { off: true } },
    },
    quietService: {
      about: 'A compact, understated room-service lift with a gentle tilt, soft sound and minimal sparkle.',
      params: { domeSize: 0.78, liftHeight: 0.6, tiltAngle: 0.28, steamAmount: 8, sparkles: 6 },
      volume: 0.5,
      shake: 0,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
