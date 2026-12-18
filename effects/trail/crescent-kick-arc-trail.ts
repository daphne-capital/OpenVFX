import { defineEffect, ease, fade, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { heelGlint, tatamiScuff } from '../../shapes/trail-crescent-kick-arc-trail.ts';

type Params =
  | 'scuffLength'
  | 'chalkPuff'
  | 'fadeSpeed'
  | 'arcRadius'
  | 'bandWidth'
  | 'grainDepth'
  | 'moteCount';

const DURATION = 1.2;
const UP = Math.PI / 2;
const PIECES = 6;
const ROOM = 1.26;

/** Shared builder for normal and reduced-motion plays. `calm` slows the sweep snap and softens dust lift while keeping the chalk arc and settling grain. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.arcRadius;
  const sweep = fx.p.scuffLength;
  const chalkN = fx.p.chalkPuff;
  const moteN = fx.p.moteCount;
  const fSpeed = fx.p.fadeSpeed;
  const bWidth = fx.p.bandWidth;
  const grain = fx.p.grainDepth;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Sweep goes from +sweep/2 down to -sweep/2 around +x (aiming along the centre of the crescent kick).
  const a0 = sweep * 0.5;
  const a1 = -a0;
  const sweepDur = calm ? 0.3 : 0.23;

  // Total visible scuff lifetime responds strongly to fadeSpeed (0.5 -> ~1.14s, 1.0 -> ~1.04s, 1.8 -> ~0.66s).
  const scuffDur = Math.min(1.14, Math.max(0.64, 1.04 / Math.pow(fSpeed, 0.58)));
  const sweepFrac = Math.min(0.4, sweepDur / scuffDur);

  const arcPos = (s: number, rOff = 0): [number, number] => {
    const a = lerp(a0, a1, s);
    const rr = R * k + rOff;
    return [Math.cos(a) * rr, Math.sin(a) * rr];
  };

  // 1. Curved chalk scuff across the woven rice-straw tatami (space: 'ground').
  const quadR = R * ROOM * k;
  const arcUV = (R * k) / Math.max(quadR, 0.01);
  const baseBandUV = Math.max(0.11 * bWidth * Math.sqrt(chunk), pix ? 0.145 / quadR : 0);

  fx.shape(tatamiScuff, {
    name: 'tatamiScuff',
    at: 0,
    dur: scuffDur,
    space: 'ground',
    size: quadR,
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: 0.45,
    alpha: flat ? 1 : keys([0, 0.25], [0.08, 1], [0.64, 0.92], [0.92, 0]),
    p: {
      arcR: arcUV,
      bandW: baseBandUV,
      sweep,
      head: (u) => ease.outCubic(Math.min(1, u / sweepFrac)),
      tail: (u) => {
        if (u < 0.62) return 0;
        if (u >= 0.92) return 0.28;
        return 0.28 * ease.in((u - 0.62) / 0.3);
      },
      grain,
      settle: (u) => {
        if (u < 0.6) return 0;
        if (u >= 0.91) return 1;
        return ease.in((u - 0.6) / 0.31);
      },
      bloom: soft ? 0.85 : 0,
    },
  });

  // 2. Fast sweeping heel-arc ribbons trailing the kick contact point along the mat (space: 'ground').
  const ribbonDur = Math.min(scuffDur * 0.62, calm ? 0.52 : 0.42);
  const mainRibW = (0.16 + 0.04 * chunk) * bWidth * k;
  const edgeRibW = (0.075 + 0.025 * chunk) * bWidth * k;

  fx.ribbon({
    name: 'heelArc',
    at: 0,
    dur: ribbonDur,
    space: 'ground',
    segments: 28,
    color: ['secondary', 'primary', 'core'],
    glow: 0.72,
    alpha: flat ? 1 : keys([0, 0.25], [0.1, 1], [0.58, 0.85], [0.92, 0]),
    head: ramp(0, 1, ease.outCubic),
    tail: keys([0, 0], [0.22, 0], [0.9, 1]),
    width: keys([0, mainRibW * 0.55], [0.2, mainRibW], [0.58, mainRibW * 0.72], [0.88, 0]),
    taper: (s) => Math.sin(Math.min(1, Math.max(0, s)) * Math.PI) ** 0.5 * (0.35 + 0.65 * s),
    path: (s) => arcPos(s, 0),
  });

  fx.ribbon({
    name: 'heelArc',
    at: 0.01,
    dur: ribbonDur * 0.92,
    space: 'ground',
    segments: 28,
    color: ['accent', 'core', 'primary'],
    glow: 0.95,
    alpha: flat ? 1 : keys([0, 0.25], [0.12, 1], [0.55, 0.85], [0.9, 0]),
    head: ramp(0, 1, ease.outCubic),
    tail: keys([0, 0], [0.3, 0], [0.88, 1]),
    width: keys([0, edgeRibW * 0.6], [0.22, edgeRibW], [0.56, edgeRibW * 0.65], [0.86, 0]),
    taper: (s) => Math.sin(Math.min(1, Math.max(0, s)) * Math.PI) ** 0.55 * (0.4 + 0.6 * s),
    path: (s) => arcPos(s, mainRibW * 0.34),
  });

  // 3. Sweeping heel-contact lamplight glint riding the exact heel tip along the crescent path.
  const glintDur = sweepDur * 1.1;
  fx.shape(heelGlint, {
    name: 'heelGlint',
    at: 0.015,
    dur: glintDur,
    space: 'ground',
    pos: (u) => arcPos(ease.outCubic(Math.min(1, u / 0.86)), 0),
    rot: (u) => lerp(a0, a1, ease.outCubic(Math.min(1, u / 0.86))) - Math.PI / 2,
    size: (0.28 + 0.09 * bWidth) * k,
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: 0.95,
    alpha: flat ? 1 : keys([0, 0], [0.16, 1], [0.72, 0.85], [0.92, 0]),
    p: {
      width: keys([0, 0], [0.16, 0.24 * Math.sqrt(chunk)], [0.7, 0.2 * Math.sqrt(chunk)], [0.9, 0]),
      stretch: calm ? 0.62 : 0.92,
      bloom: soft ? 1 : 0,
    },
  });

  // Cut the arc into 6 staggered segments so chalk puffs & lamplight specks lift strictly behind the passing heel.
  const reached = (s: number): number => sweepDur * (1 - Math.pow(1 - Math.min(s, 0.96), 1 / 3));
  const pieces = Array.from({ length: PIECES }, (_, i) => {
    const s0 = i / PIECES;
    const s1 = (i + 1) / PIECES;
    const at = reached(s0);
    const nextAt = reached(s1);
    return {
      from: lerp(a0, a1, s0),
      to: lerp(a0, a1, s1),
      at,
      emit: Math.max(0.02, nextAt - at),
    };
  });
  const share = (total: number, i: number): number =>
    Math.round((total * (i + 1)) / PIECES) - Math.round((total * i) / PIECES);

  // 4. Pale billowing chalk dust puffs lifting into the lamplight and settling back into the woven tatami under real gravity.
  if (chalkN > 0) {
    const totalChalk = Math.max(1, Math.round(chalkN * fx.intensity));
    const maxEnd = Math.min(1.13, Math.max(0.62, 1.0 / Math.pow(fSpeed, 0.52)));
    const puffSizeOver = pix
      ? keys([0, 0.44], [0.18, 1], [0.68, 0.84], [1, 0])
      : keys([0, 0.34], [0.22, 1], [0.74, 0.9], [1, 0.14]);

    pieces.forEach((p, i) => {
      const n = share(totalChalk, i);
      if (n <= 0) return;
      const avail = Math.max(0.24, maxEnd - p.at - p.emit);
      const minLife = Math.min(0.42, avail * 0.62);
      const maxLife = Math.min(0.8, avail);

      fx.sprites({
        name: 'chalkDust',
        at: p.at,
        emit: p.emit,
        space: 'ground',
        sprite: 'puff',
        count: n,
        life: [minLife, Math.max(minLife + 0.04, maxLife)],
        from: { shape: 'arc', r: R * k, a0: p.from, a1: p.to },
        dir: UP,
        spread: calm ? 0.95 : 1.85,
        speed: [0.75 * (calm ? 0.62 : 1), 1.65 * (calm ? 0.62 : 1)],
        drag: 2.5,
        gravity: 2.6,
        size: [0.125 * (0.76 + 0.24 * bWidth) * k, 0.24 * (0.76 + 0.24 * bWidth) * k],
        sizeOver: puffSizeOver,
        alphaOver: pix ? undefined : fade(0.1, 0.45),
        rot: [-0.8, 0.8],
        spin: calm ? 0 : [-1.5, 1.5],
        wobble: calm ? undefined : { amp: 0.07, freq: 1.3 },
        color: ['primary', 'accent', 'secondary'],
        glow: 0.3,
      });
    });
  }

  // 5. Fine chalk grains and straw specks catching the warm hall lamplight as they settle.
  if (moteN > 0) {
    const totalMotes = Math.max(1, Math.round(moteN * fx.intensity));
    const maxEnd = Math.min(1.11, Math.max(0.58, 0.96 / Math.pow(fSpeed, 0.52)));
    const moteSizeOver = pix
      ? keys([0, 0.46], [0.16, 1], [0.68, 0.8], [1, 0])
      : keys([0, 0.28], [0.18, 1], [0.72, 0.85], [1, 0.12]);

    pieces.forEach((p, i) => {
      const n = share(totalMotes, i);
      if (n <= 0) return;
      const avail = Math.max(0.2, maxEnd - p.at - p.emit);
      const minLife = Math.min(0.34, avail * 0.58);
      const maxLife = Math.min(0.7, avail);

      fx.sprites({
        name: 'lamplightMotes',
        at: p.at + 0.015,
        emit: p.emit,
        space: 'ground',
        sprite: 'mote',
        count: n,
        life: [minLife, Math.max(minLife + 0.04, maxLife)],
        from: { shape: 'arc', r: R * k, a0: p.from, a1: p.to },
        dir: UP,
        spread: calm ? 0.9 : 1.9,
        speed: [0.9 * (calm ? 0.62 : 1), 1.95 * (calm ? 0.62 : 1)],
        drag: 1.9,
        gravity: 2.9,
        size: [0.05 * k, 0.09 * k],
        sizeOver: moteSizeOver,
        alphaOver: pix ? undefined : fade(0.08, 0.4),
        wobble: calm ? undefined : { amp: 0.07, freq: 1.8 },
        color: ['core', 'accent', 'secondary'],
        glow: 0.88,
      });
    });
  }

  // 6. Overhead dojo lamplight catching the rising chalk arc.
  fx.light({
    name: 'lamplight',
    at: 0,
    dur: scuffDur,
    pos: [R * 0.42 * k, 0.2],
    color: 'accent',
    intensity: keys([0, 0.25], [0.16, 1.1], [0.58, 0.72], [0.92, 0]),
    radius: (2.2 + 1.5 * R) * k,
  });

  // Subtle floor-sweep feel & timed dojo audio cues.
  if (!calm) {
    fx.feel({ at: 0.04, shake: 0.09 * (0.7 + 0.3 * bWidth), zoom: 0.016 });
  }
  fx.sound('whoosh', { at: 0.01, volume: 0.58, pitch: 1.08 });
  fx.sound('sweep', { at: 0.06, volume: 0.5, pitch: 0.92 + 0.1 * fSpeed });
  fx.sound('sparkle', { at: 0.22, volume: 0.28, pitch: 1.15 });
}

export default defineEffect({
  id: 'trail.crescent-kick-arc-trail',
  title: 'Crescent Kick Arc Trail',
  category: 'trail',
  kind: 'trail',
  objects: [],
  use: 'A sweeping heel drags a curved chalk arc across woven tatami, lifting pale dust into the lamplight before it settles into the grain; place at the pivot and aim along the kick.',
  find: {
    en: [
      'crescent kick trail',
      'heel scuff',
      'tatami chalk arc',
      'martial arts kick',
      'kick arc trail',
      'chalk dust sweep',
      'roundhouse trail',
      'dojo sweep',
    ],
    zh: ['月牙踢拖尾', '回旋踢轨迹', '榻榻米粉笔痕', '脚跟划痕', '武术踢击弧光', '扬尘弧线'],
  },
  events: ['attack.melee', 'footstep', 'dash'],
  source: 'crescent-kick-arc-trail/chalk-ring-heel-scuff-tatami',
  timing: 'once',
  duration: DURATION,
  extent: 2.0,
  // At arcRadius 2.15, scuffLength 4.4 and bandWidth 1.85, the tatamiScuff quad reaches 2.71 and drifting chalk puffs reach ~3.1.
  extentMax: 3.35,
  center: [0.35, 0],
  elemental: true,
  params: {
    scuffLength: {
      default: 2.6,
      min: 1.1,
      max: 4.4,
      about: 'Angular length of the curved heel scuff arc across the tatami, in radians.',
    },
    chalkPuff: {
      default: 22,
      min: 0,
      max: 48,
      about: 'Pale chalk dust puffs lifted into the lamplight behind the sweeping heel; 0 for none.',
    },
    fadeSpeed: {
      default: 1,
      min: 0.5,
      max: 1.8,
      about: 'How quickly the chalk band and hanging dust settle back into the woven tatami grain: 0.5 lingers, 1.8 clears swiftly.',
    },
    arcRadius: {
      default: 1.35,
      min: 0.75,
      max: 2.15,
      about: 'Radius of the curved kick sweep across the floor, in units.',
    },
    bandWidth: {
      default: 1,
      min: 0.5,
      max: 1.85,
      about: 'Width of the chalk scuff band and sweeping heel arc ribbon.',
    },
    grainDepth: {
      default: 1,
      min: 0.35,
      max: 1.8,
      about: 'Prominence of the woven rice-straw tatami ribs and flanking pressed-straw track.',
    },
    moteCount: {
      default: 16,
      min: 0,
      max: 36,
      about: 'Fine chalk specks glinting in the hall lamplight as they settle; 0 for none.',
    },
  },
  variants: {
    dojoChalk: {
      about: 'Classic dojo practice sweep: crisp ivory chalk over warm straw-gold tatami grain with generous hanging dust.',
      colors: ['#f2e6c9', '#b8944f', '#fff8e3'],
      params: { chalkPuff: 34, grainDepth: 1.5, bandWidth: 1.25, fadeSpeed: 0.75 },
    },
    wideSweep: {
      about: 'Full-turn crescent kick: a wide cobalt-and-silver arc spanning nearly three-quarters of a circle with rich dust.',
      colors: ['#5cb8ff', '#25529e', '#d6f0ff'],
      params: { scuffLength: 4.1, arcRadius: 1.85, bandWidth: 1.4, chalkPuff: 30, moteCount: 28 },
      shake: 1.4,
    },
    quickPivot: {
      about: 'Sharp short heel pivot: a compact, fast crimson scuff that clears swiftly with minimal dust.',
      colors: ['#ff5a4f', '#8f2230', '#ffd07a'],
      speed: 1.35,
      params: { scuffLength: 1.4, arcRadius: 0.9, fadeSpeed: 1.6, chalkPuff: 8, moteCount: 6 },
    },
    dryMat: {
      about: 'Bare straw scuff with no chalk cloud: a deep green-gold woven imprint traced by fine lamplight specks alone.',
      colors: ['#8ed957', '#4a7a29', '#e8ff99'],
      params: { chalkPuff: 0, grainDepth: 1.75, bandWidth: 0.85, moteCount: 24 },
      parts: { chalkDust: { off: true } },
      sounds: { whoosh: 'sweep' },
    },
    greyDustArc: {
      about: 'A curved sweep of grey dust breaks into fine grains as it settles.',
      colors: ['#a3a3a3', '#696969', '#bcbcbc', '#898989'],
      glow: 0,
      shake: 0,
      speed: 0.86,
      density: 1.65,
      params: { scuffLength: 2.65, arcRadius: 1.55, chalkPuff: 48, moteCount: 18, fadeSpeed: 1.1 },
      parts: {
        tatamiScuff: { off: true },
        heelArc: { off: true },
        heelGlint: { off: true },
        lamplight: { off: true },
        chalkDust: { size: 1.76 },
        lamplightMotes: { size: 1.45 },
      },
      sounds: { sparkle: 'sweep' },
    },
    silkSpin: {
      about: 'A broad crimson sash sweeps around the pivot with a gold hem trailing the turn.',
      colors: ['#b41242', '#520935', '#ffcd67', '#ff9960'],
      scale: 1.45,
      glow: 0,
      shake: 0,
      speed: 0.65,
      params: { scuffLength: 4.4, arcRadius: 0.84, bandWidth: 1.85, chalkPuff: 0, moteCount: 8, fadeSpeed: 1.8 },
      parts: {
        tatamiScuff: { off: true },
        heelGlint: { off: true },
        lamplight: { off: true },
        heelArc: { size: 2.6 },
        lamplightMotes: { size: 0.55 },
      },
      sounds: { sparkle: 'sweep' },
    },
    grassDust: {
      about: 'A sharp turn on grass kicks up a curved trail of tan dust and green clippings.',
      colors: ['#69943c', '#385b24', '#a3ba50', '#809c42'],
      glow: 0,
      shake: 0,
      speed: 0.85,
      params: {
        scuffLength: 2.2, arcRadius: 1.6, bandWidth: 1.48, grainDepth: 0.55,
        chalkPuff: 36, moteCount: 26, fadeSpeed: 0.95,
      },
      parts: {
        heelArc: { off: true },
        heelGlint: { off: true },
        lamplight: { off: true },
        chalkDust: { colors: ['#98673c', '#b5996c', '#dbb883'], size: 2.35 },
        lamplightMotes: { size: 1.85, colors: ['#83a944', '#56742c', '#aac958', '#99bc52'] },
      },
      sounds: { sparkle: 'sweep' },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
