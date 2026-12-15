import { bump, clamp01, defineEffect, ease, fade, fall, keys } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { heatedRoller, lenticularSheet } from '../../shapes/ambient-lenticular-tilt-picture.ts';

type Param =
  | 'ridgePitch'
  | 'rollerHeat'
  | 'rollSpeed'
  | 'sheetWidth'
  | 'ridgeDepth'
  | 'liftHeight'
  | 'steamCount'
  | 'glintCount';

const clamp = (x: number, lo: number, hi: number): number => (x < lo ? lo : x > hi ? hi : x);

function press(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const pitch = Math.round(fx.p.ridgePitch);
  const heat = fx.p.rollerHeat;
  const speed = fx.p.rollSpeed;
  const widthScale = fx.p.sheetWidth;
  const depth = fx.p.ridgeDepth;
  const liftScale = fx.p.liftHeight;

  const totalDur = 1.5;
  const touchAt = 0.08;
  const runDur = clamp(0.68 / Math.pow(speed, 0.38), 0.46, 0.88);
  const liftAt = touchAt + runDur;
  const sheetHalf = 1.78 * widthScale * k;
  const sheetWorldHalfW = 0.8 * sheetHalf;
  const sheetWorldHalfH = 0.5 * sheetHalf;
  const rollerQuad = 1.18 * Math.pow(widthScale, 0.55) * k;

  // Deterministic roller progress along sheet uv.x (-0.82 -> +0.86) and clear upward lift-away once the run has set.
  const pressU = (tSec: number): number => ease.inOut(clamp01((tSec - touchAt) / runDur));
  const pressUvX = (tSec: number): number => -0.82 + 1.68 * pressU(tSec);
  const rollerPos = (tSec: number): Vec2 => {
    const x = pressUvX(tSec) * sheetHalf;
    const dropIn = 1 - ease.outCubic(clamp01(tSec / touchAt));
    // Fast, unmistakable upward lift once the press run finishes so the roller visibly clears the sheet!
    const liftU = ease.outCubic(clamp01((tSec - liftAt) / 0.34));
    const yLift = (0.36 * dropIn + 0.96 * liftScale * liftU) * k;
    return [x, yLift];
  };

  // 1. Clear plastic sheet being embossed from left to right with fine parallel lenticular ridges.
  const sheetDur = 1.42;
  fx.shape(lenticularSheet, {
    name: 'plasticSheet',
    space: 'ground',
    at: 0,
    dur: sheetDur,
    size: sheetHalf,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: keys([0, 0.28], [0.06, 1], [0.88, 1], [0.97, 0]),
    glow: 0.28,
    p: {
      pressX: (u) => pressUvX(u * sheetDur),
      pitch,
      heat,
      depth,
      shimmer: (u) => {
        const t = u * sheetDur;
        if (calm) return 0.5;
        return -0.25 + 1.55 * ease.inOut(clamp01((t - touchAt - 0.16) / (sheetDur - touchAt - 0.24)));
      },
      scale: keys([0, 0.86], [0.07, 1], [0.83, 1], [0.96, 0], [1, 0]),
      bloom: 0.52,
    },
  });

  // 2. Heated glowing thermal nip seam & post-cool lenticular optical sheen ribbon across the embossed ridges.
  fx.ribbon({
    name: 'heatSheen',
    at: touchAt * 0.8,
    dur: runDur + 0.06,
    segments: 14,
    path: (s, u) => {
      const t = touchAt * 0.8 + u * (runDur + 0.06);
      const x = pressUvX(t) * sheetHalf;
      const y = (s * 2 - 1) * sheetWorldHalfH * 0.94;
      return [x, y];
    },
    head: (u) => ease.out(clamp01(u / 0.14)),
    tail: (u) => ease.in(clamp01((u - 0.82) / 0.16)),
    width: (u) => 0.15 * clamp(heat, 0.5, 1.8) * k * keys([0, 0.4], [0.15, 1], [0.82, 0.9], [0.97, 0], [1, 0])(u),
    taper: (s) => Math.sin(clamp01(s) * Math.PI),
    color: ['accent', 'primary', 'secondary'],
    alpha: 1,
    glow: clamp(0.55 + 0.25 * heat, 0.5, 0.95),
  });

  // Diagonal optical cooling sheen ribbon gliding across the set lenticular ridges as the roller lifts clear.
  const sheenAt = clamp(liftAt - 0.16, 0.34, 0.74);
  const sheenDur = clamp(totalDur - sheenAt - 0.16, 0.4, 0.62);
  fx.ribbon({
    name: 'heatSheen',
    at: sheenAt,
    dur: sheenDur,
    segments: 14,
    path: (s, u) => {
      const sweepX = (-0.75 + 1.5 * ease.inOut(u)) * sheetWorldHalfW;
      const tilt = (s * 2 - 1) * 0.22 * sheetWorldHalfW;
      const y = (s * 2 - 1) * sheetWorldHalfH * 0.9;
      return [sweepX + tilt, y];
    },
    head: (u) => ease.out(clamp01(u / 0.22)),
    tail: (u) => ease.in(clamp01((u - 0.68) / 0.3)),
    width: (u) => 0.13 * clamp(heat, 0.5, 1.6) * k * keys([0, 0.25], [0.25, 1], [0.75, 0.75], [0.96, 0], [1, 0])(u),
    taper: (s) => Math.sin(clamp01(s) * Math.PI),
    color: ['primary', 'accent', 'secondary'],
    alpha: 1,
    glow: 0.72,
  });

  // 3. Heated cylindrical steel embossing roller pressing across the sheet, then lifting cleanly upward and away.
  const rollerDur = clamp(liftAt + 0.48, 0.98, 1.38);
  fx.shape(heatedRoller, {
    name: 'steelRoller',
    at: 0,
    dur: rollerDur,
    pos: (u) => rollerPos(u * rollerDur),
    size: rollerQuad,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: keys([0, 0.25], [0.05, 1], [0.85, 1], [0.96, 0]),
    glow: 0.35,
    p: {
      rollPhase: (u) => (calm ? 0 : pressU(u * rollerDur) * 2.4),
      heat,
      scale: (u) => {
        const t = u * rollerDur;
        const enter = 0.76 + 0.24 * ease.outCubic(clamp01(t / 0.08));
        // Hold full size while lifting visibly clear above the sheet, then tuck cleanly away.
        const exit = 1 - ease.in(clamp01((t - liftAt - 0.26) / 0.2));
        return clamp01(enter * exit);
      },
      bloom: 0.72,
    },
  });

  // 4. Soft thermal cooling vapour puffs lifting off the newly pressed ridges behind the heated roller.
  if (fx.p.steamCount >= 1) {
    const puffScale = Math.pow(heat, 0.35) / Math.sqrt(fx.look.chunk);
    fx.sprites({
      name: 'coolingSteam',
      sprite: 'puff',
      at: touchAt + 0.16,
      emit: runDur * 0.72,
      count: fx.p.steamCount * n,
      life: [0.3, 0.52],
      from: { shape: 'line', from: [-sheetWorldHalfW * 0.82, sheetWorldHalfH * 0.42], to: [sheetWorldHalfW * 0.68, sheetWorldHalfH * 0.42] },
      dir: Math.PI * 0.5,
      spread: 0.95,
      speed: [0.45, 1.05],
      drag: 2.3,
      gravity: -1.4,
      size: [0.15 * puffScale, 0.27 * puffScale],
      sizeOver: bump(0.28),
      rot: [0, 6.28],
      spin: calm ? [-0.25, 0.25] : [-0.9, 0.9],
      color: ['secondary', 'primary', 'accent'],
      alphaOver: fade(0.14, 0.42),
      glow: 0.28,
    });
  }

  // 5. Crisp cooling ridge rim glints & heated nip sparks (falling with real gravity).
  if (fx.p.glintCount >= 1) {
    fx.sprites({
      name: 'rimGlints',
      sprite: 'spark',
      at: touchAt + 0.04,
      emit: runDur * 0.9,
      count: fx.p.glintCount * 0.55 * n,
      life: [0.26, 0.5],
      from: { shape: 'box', w: sheetWorldHalfW * 1.4, h: sheetWorldHalfH * 1.3 },
      dir: Math.PI * 0.35,
      spread: 1.5,
      speed: [1.1 * Math.sqrt(speed), 2.4 * Math.sqrt(speed)],
      drag: 2.1,
      gravity: 4.8,
      size: [0.056, 0.1],
      aspect: [1.7, 3.0],
      rot: 'velocity',
      sizeOver: bump(0.24),
      color: ['accent', 'primary', 'secondary'],
      alphaOver: fall(0.45),
      glow: 0.85,
    });
    fx.sprites({
      name: 'rimGlints',
      sprite: 'mote',
      at: touchAt + 0.22,
      emit: runDur * 0.78,
      count: fx.p.glintCount * 0.45 * n,
      life: [0.32, 0.54],
      from: { shape: 'box', w: sheetWorldHalfW * 1.5, h: sheetWorldHalfH * 1.35 },
      dir: 0,
      spread: 6.28,
      speed: [0.15, 0.5],
      drag: 2.5,
      gravity: 1.45,
      size: [0.055, 0.1],
      sizeOver: bump(0.3),
      color: ['primary', 'accent', 'secondary'],
      alphaOver: fade(0.12, 0.4),
      glow: 0.7,
    });
  }

  // 6. Heated press glow light, subtle mechanical hum kick and press/cool/lift sounds.
  fx.light({
    name: 'light',
    pos: [0, 0],
    at: touchAt * 0.5,
    dur: liftAt + 0.32,
    color: 'accent',
    radius: 3.1 * widthScale * k,
    intensity: keys([0, 0], [0.18, 1.15 * Math.pow(heat, 0.4)], [0.72, 0.8], [1, 0]),
  });
  if (!calm) {
    fx.feel({ at: touchAt, shake: 0.05 });
  }
  fx.sound('sweep', { at: touchAt * 0.6, volume: 0.52, pitch: 0.85 + 0.16 * speed });
  fx.sound('sparkle', { at: sheenAt + 0.08, volume: 0.48, pitch: 1.24 });
  fx.sound('whoosh', { at: liftAt, volume: 0.38, pitch: 1.15 });
}

