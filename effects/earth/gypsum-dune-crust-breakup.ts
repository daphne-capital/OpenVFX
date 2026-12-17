import { clamp01, defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { gypsumCracks, gypsumCrust } from '../../shapes/earth-gypsum-dune-crust-breakup.ts';

type Param =
  | 'crackCount'
  | 'spreadSpeed'
  | 'radius'
  | 'crackWidth'
  | 'branching'
  | 'flakes'
  | 'dust'
  | 'glints';

const DURATION = 1.8;
const UP = Math.PI / 2;

/** Builds a kinked radial crack path matching the fracture shader geometry for a propagating seam ribbon. */
function makeSeamPath(angle: number, length: number, kinkAmp: number, s1: number, s2: number): (s: number, u: number) => Vec2 {
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  return (s: number): Vec2 => {
    const r = s * length;
    const tri1 = Math.abs(((s * 2.4 + s1) % 1 + 1) % 1 - 0.5) * 4 - 1;
    const tri2 = Math.abs(((s * 5.8 + s2) % 1 + 1) % 1 - 0.5) * 4 - 1;
    const env = clamp01((s - 0.02) / 0.14);
    const lat = kinkAmp * (tri1 * 0.65 + tri2 * 0.35) * env;
    return [cosA * r - sinA * lat, sinA * r + cosA * lat];
  };
}

/** Deterministic hash matching the crack shader's per-sector angle jitter so ribbons ride the opening hairlines. */
function fractHash(x: number, y: number): number {
  const d = x * 127.1 + y * 311.7;
  const s = Math.sin(d) * 43758.5453123;
  return s - Math.floor(s);
}

/** Shared builder for both standard and reduced-motion playback. */
function buildBreakup(fx: Fx<Param>, calm: boolean): void {
  const R = fx.p.radius;
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const cracks = Math.round(fx.p.crackCount);
  const speed = fx.p.spreadSpeed * (calm ? 0.65 : 1);
  const branch = fx.p.branching;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const phase = fx.rand.next();

  // Staged outward fracture wave: initial snap at the centre, then branching cracks race outward across the slabs.
  const spreadEnd = clamp01(0.68 / speed);
  const progress = (u: number): number => ease.outCubic(clamp01(u / Math.max(spreadEnd, 0.2)));

  // 1. Fracturing pale gypsum crust slabs on the ground: large irregular desert plates that crack apart and flake away.
  const crustQuad = R * 1.16;
  const plateDensity = 1.45 + 0.08 * cracks;
  fx.shape(gypsumCrust, {
    name: 'crust',
    space: 'ground',
    dur: 1.66,
    size: crustQuad,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: flat ? 0 : 0.22,
    alpha: flat ? 1 : keys([0, 0], [0.07, 0.96], [0.76, 0.94], [0.96, 0], [1, 0]),
    p: {
      radius: 0.92,
      progress,
      split: (u: number): number => 0.14 + 0.86 * Math.min(1.6, fx.p.crackWidth * 0.72) * progress(u),
      plates: plateDensity,
      branch,
      retract: keys([0, 0], [0.64, 0], [0.96, 1], [1, 1]),
      phase,
      solid: flat ? 1 : 0,
    },
  });

  // 2. Branching web of angular hairline cracks racing outward from the stress centre across the slabs.
  const crackQuad = R * 1.18;
  const baseWidth = (0.032 + 0.008 * Math.min(chunk, 1.7)) * fx.p.crackWidth;
  // Recede the fracture web cleanly back inward at the end so flat & pixel themes never pop off at full span.
  const crackClose = keys([0, 1], [0.7, 1], [0.92, 0], [1, 0]);
  fx.shape(gypsumCracks, {
    name: 'cracks',
    space: 'ground',
    dur: 1.62,
    size: crackQuad,
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: flat ? 0 : 0.72,
    alpha: flat ? 1 : keys([0, 0.2], [0.06, 1], [0.72, 1], [0.93, 0], [1, 0]),
    p: {
      cracks,
      reach: (u: number): number => (0.08 + 0.84 * progress(u)) * crackClose(u),
      width: keys([0, baseWidth * 0.45], [0.14, baseWidth], [0.66, baseWidth * 0.94], [0.92, 0], [1, 0]),
      branch,
      phase,
      tipGlow: calm ? keys([0, 0.3], [0.5, 0.15], [1, 0]) : keys([0, 1], [0.42, 0.8], [0.75, 0.15], [1, 0]),
      solid: flat ? 1 : 0,
    },
  });

  // 3. Propagating crystal-edge stress seams riding right along the opening primary fracture rays.
  const seamCount = Math.min(4, Math.max(2, Math.round(cracks * 0.5)));
  const seamDur = Math.min(1.22, Math.max(0.46, 0.94 / Math.sqrt(speed)));
  const sector = TAU / cracks;
  const baseAngle = phase * TAU;
  const seamWidth = (0.072 + 0.032 * fx.p.crackWidth) * Math.sqrt(R * 0.58) * (flat ? 1.18 : 1);
  for (let i = 0; i < seamCount; i++) {
    const si = Math.floor((i * cracks) / seamCount);
    const h1 = fractHash(si + 1.3, (phase % 1) * 37 + 2.1);
    const h2 = fractHash(si + 7.9, (phase % 1) * 53 + 5.7);
    const h3 = fractHash(si + 13.4, (phase % 1) * 29 + 9.3);
    const a = baseAngle + si * sector + (h1 - 0.5) * sector * 0.38;
    const len = crackQuad * Math.min(0.92, 0.9 * (1.02 - 0.2 * h3));
    const kink = crackQuad * 0.075 * branch;
    fx.ribbon({
      name: 'seams',
      space: 'ground',
      at: 0.02 + i * 0.04,
      dur: seamDur,
      path: makeSeamPath(a, len, kink, h1 * 5, h2 * 7),
      head: ramp(0.05, 1, ease.outCubic),
      tail: keys([0, 0], [0.38, 0.05], [0.92, 0.98], [1, 1]),
      width: keys([0, seamWidth * 0.55], [0.24, seamWidth], [0.76, seamWidth * 0.45], [1, 0]),
      taper: (s: number): number => Math.sin(clamp01(s) * Math.PI) ** 0.5,
      color: ['accent', 'accent', 'core'],
      alpha: 1,
      glow: flat ? 0 : 0.8,
      segments: 18,
    });
  }

  // 4. Curled gypsum flakes popping loose as slabs crack apart, then tumbling back down under real gravity.
  if (fx.p.flakes > 0) {
    const flakeCount = fx.p.flakes * k;
    const flakeSpeed = calm ? 0.55 : 1;
    fx.sprites({
      name: 'flakes',
      sprite: 'shard',
      at: 0.06,
      count: flakeCount,
      emit: Math.min(0.58, 0.48 / Math.sqrt(speed)),
      life: [0.46, 0.88],
      from: { shape: 'disc', r: R * 0.82 },
      dir: UP,
      spread: 1.5,
      speed: [1.2 * flakeSpeed, 2.75 * flakeSpeed],
      gravity: 6.4,
      drag: 1.35,
      size: [0.105, 0.19],
      aspect: [1.35, 2.35],
      rot: [0, TAU],
      spin: calm ? [-2.2, 2.2] : [-7.5, 7.5],
      sizeOver: flat
        ? keys([0, 0.35], [0.14, 1], [0.74, 0.85], [1, 0])
        : keys([0, 0.4], [0.16, 1], [0.78, 0.78], [1, 0.2]),
      alphaOver: flat ? undefined : fade(0.08, 0.32),
      color: ['core', 'primary', 'accent'],
      glow: flat ? 0 : 0.45,
    });
  }

  // 5. Dry pale gypsum dust puffs lifting from the widening fracture seams and settling gently.
  if (fx.p.dust > 0) {
    const dustCount = fx.p.dust * k;
    const dustScale = 1 / Math.sqrt(Math.max(chunk, 1));
    fx.sprites({
      name: 'dust',
      sprite: 'puff',
      at: 0.1,
      count: dustCount,
      emit: Math.min(0.62, 0.52 / Math.sqrt(speed)),
      life: [0.52, 0.94],
      from: { shape: 'disc', r: R * 0.85 },
      dir: UP,
      spread: 1.7,
      speed: calm ? [0.4, 0.95] : [0.68, 1.62],
      gravity: 1.15,
      drag: 2.1,
      size: [0.19 * dustScale * Math.sqrt(R * 0.55), 0.34 * dustScale * Math.sqrt(R * 0.55)],
      sizeOver: flat
        ? keys([0, 0.28], [0.22, 1], [0.72, 0.85], [1, 0])
        : keys([0, 0.45], [0.25, 1.15], [1, 0.35]),
      rot: [0, TAU],
      spin: [-1.1, 1.1],
      wobble: { amp: 0.06, freq: 1.6 },
      color: ['secondary', 'primary'],
      alpha: flat ? 0.92 : 0.72,
      alphaOver: flat ? undefined : fade(0.14, 0.46),
      glow: flat ? 0 : 0.25,
    });
  }

  // 6. Crisp selenite crystal glints catching the sun along the fresh split slab edges.
  if (fx.p.glints > 0) {
    const glintCount = fx.p.glints * k;
    fx.sprites({
      name: 'glints',
      sprite: 'flare',
      at: 0.08,
      count: glintCount,
      emit: Math.min(0.68, 0.56 / Math.sqrt(speed)),
      life: [0.24, 0.52],
      from: { shape: 'ring', r: R * 0.68 },
      speed: [0.15, 0.45],
      drag: 3,
      size: [0.095, 0.175],
      rot: [0, TAU],
      spin: calm ? [-0.6, 0.6] : [-2.4, 2.4],
      sizeOver: keys([0, 0], [0.24, 1], [0.72, 0.65], [1, 0]),
      alphaOver: flat ? undefined : fade(0.12, 0.34),
      color: ['core', 'accent'],
      glow: flat ? 0 : 0.95,
    });
  }

  // Subtle sun-catch light pulse from the breaking mineral seams.
  fx.light({
    name: 'glints',
    dur: 0.95,
    color: 'accent',
    intensity: keys([0, 0.2], [0.16, calm ? 0.85 : 1.35], [1, 0]),
    radius: R * 2.5,
  });

  // Crisp dry seismic snap feel and layered fracture audio.
  fx.feel(calm ? { hitstop: 25 } : { shake: 0.26, hitstop: 28 });
  fx.sound('pop', { at: 0, pitch: 1.38, volume: 0.72 });
  fx.sound('hit', { at: 0.09 / Math.sqrt(speed), pitch: 1.24, volume: 0.56 });
  fx.sound('sparkle', { at: 0.24 / Math.sqrt(speed), pitch: 1.32, volume: 0.42 });
}

export default defineEffect({
  id: 'earth.gypsum-dune-crust-breakup',
  title: 'Gypsum crust breakup',
  category: 'earth',
  kind: 'branch',
  objects: ['crust'],
  source: 'gypsum-dune-crust-breakup/gypsum-hairline-start',
  use: 'A dry gypsum desert crust snaps with a hairline crack that branches into polygonal slabs, popping flakes and fine dust. Play it on the ground where the surface splits.',
  find: {
    en: [
      'gypsum crust',
      'dune crust breakup',
      'hairline cracks',
      'ground fracture',
      'desert crack',
      'salt pan split',
      'crust shatter',
      'earth crack',
    ],
    zh: ['石膏地壳', '沙丘裂纹', '地面龟裂', '细裂纹扩散', '盐碱地裂开', '地表碎裂'],
  },
  events: ['break.stone', 'land.heavy'],
  timing: 'once',
  duration: DURATION,
  extent: 2.6,
  // At radius 3.2, the fracture quad reaches 3.78 units and thrown flakes/dust stay inside 4.5 units.
  extentMax: 4.6,
  elemental: true,
  params: {
    crackCount: {
      default: 6,
      min: 3,
      max: 10,
      about: 'Number of primary branching hairline cracks radiating from the break; rounded to a whole number.',
    },
    spreadSpeed: {
      default: 1,
      min: 0.45,
      max: 2,
      about: 'How fast the hairline web races across the gypsum crust: 0.45 creeps slowly, 2 snaps open almost at once.',
    },
    radius: {
      default: 2,
      min: 0.9,
      max: 3.2,
      about: 'Radius of the fractured gypsum crust patch in units.',
    },
    crackWidth: {
      default: 1,
      min: 0.5,
      max: 2.2,
      about: 'Thickness of the fracture lines and inter-plate gaps: 0.5 is fine hairlines, 2.2 is wide fissures.',
    },
    branching: {
      default: 1,
      min: 0.2,
      max: 1.8,
      about: 'How strongly the hairline cracks kink and fork into secondary polygon slabs.',
    },
    flakes: {
      default: 18,
      min: 0,
      max: 42,
      about: 'Curled gypsum flakes popped upward as the crust splits; 0 for none.',
    },
    dust: {
      default: 14,
      min: 0,
      max: 34,
      about: 'Fine dry gypsum dust puffs lifting from the opening seams; 0 for none.',
    },
    glints: {
      default: 12,
      min: 0,
      max: 28,
      about: 'Fresh selenite edge glints flashing along the newly split slabs; 0 for none.',
    },
  },
  variants: {
    alkali: {
      about: 'A pale chalky salt-pan break with fine hairlines, extra selenite glints and light dust.',
      colors: ['#e8f4f8', '#7093a6', '#fff2a6'],
      params: { crackWidth: 0.7, glints: 24, dust: 10 },
    },
    magma: {
      about: 'A volcanic crust split: dark scorched slabs cracked by wide, fast-spreading fiery fissures with no dust.',
      colors: ['#ff5a1f', '#522214', '#ffe066'],
      params: { crackWidth: 1.9, spreadSpeed: 1.65, crackCount: 8, dust: 0 },
      parts: { dust: { off: true } },
    },
    hairline: {
      about: 'A quiet, slow hairline creep with four thin cracks, few flakes and no glints.',
      speed: 0.75,
      params: { crackCount: 4, crackWidth: 0.6, spreadSpeed: 0.6, flakes: 6, glints: 0 },
      parts: { glints: { off: true } },
    },
    shatter: {
      about: 'A heavy crust shatter: wide jagged fractures flinging thick flakes and dense gypsum dust.',
      params: { radius: 2.8, crackCount: 9, crackWidth: 1.7, branching: 1.6, flakes: 36, dust: 28 },
      shake: 1.6,
    },
    jade: {
      about: 'A mineral-stained desert crust splitting along luminous turquoise-emerald fracture veins.',
      colors: ['#2dd4a8', '#155e63', '#c8ff8c'],
      params: { crackCount: 7, branching: 1.4, glints: 20 },
    },
    shoreCrust: {
      about: 'A white mineral lime crust with cool shoreline crevices, crisp wet edge glints and no dry dust.',
      colors: ['#ffffff', '#3f768a', '#cdeef7'],
      speed: 0.75,
      glow: 0.3,
      params: { radius: 2.15, crackCount: 5, crackWidth: 0.7, branching: 0.55, spreadSpeed: 0.55, flakes: 4, dust: 0, glints: 24 },
      parts: { dust: { off: true }, seams: { off: true } },
    },
    saltFlake: {
      about: 'A matte white salt efflorescence crust cracking sharply and shedding heavy chalky white flakes and fine salt dust.',
      colors: ['#ffffff', '#8d969f', '#f2f6fa'],
      speed: 0.95,
      glow: 0.15,
      params: { radius: 1.75, crackCount: 7, crackWidth: 0.95, branching: 1.3, spreadSpeed: 0.95, flakes: 42, dust: 18, glints: 0 },
      parts: {
        glints: { off: true },
        seams: { off: true },
        flakes: { size: 1.4, colors: '#ffffff' },
        dust: { size: 0.85, colors: '#f4f7fa' },
      },
    },
    litSaltFault: {
      about: 'A golden crack forks through white salt crust, lighting the edges of the split plates.',
      colors: ['#dde2e9', '#53637b', '#ffad27'],
      glow: 0.5,
      params: { radius: 2.2, crackCount: 5, crackWidth: 0.75, branching: 1.25, spreadSpeed: 0.65, flakes: 0, dust: 0, glints: 0 },
      parts: {
        glints: { off: true },
        crust: { colors: ['#dde2e9', '#53637b', '#fcf9f1'] },
        cracks: { colors: ['#ff810e', '#fff2a0', '#a13a06'] },
        seams: { colors: ['#ffac0c', '#fffad0'], size: 1.5 },
      },
    },
    soilFurrow: {
      about: 'An elongated cracking soil furrow scar splitting open across dark brown earth with popping dirt clods and dry dust.',
      colors: ['#a66b3e', '#3a2212', '#d9a466'],
      speed: 1.05,
      glow: 0.08,
      params: { radius: 1.4, crackCount: 4, crackWidth: 1.75, branching: 0.75, spreadSpeed: 1.25, flakes: 14, dust: 16, glints: 0 },
      parts: {
        glints: { off: true },
        crust: { stretch: [1.58, 0.42] },
        cracks: { stretch: [1.62, 0.38], colors: ['#241208', '#d9a466', '#4a2812'] },
        seams: { stretch: [1.62, 0.38], colors: ['#c28b50', '#4d2d16'] },
        flakes: { size: 0.72, colors: ['#855530', '#bf8c5a', '#402512'] },
        dust: { size: 0.9, colors: ['#a88058', '#6e4c30'] },
      },
    },
  },
  build(fx) {
    buildBreakup(fx, false);
  },
  reduced(fx) {
    buildBreakup(fx, true);
  },
});
