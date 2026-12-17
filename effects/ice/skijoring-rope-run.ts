import { clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { breathPlume, startGateFlag } from '../../shapes/ice-skijoring-rope-run.ts';

type Params =
  | 'breathCount'
  | 'coldTint'
  | 'cloudDrift'
  | 'ropeLength'
  | 'gateScale'
  | 'vaporDensity'
  | 'frostSparks'
  | 'snowSpray';

const DURATION = 1.25;

/** Crisp pop-in and solid shrink-out curve ending cleanly well before DURATION. */
function cleanWindow(flat: boolean): (u: number) => number {
  return (u) => {
    const s = u < 0.1
      ? 0.32 + 0.68 * ease.outBack(u / 0.1)
      : u < 0.74
        ? 1
        : 1 - ease.in(Math.min(1, (u - 0.74) / 0.17));
    const cutoff = flat ? 0.28 : 0.08;
    return s < cutoff ? 0 : s;
  };
}

/** Shared builder for full and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const breaths = Math.round(fx.p.breathCount);
  const cold = fx.p.coldTint;
  const drift = fx.p.cloudDrift;
  const ropeL = fx.p.ropeLength;
  const gateS = fx.p.gateScale;
  const vapor = fx.p.vaporDensity;
  const k = fx.intensity;

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const onDark = fx.look.backdrop !== 'light';

  const hot: Role = onDark ? 'core' : 'accent';
  const win = cleanWindow(flat);

  // Beat 1 (0..0.40s): slow breath puffs hang in still cold air beside the raised start flag.
  // Beat 2 (0.40s): starter drops the flag cleanly downward; tow rope snaps taut (+x) while breath clouds scatter back (-x)!
  const dropAt = 0.4;
  const gateDur = DURATION * 0.9;
  const gateX = 0.5 * gateS;
  const gateY = -0.1;
  const breathX = -0.22;
  const breathY = 0.3;

  // 1. Snowy alpine start-gate post & dropping starter pennant flag.
  fx.shape(startGateFlag, {
    name: 'startGate',
    dur: gateDur,
    pos: [gateX, gateY],
    size: (u) => gateS * 1.05 * win(u),
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: 0.42,
    p: {
      drop: (u) => {
        const t = u * gateDur;
        if (t < dropAt) return 0;
        return ease.outCubic(clamp01((t - dropAt) / 0.18));
      },
      cold,
      flutter: calm ? 0.2 : 1.0,
      bloom: 0.65,
    },
  });

  // 2. Sculpted pale breath clouds hanging in still air, then shearing & scattering backward cleanly before 1.0s!
  const cloudDur = DURATION * 0.82;
  fx.shape(breathPlume, {
    name: 'breathCloud',
    at: 0.03,
    dur: cloudDur,
    pos: (u) => {
      const t = u * cloudDur + 0.03;
      const sc = t < dropAt ? 0 : ease.inOut(clamp01((t - dropAt) / 0.5));
      return [breathX - sc * drift * 0.72, breathY + 0.16 * ease.outCubic(Math.min(1, u / 0.45)) + 0.12 * sc];
    },
    size: (u) => (0.86 + 0.26 * vapor) * (0.28 + 0.72 * ease.outCubic(Math.min(1, u / 0.2))),
    color: 'primary',
    color2: 'secondary',
    color3: hot,
    glow: 0.55,
    p: {
      puffs: breaths,
      scatter: (u) => {
        const t = u * cloudDur + 0.03;
        return t < dropAt ? 0 : ease.inOut(clamp01((t - dropAt) / 0.52));
      },
      cold,
      bloom: 0.72,
    },
  });

  // 3. Taut skijoring tow rope whipping forward (+x) and cold back-draft wind ribbon scattering past the start line.
  const ropeDur = 0.56;
  const ropeStart = gateX - ropeL * 0.86;
  const ropeEnd = gateX + ropeL * 0.44;
  const ropeAmp = calm ? 0.03 : 0.18;
  fx.ribbon({
    name: 'towRope',
    at: dropAt - 0.02,
    dur: ropeDur,
    head: (u) => ease.outCubic(Math.min(1, u / 0.4)),
    tail: (u) => ease.in(clamp01((u - 0.34) / 0.56)),
    width: (u) => (0.09 + 0.055 * cold) * keys([0, 0.35], [0.2, 1], [0.78, 0.6], [0.92, 0], [1, 0])(u),
    taper: (s) => Math.sin(Math.PI * Math.min(1, s)),
    color: onDark ? [hot, 'accent', 'primary'] : ['accent', 'primary', 'secondary'],
    alpha: flat ? keys([0, 1], [0.88, 1], [0.93, 0]) : keys([0, 0.92], [0.72, 0.82], [0.94, 0]),
    glow: 0.78,
    segments: 20,
    path: (s, u) => {
      const x = ropeStart + (ropeEnd - ropeStart) * s;
      const slack = (1 - ease.outCubic(Math.min(1, u / 0.35))) * -0.28 * Math.sin(Math.PI * s);
      const whip = Math.sin(TAU * (s * 1.5 - u * 3.0)) * ropeAmp * Math.exp(-u * 4.0) * Math.sin(Math.PI * s);
      return [x, -0.24 + slack + whip];
    },
  });

  // Back-sweeping cold-draft ribbon carrying the scattering breath clouds into the frost air.
  fx.ribbon({
    name: 'towRope',
    at: dropAt + 0.02,
    dur: 0.5,
    head: (u) => ease.outCubic(Math.min(1, u / 0.42)),
    tail: (u) => ease.in(clamp01((u - 0.3) / 0.58)),
    width: (u) => (0.055 + 0.05 * cold) * keys([0, 0.4], [0.25, 1], [0.78, 0.55], [0.91, 0], [1, 0])(u),
    taper: (s) => Math.sin(Math.PI * Math.min(1, s)),
    color: ['primary', 'secondary', 'accent'],
    alpha: flat ? keys([0, 1], [0.86, 1], [0.92, 0]) : keys([0, 0.78], [0.7, 0.68], [0.93, 0]),
    glow: 0.55 + 0.25 * cold,
    segments: 16,
    path: (s, u) => {
      const span = 1.15 + 0.55 * drift;
      const x = (breathX + 0.38) - span * s;
      const curl = Math.sin(Math.PI * s) * (0.2 + (calm ? 0.03 : 0.1 * Math.sin(TAU * (s - u * 1.6))));
      return [x, breathY + 0.08 + curl];
    },
  });

  fx.light({
    name: 'towRope',
    at: dropAt,
    dur: 0.42,
    pos: [gateX, 0.15],
    color: 'primary',
    intensity: keys([0, 1.15], [0.3, 0.85], [1, 0]),
    radius: ropeL * 1.8,
  });

  // 4. Slow breath vapour puffs hanging in still air, then scattering backward along -x as the flag drops!
  const puffBase = Math.max(4, Math.round((flat ? 5 : 8) * vapor * k));
  for (let b = 0; b < breaths; b++) {
    const atT = 0.03 + b * (0.32 / Math.max(breaths, 1));
    fx.sprites({
      name: 'vaporPuffs',
      at: atT,
      sprite: 'puff',
      count: puffBase,
      emit: 0.14,
      life: [0.36, 0.54],
      from: { shape: 'disc', r: 0.28, at: [breathX + 0.1 - b * 0.16, breathY + (b - 0.5) * 0.12] },
      dir: Math.PI - 0.18,
      spread: 0.55,
      speed: [0.65 * drift, 1.55 * drift],
      gravity: -0.95,
      drag: 1.25,
      size: [0.15 + 0.04 * vapor, 0.26 + 0.06 * vapor],
      sizeOver: pix
        ? keys([0, 0.45], [0.22, 1], [0.72, 0.85], [0.94, 0], [1, 0])
        : keys([0, 0.35], [0.25, 1], [0.75, 1.12], [0.95, 0], [1, 0]),
      rot: [-3.14, 3.14],
      spin: calm ? [-0.4, 0.4] : [-1.5, 1.5],
      alpha: flat ? 1 : 0.65,
      alphaOver: pix ? undefined : fade(0.12, 0.45),
      color: ['primary', 'secondary'],
      glow: 0.38,
    });
  }

  // 5. Sparkling alpine frost crystals glinting in the blue cold air as the run starts (real gentle fall gravity).
  const frostTotal = Math.round(fx.p.frostSparks * k);
  if (frostTotal > 0) {
    fx.sprites({
      name: 'frostCrystals',
      at: 0.08,
      sprite: 'star',
      count: frostTotal,
      emit: 0.42,
      life: [0.28, 0.52],
      from: { shape: 'box', w: 1.55 * gateS, h: 0.95 * gateS, at: [-0.2, 0.24] },
      dir: Math.PI + 0.15,
      spread: 1.2,
      speed: [0.55 * drift, 1.45 * drift],
      gravity: 1.65,
      drag: 1.4,
      size: [0.065 + 0.024 * cold, 0.11 + 0.038 * cold],
      sizeOver: pix ? keys([0, 0.5], [0.22, 1], [0.72, 0.85], [0.94, 0], [1, 0]) : keys([0, 0.35], [0.22, 1], [0.95, 0], [1, 0]),
      rot: [-3.14, 3.14],
      spin: calm ? [-0.5, 0.5] : [-2.6, 2.6],
      wobble: { amp: calm ? 0.02 : 0.1, freq: 1.8 },
      alphaOver: pix ? undefined : fade(0.1, 0.35),
      color: onDark ? [hot, 'accent', 'primary'] : ['accent', 'primary', 'secondary'],
      glow: 0.55 + 0.3 * cold,
    });
  }

  // 6. Crisp flakes of kicked snow spraying backward off the snowy start line when the starter drops the flag!
  const snowTotal = Math.round(fx.p.snowSpray * k);
  if (snowTotal > 0) {
    fx.sprites({
      name: 'snowKick',
      at: dropAt,
      sprite: 'shard',
      count: snowTotal,
      emit: 0.18,
      life: [0.26, 0.48],
      from: { shape: 'line', from: [gateX - 0.65, -0.58], to: [gateX + 0.25, -0.5] },
      dir: Math.PI - 0.42,
      spread: 0.72,
      speed: [1.3 * drift, 2.55 * drift],
      gravity: 3.7,
      drag: 1.2,
      size: [0.085, 0.14],
      aspect: [1.35, 2.1],
      sizeOver: pix ? keys([0, 0.55], [0.2, 1], [0.72, 0.85], [0.94, 0], [1, 0]) : keys([0, 0.45], [0.2, 1], [0.95, 0], [1, 0]),
      rot: [-3.14, 3.14],
      spin: calm ? [-0.8, 0.8] : [-4.2, 4.2],
      alphaOver: pix ? undefined : fade(0.06, 0.32),
      color: ['accent', 'primary', 'secondary'],
      glow: 0.45,
    });
  }

  // ---- Audio and subtle tactile feel: breath hush, starter flag snap, and taut rope whip.
  fx.sound('whoosh', { at: 0.05, volume: 0.32, pitch: 0.72 });
  fx.sound('sweep', { at: dropAt, volume: 0.52, pitch: 0.92 + 0.12 * cold });
  fx.sound('sparkle', { at: dropAt + 0.05, volume: 0.35, pitch: 1.15 });
  fx.feel({ at: dropAt, shake: 0.08 });
}

export default defineEffect({
  id: 'ice.skijoring-rope-run',
  title: 'Skijoring Rope Run',
  category: 'ice',
  kind: 'vapour',
  objects: ['startGate'],
  source: 'skijoring-rope-run/skijoring-start-breath-cloud',
  use: 'Pale winter breath clouds hang in still cold air beside a snowy skijoring start gate until the starter drops the flag, snapping the tow rope taut and scattering frost clouds back into the cold; play at a race start or icy dash.',
  find: {
    en: ['skijoring', 'breath cloud', 'winter start', 'start flag', 'tow rope', 'snow spray', 'frost breath', 'cold mist', 'alpine race'],
    zh: ['滑雪拉雪橇', '冷气吐息', '起跑旗', '牵引绳', '雪雾', '寒气', '冬季起跑'],
  },
  events: ['dash', 'level.start', 'ui.ready'],
  timing: 'once',
  duration: DURATION,
  extent: 2.5,
  center: [-0.25, 0.1],
  // At cloudDrift 2.4, ropeLength 2.6, gateScale 1.65, vaporDensity 2.0.
  extentMax: 4.1,
  elemental: true,
  params: {
    breathCount: {
      default: 2, min: 1, max: 3,
      about: 'Number of pale cold-air breath clouds puffed before the starter drops the flag; rounded to a whole number.',
    },
    coldTint: {
      default: 1, min: 0.3, max: 2,
      about: 'Strength of the frosty rime highlight, cold rim glow and icy tow-rope sheen.',
    },
    cloudDrift: {
      default: 1.5, min: 0.65, max: 2.4,
      about: 'How far and briskly the breath clouds and kicked snow scatter back past the start line.',
    },
    ropeLength: {
      default: 2.0, min: 1.0, max: 2.6,
      about: 'Length of the taut skijoring tow rope snapping forward on launch, in units.',
    },
    gateScale: {
      default: 1.38, min: 0.85, max: 1.65,
      about: 'Size of the snow-capped winter start-gate post and dropping starter flag.',
    },
    vaporDensity: {
      default: 1, min: 0.35, max: 2.0,
      about: 'Size and density of the billowing cold-air breath clouds.',
    },
    frostSparks: {
      default: 18, min: 0, max: 42,
      about: 'Sparkling alpine frost crystals drifting through the cold air; 0 for none.',
    },
    snowSpray: {
      default: 20, min: 0, max: 44,
      about: 'Flakes of snow kicked backward off the start line when the flag drops; 0 for none.',
    },
  },
  variants: {
    alpineDawn: {
      about: 'Crisp glacier-blue breath mist and deep pine gate with a bright sunrise coral starter flag.',
      colors: ['#5bc0eb', '#1d3e66', '#ff6b57'],
      params: { breathCount: 3, coldTint: 1.45, frostSparks: 32, cloudDrift: 1.8 },
    },
    glacialBlizzard: {
      about: 'Heavy arctic cyan squall with three thick frost clouds, brisk scatter and dense kicked snow.',
      colors: ['#38d9ff', '#1b4978', '#b8f2ff'],
      glow: 1.25,
      params: { breathCount: 3, vaporDensity: 1.85, cloudDrift: 2.25, snowSpray: 40 },
    },
    lanternStart: {
      about: 'Twilight valley start lit by warm amber lanterns against deep violet-indigo winter snow.',
      colors: ['#7c6ae6', '#2e2461', '#ffb838'],
      params: { coldTint: 1.2, frostSparks: 34, gateScale: 1.55, ropeLength: 2.3 },
    },
    quietBreath: {
      about: 'A single slow winter breath beside a compact gate, with no tow rope and no kicked snow.',
      speed: 0.75,
      params: { breathCount: 1, gateScale: 1.0, cloudDrift: 0.85, snowSpray: 0, vaporDensity: 0.75 },
      parts: { towRope: { off: true } },
    },
    sprintLaunch: {
      about: 'Fast, forceful skijoring launch with a long snapping tow rope and wide back-sweeping snow spray.',
      colors: ['#3bb273', '#194a3b', '#ffe047'],
      speed: 1.25,
      params: { ropeLength: 2.55, cloudDrift: 2.25, snowSpray: 38, breathCount: 2 },
    },
    ropeSnapback: {
      about: 'A tan rope snaps taut and settles straight as a puff of dust trails behind it.',
      colors: ['#b9793e', '#876044', '#ffce89'],
      scale: 1.25,
      glow: 0.52,
      params: { ropeLength: 2.6, gateScale: 1.1, cloudDrift: 0.8, coldTint: 1.8, breathCount: 1, vaporDensity: 1.2, frostSparks: 0, snowSpray: 0 },
      parts: { startGate: { off: true }, breathCloud: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
