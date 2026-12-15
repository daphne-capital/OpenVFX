import { defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import {
  marlDustPlume,
  marlSlopeRamp,
  marlStampRipple,
  sprintMarkerCone,
} from '../../shapes/earth-hill-sprint-dust-plumes.ts';

type Params =
  | 'plumeHeight'
  | 'stampForce'
  | 'dustTint'
  | 'slopeTilt'
  | 'uphillBend'
  | 'coneScale'
  | 'puffCount'
  | 'gritCount';

const DURATION = 1.85;

/** Shared builder for full and reduced-motion versions (`calm` skips camera feel and softens grit spin). */
function make(fx: Fx<Params>, calm: boolean): void {
  const ph = fx.p.plumeHeight;
  const force = fx.p.stampForce;
  const tint = fx.p.dustTint;
  const tilt = fx.p.slopeTilt;
  const bend = fx.p.uphillBend;
  const coneS = fx.p.coneScale;
  const k = Math.sqrt(fx.intensity);

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // Spatial layout: sloped pale marl embankment climbing from lower-left up to the right,
  // stamp foot near the left base, striped training cone perched uphill on the right.
  const slopePos: Vec2 = [0, -0.50];
  const slopeHalfW = 1.40;
  const slopeHalfH = 0.62;

  // Helper returning the y height on the sloped marl ridge at world x.
  const ridgeYAt = (wx: number): number => {
    const ux = wx / slopeHalfW;
    return slopePos[1] + (ux * Math.tan(tilt) * 1.08 + 0.12) * slopeHalfH;
  };

  // Foot of the slope where the runner's trainer stamps (`ux = -0.38`).
  const stampX = -0.38 * slopeHalfW;
  const stampY = ridgeYAt(stampX);
  const stampPos: Vec2 = [stampX, stampY];

  // Uphill first training cone perched cleanly on the right side of the slope (`ux = +0.58`),
  // tracking the embankment's open/close scale so it stays planted on the marl at every frame.
  const coneHalf = 0.50 * coneS;
  const conePosAt = (u: number): Vec2 => {
    const sc = 0.22 + 0.78 * sceneOpen(u);
    const cx = 0.58 * slopeHalfW * sc;
    const cy = slopePos[1] + (0.58 * sc * Math.tan(tilt) * 1.08 + 0.12 * sc) * slopeHalfH + 0.42 * coneHalf * sc;
    return [cx, cy];
  };

  // Clean open/close envelopes finishing by 1.66 s (u = 0.90 of 1.85 s) so 1.85 s exits spotless.
  const sceneOpen = keys([0, 0.18], [0.08, 1], [0.78, 1], [0.90, 0]);
  const shapeSizeEnv = keys([0, 1], [0.88, 1], [0.93, 0]);
  const shapeAlphaEnv = keys([0, 1], [0.89, 1], [0.93, 0]);

  // Stamp compression peaks right on foot impact (`t = 0.06 s`) then relaxes slightly.
  const stampCurve = keys([0, 0], [0.04, 1], [0.22, 0.85], [1, 0.7]);

  // ---- 1. Sloped pale marl embankment (`marlSlope`)
  fx.shape(marlSlopeRamp, {
    name: 'marlSlope',
    dur: DURATION,
    pos: slopePos,
    size: [
      (u) => slopeHalfW * shapeSizeEnv(u),
      (u) => slopeHalfH * shapeSizeEnv(u),
    ],
    color: 'secondary',
    color2: 'primary',
    color3: 'core',
    alpha: shapeAlphaEnv,
    glow: flat ? 0.08 : 0.32,
    p: {
      tilt,
      stamp: (u) => stampCurve(u) * Math.min(1.2, 0.55 + 0.45 * force),
      open: sceneOpen,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2. First uphill striped training cone (`firstCone`)
  fx.shape(sprintMarkerCone, {
    name: 'firstCone',
    dur: DURATION,
    pos: conePosAt,
    size: (u) => coneHalf * shapeSizeEnv(u),
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    alpha: shapeAlphaEnv,
    glow: flat ? 0.12 : 0.52,
    p: {
      open: sceneOpen,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 3. Trainer stamp impact dust ring (`stampRing`)
  const ringQuad = (0.48 + 0.24 * force) * Math.sqrt(ph);
  fx.shape(marlStampRipple, {
    name: 'stampRing',
    at: 0.04,
    dur: 0.62,
    pos: [stampPos[0], stampPos[1] + 0.02],
    size: ringQuad,
    rot: tilt * 0.75,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    alpha: keys([0, 1], [0.85, 1], [1, 0]),
    glow: flat ? 0.15 : 0.78,
    p: {
      radius: ramp(0.14, 0.78, ease.outCubic),
      width: keys([0, 0.04], [0.16, 0.20 * Math.min(1.4, 0.65 + 0.35 * force)], [0.88, 0], [1, 0]),
      solid: flat ? 1 : 0,
    },
  });
  fx.light({
    name: 'stampRing',
    at: 0.04,
    dur: 0.75,
    pos: [stampPos[0], stampPos[1] + 0.15],
    color: 'primary',
    intensity: (u) => (0.45 + 0.35 * force) * keys([0, 0.2], [0.15, 1], [1, 0])(u) * fx.intensity,
    radius: 1.9 + 0.5 * force,
  });

  // ---- 4. Rising, uphill-bending 5-lobe marl dust column (`dustColumn`)
  // Rises from the stamp spot, bends smoothly uphill toward (and thins before) the first cone.
  const plumeHalfW = (0.64 + 0.26 * bend) * (0.78 + 0.22 * force);
  const plumeHalfH = 0.82 * ph * (0.84 + 0.16 * force);
  const plumePos: Vec2 = [
    stampPos[0] + 0.40 * plumeHalfW,
    stampPos[1] + 0.56 * plumeHalfH,
  ];
  const plumeDur = 1.60;
  const plumeThin = keys([0, 0.05], [0.14, 1], [0.58, 0.94], [0.90, 0], [1, 0]);
  const plumeSizeEnv = keys([0, 1], [0.88, 1], [0.95, 0]);
  const plumeAlphaEnv = keys([0, 1], [0.89, 1], [0.95, 0]);

  fx.shape(marlDustPlume, {
    name: 'dustColumn',
    at: 0.06,
    dur: plumeDur,
    pos: plumePos,
    size: [
      (u) => plumeHalfW * plumeSizeEnv(u),
      (u) => plumeHalfH * plumeSizeEnv(u),
    ],
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    alpha: plumeAlphaEnv,
    glow: flat ? 0.12 : 0.65,
    p: {
      rise: ramp(0, 1, ease.outCubic),
      bend,
      tint,
      thin: plumeThin,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 5. Curling uphill morning dust wisps (`uphillWisp`)
  // Two delicate curling ribbons riding the uphill column curve and thinning out before the cone.
  const wispDur = 1.48;
  const wispHead = keys([0, 0], [0.46, 1], [1, 1]);
  const wispTail = keys([0, 0], [0.35, 0.05], [0.88, 0.92], [1, 1]);
  const wispWidthEnv = keys([0, 0.2], [0.18, 1], [0.76, 0.72], [0.92, 0], [1, 0]);
  const wispAlphaEnv = keys([0, 1], [0.90, 1], [0.97, 0]);
  const baseWispW = (flat ? 0.11 : 0.16) * (0.75 + 0.25 * force);

  const makeWispPath = (xOff: number, yScale: number) => (s: number, u: number): Vec2 => {
    const curl = Math.sin(s * Math.PI * 1.4 + u * 2.5) * 0.08 * s;
    const x = stampPos[0] + xOff + (0.62 * bend * s * s + 0.18 * s) + curl;
    const y = stampPos[1] + 0.06 + 1.12 * ph * yScale * Math.pow(s, 0.82);
    return [x, y];
  };
  fx.ribbon({
    name: 'uphillWisp',
    at: 0.07,
    dur: wispDur,
    path: makeWispPath(-0.04, 1.0),
    head: wispHead,
    tail: wispTail,
    width: (u) => baseWispW * wispWidthEnv(u),
    taper: (s) => Math.sin(s * Math.PI) * (0.45 + 0.55 * (1 - s)),
    color: ['primary', 'accent'],
    alpha: (u) => (flat ? 1 : 0.62) * wispAlphaEnv(u),
    glow: flat ? 0.12 : 0.72,
    segments: 14,
  });
  fx.ribbon({
    name: 'uphillWisp',
    at: 0.11,
    dur: wispDur - 0.04,
    path: makeWispPath(0.08, 0.84),
    head: wispHead,
    tail: wispTail,
    width: (u) => baseWispW * 0.65 * wispWidthEnv(u),
    taper: (s) => Math.sin(s * Math.PI) * (0.4 + 0.6 * (1 - s)),
    color: ['core', 'primary'],
    alpha: (u) => (flat ? 1 : 0.72) * wispAlphaEnv(u),
    glow: flat ? 0.12 : 0.82,
    segments: 12,
  });

  // ---- 6. Loose billowing morning dust puffs lifting uphill (`marlPuffs`)
  if (fx.p.puffCount > 0) {
    const puffSizeOver = pix
      ? keys([0, 0.35], [0.22, 1], [0.76, 0.85], [1, 0])
      : keys([0, 0.35], [0.24, 1], [0.76, 0.88], [1, 0]);
    const puffAlphaOver = pix ? undefined : fade(0.14, 0.38);

    // Buoyant dust puffs rising in a loose column and bending uphill (real negative buoyancy!).
    fx.sprites({
      name: 'marlPuffs',
      at: 0.06,
      sprite: 'puff',
      count: Math.max(2, Math.round(fx.p.puffCount * 0.6 * k)),
      emit: 0.36,
      life: [0.55, 0.95],
      from: { shape: 'disc', r: 0.18 * force, at: [stampPos[0], stampPos[1] + 0.08] },
      dir: Math.PI * 0.5 - 0.36 * Math.min(1.4, bend),
      spread: 0.55,
      speed: [0.55 * ph, 1.15 * ph],
      gravity: -0.95 * ph,
      drag: 1.8,
      wobble: calm ? undefined : { amp: 0.07, freq: 1.5 },
      size: [0.09, 0.16],
      sizeOver: puffSizeOver,
      alphaOver: puffAlphaOver,
      color: ['core', 'primary'],
      glow: flat ? 0.1 : 0.62,
    });
    fx.sprites({
      name: 'marlPuffs',
      at: 0.12,
      sprite: 'mote',
      count: Math.max(2, Math.round(fx.p.puffCount * 0.4 * k)),
      emit: 0.38,
      life: [0.52, 0.88],
      from: { shape: 'disc', r: 0.22, at: [stampPos[0] + 0.14, stampPos[1] + 0.24] },
      dir: Math.PI * 0.5 - 0.45 * Math.min(1.4, bend),
      spread: 0.7,
      speed: [0.45 * ph, 0.95 * ph],
      gravity: -0.85 * ph,
      drag: 1.5,
      size: [0.042, 0.078],
      sizeOver: puffSizeOver,
      alphaOver: puffAlphaOver,
      color: ['core', 'accent'],
      glow: flat ? 0.15 : 0.85,
    });
  }

  // ---- 7. Dry marl pebbles & chalk grit kicked outward by the stamp (`marlGrit`)
  if (fx.p.gritCount > 0) {
    const gritSizeOver = keys([0, 0.7], [0.15, 1], [0.78, 0.82], [1, 0]);
    fx.sprites({
      name: 'marlGrit',
      at: 0.05,
      sprite: 'shard',
      count: Math.max(2, Math.round(fx.p.gritCount * 0.65 * k)),
      emit: 0.08,
      life: [0.35, 0.72],
      from: { shape: 'line', from: [stampPos[0] - 0.18, stampPos[1]], to: [stampPos[0] + 0.22, stampPos[1] + 0.05] },
      dir: Math.PI * 0.5 - 0.22,
      spread: 1.5,
      speed: [0.85 * force, 1.85 * force],
      gravity: 4.2,
      drag: 1.8,
      rot: pix ? 0 : [0, 6.28],
      spin: calm || pix ? 0 : [-7, 7],
      size: [0.048, 0.092],
      aspect: pix ? [1.0, 1.3] : [1.1, 1.7],
      sizeOver: gritSizeOver,
      alphaOver: pix ? undefined : fade(0.06, 0.28),
      color: ['secondary', 'primary'],
      glow: flat ? 0.1 : 0.42,
    });
    fx.sprites({
      name: 'marlGrit',
      at: 0.06,
      sprite: 'mote',
      count: Math.max(2, Math.round(fx.p.gritCount * 0.35 * k)),
      emit: 0.12,
      life: [0.32, 0.65],
      from: { shape: 'disc', r: 0.16, at: stampPos },
      dir: Math.PI * 0.5 - 0.15,
      spread: 1.7,
      speed: [0.65 * force, 1.45 * force],
      gravity: 3.6,
      drag: 1.6,
      size: [0.042, 0.072],
      sizeOver: gritSizeOver,
      alphaOver: pix ? undefined : fade(0.06, 0.3),
      color: ['core', 'accent'],
      glow: flat ? 0.12 : 0.75,
    });
  }

  // ---- Audio & athletic stamp feel
  fx.sound('hit', { at: 0.04, pitch: 0.78 + 0.08 * force, volume: 0.55 });
  fx.sound('whoosh', { at: 0.08, pitch: 1.15, volume: 0.4 });
  if (!calm) {
    fx.feel({ at: 0.04, shake: Math.min(0.08, 0.035 * force), zoom: 0.015 });
  }
}

export default defineEffect({
  id: 'earth.hill-sprint-dust-plumes',
  title: 'Hill Sprint Dust Plumes',
  category: 'earth',
  source: 'hill-sprint-dust-plumes/marl-slope-start-stamp-plume',
  use: 'A runner stamps on a dry pale marl slope and sends a loose column of dust bending uphill toward the first training cone; play for sprint starts, hill climbs, or dry-ground footfalls.',
  find: {
    en: [
      'hill sprint',
      'dust plume',
      'start stamp',
      'marl slope',
      'training cone',
      'footfall dust',
      'chalk puff',
      'uphill dust',
      'dry trail',
    ],
    zh: ['坡道冲刺', '扬尘羽流', '起跑踏地', '泥灰坡', '训练锥', '扬尘', '跑步起尘'],
  },
  events: ['footstep', 'dash', 'land'],
  timing: 'once',
  duration: DURATION,
  extent: 1.75,
  extentMax: 2.55,
  elemental: true,
  params: {
    plumeHeight: {
      default: 1.0,
      min: 0.55,
      max: 1.55,
      about: 'How high the loose dust column lifts before bending uphill and thinning out.',
    },
    stampForce: {
      default: 1.0,
      min: 0.45,
      max: 1.8,
      about: 'Strength of the trainer start stamp: widens the ground puff ring and kicks marl grit harder.',
    },
    dustTint: {
      default: 0.55,
      min: 0.05,
      max: 1.0,
      about: 'Colour warmth of the rising dust puff: low values stay cool pale chalk, high values carry deeper tinted marl.',
    },
    slopeTilt: {
      default: 0.28,
      min: 0.08,
      max: 0.44,
      about: 'Steepness of the uphill marl embankment in radians, raising the first training cone higher.',
    },
    uphillBend: {
      default: 1.0,
      min: 0.35,
      max: 1.75,
      about: 'How strongly the rising dust column bends toward the uphill training cone before thinning.',
    },
    coneScale: {
      default: 1.0,
      min: 0.65,
      max: 1.45,
      about: 'Size of the first uphill training marker cone.',
    },
    puffCount: {
      default: 14,
      min: 0,
      max: 30,
      about: 'Loose billowing dust puffs lifting along the column; 0 for none.',
    },
    gritCount: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Dry marl pebbles and chalk specks kicked outward by the stamp; 0 for none.',
    },
  },
  variants: {
    chalkMorning: {
      about: 'Crisp pale chalk dust lifting off a cool dawn slope toward a bright coral-orange training cone.',
      colors: ['#dce4eb', '#7e8fa3', '#ff7340'],
      params: { dustTint: 0.2, plumeHeight: 1.15, stampForce: 1.1, slopeTilt: 0.26, puffCount: 18 },
      glow: 1.1,
    },
    ochreTrail: {
      about: 'Heavy terracotta-ochre trail dust kicked up by a hard start stamp on a steep canyon hill.',
      colors: ['#e8a86b', '#8f5232', '#ffe052'],
      params: { stampForce: 1.7, plumeHeight: 1.4, slopeTilt: 0.4, dustTint: 0.92, gritCount: 28, puffCount: 22 },
      shake: 1.6,
      pitch: 0.85,
    },
    ashVolcanic: {
      about: 'Slow, tall silver-slate ash plume curling lazily uphill toward a warm amber marker cone.',
      colors: ['#9ea8ba', '#495066', '#ffaa2b'],
      speed: 0.76,
      params: { plumeHeight: 1.48, uphillBend: 1.6, dustTint: 0.65, coneScale: 1.25 },
    },
    lightStride: {
      about: 'A modest dust puff from a light warm-up stride on a gentle grade with no kicked gravel.',
      colors: ['#d4cfba', '#8a8268', '#68d4a0'],
      params: { stampForce: 0.55, plumeHeight: 0.68, slopeTilt: 0.12, gritCount: 0, puffCount: 8 },
      parts: { marlGrit: { off: true } },
      volume: 0.55,
      shake: 0,
    },
    sprintBlast: {
      about: 'An explosive start stamp throwing a tall rose-chalk column and dense grit shower uphill.',
      colors: ['#f5b5d0', '#70446e', '#5ce6ff'],
      params: { stampForce: 1.8, plumeHeight: 1.5, uphillBend: 1.45, gritCount: 30, puffCount: 26, coneScale: 1.2 },
      volume: 1.2,
      shake: 1.5,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
