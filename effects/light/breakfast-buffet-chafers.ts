import { bump, clamp01, defineEffect, ease, fade, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { buffetHeatLamps, steelChaferTray } from '../../shapes/light-breakfast-buffet-chafers.ts';

type Params =
  | 'lampRamp'
  | 'glowAmber'
  | 'rimWidth'
  | 'lampCount'
  | 'trayWidth'
  | 'steamCount'
  | 'beamSpread'
  | 'shimmer';

/** Duration of the sequential lamp warm-up, full tray gleam and clean fade-out, in seconds. */
const DURATION = 1.2;

/**
 * Shared builder for normal and reduced-motion (`calm`) plays.
 * In `calm`, the overhead heat lamps warm smoothly together without flicker swells, lighting the steel
 * chafing dish rim gently while soft steam drifts upward.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const rampRate = fx.p.lampRamp;
  const amber = fx.p.glowAmber;
  const rimW = fx.p.rimWidth;
  const lamps = Math.round(fx.p.lampCount);
  const tWidth = fx.p.trayWidth;
  const steamN = fx.p.steamCount;
  const bSpread = fx.p.beamSpread;
  const shim = fx.p.shimmer;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Single-part recolour helper so recolouring any single part shows its exact requested colour.
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hotCore: Role = fx.look.backdrop === 'light' && !fx.recoloured() ? 'gold' : 'core';

  // Lamp ignition progress across the row: faster lampRamp finishes lighting the whole row sooner.
  const rampDur = Math.min(0.68, Math.max(0.28, 0.54 / Math.sqrt(rampRate)));
  const lampProgress = (u: number): number =>
    calm ? ease.smooth(clamp01(u / (rampDur * 1.1))) : ease.outCubic(clamp01(u / rampDur));

  // Open cleanly at start, hold at full warm buffet shine, then shut lamp cones first and close cleanly by u = 0.85.
  const openEnv = keys([0, 0.3], [0.09, 1], [0.7, 1], [0.85, 0]);
  const beamEnv = keys([0, 1], [0.66, 1], [0.78, 0]);
  const flatCutAlpha = keys([0, 1], [0.81, 1], [0.86, 0]);
  const softAlpha = keys([0, 0.35], [0.09, 0.96], [0.7, 0.9], [0.87, 0]);

  const trayY = -0.44;
  const lampY = 0.22;
  const trayQuadW = tWidth * 1.08 * k;
  const trayQuadH = 0.92 * k;
  const lampQuadW = tWidth * 1.38 * k;
  const lampQuadH = 1.24 * k;

  // ---- 1. Warm buffet table light pool (space: 'ground' beneath the chafing dish).
  const poolW = tWidth * (0.94 + 0.16 * amber) * k;
  const poolH = poolW * 0.42;
  if (soft) {
    fx.shape(glow, {
      name: 'tableGlow',
      space: 'ground',
      dur: DURATION,
      pos: [0, trayY - 0.08],
      size: [poolW * 1.25, poolH * 1.35],
      color: own('tableGlow') ? 'primary' : 'secondary',
      color2: own('tableGlow') ? 'secondary' : 'gold',
      glow: 0.85,
      alpha: (u) => (0.18 + 0.48 * lampProgress(u)) * keys([0, 1], [0.72, 1], [0.89, 0])(u) * fx.look.edge,
      p: { power: 1.75 },
    });
  }
  if (flat) {
    fx.shape(solidRing, {
      name: 'tableGlow',
      space: 'ground',
      dur: DURATION,
      pos: [0, trayY - 0.06],
      size: [poolW, poolH],
      color: own('tableGlow') ? 'primary' : 'secondary',
      color2: own('tableGlow') ? 'secondary' : 'accent',
      alpha: flatCutAlpha,
      glow: 0,
      p: {
        radius: (u) => 0.48 + 0.38 * lampProgress(u),
        width: (u) => 0.11 * chunk * keys([0, 0.5], [0.25, 1], [0.72, 1], [0.86, 0])(u),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'tableGlow',
      space: 'ground',
      dur: DURATION,
      pos: [0, trayY - 0.06],
      size: [poolW * 1.12, poolH * 1.12],
      color: own('tableGlow') ? 'primary' : 'secondary',
      color2: own('tableGlow') ? 'secondary' : 'accent',
      alpha: (u) => (0.12 + 0.62 * lampProgress(u)) * keys([0, 1], [0.72, 1], [0.89, 0])(u),
      glow: 0.72,
      p: {
        radius: (u) => 0.45 + 0.38 * lampProgress(u),
        width: (u) => 0.095 * (0.7 + 0.3 * amber),
        bloom: 0.72,
      },
    });
  }

  // ---- 2. Polished steel chafing dish whose rolled rim illuminates section by section left-to-right.
  fx.shape(steelChaferTray, {
    name: 'chaferTray',
    dur: DURATION,
    pos: [0, trayY],
    size: [trayQuadW, trayQuadH],
    color: 'gold',
    color2: 'secondary',
    color3: own('chaferTray') ? 'primary' : 'accent',
    glow: soft ? 0.58 : 0.06,
    alpha: flat ? flatCutAlpha : softAlpha,
    p: {
      wave: lampProgress,
      rimW,
      amber,
      open: openEnv,
    },
  });

  // ---- 3. Overhead row of domed heat lamps flickering on in turn and casting warm conical beams.
  fx.shape(buffetHeatLamps, {
    name: 'heatLamps',
    dur: DURATION,
    pos: [0, lampY],
    size: [lampQuadW, lampQuadH],
    color: 'primary',
    color2: 'secondary',
    color3: own('heatLamps') ? 'primary' : 'accent',
    glow: soft ? 0.78 : 0.08,
    alpha: flat ? flatCutAlpha : softAlpha,
    p: {
      count: lamps,
      progress: lampProgress,
      amber,
      spread: bSpread,
      beam: beamEnv,
      open: openEnv,
    },
  });

  // ---- 4. Specular rim-shine ribbon gliding along the front rolled lip of the chafing dish as each lamp lights.
  const rimHalfX = tWidth * 0.74 * k;
  const rimFrontY = trayY - 0.22 * k;
  const shineW = (0.055 + 0.048 * rimW) * (0.75 + 0.25 * shim) * k;
  const shinePaint: readonly Role[] = own('rimShine')
    ? ['primary', 'secondary']
    : soft
      ? ['gold', 'accent', hotCore]
      : ['accent', 'gold'];
  fx.ribbon({
    name: 'rimShine',
    at: 0.04,
    dur: DURATION * 0.82,
    segments: 20,
    head: ramp(0.05, 1, ease.outCubic),
    tail: keys([0, 0], [0.58, 0], [0.95, 1]),
    width: (u) => shineW * keys([0, 0.4], [0.22, 1], [0.76, 0.85], [0.92, 0])(u),
    taper: (s) => 0.45 + 0.55 * Math.sin(Math.PI * s),
    path: (s) => [lerp(-rimHalfX, rimHalfX, s), rimFrontY],
    color: shinePaint,
    alpha: keys([0, 0.95], [0.88, 0.95], [0.94, 0]),
    glow: soft ? 0.95 : 0.12,
  });

  // ---- 5. Warm morning steam wisps & lamplight glints rising gently off the chafing dish under real negative gravity.
  if (steamN >= 1) {
    const steamPuffPaint: readonly Role[] = own('steamWisps') ? ['primary', 'secondary'] : ['secondary', 'primary'];
    const glintPaint: readonly Role[] = own('steamWisps')
      ? ['primary', 'secondary']
      : soft
        ? [hotCore, 'accent', 'gold']
        : ['accent', 'gold'];
    const puffUnit = 1 / Math.pow(chunk, 0.35);
    fx.sprites({
      name: 'steamWisps',
      sprite: 'puff',
      at: 0.14,
      count: Math.round(steamN * 0.55) * fx.intensity,
      emit: 0.32,
      life: [0.36, 0.58],
      from: { shape: 'line', from: [-tWidth * 0.65 * k, trayY + 0.12], to: [tWidth * 0.65 * k, trayY + 0.12] },
      dir: Math.PI / 2,
      spread: 0.6,
      speed: calm ? [0.3, 0.65] : [0.55, 1.12],
      gravity: calm ? -1.1 : -2.35,
      drag: 1.65,
      size: [0.16 * puffUnit, 0.28 * puffUnit],
      sizeOver: flat
        ? keys([0, 0.35], [0.22, 1.05], [0.68, 0.85], [0.94, 0])
        : keys([0, 0.35], [0.25, 1.1], [0.75, 1.25], [1, 0.5]),
      rot: [0, 6.28],
      spin: [-0.9, 0.9],
      wobble: { amp: calm ? 0.04 : 0.09, freq: 1.5 },
      alpha: soft ? 0.58 : 1,
      alphaOver: flat ? undefined : fade(0.16, 0.45),
      color: steamPuffPaint,
      glow: soft ? 0.4 : 0.08,
    });
    fx.sprites({
      name: 'steamWisps',
      sprite: 'flare',
      at: 0.12,
      count: Math.max(3, Math.round(steamN * 0.45)) * fx.intensity,
      emit: 0.36,
      life: [0.34, 0.54],
      from: { shape: 'box', w: tWidth * 1.35 * k, h: 0.45 * k, at: [0, trayY + 0.18] },
      dir: Math.PI / 2,
      spread: 0.72,
      speed: calm ? [0.32, 0.7] : [0.58, 1.18],
      gravity: calm ? -1.2 : -2.5,
      drag: 1.45,
      size: pix ? [0.055, 0.09] : [0.068 * Math.sqrt(shim), 0.115 * Math.sqrt(shim)],
      sizeOver: flat ? keys([0, 0.35], [0.2, 1], [0.7, 0.72], [0.94, 0]) : bump(0.26),
      alphaOver: flat ? undefined : fade(0.12, 0.38),
      color: glintPaint,
      glow: 0.95,
    });
  }

  fx.light({
    name: 'tableGlow',
    dur: DURATION,
    pos: [0, 0.05],
    color: 'gold',
    intensity: (u) => (0.4 + 1.35 * lampProgress(u)) * keys([0, 1], [0.72, 1], [0.9, 0])(u) * Math.min(1.5, 0.65 + 0.35 * amber),
    radius: tWidth * 2.2,
  });

  // ---- Audio
  fx.sound('pop', { at: 0.04, pitch: 1.25, volume: 0.5 });
  fx.sound('pop', { at: 0.04 + rampDur * 0.45 * DURATION, pitch: 1.38, volume: 0.45 });
  fx.sound('rise', { at: 0.06, pitch: 0.92, volume: 0.48 });
  fx.sound('sparkle', { at: rampDur * DURATION, pitch: 1.12, volume: 0.42 });
}

export default defineEffect({
  id: 'light.breakfast-buffet-chafers',
  title: 'Breakfast Buffet Chafers',
  category: 'light',
  kind: 'lamprow',
  objects: ['chaferTray', 'heatLamps'],
  use: 'A row of overhead heat lamps warms up one by one over a steel chafing dish until the whole tray shines warm.',
  find: {
    en: ['breakfast buffet', 'chafing dish', 'heat lamps', 'warming tray', 'amber glow', 'hotel buffet', 'steel rim', 'warm up'],
    zh: ['自助餐保温灯', '保温餐炉', '暖光灯排', '不锈钢餐盘', '预热灯光', '早餐台'],
  },
  events: ['level.start', 'ui.ready', 'checkpoint'],
  timing: 'once',
  duration: DURATION,
  attack: 0.12,
  extent: 2.65,
  center: [0, -0.04],
  // At trayWidth 2.75, glowAmber 1.8 and beamSpread 1.75 the table pool and lamp rail reach ~3.95 units.
  extentMax: 4.2,
  elemental: true,
  source: 'breakfast-buffet-chafers/chafing-dish-lamp-warm-up',
  params: {
    lampRamp: {
      default: 1.0, min: 0.4, max: 1.8,
      about: 'How rapidly the row of overhead heat lamps warms up one by one from left to right.',
    },
    glowAmber: {
      default: 1.0, min: 0.35, max: 1.8,
      about: 'Warmth, intensity and reach of the glowing downward heat-lamp cones and table spill.',
    },
    rimWidth: {
      default: 1.0, min: 0.45, max: 1.85,
      about: 'Thickness of the illuminated steel chafing-dish rim and specular lip highlight.',
    },
    lampCount: {
      default: 3, min: 2, max: 5,
      about: 'Number of overhead heat lamps hanging along the buffet rail; rounded to a whole number.',
    },
    trayWidth: {
      default: 1.85, min: 1.05, max: 2.75,
      about: 'Half-width of the steel chafing dish and overhead lamp rail in units.',
    },
    steamCount: {
      default: 14, min: 0, max: 32,
      about: 'Warm steam wisps and rising lamplight motes curling off the chafing dish; 0 for none.',
    },
    beamSpread: {
      default: 1.0, min: 0.45, max: 1.75,
      about: 'Width of the conical warm light beams cast down from each heat lamp onto the tray.',
    },
    shimmer: {
      default: 1.0, min: 0.25, max: 1.8,
      about: 'Size and brilliance of the specular rim ribbon and rising lamplight glints.',
    },
  },
  variants: {
    grandBuffet: {
      about: 'A grand five-lamp hotel breakfast counter: wide gleaming brass tray, lush golden heat cones and generous rising steam.',
      colors: ['#ffb833', '#9e5028', '#fff07a', '#fffbe6'],
      params: { lampCount: 5, trayWidth: 2.5, glowAmber: 1.55, rimWidth: 1.45, steamCount: 26, beamSpread: 1.35 },
    },
    dawnService: {
      about: 'Quiet early-morning warm-up: slow crimson-amber filament ramp over a narrow tray with fine rim light and no steam.',
      colors: ['#ff6b35', '#6b2d3c', '#ffd166', '#fff4e0'],
      speed: 0.72,
      params: { lampRamp: 0.55, glowAmber: 0.7, rimWidth: 0.75, lampCount: 2, steamCount: 0 },
      parts: { tableGlow: { off: true } },
    },
    sunriseRim: {
      about: 'A line of peach-gold sunrise light sweeps across the cool steel rim of a tray.',
      colors: ['#a7aec3', '#243c59', '#ff8a44', '#fff3cc'],
      speed: 0.62,
      params: { lampRamp: 0.48, glowAmber: 0.38, trayWidth: 2.25, rimWidth: 1.2, steamCount: 0, shimmer: 1.35 },
      parts: {
        heatLamps: { off: true },
        tableGlow: { off: true },
        rimShine: { colors: ['#ff592c', '#ffaf51'] },
      },
    },
    coldDisplay: {
      about: 'A chilled morning pastry showcase: crisp ice-blue LED rail lamps sliding cleanly across polished silver steel.',
      colors: ['#5ce1ff', '#3a5ba0', '#c7f9ff', '#ffffff'],
      params: { lampCount: 4, glowAmber: 1.25, rimWidth: 1.3, beamSpread: 1.15, steamCount: 8, shimmer: 1.5 },
    },
    bistroWarm: {
      about: 'A cozy twin-lamp bistro carving station: compact width, rapid warm-up snap, thick rim glow and lively steam wisps.',
      scale: 0.88,
      speed: 1.2,
      params: { lampCount: 2, trayWidth: 1.25, lampRamp: 1.55, rimWidth: 1.65, steamCount: 22 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
