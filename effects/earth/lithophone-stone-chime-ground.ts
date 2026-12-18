import { bump, clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { chimeWaveRing, lithophoneStair } from '../../shapes/earth-lithophone-stone-chime-ground.ts';

type Params =
  | 'flagCount'
  | 'stepGap'
  | 'glowFade'
  | 'slabWidth'
  | 'climbSpeed'
  | 'ringSpread'
  | 'glintCount'
  | 'dustPuffs';

const DURATION = 1.45;
const UP = Math.PI / 2;

function make(fx: Fx<Params>, calm: boolean): void {
  const count = Math.round(fx.p.flagCount);
  const stepGap = fx.p.stepGap;
  const glowFade = fx.p.glowFade;
  const slabW = fx.p.slabWidth;
  const speed = fx.p.climbSpeed;
  const ringSpread = fx.p.ringSpread;
  const glints = fx.p.glintCount;
  const dust = fx.p.dustPuffs;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const moteChunk = Math.min(chunk, 1.12);

  const mainDur = DURATION * 0.94;
  // Cascade sweeps bottom step (0) -> top step (count - 1) over climbEnd, holds briefly, then retracts cleanly.
  const climbEnd = Math.min(0.66, Math.max(0.32, 0.54 / Math.pow(speed, 0.55)));
  const holdEnd = 0.72;

  const quadW = slabW * 1.32 * (0.94 + 0.06 * k);
  const quadH = (1.32 + 0.54 * stepGap) * (0.94 + 0.06 * k);

  // Match the exact stair geometry inside lithophoneStair so the chime thread and rings lock onto every step!
  const totalHNorm = Math.min(1.28, 0.68 + 0.46 * stepGap);
  const stepDyWorld = (totalHNorm / Math.max(count, 1)) * quadH;
  const yBaseWorld = (-totalHNorm * 0.5 + totalHNorm / (2 * Math.max(count, 1))) * quadH;

  const stepY = (idx: number): number => yBaseWorld + idx * stepDyWorld;
  const stepHalfW = (idx: number): number => {
    const frac = idx / Math.max(count - 1, 1);
    return (0.72 * (1 - frac) + 0.42 * frac) * quadW;
  };

  // Continuous cascade cursor from -0.18 -> count - 1 + fade tail.
  const fadeSpan = 0.72 + 0.68 * glowFade;
  const cursorAt = (u: number): number => {
    const t = clamp01(u / climbEnd);
    const climb = ease.inOut(t) * (count - 1);
    if (u <= climbEnd) return -0.18 + climb * 1.05;
    const extra = ((u - climbEnd) / Math.max(holdEnd - climbEnd, 0.14)) * (fadeSpan * 1.05 + 0.45);
    return -0.18 + (count - 1) * 1.05 + extra;
  };

  const activeStepPos = (u: number): [number, number] => {
    const t = clamp01(u / climbEnd);
    const fIdx = ease.inOut(t) * (count - 1);
    const sway = calm ? 0 : Math.sin(fIdx * 1.45) * stepHalfW(fIdx) * 0.34;
    return [sway, stepY(fIdx)];
  };

  const closeCurve = (u: number): number => {
    if (u <= holdEnd) return 0;
    return clamp01((u - holdEnd) / (0.95 - holdEnd));
  };

  // ---- 1. Soft climbing acoustic glow following the lit step thread (soft themes only, inside stairFlags part)
  if (soft) {
    fx.shape(glow, {
      name: 'stairFlags',
      dur: mainDur * 0.9,
      pos: activeStepPos,
      size: [quadW * 0.8, quadH * 0.56],
      color: 'primary',
      color2: 'accent',
      glow: 0.8,
      alpha: keys([0, 0.22], [0.1, 0.44], [climbEnd + 0.08, 0.36], [0.9, 0]),
      p: { power: 2.0 },
    });
  }

  // ---- 2. Broad ascending flight of flat beveled lithophone flagstones lighting one by one from bottom upward
  fx.shape(lithophoneStair, {
    name: 'stairFlags',
    dur: mainDur,
    pos: [0, 0],
    size: [quadW, quadH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.58 : 0.12,
    alpha: flat ? 1 : keys([0, 0.55], [0.06, 1], [holdEnd, 0.96], [0.95, 0]),
    p: {
      flagCount: count,
      cursor: cursorAt,
      fadeSpan,
      stepSpacing: stepGap,
      close: closeCurve,
    },
  });

  // ---- 3. Bold luminous thread weaving step-by-step up the ringing lithophone stair
  const threadDur = mainDur * Math.min(0.86, climbEnd + 0.22 * Math.min(1.4, glowFade));
  const ribW = Math.min(0.18, Math.max(0.08, slabW * 0.082)) * Math.min(chunk, 1.2);
  fx.ribbon({
    name: 'chimeThread',
    dur: threadDur,
    path: (s, u) => {
      const headProgress = ease.inOut(clamp01((u * threadDur) / (mainDur * climbEnd)));
      const tailLag = Math.min(0.8, 0.36 + 0.24 * glowFade);
      const tailProgress = clamp01(headProgress - tailLag * (1 - clamp01((u - 0.62) / 0.34)));
      const fIdx = (tailProgress + (headProgress - tailProgress) * s) * (count - 1);
      const arch = Math.sin(fIdx * 1.55);
      const x = calm ? 0 : arch * stepHalfW(fIdx) * 0.46;
      const y = stepY(fIdx) + 0.08 + Math.abs(arch) * 0.07 * stepGap;
      return [x, y];
    },
    width: (u) => ribW * (flat ? keys([0, 0.4], [0.1, 1], [0.76, 1], [0.9, 0])(u) : keys([0, 0.35], [0.12, 1], [0.72, 0.85], [0.95, 0])(u)),
    taper: (s) => Math.sin(s * Math.PI) * (0.48 + 0.52 * s),
    segments: 24,
    color: ['core', 'primary', 'accent'],
    glow: soft ? 0.92 : 0.22,
    alpha: flat ? keys([0, 1], [0.86, 1], [0.92, 0]) : keys([0, 0.55], [0.1, 0.96], [0.74, 0.82], [0.95, 0]),
  });

  // ---- 4. Synchronized perspective chime ripple & 4-point glint star hopping up onto each struck flagstone
  const ringDur = mainDur * Math.min(0.84, climbEnd + 0.16);
  const ringQuad = Math.min(1.55, slabW * 0.56 * ringSpread) * (0.94 + 0.06 * k);
  fx.shape(chimeWaveRing, {
    name: 'chimeRing',
    at: 0.03,
    dur: ringDur,
    pos: (u) => {
      const idx = Math.min(count - 1, Math.floor(clamp01((u * ringDur) / (mainDur * climbEnd)) * count));
      return [0, stepY(idx)];
    },
    size: [ringQuad, ringQuad * 0.72],
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: soft ? 0.84 : 0.18,
    alpha: flat ? 1 : keys([0, 0.85], [0.82, 0.9], [0.96, 0]),
    p: {
      progress: (u) => {
        const scaled = ((u * ringDur) / (mainDur * climbEnd)) * count;
        if (scaled >= count) return clamp01(0.45 + (scaled - count) * 0.65);
        return scaled - Math.floor(scaled);
      },
      close: (u) => (u > 0.82 ? ease.inCubic((u - 0.82) / 0.18) : 0),
    },
  });

  // ---- 5. Bright chime-like glints leaping upward off the ringing flagstones (upward buoyancy force!)
  const moteSizeOver = pix ? keys([0, 1], [0.62, 1], [0.8, 0]) : keys([0, 0.3], [0.16, 1], [0.7, 0.65], [1, 0]);
  if (glints > 0) {
    const glintCount = Math.max(2, Math.round(glints * (calm ? 0.45 : 1) * fx.intensity));
    fx.sprites({
      name: 'chimeGlints',
      sprite: 'spark',
      at: 0.04,
      emit: mainDur * climbEnd * 0.86,
      count: glintCount,
      life: [0.24, 0.42],
      from: { shape: 'box', w: slabW * 0.98, h: totalHNorm * quadH * 0.82 },
      dir: UP,
      spread: 1.05,
      speed: [0.35, 0.92],
      gravity: -2.4,
      drag: 1.4,
      size: [0.058 * moteChunk, 0.118 * moteChunk],
      sizeOver: moteSizeOver,
      alphaOver: pix ? undefined : fade(0.12, 0.36),
      color: ['core', 'accent', 'primary'],
      glow: 0.96,
    });
  }

  // ---- 6. Fine stone dust lifting off the ringing flags and settling back down (real downward gravity + floor!)
  if (dust > 0) {
    const dustCount = Math.max(2, Math.round(dust * (calm ? 0.45 : 1) * fx.intensity));
    fx.sprites({
      name: 'ringDust',
      sprite: 'smoke',
      at: 0.05,
      emit: mainDur * climbEnd * 0.8,
      count: dustCount,
      life: [0.26, 0.42],
      from: { shape: 'box', w: slabW * 1.08, h: totalHNorm * quadH * 0.72 },
      dir: UP,
      spread: 1.65,
      speed: [0.42, 1.05],
      gravity: 3.9,
      drag: 1.2,
      size: [0.068 * moteChunk, 0.13 * moteChunk],
      sizeOver: moteSizeOver,
      alphaOver: pix ? undefined : fade(0.12, 0.38),
      color: ['secondary', 'primary', 'accent'],
      glow: soft ? 0.42 : 0.08,
    });
  }

  // ---- 7. Climbing acoustic light, subtle step feel, and ascending pentatonic lithophone chimes
  fx.light({
    name: 'light',
    dur: mainDur,
    pos: [0, 0.05],
    color: 'primary',
    intensity: (u) => 1.05 * bump(Math.min(0.65, climbEnd))(u),
    radius: slabW * 1.3 + 1.15,
  });

  if (!calm) {
    fx.feel({ at: 0.03, shake: 0.05 });
  }

  // Ascending lithophone chime pitches as the cascade climbs the steps.
  const pitches = [0.82, 0.94, 1.08, 1.24, 1.42];
  const noteSpan = mainDur * climbEnd;
  for (let i = 0; i < Math.min(count, 5); i++) {
    const at = 0.02 + (noteSpan * i) / Math.max(Math.min(count, 5) - 1, 1);
    fx.sound('sparkle', { at, volume: 0.36 - i * 0.02, pitch: pitches[i] });
  }
  fx.sound('sweep', { at: 0.03, volume: 0.34, pitch: 0.95 + 0.12 * speed });
}

export default defineEffect({
  id: 'earth.lithophone-stone-chime-ground',
  title: 'Lithophone Stone Chime Ground',
  category: 'earth',
  kind: 'lamprow',
  objects: ['stairFlags'],
  source: 'lithophone-stone-chime-ground/velmorra-stair-flag-cascade',
  use: 'Flat ringing flagstones set into a broad stair light one by one from the bottom step upward as a luminous chime thread, ripples and dust climb the steps.',
  find: {
    en: [
      'lithophone',
      'stone chime',
      'ringing flagstones',
      'glowing stairs',
      'step cascade',
      'musical stones',
      'chime glints',
      'courtyard steps',
    ],
    zh: ['石磬', '石阶共鸣', '鸣响石板', '阶梯微光', '石音阶', '庭院石阶'],
  },
  events: ['checkpoint', 'level.start', 'ui.confirm'],
  timing: 'once',
  duration: DURATION,
  extent: 2.65,
  center: [0, 0.05],
  // At slabWidth 2.35, stepGap 1.55, flagCount 7, ringSpread 1.65, glintCount 36 and dustPuffs 34, all slabs, ripples and motes stay within 4.35 units.
  extentMax: 4.35,
  elemental: true,
  params: {
    flagCount: {
      default: 5,
      min: 3,
      max: 7,
      about: 'Number of flat ringing flagstones climbing the broad lithophone stair; rounded to a whole number.',
    },
    stepGap: {
      default: 1.0,
      min: 0.55,
      max: 1.55,
      about: 'Vertical rise and spacing between successive stair flagstones.',
    },
    glowFade: {
      default: 1.0,
      min: 0.45,
      max: 1.85,
      about: 'How long each struck flagstone holds its chime glow before dimming as the next step lights.',
    },
    slabWidth: {
      default: 1.65,
      min: 0.95,
      max: 2.35,
      about: 'Horizontal breadth of the bottom lithophone stone flag tread, in units.',
    },
    climbSpeed: {
      default: 1.0,
      min: 0.6,
      max: 1.65,
      about: 'How briskly the cascade of glowing chime notes climbs from the bottom step to the top landing.',
    },
    ringSpread: {
      default: 1.0,
      min: 0.45,
      max: 1.65,
      about: 'Outward spread of the perspective chime ripple and glint star expanding off each struck stone.',
    },
    glintCount: {
      default: 16,
      min: 0,
      max: 36,
      about: 'Bright harmonic chime glints leaping upward off the ringing flagstones; 0 for none.',
    },
    dustPuffs: {
      default: 14,
      min: 0,
      max: 34,
      about: 'Fine stone dust grains shaken loose by the ringing flags and settling back down; 0 for none.',
    },
  },
  variants: {
    velmorraCourt: {
      about: 'Sunlit limestone court: golden-amber notes climbing six slate flagstones with lingering chime glow and pale cyan ripples.',
      colors: ['#ffbe42', '#4c5f7a', '#7ce8ff', '#fff7e0'],
      params: { flagCount: 6, glowFade: 1.35, slabWidth: 1.9, glintCount: 22 },
    },
    jadeCarillon: {
      about: 'Resonant temple jade stair: emerald chime glow sweeping briskly up deep indigo flags with wide ripples and bright golden glints.',
      colors: ['#32e6a0', '#2b3266', '#ffe45e', '#f0fff8'],
      params: { climbSpeed: 1.45, ringSpread: 1.45, glintCount: 30, stepGap: 1.25 },
    },
    frostSteps: {
      about: 'Dawn frost terrace: three broad glacial flagstones ringing slowly with long lingering resonance, crisp glints and no stone dust.',
      colors: ['#6ed8ff', '#3a4a82', '#d8b4ff', '#ffffff'],
      params: { flagCount: 3, slabWidth: 2.15, glowFade: 1.7, dustPuffs: 0 },
    },
    basaltEcho: {
      about: 'Steep volcanic chime stair: seven ember-orange slabs climbing fast with heavy settling ash dust and the chime thread switched off.',
      colors: ['#ff5a2e', '#4d3238', '#ffd24c', '#fff4d6'],
      params: { flagCount: 7, stepGap: 1.45, climbSpeed: 1.5, dustPuffs: 30 },
      parts: { chimeThread: { off: true } },
    },
    silverFootpath: {
      about: 'A silver glow travels along a narrow footpath of five slate flagstones, lighting each stone in turn.',
      colors: ['#bdcddd', '#8695a6', '#e2eaf5', '#ffffff'],
      speed: 0.78,
      scale: 1.22,
      glow: 1.06,
      params: { flagCount: 5, stepGap: 1.5, slabWidth: 0.98, glowFade: 1.8, climbSpeed: 0.8, glintCount: 8, dustPuffs: 0 },
      parts: { chimeThread: { off: true }, chimeRing: { off: true } },
    },
    mistStairs: {
      about: 'Valley mist rolling slowly up weathered grey stone stairs with lingering fog glow, rising horizontal mist wisps and no chime thread, rings or sparks.',
      colors: ['#c5cdd4', '#565d65', '#e4eaee', '#f5f8fa'],
      speed: 0.72,
      density: 1.85,
      glow: 0.56,
      gravity: -2.4,
      params: { flagCount: 6, stepGap: 1.15, slabWidth: 2.1, glowFade: 1.85, climbSpeed: 0.6, glintCount: 0, dustPuffs: 34 },
      parts: {
        chimeRing: { off: true },
        chimeGlints: { off: true },
        chimeThread: { off: true },
        ringDust: { size: 4.0, stretch: [1.35, 0.72], brightness: 0.86, colors: ['#d6dee4', '#aeb8c0', '#edf2f5'] },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
