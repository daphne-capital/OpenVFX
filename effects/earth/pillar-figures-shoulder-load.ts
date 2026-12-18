import { clamp01, defineEffect, ease, fade, keys, lerp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { bearerBust, bearerEyes } from '../../shapes/earth-pillar-figures-shoulder-load.ts';

type Params =
  | 'glintRate'
  | 'eyeSize'
  | 'lampWarmth'
  | 'pillarHeight'
  | 'loadStrain'
  | 'strainArcs'
  | 'grit'
  | 'shiver';

// Two seconds: a whole number of drawings in both stepped themes (30 at 15 fps, 24 at 12 fps), so the loop wraps cleanly.
const PERIOD = 2;
const OPEN = 0.24;
const RELEASE = 0.55;

/** Closing collapse over the release: shrinks cleanly to zero well before the release ends (zero flat-theme ghosts). */
function closePillar(flat: boolean, endAt = 0.62): (e: number) => number {
  return (e) => {
    if (e >= endAt) return 0;
    const v = 1 - ease.in(clamp01(e / endAt));
    return flat && v < 0.24 ? 0 : v;
  };
}

/** Shared builder for normal and reduced-motion plays. `calm` removes weight-shift shiver and camera feel. */
function make(fx: Fx<Params>, calm: boolean): void {
  const H = fx.p.pillarHeight;
  const cycles = calm ? 1 : Math.round(fx.p.glintRate);
  const eyeSize = fx.p.eyeSize;
  const warmth = fx.p.lampWarmth;
  const strain = fx.p.loadStrain;
  const arcGain = fx.p.strainArcs;
  const gritRate = fx.p.grit;
  const shiver = calm ? 0 : fx.p.shiver;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Pillar base anchors at y = 0 while shoulders, carved head, and balcony lintel rise cleanly upward.
  const quadW = H * 0.96;
  const quadH = H * 1.02;
  const pos: Vec2 = [0, 0.74 * quadH];
  const openScale = (u: number): number => 0.38 + 0.62 * ease.outBack(clamp01(u));
  const openAlpha = flat ? 1 : fade(0.22, 0);
  const shut = closePillar(flat, 0.62);
  const closeRib = closePillar(flat, 0.4);
  const closeRibAlpha = keys([0, 1], [0.4, 1], [0.44, 0]);

  // ---- 1. Carved stone balcony bearer figure with braced shoulders and glowing structural load seams.
  const bustP = { cycles, warmth, strain, shiver, solid: flat ? 1 : 0 };
  fx.shape(bearerBust, {
    name: 'bearer',
    loop: false,
    dur: OPEN,
    pos,
    size: [(u) => quadW * openScale(u), (u) => quadH * openScale(u)],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.34 : 0.05,
    alpha: openAlpha,
    p: { ...bustP, shiver: 0 },
  });
  fx.shape(bearerBust, {
    name: 'bearer',
    at: OPEN,
    pos,
    size: [quadW, quadH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.34 : 0.05,
    p: bustP,
    close: { size: shut },
  });

  // ---- 2. Shallow carved stone eyes catching raking lamplight with sweeping glints & catch-light flares.
  const eyeP = { cycles, eyeSize, warmth, shiver, solid: flat ? 1 : 0 };
  fx.shape(bearerEyes, {
    name: 'eyes',
    loop: false,
    dur: OPEN,
    pos,
    size: [(u) => quadW * openScale(u), (u) => quadH * openScale(u)],
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: soft ? 0.78 : 0.06,
    alpha: openAlpha,
    p: { ...eyeP, shiver: 0 },
  });
  fx.shape(bearerEyes, {
    name: 'eyes',
    at: OPEN,
    pos,
    size: [quadW, quadH],
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: soft ? 0.78 : 0.06,
    p: eyeP,
    close: { size: shut },
  });
  fx.light({
    name: 'eyes',
    at: OPEN,
    pos: [0, pos[1] + 0.24 * quadH],
    color: 'accent',
    intensity: (u) => (0.55 + 0.45 * (0.5 - 0.5 * Math.cos(u * Math.PI * 2 * cycles))) * warmth * 0.75 * k,
    radius: H * 2.2,
    close: { alpha: keys([0, 1], [0.58, 0]) },
  });

  // ---- 3. Symmetrical load-bearing tension arcs running from the bearer's shoulders into the balcony lintel.
  if (arcGain > 0) {
    const ribBaseW = (0.046 + 0.028 * arcGain) * Math.sqrt(H) * (flat ? Math.sqrt(chunk) * 0.85 : 1);
    for (let i = 0; i < 2; i += 1) {
      const side = i === 0 ? -1 : 1;
      const path = (s: number, u: number): Vec2 => {
        const breath = 0.5 - 0.5 * Math.cos(u * Math.PI * 2 * cycles);
        const bulge = Math.sin(s * Math.PI) * (0.21 + 0.06 * breath) * quadW;
        const x = side * (lerp(0.36, 0.58, s) * quadW + bulge);
        const y = pos[1] + lerp(-0.1, 0.53, s) * quadH + shiver * 0.02 * breath * quadH;
        return [x, y];
      };
      fx.ribbon({
        name: 'strain',
        at: OPEN,
        path,
        head: (u) => {
          const ph = (u * cycles) % 1;
          return ease.outCubic(clamp01(ph / 0.45));
        },
        tail: (u) => {
          const ph = (u * cycles) % 1;
          return ease.in(clamp01((ph - 0.42) / 0.48));
        },
        width: (u) => {
          const ph = (u * cycles) % 1;
          const env = Math.sin(clamp01(ph / 0.9) * Math.PI) * (ph < 0.9 ? 1 : 0);
          return flat && env < 0.22 ? 0 : ribBaseW * env;
        },
        taper: (s) => Math.sin(Math.min(1, s) * Math.PI) ** 0.7,
        color: i === 0 ? ['accent', 'core', 'secondary'] : ['secondary', 'core', 'primary'],
        alpha: flat ? 1 : 0.82,
        glow: soft ? 0.9 : 0.08,
        segments: 16,
        close: { size: closeRib, alpha: closeRibAlpha },
      });
    }
  }

  // ---- 4. Falling stone grit and lamplight-caught dust trickling from the balcony joint under real gravity.
  // Max life 1.0 divides PERIOD (2 s) cleanly so the continuous stream loops seamlessly.
  if (gritRate > 0) {
    const rate = gritRate * fx.intensity;
    const pScale = Math.sqrt(H / 1.5) * (pix ? 0.8 : 1);
    const sizeCurve = pix ? keys([0, 0.45], [0.16, 1], [0.76, 0.8], [1, 0]) : keys([0, 0.25], [0.18, 1], [0.78, 0.8], [1, 0]);
    const alphaCurve = pix ? undefined : fade(0.1, 0.34);
    const shrinkOut = { size: keys([0, 1], [0.3, 0]) };
    const jointY = pos[1] + 0.5 * quadH;

    fx.sprites({
      name: 'grit',
      sprite: 'mote',
      rate: rate * 0.65,
      life: [0.55, 1],
      from: { shape: 'box', w: 1.32 * quadW, h: 0.14 * quadH, at: [0, jointY] },
      dir: -Math.PI * 0.5,
      spread: 0.55,
      speed: [0.16 * H, 0.48 * H],
      gravity: 1.95,
      drag: 0.85,
      wobble: calm ? undefined : { amp: 0.05, freq: 1.6 },
      size: [0.058 * pScale, 0.105 * pScale],
      sizeOver: sizeCurve,
      alphaOver: alphaCurve,
      color: ['secondary', 'primary', 'accent'],
      glow: 0.6,
      close: shrinkOut,
    });

    fx.sprites({
      name: 'grit',
      sprite: 'spark',
      rate: rate * 0.35,
      life: [0.4, 1],
      from: { shape: 'box', w: 1.15 * quadW, h: 0.16 * quadH, at: [0, jointY - 0.06 * quadH] },
      dir: -Math.PI * 0.5,
      spread: 0.75,
      speed: [0.22 * H, 0.56 * H],
      gravity: 2.35,
      drag: 0.7,
      rot: 'velocity',
      size: [0.042 * pScale, 0.072 * pScale],
      aspect: [1.6, 2.8],
      sizeOver: sizeCurve,
      alphaOver: alphaCurve,
      color: ['accent', 'core', 'primary'],
      glow: 0.92,
      close: shrinkOut,
    });

    // Final dust settle puff when the load relaxes on stop, finishing cleanly inside RELEASE.
    fx.sprites({
      name: 'grit',
      when: 'stop',
      sprite: 'mote',
      count: Math.max(2, Math.round(gritRate * 0.45 * k)),
      emit: 0.04,
      life: [0.18, 0.32],
      from: { shape: 'box', w: 0.95 * quadW, h: 0.2 * quadH, at: [0, jointY - 0.1 * quadH] },
      dir: -Math.PI * 0.5,
      spread: 0.9,
      speed: [0.3 * H, 0.75 * H],
      gravity: 2.2,
      drag: 1.6,
      size: [0.05 * pScale, 0.09 * pScale],
      sizeOver: keys([0, 0.5], [0.2, 1], [0.75, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fade(0.06, 0.3),
      color: ['accent', 'secondary', 'core'],
      glow: 0.75,
    });
  }

  // ---- Audio & subtle heavy-stone feel
  fx.sound('shield', { at: 0.02, pitch: 0.78, volume: 0.45 });
  fx.sound('rain', { loop: true, pitch: 0.65, volume: 0.28 });
  fx.sound('sweep', { when: 'stop', pitch: 0.85, volume: 0.4 });
  if (!calm) {
    fx.feel({ at: 0.04, shake: 0.025, zoom: 0.01 });
  }
}

export default defineEffect({
  id: 'earth.pillar-figures-shoulder-load',
  title: 'Pillar Figures Shoulder Load',
  category: 'earth',
  kind: 'glints',
  objects: ['bearer'],
  source: 'pillar-figures-shoulder-load/vaskholm-bearer-eye-glint',
  use: 'A carved stone balcony bearer figure shifts subtly under its overhead lintel load as warm lamplight glints slide across its two shallow stone eyes and fine grit falls from the joint.',
  find: {
    en: ['stone bearer', 'caryatid pillar', 'atlas statue', 'eye glint', 'balcony load', 'carved column', 'falling grit', 'architectural stone'],
    zh: ['石像柱', '承重雕像', '雕像眼芒', '石屑飘落', '廊柱负重', '灯火石雕'],
  },
  events: ['buff.defense', 'world.quake'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.16,
  extent: 1.95,
  // Stone pillar stands upright from (0, 0) while shoulders, eyes, and overhead balcony lintel rise upward.
  center: [0, 0.92],
  // At pillarHeight 2.1, strainArcs 1.8, grit 44: falling grit and lintel reach ~3.1 from center.
  extentMax: 3.4,
  elemental: true,
  params: {
    glintRate: { default: 2, min: 1, max: 4, about: 'Sliding lamplight eye glints and subtle weight-shift breaths per 2 s loop; rounded to a whole number.' },
    eyeSize: { default: 1, min: 0.55, max: 1.65, about: 'Scale of the carved bearer figure’s two shallow stone eyes and catch-light flares.' },
    lampWarmth: { default: 1, min: 0.25, max: 1.8, about: 'Brightness of the warm raking lamplight washing across the eyes, brow, and stone shoulders.' },
    pillarHeight: { default: 1.55, min: 0.85, max: 2.1, about: 'Overall height scale of the carved stone bearer figure and balcony lintel, in units.' },
    loadStrain: { default: 1, min: 0.2, max: 1.8, about: 'Intensity of the glowing structural strain veins across the bearer’s shoulders and lintel seam.' },
    strainArcs: { default: 1, min: 0, max: 1.8, about: 'Thickness of the glowing tension arcs rising from the shoulders into the balcony lintel; 0 for none.' },
    grit: { default: 18, min: 0, max: 44, about: 'Falling stone grit grains and lamplight dust trickling off the balcony joint per second; 0 for none.' },
    shiver: { default: 1, min: 0.15, max: 2, about: 'Subtle stone weight-shift heave and breath motion under the overhead balcony load.' },
  },
  variants: {
    underStone: {
      about: 'Two faint blue glints pulse beneath the heavy stone brow of a carved pillar.',
      colors: ['#626c77', '#252b38', '#7499ad', '#9dc7dc'],
      speed: 0.68,
      glow: 0.16,
      params: { glintRate: 2, eyeSize: 0.72, lampWarmth: 0.34, pillarHeight: 1.85, loadStrain: 0.24, strainArcs: 0, grit: 0, shiver: 0.15 },
    },
    sunlitCarving: {
      about: 'A slow glint of sunlight crosses the carved eyes and brow of a pale limestone figure.',
      colors: ['#bcb6a9', '#475261', '#f7e3b0', '#fffdf5'],
      speed: 0.8,
      glow: 0.32,
      params: { glintRate: 1, eyeSize: 0.7, lampWarmth: 1.1, pillarHeight: 1.85, loadStrain: 0.2, strainArcs: 0, grit: 0, shiver: 0.15 },
    },
    vaskholmLamp: {
      about: 'Warm amber hall lamplight raking across a sandstone bearer with steady golden eye glints and gentle falling grit.',
      colors: ['#d6a168', '#64748b', '#fbbf24', '#fef3c7'],
      params: { lampWarmth: 1.45, eyeSize: 1.2, glintRate: 2, grit: 22 },
    },
    frostCrack: {
      about: 'A weathered winter gatehouse slate bearer straining under ice-lit cracks with bright cyan tension arcs.',
      colors: ['#94a3b8', '#334155', '#38bdf8', '#e0f2fe'],
      params: { loadStrain: 1.7, strainArcs: 1.65, shiver: 1.4, grit: 30 },
    },
    forgeGlow: {
      about: 'A furnace-lit dark stone bearer trembling rapidly under heavy load with fierce fiery eye sweeps and sparks.',
      colors: ['#a8a29e', '#44403c', '#f97316', '#ffedd5'],
      speed: 1.35,
      params: { glintRate: 4, lampWarmth: 1.75, loadStrain: 1.8, shiver: 1.85, grit: 40 },
    },
    mossCrypt: {
      about: 'A quiet moss-toned vault figure with wide, slow-glinting eyes, gentle warmth, and no strain arcs.',
      colors: ['#6ee7b7', '#3f6212', '#a3e635', '#ecfccb'],
      speed: 0.72,
      params: { eyeSize: 1.5, glintRate: 1, strainArcs: 0, grit: 8 },
    },
    quietWatch: {
      about: 'A compact, still sentinel column with minimal stone shiver, soft dim warmth, and no falling grit.',
      params: { pillarHeight: 0.95, shiver: 0.2, lampWarmth: 0.45, strainArcs: 0.45, grit: 0 },
      volume: 0.45,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
