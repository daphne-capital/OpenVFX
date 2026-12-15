import { bump, clamp01, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';
import { crowdRail, foilSheet } from '../../shapes/light-thermal-blanket-shimmer.ts';

type Param =
  | 'sheetCrinkle'
  | 'glintCount'
  | 'fadeSpeed'
  | 'sheetWidth'
  | 'drapeDepth'
  | 'railSpan'
  | 'shimmerCount'
  | 'flashSweep';

/**
 * A metallised thermal blanket lifted at the finish chute: it snaps open into irregular bright
 * creases that flash across the crowd barrier rail below before settling softly over the shoulders.
 * `calm` is the reduced-motion version.
 */
function thermalBlanket(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const crinkle = fx.p.sheetCrinkle;
  const fadeSpeed = fx.p.fadeSpeed;
  const sw = fx.p.sheetWidth * k;
  const dh = fx.p.drapeDepth * k;
  const railW = fx.p.railSpan * k;
  const sweepSpd = fx.p.flashSweep;
  const dur = fx.duration;

  // Fade timing controlled visibly by fadeSpeed while always ending cleanly before dur (1.55 s).
  const sheetDur = Math.min(dur * 0.96, 0.52 + 0.88 / fadeSpeed);
  const holdEnd = clamp01(0.84 - 0.30 * ((fadeSpeed - 0.65) / 0.90));
  const unfurlSpan = Math.min(0.46, Math.max(0.20, 0.34 / Math.sqrt(sweepSpd)));

  // Lifted upward from the bag, snapping open above the crowd rail, then settling gently onto the shoulders.
  const sheetY = (u: number): number => {
    const lift = Math.sin(clamp01(u / 0.44) * Math.PI) * (calm ? 0.12 : 0.28) * k;
    const settle = -0.18 * k * ease.smooth(clamp01((u - 0.32) / 0.55));
    return 0.28 * k + lift + settle;
  };

  const sheetAlpha = keys([0, 0], [0.06, 1], [holdEnd, 1], [0.97, 0], [1, 0]);
  const sheetEntryScale = (u: number): number => (u < 0.14 ? 0.68 + 0.32 * ease.outCubic(u / 0.14) : 1);

  // 1. Main unfurling metallised foil sheet with irregular angular crinkles and draped shoulder arch.
  fx.shape(foilSheet, {
    name: 'sheet',
    at: 0,
    dur: sheetDur,
    pos: (u) => [0, sheetY(u)],
    size: [(u) => sw * 1.26 * sheetEntryScale(u), (u) => dh * 1.26 * sheetEntryScale(u)],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: sheetAlpha,
    glow: 0.60,
    p: {
      unfurl: (u) => {
        const p = clamp01((u * sheetDur) / unfurlSpan);
        return 0.18 + 0.82 * (calm ? ease.smooth(p) : ease.outCubic(p));
      },
      crinkle: (u) => {
        const calmDown = 1 - 0.36 * ease.smooth(clamp01((u - 0.45) / 0.52));
        return crinkle * (calm ? 0.75 : 1.0) * calmDown;
      },
      sweep: (u) => clamp01(u * (0.85 + 0.45 * sweepSpd)),
      drape: (u) => 0.18 + 0.78 * ease.smooth(clamp01((u - 0.14) / 0.56)),
      bloom: 0.65,
    },
  });

  // 2. Finish-chute crowd barrier rail positioned clearly across the lower foreground,
  // catching the bright sweeping flash bounced off the crackling foil sheet above.
  const railY = -dh * 0.88 - 0.08 * k;
  const railDur = Math.min(dur * 0.93, sheetDur * 0.94);
  fx.shape(crowdRail, {
    name: 'crowdRail',
    at: 0.03,
    dur: railDur,
    pos: [0, railY],
    size: [railW * 1.24, 0.44 * k * 1.24],
    color: 'secondary',
    color2: 'core',
    color3: 'accent',
    alpha: keys([0, 0], [0.09, 0.96], [holdEnd * 0.92, 0.90], [0.96, 0], [1, 0]),
    glow: 0.62,
    p: {
      width: 0.86,
      thickness: keys([0, 0.14], [0.14, 0.24], [holdEnd, 0.20], [1, 0]),
      flashPos: (u) => {
        const p = clamp01((u - 0.06) * (0.95 + 0.45 * sweepSpd));
        return calm ? ease.smooth(p) : ease.outCubic(p);
      },
      flashStrength: (u) => {
        const peak = bump(0.34)(u);
        return (calm ? 0.62 : 1.28) * (0.28 + 0.95 * peak) * (0.65 + 0.35 * crinkle);
      },
      bloom: 0.62,
    },
  });

  // 3. Diagonal sweeping specular crease-flash ribbons racing across the crackling sheet
  // and throwing reflected rays down across the crowd rail, plus two pinned fold starbursts & light.
  const ribbonDur = Math.min(dur * 0.78, Math.max(0.45, 0.86 / Math.sqrt(fadeSpeed * sweepSpd)));
  const rSeed = fx.rand.range(-0.18, 0.18);
  for (let i = 0; i < 2; i += 1) {
    const dirSign = i === 0 ? 1 : -1;
    const yOff = (i === 0 ? 0.18 : -0.18) * dh;
    const tilt = (i === 0 ? 0.32 : -0.26) * dh + rSeed * 0.25 * dh;
    fx.ribbon({
      name: 'creaseFlash',
      at: 0.09 + i * 0.08,
      dur: ribbonDur,
      path: (s, u) => {
        const x = dirSign * (-sw * 0.84 + s * sw * 1.68);
        const ripple = Math.sin(s * 7.5 + u * (calm ? 2.8 : 7.0) + i * 2.1) * 0.08 * crinkle * dh;
        const y = sheetY(clamp01(u * 0.8)) + yOff + (s - 0.5) * tilt + ripple;
        return [x, y];
      },
      head: ramp(0.05, 1, calm ? ease.smooth : ease.outCubic),
      tail: ramp(0, 0.94, ease.inOut),
      width: (u) => (0.11 + 0.09 * sweepSpd) * k * bump(0.32)(u),
      taper: (s) => Math.sin(s * Math.PI),
      color: ['accent', 'core', 'primary'],
      alpha: keys([0, 0], [0.16, 0.98], [0.68, 0.74], [1, 0]),
      glow: 0.95,
      segments: 20,
    });
  }

  // Two crisp specular fold stars pinned to key moving foil crease ridges + one flashing along the crowd rail.
  const starAt = 0.14;
  const starDur = Math.min(0.62, 0.48 / Math.sqrt(fadeSpeed));
  for (const side of [-1, 1] as const) {
    const sAngle = fx.rand.range(-0.25, 0.25);
    fx.shape(burst, {
      name: 'creaseFlash',
      at: starAt + (side > 0 ? 0.07 : 0),
      dur: starDur,
      pos: (u) => [
        side * sw * (0.40 + 0.24 * ease.outCubic(u)),
        sheetY(clamp01(u * 0.6 + 0.15)) + (side > 0 ? 0.22 : -0.10) * dh,
      ],
      size: (u) => (0.34 + 0.22 * sweepSpd) * k * (calm ? bump(0.45)(u) : bump(0.28)(u)),
      rot: sAngle + side * 0.22,
      color: 'accent',
      color2: 'core',
      alpha: keys([0, 0], [0.20, 1], [0.68, 0.72], [1, 0]),
      glow: 0.98,
      p: { spikes: 4, sharp: 2.9, inner: 0.13, jitter: 0.06, radius: 0.86 },
    });
  }

  // Reflected glint burst zipping across the crowd barrier rail bar.
  fx.shape(burst, {
    name: 'crowdRail',
    at: 0.16,
    dur: Math.min(0.58, railDur * 0.55),
    pos: (u) => [(-0.72 + 1.44 * (calm ? ease.smooth(u) : ease.outCubic(u))) * railW * 0.82, railY + 0.09 * k],
    size: (u) => (0.30 + 0.18 * sweepSpd) * k * bump(0.36)(u),
    rot: 0.12,
    color: 'accent',
    color2: 'core',
    alpha: keys([0, 0], [0.22, 1], [0.72, 0.72], [1, 0]),
    glow: 0.98,
    p: { spikes: 4, sharp: 3.0, inner: 0.12, jitter: 0.05, radius: 0.86 },
  });

  fx.light({
    name: 'creaseFlash',
    at: 0.08,
    dur: Math.min(dur * 0.85, sheetDur * 0.85),
    pos: [0, 0.22 * k],
    color: 'accent',
    intensity: keys([0, 0], [0.24, (calm ? 1.0 : 1.75) * (0.7 + 0.3 * sweepSpd)], [1, 0]),
    radius: 3.8 * k,
  });

  // 4. Curved shoulder-arch drape highlight ribbon hugging the upper curved collar of the blanket.
  fx.ribbon({
    name: 'shoulderRim',
    at: 0.14,
    dur: Math.min(dur * 0.86, sheetDur * 0.84),
    path: (s, u) => {
      const xN = s * 2 - 1;
      const spread = 0.44 + 0.56 * ease.outCubic(clamp01(u / 0.32));
      const x = xN * sw * 0.68 * spread;
      const archY = dh * (0.58 - 0.22 * xN * xN) + sheetY(clamp01(u * 0.9 + 0.1));
      return [x, archY];
    },
    head: ramp(0.55, 1, ease.outCubic),
    tail: ramp(0.45, 0, ease.outCubic),
    width: (u) => 0.13 * k * keys([0, 0], [0.20, 1], [holdEnd * 0.9, 0.80], [1, 0])(u),
    taper: (s) => Math.sin(s * Math.PI),
    color: ['primary', 'core', 'accent'],
    alpha: keys([0, 0], [0.16, 0.96], [holdEnd * 0.88, 0.82], [1, 0]),
    glow: 0.88,
    segments: 18,
  });

  // 5. Crisp star glints popping off the crackling foil creases and drifting softly outward/downward.
  const glintLifeMax = Math.min(0.82, Math.max(0.38, 0.66 / Math.sqrt(fadeSpeed)));
  fx.sprites({
    name: 'glints',
    sprite: 'flare',
    at: 0.12,
    emit: Math.min(0.36, sheetDur * 0.35),
    count: fx.p.glintCount * n,
    life: [glintLifeMax * 0.58, glintLifeMax],
    from: { shape: 'box', w: sw * 1.48, h: dh * 1.15, at: [0, 0.22 * k] },
    dir: Math.PI / 2,
    spread: 6.28,
    speed: calm ? [0.35 * k, 0.95 * k] : [0.65 * k, 1.85 * k],
    drag: 2.3,
    gravity: (calm ? 1.1 : 1.9) * k,
    size: [0.105 * k, 0.19 * k],
    sizeOver: bump(0.26),
    rot: [0, 6.28],
    spin: calm ? [-0.4, 0.4] : [-1.5, 1.5],
    color: ['core', 'accent', 'primary'],
    alphaOver: fade(0.14, 0.42),
    glow: 0.96,
  });

  // 6. Fine reflected mylar shimmer motes & crisp sparks drifting down around the shoulders
  // and off the crowd rail under real gravity (so Styling.gravity, wind and floor reach them naturally).
  if (fx.p.shimmerCount >= 1) {
    const moteLifeMax = Math.min(0.92, Math.max(0.44, 0.76 / Math.sqrt(fadeSpeed)));
    fx.sprites({
      name: 'shimmerMotes',
      sprite: 'mote',
      at: 0.16,
      emit: Math.min(0.42, sheetDur * 0.40),
      count: fx.p.shimmerCount * 0.60 * n,
      life: [moteLifeMax * 0.58, moteLifeMax],
      from: { shape: 'box', w: sw * 1.58, h: dh * 1.1, at: [0, 0.28 * k] },
      dir: Math.PI / 2,
      spread: calm ? 1.2 : 2.1,
      speed: calm ? [0.35 * k, 0.95 * k] : [0.65 * k, 1.75 * k],
      drag: 1.5,
      gravity: (calm ? 2.1 : 3.4) * k,
      size: [0.065 * k, 0.11 * k],
      sizeOver: keys([0, 0.45], [0.25, 1], [0.76, 0.85], [1, 0]),
      color: ['core', 'accent', 'secondary'],
      alphaOver: fall(0.55, ease.out),
      glow: 0.86,
    });

    fx.sprites({
      name: 'shimmerMotes',
      sprite: 'spark',
      at: 0.14,
      emit: Math.min(0.32, sheetDur * 0.30),
      count: fx.p.shimmerCount * 0.40 * n,
      life: [moteLifeMax * 0.48, moteLifeMax * 0.82],
      from: { shape: 'line', from: [-railW * 0.74, railY + 0.08 * k], to: [railW * 0.74, railY + 0.08 * k] },
      dir: Math.PI / 2,
      spread: calm ? 1.1 : 1.9,
      speed: calm ? [0.45 * k, 1.15 * k] : [0.9 * k, 2.2 * k],
      drag: 1.8,
      gravity: (calm ? 2.2 : 3.6) * k,
      size: [0.058 * k, 0.092 * k],
      aspect: [1.6, 2.8],
      sizeOver: fall(0.42),
      color: ['core', 'accent', 'primary'],
      alphaOver: fall(0.5),
      glow: 0.92,
    });
  }

  // Tactile snap and metallic foil crinkle audio cues.
  if (!calm) {
    fx.feel({ at: 0.12, shake: 0.07, hitstop: 20 });
  }
  fx.sound('whoosh', { at: 0.04, pitch: 1.15, volume: 0.55 });
  fx.sound('sparkle', { at: 0.14, pitch: 1.25, volume: 0.5 });
  fx.sound('sweep', { at: 0.28, pitch: 1.05, volume: 0.35 });
}

export default defineEffect({
  id: 'light.thermal-blanket-shimmer',
  title: 'Thermal Blanket Shimmer',
  category: 'light',
  source: 'thermal-blanket-shimmer/metallised-sheet-finish-chute',
  use: 'Play when wrapping a runner or survivor in a metallised thermal blanket, unfurling a reflective foil cape, or celebrating a finish-line wrap.',
  find: {
    en: ['thermal blanket', 'foil shimmer', 'space blanket', 'finish chute', 'mylar cape', 'silver sheet', 'metallic crinkle'],
    zh: ['保温毯', '铝箔微光', '急救毯', '终点通道', '金属箔褶皱', '披肩闪光'],
  },
  events: ['level.complete', 'victory', 'checkpoint'],
  timing: 'once',
  duration: 1.55,
  extent: 2.35,
  extentMax: 3.4,
  center: [0, 0.04],
  elemental: true,
  params: {
    sheetCrinkle: {
      default: 0.85,
      min: 0.25,
      max: 1.6,
      about: 'How sharp and faceted the crackling foil creases are across the metallised sheet.',
    },
    glintCount: {
      default: 20,
      min: 6,
      max: 44,
      about: 'How many bright star glints flash off the foil creases as the blanket opens.',
    },
    fadeSpeed: {
      default: 1.0,
      min: 0.65,
      max: 1.55,
      about: 'How quickly the shimmer settles over the shoulders and fades out: 0.65 lingers, 1.55 settles briskly.',
    },
    sheetWidth: {
      default: 1.55,
      min: 0.95,
      max: 2.15,
      about: 'Half-width of the unfurled thermal blanket in units.',
    },
    drapeDepth: {
      default: 1.12,
      min: 0.72,
      max: 1.58,
      about: 'Half-height of the draped foil sheet from shoulder arch to lower hem.',
    },
    railSpan: {
      default: 1.85,
      min: 1.15,
      max: 2.55,
      about: 'Half-width of the finish-chute crowd barrier rail that catches the reflected flash.',
    },
    shimmerCount: {
      default: 24,
      min: 0,
      max: 52,
      about: 'How many fine reflected shimmer motes drift gently down around the shoulders; 0 for none.',
    },
    flashSweep: {
      default: 1.0,
      min: 0.45,
      max: 1.65,
      about: 'Speed and boldness of the bright crease ribbons sweeping across the foil and crowd rail.',
    },
  },
  variants: {
    goldEmergency: {
      about: 'Warm gold survival foil: brilliant amber-gold crinkles throwing rich warm flashes across the barrier rail.',
      colors: ['#ffd666', '#b8741e', '#fff0a8', '#ffffff'],
      params: { sheetCrinkle: 1.25, glintCount: 32, flashSweep: 1.35, shimmerCount: 36 },
    },
    silverMarathon: {
      about: 'Crisp silver finish-chute blanket: icy-chrome facets snapping briskly open with sharp rail flashes.',
      colors: ['#d4e6f5', '#6e87a3', '#8cf2ff', '#ffffff'],
      params: { sheetCrinkle: 1.4, glintCount: 36, fadeSpeed: 1.25, railSpan: 2.35, sheetWidth: 1.85 },
    },
    prismCape: {
      about: 'Iridescent sunset-prism foil: magenta, violet and cyan crinkle facets draping wide with lingering shimmer.',
      colors: ['#ff5ca8', '#5c3aff', '#63f5ff', '#fff7ff'],
      params: { sheetWidth: 1.95, drapeDepth: 1.42, fadeSpeed: 0.72, shimmerCount: 44, sheetCrinkle: 1.1 },
    },
    quietWrap: {
      about: 'A gentle folded shoulder wrap: narrow soft-creased foil with no crowd rail and minimal glints.',
      scale: 0.82,
      params: { sheetWidth: 1.1, sheetCrinkle: 0.42, glintCount: 8, shimmerCount: 10, fadeSpeed: 1.35 },
      parts: { crowdRail: { off: true } },
    },
  },
  build(fx) {
    thermalBlanket(fx, false);
  },
  reduced(fx) {
    thermalBlanket(fx, true);
  },
});
