import { defineEffect, ease, fade, fall, keys, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { fissureLip, fissureScarp } from '../../shapes/earth-dissonant-fissure-crack.ts';

type Params =
  | 'riftLength'
  | 'lipWidth'
  | 'buzzRate'
  | 'sparkSkip'
  | 'jaggedness'
  | 'buzzAmp'
  | 'chips'
  | 'sparks';

/** Two seconds: exact whole frames at 12 fps (pixel, 24 frames) and 15 fps (toon, 30 frames). */
const PERIOD = 2;
/** Seconds the crack takes to zip open along the scarp before the standing loop begins. */
const OPEN = 0.28;
/** Seconds the rift takes to clamp shut after stop(). */
const RELEASE = 0.55;

function fissTriJS(v: number): number {
  const f = v - Math.floor(v);
  return Math.abs(f * 2 - 1) * 2 - 1;
}

function fissSpineJS(xNorm: number, jag: number): number {
  return (
    (0.088 * fissTriJS(xNorm * 1.1 + 0.16) +
      0.052 * fissTriJS(xNorm * 2.35 - 0.28) +
      0.022 * fissTriJS(xNorm * 4.7 + 0.54)) *
    jag
  );
}

/**
 * Standing-shape close curve over release (0 at stop -> 1 at end): a brief final jolt swell, then clamping shut
 * cleanly to zero well before the release finishes so flat/pixel themes never leave a trailing speck.
 */
function closeShut(flat: boolean): (e: number) => number {
  return (e: number) => {
    if (e < 0.14) return 1 + 0.06 * ease.out(e / 0.14);
    const t = Math.min(1, (e - 0.14) / 0.68);
    const v = 1.06 * (1 - t) * (1 - t);
    return flat && v < 0.24 ? 0 : v;
  };
}

/** Build a trembling acoustic buzz wave ribbon path hovering over one lip of the jagged fissure. */
function makeBuzzPath(
  side: 1 | -1,
  halfW: number,
  lipW: number,
  jag: number,
  rate: number,
  amp: number,
  phase: number,
  calm: boolean,
): (s: number, u: number) => [number, number] {
  const lobes = 2 + rate;
  return (s: number, u: number) => {
    const tCyc = u * rate + phase;
    const cyc = TAU * tCyc;
    const jolt = calm ? 0.18 : Math.pow(0.5 + 0.5 * Math.sin(cyc - 0.55 * Math.sin(cyc)), 2.8);
    const xNorm = -0.84 + 1.68 * s;
    const taper = Math.sin(Math.PI * s);
    const spine = fissSpineJS(xNorm, jag);
    const lift = (0.09 + 0.08 * jolt * amp) * halfW * taper;
    const lipOffset = side * (0.095 + 0.05 * lipW) * (0.35 + 0.65 * taper);
    const wave = calm
      ? 0.014 * side * taper
      : Math.sin(TAU * tCyc * 5 + side * 1.2 + s * lobes * Math.PI) *
        (0.025 + 0.105 * jolt) *
        amp *
        taper;
    const x = xNorm * halfW;
    const y = (spine + lipOffset) * halfW * 0.58 + wave * halfW * 0.68 + lift;
    return [x, y];
  };
}

function make(fx: Fx<Params>, calm: boolean): void {
  const L = fx.p.riftLength;
  const lipW = fx.p.lipWidth;
  const rate = Math.max(1, Math.round(fx.p.buzzRate));
  const skip = fx.p.sparkSkip;
  const jag = fx.p.jaggedness;
  const amp = fx.p.buzzAmp;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const hot: Role = fx.look.backdrop === 'light' ? 'accent' : 'core';

  const phase = fx.rand.next();
  const shut = closeShut(flat);
  const quad = L;
  const halfSpan = L * 0.78;
  const calmFlag = calm ? 0 : 1;

  const baseP = {
    lip: lipW,
    jag,
    amp,
    skip,
    calm: calmFlag,
  };

  // Intro handoff: arrives at phase = `phase` and open = 1 at u = 1 so the switch to the standing loop is invisible.
  const introPhase = (u: number): number => phase + (u - 1) * rate * (OPEN / PERIOD);
  const introSize = (u: number): number => quad * (0.42 + 0.58 * ease.outCubic(u));
  const introOpen = (u: number): number => 0.14 + 0.86 * ease.outCubic(u);
  const introAlpha = (u: number): number => (u < 1 ? 1 : 0);

  // ---- 1. Fractured rock scarp & jagged fault body (name: 'scarp')
  fx.shape(fissureScarp, {
    name: 'scarp',
    loop: false,
    dur: OPEN,
    space: 'ground',
    size: introSize,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.16 : 0.04,
    alpha: introAlpha,
    p: { ...baseP, rate: 0, open: introOpen, phase: introPhase },
  });
  fx.shape(fissureScarp, {
    name: 'scarp',
    at: OPEN,
    space: 'ground',
    size: quad,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.16 : 0.04,
    p: { ...baseP, rate, open: 1, phase },
    close: { size: shut },
  });

  // ---- 2. Luminous buzzing lip edge & skipping spark beads (name: 'lip')
  if (soft) {
    // Restrained ground glow bed behind the lip on soft-light themes; surges only on jolts so the crack stays crisp.
    fx.shape(glow, {
      name: 'lip',
      at: OPEN,
      space: 'ground',
      size: quad * 0.98,
      color: 'accent',
      color2: 'primary',
      glow: 0.72,
      alpha: (u: number) => {
        const cyc = TAU * (u * rate + phase);
        const jolt = calm ? 0.18 : Math.pow(0.5 + 0.5 * Math.sin(cyc - 0.55 * Math.sin(cyc)), 2.8);
        return 0.09 + 0.16 * jolt * Math.min(amp, 1.4);
      },
      close: { size: shut, alpha: keys([0, 1], [0.55, 0]) },
    });
  }
  fx.shape(fissureLip, {
    name: 'lip',
    loop: false,
    dur: OPEN,
    space: 'ground',
    size: introSize,
    color: 'accent',
    color2: hot,
    color3: 'primary',
    glow: soft ? 0.82 : 0.16,
    alpha: introAlpha,
    p: { ...baseP, rate: 0, open: introOpen, phase: introPhase },
  });
  fx.shape(fissureLip, {
    name: 'lip',
    at: OPEN,
    space: 'ground',
    size: quad,
    color: 'accent',
    color2: hot,
    color3: 'primary',
    glow: soft ? 0.82 : 0.16,
    p: { ...baseP, rate, open: 1, phase },
    close: { size: shut },
  });

  // ---- 3. Vibrating dissonant acoustic buzz ribbons hovering over both lips (name: 'buzzWaves')
  const ribbonClose = { size: keys([0, 1], [0.42, 0]), alpha: keys([0, 1], [0.42, 0]) };
  const ribbonWidth = (0.038 + 0.018 * lipW) * (0.78 + 0.24 * amp);
  const ribbonTaper = (s: number): number => Math.pow(Math.sin(Math.PI * s), 0.75);
  fx.ribbon({
    name: 'buzzWaves',
    at: OPEN * 0.5,
    width: ribbonWidth,
    taper: ribbonTaper,
    segments: 42,
    color: ['accent', hot, 'primary'],
    glow: soft ? 0.88 : 0.14,
    alpha: flat ? 0.94 : 0.82,
    path: makeBuzzPath(1, L, lipW, jag, rate, amp, phase, calm),
    close: ribbonClose,
  });
  if (!calm) {
    fx.ribbon({
      name: 'buzzWaves',
      at: OPEN * 0.5,
      width: ribbonWidth * 0.8,
      taper: ribbonTaper,
      segments: 42,
      color: ['primary', 'accent', hot],
      glow: soft ? 0.82 : 0.12,
      alpha: flat ? 0.9 : 0.74,
      path: makeBuzzPath(-1, L, lipW, jag, rate, amp, phase, false),
      close: ribbonClose,
    });
  }

  // ---- 4. Fine bright sparks skipping along both rift edges (name: 'sparks')
  const sparkRate = fx.p.sparks * k;
  const partClose = { size: keys([0, 1], [0.35, 0]) };
  const sparkSizeOver = pix ? keys([0, 1], [0.74, 1], [1, 0]) : fall(0.28);
  const sparkAlphaOver = flat ? 1 : fall(0.32);

  if (sparkRate > 0) {
    const hopScale = 0.68 + 0.48 * skip;
    // Opening crack-split spark burst (starts at 0.10 s from the already-unzipped centre so 12 fps pixel never shows a stray pre-crack spark)
    fx.sprites({
      name: 'sparks',
      loop: false,
      at: 0.1,
      sprite: 'spark',
      count: Math.max(4, Math.round(sparkRate * 0.36)),
      from: { shape: 'line', from: [-halfSpan * 0.44, 0.01], to: [halfSpan * 0.44, 0.03] },
      dir: Math.PI / 2,
      spread: Math.PI * 0.76,
      speed: calm ? [0.75, 1.35] : [1.55 * hopScale, 3.05 * hopScale],
      gravity: 14.5,
      drag: 1.15,
      life: [0.2, 0.44],
      size: [0.032, 0.058],
      aspect: [2.8, 4.6],
      rot: 'velocity',
      sizeOver: sparkSizeOver,
      alphaOver: sparkAlphaOver,
      color: [hot, 'accent', 'primary'],
      glow: soft ? 1 : 0.18,
    });
    // Continuous fine sparks skipping along both buzzing lips (max life 0.5 divides PERIOD 2)
    fx.sprites({
      name: 'sparks',
      at: OPEN * 0.55,
      sprite: 'spark',
      rate: calm ? sparkRate * 0.45 : sparkRate,
      from: { shape: 'line', from: [-halfSpan * 0.96, 0.01], to: [halfSpan * 0.96, 0.03] },
      dir: Math.PI / 2,
      spread: Math.PI * 0.8,
      speed: calm ? [0.7, 1.3] : [1.5 * hopScale, 3.0 * hopScale],
      gravity: 14.5,
      drag: 1.1,
      life: [0.22, 0.5],
      size: [0.032, 0.058],
      aspect: [2.8, 4.6],
      rot: 'velocity',
      sizeOver: sparkSizeOver,
      alphaOver: sparkAlphaOver,
      color: [hot, 'accent', 'primary'],
      glow: soft ? 1 : 0.18,
      close: partClose,
    });
  }

  // ---- 5. Loose stone chips rattling free from the shivering scarp (name: 'chips')
  const chipRate = fx.p.chips * k;
  const chipSizeOver = pix ? keys([0, 1], [0.76, 1], [1, 0]) : fall(0.24);
  const chipAlphaOver = flat ? 1 : fall(0.28);

  if (chipRate > 0) {
    const hopBoost = 0.72 + 0.34 * amp;
    // Opening stone chip rattle
    fx.sprites({
      name: 'chips',
      loop: false,
      at: 0.12,
      sprite: 'shard',
      count: Math.max(4, Math.round(chipRate * 0.38)),
      from: { shape: 'line', from: [-halfSpan * 0.5, 0.0], to: [halfSpan * 0.5, 0.02] },
      dir: Math.PI / 2,
      spread: Math.PI * 0.66,
      speed: calm ? [0.8, 1.4] : [1.65 * hopBoost, 3.0 * hopBoost],
      gravity: 14.8,
      drag: 0.65,
      life: [0.26, 0.48],
      size: [0.088, 0.145],
      spin: calm ? [-2, 2] : [-10, 10],
      sizeOver: chipSizeOver,
      alphaOver: chipAlphaOver,
      color: ['secondary', 'primary'],
      glow: 0.04,
    });
    // Ongoing stone chips rattling loose in the loop (max life 0.5 divides PERIOD 2)
    fx.sprites({
      name: 'chips',
      at: OPEN * 0.6,
      sprite: 'shard',
      rate: calm ? chipRate * 0.45 : chipRate,
      from: { shape: 'line', from: [-halfSpan * 0.94, 0.0], to: [halfSpan * 0.94, 0.02] },
      dir: Math.PI / 2,
      spread: Math.PI * 0.7,
      speed: calm ? [0.75, 1.35] : [1.6 * hopBoost, 2.95 * hopBoost],
      gravity: 14.8,
      drag: 0.65,
      life: [0.28, 0.5],
      size: [0.085, 0.142],
      spin: calm ? [-2, 2] : [-10, 10],
      sizeOver: chipSizeOver,
      alphaOver: chipAlphaOver,
      color: ['secondary', 'primary'],
      glow: 0.04,
      close: partClose,
    });
  }

  // ---- 6. Rising dusty grit & acoustic motes lifting from the crack (name: 'haze')
  fx.sprites({
    name: 'haze',
    at: OPEN * 0.35,
    sprite: 'mote',
    rate: (calm ? 6 : 12) * k,
    from: { shape: 'line', from: [-halfSpan * 0.86, 0.0], to: [halfSpan * 0.86, 0.04] },
    dir: Math.PI / 2,
    spread: Math.PI * 0.38,
    speed: calm ? [0.35, 0.7] : [0.52, 1.1],
    gravity: -1.65,
    drag: 1.3,
    life: [0.5, 1.0],
    size: [0.072, 0.135],
    sizeOver: pix ? keys([0, 1], [0.7, 1], [1, 0]) : fade(0.15, 0.42),
    alphaOver: flat ? 1 : fade(0.15, 0.38),
    color: ['accent', 'primary', 'secondary'],
    glow: soft ? 0.62 : 0.08,
    close: partClose,
  });

  // ---- 7. Pulsing ground light along the rift (name: 'light')
  fx.light({
    name: 'light',
    at: 0,
    color: 'primary',
    intensity: (u: number) => {
      const cyc = TAU * (u * rate + phase);
      const jolt = calm ? 0.18 : Math.pow(0.5 + 0.5 * Math.sin(cyc - 0.55 * Math.sin(cyc)), 2.8);
      return (0.65 + 0.8 * jolt * Math.min(amp, 1.5)) * k;
    },
    radius: L * 2.4,
    close: { alpha: keys([0, 1], [0.75, 0]) },
  });

  // ---- Sound & tactile feel (same sound names in normal and reduced paths)
  fx.sound('heavy', { at: 0, volume: 0.52, pitch: 0.86 });
  fx.sound('zap', { loop: true, volume: 0.34, pitch: 0.7 + 0.08 * rate });
  fx.sound('whoosh', { when: 'stop', volume: 0.42, pitch: 0.82 });
  if (!calm) {
    fx.feel({ at: 0, shake: 0.14 * Math.min(amp, 1.5) });
    fx.feel({ at: OPEN, shake: 0.06 * Math.min(amp, 1.5) });
  }
}

export default defineEffect({
  id: 'earth.dissonant-fissure-crack',
  title: 'Dissonant Fissure Crack',
  category: 'earth',
  objects: ['scarp', 'lip'],
  source: 'dissonant-fissure-crack/keening-scarp-lip-buzz',
  use:
    'A jagged stone scarp rift splits open and buzzes in rising jolts, sending sparks skipping along its shivering lips ' +
    'while loose stone chips rattle free.',
  find: {
    en: [
      'dissonant fissure crack',
      'fissure',
      'ground crack',
      'scarp rift',
      'fault line',
      'seismic crack',
      'buzzing crack',
      'stone chips',
      'earthquake rift',
      'shivering crack',
    ],
    zh: ['不协和裂隙', '地裂', '岩石裂缝', '断层裂隙', '地震裂缝', '碎石飞溅', '裂口火花'],
  },
  events: ['world.quake', 'debuff.stun'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  elemental: true,
  extent: 2.35,
  center: [0, 0.12],
  extentMax: 3.5,
  params: {
    riftLength: {
      default: 1.75,
      min: 0.95,
      max: 2.55,
      about: 'Length of the stone rift across the ground, in units.',
    },
    lipWidth: {
      default: 1,
      min: 0.45,
      max: 1.85,
      about: 'Width of the shivering scarp lips and open crack seam.',
    },
    buzzRate: {
      default: 2,
      min: 1,
      max: 4,
      about: 'Rising dissonant buzz jolts per loop cycle; rounded to a whole number so the loop stays seamless.',
    },
    sparkSkip: {
      default: 1,
      min: 0.45,
      max: 1.85,
      about: 'Density and skip pace of fine bright sparks dancing along both rift lips.',
    },
    jaggedness: {
      default: 0.85,
      min: 0.25,
      max: 1.5,
      about: 'How sharply the fault line zigzags and fractures across the scarp.',
    },
    buzzAmp: {
      default: 1,
      min: 0.3,
      max: 1.8,
      about: 'Strength of the lip shiver, vibrating acoustic arcs, and stone chip rattle.',
    },
    chips: {
      default: 14,
      min: 0,
      max: 34,
      about: 'Loose stone chips rattling free per second; 0 for none.',
    },
    sparks: {
      default: 18,
      min: 0,
      max: 42,
      about: 'Fine edge sparks skipping off the lips per second; 0 for none.',
    },
  },
  variants: {
    scarpEmber: {
      about: 'Volcanic scarp rift: glowing ember lips, dark scorched stone crust and rapid buzz jolts.',
      colors: ['#ff6a1a', '#7c4d3a', '#ffd24d'],
      params: { buzzRate: 3, lipWidth: 1.3, buzzAmp: 1.35, sparks: 28 },
    },
    tritoneChasm: {
      about: 'Arcane tectonic fault: wide jagged cyan-violet chasm with fast skipping sparks and intense buzz waves.',
      colors: ['#5ce1ff', '#5d47a8', '#ff5cc8'],
      params: { riftLength: 2.2, jaggedness: 1.35, sparkSkip: 1.6, buzzRate: 4 },
      parts: { chips: { size: 0.8 } },
    },
    slateHum: {
      about: 'Quiet hairline tremor: narrow muted slate crack with soft hum waves and no flying stone chips.',
      colors: ['#8ea8b5', '#546b78', '#d4f3ff'],
      params: { riftLength: 1.25, lipWidth: 0.55, buzzRate: 1, buzzAmp: 0.5, chips: 0, sparks: 8 },
      parts: { haze: { opacity: 0.6 } },
    },
    basaltQuake: {
      about: 'Violent seismic split: wide shivering fault line rattling heavy stone chips with stronger camera shake.',
      params: { riftLength: 2.35, lipWidth: 1.65, buzzAmp: 1.65, chips: 30, sparks: 32 },
      shake: 1.6,
      parts: { buzzWaves: { size: 1.25 } },
    },
    valleySeam: {
      about: 'A long line of turquoise light winds between stone banks on the valley floor.',
      colors: ['#ba936c', '#51464a', '#19edcf'],
      speed: 0.65,
      glow: 1.15,
      params: {
        riftLength: 2.5,
        lipWidth: 0.65,
        jaggedness: 0.46,
        buzzRate: 1,
        buzzAmp: 0.3,
        sparkSkip: 0.45,
        chips: 0,
        sparks: 0,
      },
      parts: { buzzWaves: { off: true }, haze: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
