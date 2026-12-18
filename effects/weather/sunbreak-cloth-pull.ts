import { defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { sunbreakGroundPool, sunbreakLightShafts, sunbreakVeilSheet } from '../../shapes/weather-sunbreak-cloth-pull.ts';

type Param =
  | 'tearLength'
  | 'ripSpeed'
  | 'goldWidth'
  | 'veilWidth'
  | 'shaftReach'
  | 'rayCount'
  | 'frayCount'
  | 'moteCount';

const DURATION = 1.6;
const UP = Math.PI / 2;
const DOWN = -Math.PI / 2;

/** Shared builder for normal and reduced-motion plays. `calm` keeps the full veil tear, sunbeams and audio without flutter. */
function make(fx: Fx<Param>, calm: boolean): void {
  const tearLen = fx.p.tearLength;
  const ripSpd = fx.p.ripSpeed;
  const goldW = fx.p.goldWidth;
  const veilW = fx.p.veilWidth;
  const reach = fx.p.shaftReach;
  const rays = Math.round(fx.p.rayCount);
  const k = Math.sqrt(fx.intensity);
  const phase = fx.rand.next();

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const px = fx.look.theme.pixel;

  const hemColors: readonly Role[] = fx.look.backdrop === 'light' ? ['accent', 'primary', 'secondary'] : ['core', 'accent', 'primary'];
  const frayColors: readonly Role[] = ['secondary', 'primary', 'accent'];
  const moteColors: readonly Role[] = fx.look.backdrop === 'light' ? ['accent', 'primary', 'secondary'] : ['core', 'primary', 'accent'];

  // Timing: cloud veil hangs (0..0.08), jagged middle seam unzips & peels open (0.06..tRipEnd),
  // gold shafts pour down onto the valley hills and hold luminous, then clear cleanly before 0.86.
  const ripDurU = Math.max(0.22, Math.min(0.46, 0.34 / Math.sqrt(ripSpd)));
  const tRipStart = 0.06;
  const tRipEnd = tRipStart + ripDurU;
  const ripEndSec = tRipEnd * DURATION;

  const sceneScale = (u: number): number => {
    if (u < 0.07) return 0.65 + 0.35 * ease.outBack(u / 0.07);
    if (u < 0.72) return 1;
    const sc = 1 - ease.in(Math.min(1, (u - 0.72) / 0.12));
    return flat && sc < 0.24 ? 0 : sc;
  };
  const sceneAlpha = flat ? keys([0, 1], [0.83, 1], [0.84, 0]) : keys([0, 0.3], [0.06, 1], [0.72, 1], [0.88, 0]);

  const ripProg = (u: number): number => ease.inOut(Math.max(0, Math.min(1, (u - tRipStart) / Math.max(ripDurU, 0.05))));
  const veilY = reach * 0.42;
  const poolY = -reach * 0.58;

  // ---- 1. Fanning volumetric sunbreak light shafts pouring downward from the torn cloud seam ----
  const shaftAt = (tRipStart + ripDurU * 0.2) * DURATION;
  const shaftDur = Math.max(0.55, DURATION * 0.84 - shaftAt);
  fx.shape(sunbreakLightShafts, {
    name: 'sunShafts',
    at: shaftAt,
    dur: shaftDur,
    pos: (u) => {
      const gU = (shaftAt + u * shaftDur) / DURATION;
      const sc = sceneScale(gU);
      return [0.08 * sc, (veilY - reach * 0.52) * sc];
    },
    size: [
      (u) => {
        const gU = (shaftAt + u * shaftDur) / DURATION;
        return veilW * (0.82 + 0.22 * goldW) * sceneScale(gU);
      },
      (u) => {
        const gU = (shaftAt + u * shaftDur) / DURATION;
        return reach * 0.86 * sceneScale(gU);
      },
    ],
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    glow: flat ? 0.16 : 0.86,
    alpha: flat ? keys([0, 1], [0.88, 1], [0.9, 0]) : keys([0, 0.2], [0.16, 0.92], [0.76, 0.86], [0.94, 0]),
    p: {
      open: (u) => ease.outCubic(Math.min(1, u / 0.34)),
      rayCount: rays,
      goldWidth: goldW,
      phase: (u) => phase + (calm ? 0 : u * 0.8),
      px,
    },
  });

  // ---- 2. Warm sunlit rolling hillside crest brightening below the slanted sunbeams ----
  const poolAt = (tRipStart + ripDurU * 0.38) * DURATION;
  const poolDur = Math.max(0.45, DURATION * 0.83 - poolAt);
  fx.shape(sunbreakGroundPool, {
    name: 'valleyPool',
    at: poolAt,
    dur: poolDur,
    pos: (u) => {
      const gU = (poolAt + u * poolDur) / DURATION;
      return [0.1 * sceneScale(gU), poolY * sceneScale(gU)];
    },
    size: [
      (u) => {
        const gU = (poolAt + u * poolDur) / DURATION;
        return veilW * (0.76 + 0.22 * goldW) * sceneScale(gU);
      },
      (u) => {
        const gU = (poolAt + u * poolDur) / DURATION;
        return reach * 0.38 * sceneScale(gU);
      },
    ],
    color: 'accent',
    color2: 'primary',
    color3: 'secondary',
    glow: flat ? 0.14 : 0.72,
    alpha: flat ? keys([0, 1], [0.88, 1], [0.9, 0]) : keys([0, 0.2], [0.22, 0.88], [0.74, 0.82], [0.94, 0]),
    p: {
      open: (u) => ease.outCubic(Math.min(1, u / 0.38)),
      goldWidth: goldW,
      phase: (u) => phase + (calm ? 0 : u * 0.75),
      px,
    },
  });

  // ---- 3. Sagging overcast cloud-cloth veil splitting & peeling back along a jagged seam ----
  fx.shape(sunbreakVeilSheet, {
    name: 'cloudVeil',
    dur: DURATION,
    pos: (u) => [0, veilY * sceneScale(u)],
    size: [
      (u) => veilW * 1.08 * sceneScale(u),
      (u) => veilW * 0.68 * sceneScale(u),
    ],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: flat ? 0.12 : 0.62,
    alpha: sceneAlpha,
    p: {
      rip: ripProg,
      tearLen,
      goldWidth: goldW,
      phase: (u) => phase + (calm ? 0 : u * 0.5),
      px,
    },
  });

  // ---- 4. Twin golden frayed rip-hem ribbons peeling open along the upper & lower jagged cloth edges ----
  const hemStart = tRipStart * DURATION;
  const hemDur = DURATION * 0.77;
  for (const side of [-1, 1] as const) {
    fx.ribbon({
      name: 'ripThreads',
      at: hemStart,
      dur: hemDur,
      segments: 26,
      path: (s, u): Vec2 => {
        const gU = (hemStart + u * hemDur) / DURATION;
        const sc = sceneScale(gU);
        const rp = ripProg(gU);
        const halfW = Math.min(0.68, 0.4 * tearLen * Math.min(1, rp / 0.55)) * veilW * 1.08;
        const nx = s * 2 - 1;
        const x = nx * halfW;
        const uvx = x / Math.max(veilW * 1.08, 0.5);
        const sag = -0.15 * (1 - Math.min(1, uvx * uvx * 1.35)) * veilW * 0.68;
        const slantY = uvx * 0.08 * veilW * 0.68;
        const jag = (0.048 * Math.sin(uvx * 23 + 0.9) + 0.026 * Math.cos(uvx * 47 - 1.1)) * veilW * 0.68;
        const peel = Math.max(0, Math.min(1, (rp - 0.12) / 0.88));
        const gapProfile = Math.sqrt(Math.max(0, 1 - nx * nx));
        const halfGap = (0.018 + 0.2 * goldW * peel) * gapProfile * veilW * 0.68;
        const flutter = calm ? 0 : Math.sin(u * 14 + s * 9 + side) * 0.018 * peel;
        return [x * sc, (veilY + sag + slantY + jag * rp + side * halfGap + flutter) * sc];
      },
      head: (u) => ease.out(Math.min(1, u / 0.28)),
      tail: (u) => (u < 0.82 ? 0 : ease.in(Math.min(1, (u - 0.82) / 0.14))),
      width: (u) => {
        const endCut = u < 0.82 ? 1 : Math.max(0, 1 - (u - 0.82) / 0.14);
        return (0.055 + 0.03 * goldW) * (flat ? 1.25 : 1) * endCut;
      },
      taper: (s) => 0.35 + 0.65 * Math.sin(s * Math.PI),
      color: hemColors,
      alpha: flat ? keys([0, 1], [0.88, 1], [0.9, 0]) : keys([0, 0.25], [0.14, 0.94], [0.8, 0.88], [0.96, 0]),
      glow: flat ? 0.16 : 0.92,
    });
  }

  // ---- 5. Loose frayed cloth-cloud threads torn from the jagged seam, drifting down under real gravity ----
  const fraySize = pix ? keys([0, 0.6], [0.2, 1], [0.7, 0.68], [1, 0]) : keys([0, 0.3], [0.18, 1], [0.7, 0.52], [1, 0]);
  fx.sprites({
    name: 'frayShreds',
    sprite: 'mote',
    at: hemStart + 0.04,
    count: fx.p.frayCount * k,
    emit: ripDurU * DURATION * 0.72,
    life: [0.3, 0.48],
    from: { shape: 'box', w: veilW * 0.95 * tearLen, h: 0.28 * veilW, at: [0, veilY - 0.06] },
    dir: DOWN,
    spread: 1.35,
    speed: [0.28, 0.95],
    gravity: 1.9,
    drag: 1.65,
    size: [0.05, 0.095],
    sizeOver: fraySize,
    alphaOver: pix ? undefined : fade(0.1, 0.38),
    color: frayColors,
    glow: flat ? 0.16 : 0.65,
  });

  // ---- 6. Sunlit gold dust motes sparkling and drifting gently upward inside the pouring shafts ----
  const moteSize = pix ? keys([0, 0.55], [0.22, 1], [0.7, 0.68], [1, 0]) : keys([0, 0.22], [0.24, 1], [0.72, 0.58], [1, 0]);
  fx.sprites({
    name: 'sunMotes',
    sprite: 'flare',
    at: shaftAt + 0.04,
    count: fx.p.moteCount * k,
    emit: shaftDur * 0.38,
    life: [0.28, 0.44],
    from: { shape: 'box', w: veilW * 0.85 * goldW, h: reach * 0.82, at: [0.08, veilY - reach * 0.48] },
    dir: UP,
    spread: 1.1,
    speed: [0.24, 0.72],
    gravity: -0.68,
    drag: 1.5,
    size: [0.075, 0.135],
    sizeOver: moteSize,
    alphaOver: pix ? undefined : fade(0.14, 0.4),
    rot: [-0.4, 0.4],
    spin: calm ? 0 : [-1.1, 1.1],
    color: moteColors,
    glow: flat ? 0.22 : 0.95,
  });

  // ---- 7. Warm sunbreak sky light spilling downward through the rent ----
  fx.light({
    name: 'light',
    dur: DURATION * 0.88,
    pos: [0, veilY - reach * 0.25],
    color: 'primary',
    intensity: keys([0, 0.15], [tRipEnd, 1.25 * Math.min(1.4, 0.65 + 0.45 * goldW)], [0.74, 0.95], [1, 0]),
    radius: veilW * 1.45 + reach * 1.1,
  });

  // ---- Soft cloth-rip hiss, rushing air pull, and warm sunlit shimmer ----
  if (!calm) {
    fx.feel({ at: tRipStart * DURATION + 0.04, zoom: 0.025 });
  }
  fx.sound('slash', { at: tRipStart * DURATION, pitch: 0.72 * Math.sqrt(ripSpd), volume: 0.45 });
  fx.sound('whoosh', { at: tRipStart * DURATION + 0.06, pitch: 0.88, volume: 0.42 });
  fx.sound('sparkle', { at: ripEndSec * 0.82, pitch: 1.25, volume: 0.5 });
}

export default defineEffect({
  id: 'weather.sunbreak-cloth-pull',
  title: 'Sunbreak Cloth Pull',
  category: 'weather',
  kind: 'fog',
  objects: [],
  use: 'Part a sagging overcast cloud sheet like torn woven cloth so golden sunbreak rays spill down onto the hills below when skies clear or a blessing breaks through.',
  find: {
    en: ['sunbreak', 'cloud tear', 'cloth veil', 'god rays', 'sun shafts', 'sky clearing', 'weather break', 'golden light'],
    zh: ['云破天开', '撕裂云幕', '丁达尔光', '阳光光柱', '云布撕开', '晴空破晓'],
  },
  events: ['level.start', 'respawn', 'debuff.clear', 'victory'],
  timing: 'once',
  duration: DURATION,
  extent: 2.3,
  extentMax: 3.9,
  elemental: true,
  source: 'sunbreak-cloth-pull/sunbreak-veil-tear',
  params: {
    tearLength: {
      default: 1,
      min: 0.45,
      max: 1.55,
      about: 'Horizontal length of the jagged cloth tear ripping across the sagging cloud veil.',
    },
    ripSpeed: {
      default: 1,
      min: 0.55,
      max: 1.85,
      about: 'How swiftly the seam unzips across the sagging cloud cloth and peels open.',
    },
    goldWidth: {
      default: 1,
      min: 0.45,
      max: 1.75,
      about: 'Width of the golden gap peeled open in the veil and spread of the pouring sunbreak shafts.',
    },
    veilWidth: {
      default: 1.75,
      min: 1.05,
      max: 2.35,
      about: 'Half-width of the sagging overcast cloud cloth sheet, in units.',
    },
    shaftReach: {
      default: 1.55,
      min: 0.9,
      max: 2.25,
      about: 'Vertical reach of the pouring golden light shafts down toward the valley hills, in units.',
    },
    rayCount: {
      default: 5,
      min: 3,
      max: 7,
      about: 'Number of fanning sunbreak light shafts pouring through the torn cloud gap; rounded to a whole number.',
    },
    frayCount: {
      default: 18,
      min: 0,
      max: 38,
      about: 'Loose frayed cloud-cloth threads torn from the jagged hem and drifting downward under gravity; 0 for none.',
    },
    moteCount: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Sunlit golden dust motes sparkling and drifting gently upward inside the pouring shafts; 0 for none.',
    },
  },
  variants: {
    goldenValley: {
      about: 'Classic storm clearing over green hills: warm honey-gold shafts tearing wide through slate-grey storm cloth with abundant sunlit motes.',
      colors: ['#ffce45', '#4b5263', '#fff08a'],
      params: { tearLength: 1.35, goldWidth: 1.4, rayCount: 6, moteCount: 28 },
    },
    dawnRose: {
      about: 'First light breaking through indigo mist: rose-coral and amber sunbeams ripping swiftly across a wide veil with seven fine rays.',
      colors: ['#ff7a8a', '#353459', '#ffd166'],
      params: { ripSpeed: 1.55, veilWidth: 2.1, rayCount: 7, shaftReach: 1.9 },
    },
    winterBreak: {
      about: 'Crisp alpine sky opening: pale glacier-cyan shafts cutting cleanly through deep cobalt cloud cloth with cold falling fray threads.',
      colors: ['#7ce8ff', '#273b66', '#d8f6ff'],
      params: { goldWidth: 0.8, frayCount: 34, moteCount: 18 },
    },
    quickRift: {
      about: 'Sudden sharp sun-slit at 1.5x speed: compact cloud sheet, narrow intense gold seam and swift ripping pull.',
      colors: ['#ffb833', '#3b3c4a', '#ffe878'],
      speed: 1.5,
      params: { veilWidth: 1.25, tearLength: 0.75, goldWidth: 0.65, ripSpeed: 1.75 },
    },
    pureVeil: {
      about: 'Just the tearing overcast cloud cloth, frayed rip hems and pouring sunbeams with valley pool, fray threads and motes switched off.',
      colors: ['#ffd052', '#4a5060', '#70e0ff'],
      params: { tearLength: 1.4, goldWidth: 1.25, frayCount: 0, moteCount: 0 },
      parts: { valleyPool: { off: true }, frayShreds: { off: true }, sunMotes: { off: true } },
    },
    sheetFlicker: {
      about: 'Fine golden sunbeams flicker through a fluttering gap in pale linen sheets.',
      colors: ['#ffca71', '#c4c1b8', '#fff4d5'],
      speed: 1.42,
      glow: 0.48,
      params: { tearLength: 1.08, ripSpeed: 0.72, goldWidth: 0.52, veilWidth: 1.9, shaftReach: 2.15, rayCount: 4, frayCount: 0, moteCount: 28 },
      parts: {
        valleyPool: { off: true },
        frayShreds: { off: true },
        cloudVeil: { stretch: [1.34, 1.14], saturation: 0.45 },
        sunShafts: { brightness: 0.96, stretch: [1.48, 1.1] },
        ripThreads: { size: 0.44, brightness: 0.64 },
        sunMotes: { size: 1.12 },
      },
    },
    linenDapple: {
      about: 'Patches of warm sunlight shimmer across the folds of a hanging linen sheet.',
      colors: ['#b49969', '#b8b2a2', '#d9bd85'],
      speed: 0.76,
      glow: 0.24,
      params: { tearLength: 0.65, ripSpeed: 0.55, goldWidth: 0.45, veilWidth: 2.2, shaftReach: 0.95, frayCount: 38, moteCount: 12 },
      parts: {
        valleyPool: { off: true },
        sunShafts: { off: true },
        ripThreads: { off: true },
        cloudVeil: { stretch: [1.08, 1.48], saturation: 0.65, brightness: 0.85 },
        frayShreds: { size: 4.3, colors: ['#ffe3a1', '#ffcf73', '#fff1bd'], brightness: 1.08, speed: 0.81, stretch: [1.8, 1.15], offset: [0, 0.1] },
        sunMotes: { size: 0.9, offset: [0, 0.32] },
      },
    },
    clearingSmoke: {
      about: 'Warm hazy sunbeams widening slowly through a parting bank of charcoal smoke and drifting ash motes.',
      colors: ['#f7bf65', '#5a5552', '#ffdc9e'],
      speed: 0.78,
      glow: 0.82,
      params: { tearLength: 1.25, ripSpeed: 0.62, goldWidth: 1.0, veilWidth: 1.9, shaftReach: 2.1, rayCount: 6, frayCount: 28, moteCount: 24 },
      parts: {
        cloudVeil: { brightness: 0.55, saturation: 0.35, stretch: [1.16, 0.9] },
        sunShafts: { stretch: [1.34, 1.18], brightness: 1.18, saturation: 1.15 },
        valleyPool: { off: true },
        ripThreads: { off: true },
        frayShreds: { size: 1.35, saturation: 0.3, brightness: 0.72 },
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