export default defineEffect({
  id: 'ambient.lenticular-tilt-picture',
  title: 'Lenticular tilt picture',
  category: 'ambient',
  source: 'lenticular-tilt-picture/pressed-ridge-lens-roller',
  use: 'A heated steel roller presses fine parallel lenticular ridges into a clear plastic sheet; each ridge rises with a bright cooling rim before the roller lifts clear. Place it over a crafting bench, press or tilt-card display.',
  find: {
    en: ['lenticular', 'tilt picture', 'lens roller', 'emboss', 'heated roller', 'plastic sheet', 'micro lens', 'ridge press', 'holographic card'],
    zh: ['光栅画', '立体卡压印', '热压滚筒', '微透镜片', '塑片压纹', '光栅折射', '工业热压'],
  },
  events: ['ui.ready', 'ui.confirm'],
  timing: 'once',
  duration: 1.5,
  extent: 2.35,
  extentMax: 3.55,
  elemental: true,
  params: {
    ridgePitch: {
      default: 12,
      min: 6,
      max: 20,
      about: 'Number of parallel lenticular micro-lens ridges pressed across the clear plastic sheet (rounded to a whole number).',
    },
    rollerHeat: {
      default: 1.0,
      min: 0.35,
      max: 1.9,
      about: 'Thermal heat glow of the steel embossing roller and brightness of each cooling plastic ridge rim.',
    },
    rollSpeed: {
      default: 1.0,
      min: 0.55,
      max: 1.8,
      about: 'How swiftly the heated steel roller sweeps across the plastic sheet before lifting clear.',
    },
    sheetWidth: {
      default: 1.0,
      min: 0.65,
      max: 1.45,
      about: 'Length scale of the clear plastic sheet run being embossed.',
    },
    ridgeDepth: {
      default: 1.0,
      min: 0.4,
      max: 1.8,
      about: 'Optical contrast and sculpted 3D rib depth of the pressed lenticular lens grooves.',
    },
    liftHeight: {
      default: 1.0,
      min: 0.4,
      max: 1.75,
      about: 'How high the heated steel roller lifts upward once the embossed sheet has set.',
    },
    steamCount: {
      default: 14,
      min: 0,
      max: 32,
      about: 'How many soft thermal cooling vapour puffs lift off the newly pressed ridges; 0 for none.',
    },
    glintCount: {
      default: 16,
      min: 0,
      max: 36,
      about: 'How many bright cooling rim glints and nip sparks flash along the pressed ridges; 0 for none.',
    },
  },
  variants: {
    hotPress: {
      about: 'Classic industrial factory press: cherry-amber heated steel roller embossing cool ice-clear plastic ridges with bright rims.',
      colors: ['#b8e8ff', '#526075', '#ff9d42', '#ffffff'],
      params: { ridgePitch: 14, rollerHeat: 1.55, steamCount: 22, glintCount: 24 },
    },
    prismCard: {
      about: 'A retro iridescent tilt-card finish: fine closely spaced magenta-cyan ridges flashing with deep optical contrast and glints.',
      colors: ['#ff59c7', '#44358a', '#6ef7ff', '#ffffff'],
      params: { ridgePitch: 19, ridgeDepth: 1.65, rollerHeat: 1.3, glintCount: 30 },
    },
    coarseLens: {
      about: 'Wide chunky arcade-marquee lenses: broad deep-cut plastic ribs pressed swiftly with heavy steam and high roller lift.',
      colors: ['#ffe066', '#4a5d4e', '#9dffb0', '#f7ffe8'],
      params: { ridgePitch: 7, ridgeDepth: 1.7, rollSpeed: 1.45, liftHeight: 1.55, steamCount: 26 },
    },
    coldScore: {
      about: 'A cool low-heat test pass: crisp pale teal ridges pressed slowly on a compact strip with no steam or glints.',
      scale: 0.84,
      speed: 0.85,
      params: { rollerHeat: 0.45, rollSpeed: 0.68, sheetWidth: 0.78, steamCount: 0, glintCount: 0 },
      parts: { coolingSteam: { off: true }, rimGlints: { off: true } },
    },
  },
  build(fx) {
    press(fx, false);
  },
  reduced(fx) {
    press(fx, true);
  },
});
