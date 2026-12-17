import { clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { cloudMantleSilhouette, skyAnchorCrown } from '../../shapes/charge-cloud-cloak-gather.ts';

type Params =
  | 'threadCount'
  | 'pullSpeed'
  | 'pullHeight'
  | 'cloakWidth'
  | 'threadWidth'
  | 'cloudLoft'
  | 'mistCount'
  | 'moteCount';

const DURATION = 1.75;
const UP = Math.PI / 2;

// Deterministic shoulder-anchor sequence: the single first pale thread lifts cleanly from the right shoulder,
// then alternating outer/inner threads fan outward across both shoulders and pull taut into the wide sky bank.
const THREAD_ANCHORS: readonly (readonly [number, number])[] = [
  [0.25, 0.22],
  [-0.28, -0.34],
  [0.44, 0.56],
  [-0.46, -0.58],
  [0.1, 0.04],
  [-0.14, -0.14],
  [0.54, 0.72],
  [-0.54, -0.72],
  [0.36, 0.4],
  [-0.36, -0.44],
];

/** Shared builder for full motion and reduced motion (`calm`). */
function make(fx: Fx<Params>, calm: boolean): void {
  const threadCount = Math.max(3, Math.min(10, Math.round(fx.p.threadCount)));
  const pullSpeed = fx.p.pullSpeed;
  const pullHeight = fx.p.pullHeight;
  const cloakW = fx.p.cloakWidth;
  const threadW = fx.p.threadWidth;
  const loft = fx.p.cloudLoft;
  const mistCount = fx.p.mistCount;
  const moteCount = fx.p.moteCount;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // Timeline:
  // 0 .. 0.14          : robed cloud mantle takes shape at the lower centre
  // 0.05 .. gatherEnd  : single pale thread lifts first, more threads follow and snap taut toward the sky crown
  // gatherEnd .. hold  : woven cumulus cloak glows full and taut beneath the overhead nimbus crown
  // hold .. vanishAt   : contracts cleanly to 0 before the last frame (zero pop at 12 fps pixel)
  const vanishAt = DURATION - 0.14;
  const holdEnd = vanishAt - 0.22;
  const firstStart = 0.05;
  const pullWindow = Math.min(1.05, Math.max(0.38, 0.86 / pullSpeed));
  const gatherEnd = Math.min(holdEnd - 0.12, firstStart + pullWindow);

  const mantleScale = (u: number): number => {
    const t = u * DURATION;
    if (t < 0.14) return ease.outCubic(t / 0.14);
    if (t <= holdEnd) return 1;
    if (t >= vanishAt) return 0;
    return 1 - ease.in((t - holdEnd) / Math.max(0.06, vanishAt - holdEnd));
  };

  const gatherCurve = (u: number): number => {
    const t = u * DURATION;
    if (t <= firstStart) return 0.12;
    const p = clamp01((t - firstStart) / Math.max(0.12, gatherEnd - firstStart));
    return 0.12 + 0.88 * (calm ? ease.smooth(p) : ease.outCubic(p));
  };

  const cloakY = -0.56 * Math.min(1.22, cloakW / 1.15);
  const shoulderY = cloakY + 0.18 * cloakW;
  const crownY = pullHeight * 0.8;
  const mantleQuadW = cloakW * 1.22;
  const mantleQuadH = cloakW * 1.22;
  const crownQuadW = cloakW * 1.46;
  const crownQuadH = cloakW * 0.86;

  const crownScale = (u: number): number => {
    const t = u * DURATION;
    const crownStart = firstStart + 0.14 / Math.max(pullSpeed, 0.5);
    if (t < crownStart) return 0;
    const open = ease.outCubic(clamp01((t - crownStart) / 0.26));
    if (t <= holdEnd) return open;
    if (t >= vanishAt) return 0;
    return open * (1 - ease.in((t - holdEnd) / Math.max(0.06, vanishAt - holdEnd)));
  };

  // ---- 1. Robed figure's gathering cloud mantle (`cloakMantle`)
  fx.shape(cloudMantleSilhouette, {
    name: 'cloakMantle',
    dur: DURATION,
    at: 0,
    pos: [0, cloakY],
    size: [
      (u) => (mantleScale(u) <= 0.01 ? 0 : mantleQuadW),
      (u) => (mantleScale(u) <= 0.01 ? 0 : mantleQuadH),
    ],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.54 : 0.14,
    p: {
      gather: gatherCurve,
      loft,
      scale: mantleScale,
    },
  });

  // ---- 2. Overhead high-altitude nimbus cloud canopy (`skyCrown`)
  fx.shape(skyAnchorCrown, {
    name: 'skyCrown',
    dur: DURATION,
    at: 0,
    pos: [0, crownY],
    size: [
      (u) => (crownScale(u) <= 0.01 ? 0 : crownQuadW),
      (u) => (crownScale(u) <= 0.01 ? 0 : crownQuadH),
    ],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.62 : 0.16,
    p: {
      tension: gatherCurve,
      loft,
      scale: crownScale,
    },
  });

  // ---- 3. Rising taut vapour threads (`vapourThreads`): emitted contiguously so all threads batch into 1 draw call.
  // Thread 0 lifts first from the right shoulder and pulls taut skyward; subsequent threads stagger in wide behind it.
  const staggerSpan = Math.min(0.54, Math.max(0.22, 0.44 / pullSpeed));
  const ribbonBaseW = flat ? Math.max(threadW, 0.062) : threadW * 1.1;

  for (let i = 0; i < threadCount; i += 1) {
    // Give thread 0 a distinct solo lead before the rest of the fan follows!
    const frac = i === 0 ? 0 : 0.24 + (0.76 * (i - 1)) / Math.max(1, threadCount - 2);
    const startAt = firstStart + frac * staggerSpan;
    const threadEnd = vanishAt - 0.03;
    const threadDur = Math.max(0.32, threadEnd - startAt);
    const [shOff, skyOff] = THREAD_ANCHORS[i % THREAD_ANCHORS.length]!;
    const x0 = shOff * cloakW * 0.86;
    const y0 = shoulderY + (0.06 - Math.abs(shOff) * 0.22) * cloakW;
    const x1 = skyOff * cloakW * 1.05;
    const y1 = crownY - 0.1 * cloakW;
    const bowSide = shOff >= 0 ? 1 : -1;
    const bowAmp = (0.2 + 0.16 * Math.abs(shOff)) * cloakW * bowSide;
    const phase = i * 1.47 + 0.4;
    const wMul = i === 0 ? 1.28 : 0.84 + 0.22 * (1 - frac * 0.5);
    const ribbonColors: readonly ('primary' | 'secondary' | 'accent' | 'core')[] =
      i % 2 === 0 ? ['accent', 'core', 'primary'] : ['primary', 'accent', 'secondary'];

    fx.ribbon({
      name: 'vapourThreads',
      at: startAt,
      dur: threadDur,
      path: (s, u) => {
        // Early in each thread's lift it bows out softly into the surrounding air, then snaps straight and taut!
        const taut = ease.outCubic(clamp01(u / 0.42));
        const slack = (1 - taut) * (calm ? 0.35 : 1);
        const belly = Math.sin(s * Math.PI);
        const ripple = calm ? 0 : Math.sin(s * 6.2831853 - u * 7.2 + phase) * 0.048 * cloakW * (1 - taut * 0.82);
        const x = x0 + (x1 - x0) * s + belly * bowAmp * (0.12 + 0.88 * slack) + belly * ripple;
        const y = y0 + (y1 - y0) * s;
        return [x, y];
      },
      head: (u) => ease.outCubic(clamp01(u / (0.24 / Math.sqrt(pullSpeed)))),
      tail: (u) => ease.in(clamp01((u - 0.72) / 0.26)),
      width: keys([0, 0], [0.1, ribbonBaseW * wMul], [0.72, ribbonBaseW * wMul * 0.92], [0.89, 0], [1, 0]),
      taper: (s) => 0.44 + 0.56 * Math.sin(s * Math.PI) ** 0.55,
      color: ribbonColors,
      alpha: keys([0, 1], [0.76, 1], [0.93, 0], [1, 0]),
      glow: soft ? 0.82 : 0.24,
      segments: 14,
    });
  }

  // ---- 4. Surrounding air-mist puffs drawn into the gathering cloak (`mistPuffs`)
  // Driven by real buoyant negative gravity + gentle inward pull so mist visibly gathers from the surrounding air.
  if (mistCount > 0) {
    const puffSizeOver = pix
      ? keys([0, 0.35], [0.22, 1], [0.72, 0.78], [1, 0])
      : keys([0, 0.3], [0.24, 1], [0.76, 0.68], [1, 0]);
    const puffAlphaOver = pix ? undefined : fade(0.14, 0.36);

    fx.sprites({
      name: 'mistPuffs',
      at: firstStart + 0.04,
      sprite: 'smoke',
      count: Math.max(4, Math.round(mistCount * k * (calm ? 0.5 : 1))),
      emit: Math.max(0.28, gatherEnd - firstStart),
      life: [0.38, 0.62],
      from: { shape: 'ring', r: cloakW * 1.05, at: [0, shoulderY + 0.08 * cloakW] },
      dir: UP,
      spread: 0.75,
      speed: [0.14, 0.4],
      gravity: -1.05,
      drag: 1.75,
      pull: { to: [0, shoulderY + 0.14 * cloakW], over: (u) => ease.inOut(u) * 0.55 },
      wobble: { amp: 0.08, freq: 1.3 },
      size: [0.15 * (0.75 + 0.25 * loft), 0.28 * (0.75 + 0.25 * loft)],
      sizeOver: puffSizeOver,
      alphaOver: puffAlphaOver,
      color: ['secondary', 'primary', 'accent'],
      glow: soft ? 0.44 : 0.12,
    });
  }

  // ---- 5. Rising vapour condensation specks lifted along the sky threads (`driftMotes`)
  if (moteCount > 0) {
    const moteSizeOver = pix
      ? keys([0, 0.4], [0.18, 1], [0.74, 0.8], [1, 0])
      : keys([0, 0.35], [0.2, 1], [0.78, 0.62], [1, 0]);
    const moteAlphaOver = pix ? undefined : fade(0.1, 0.34);

    fx.sprites({
      name: 'driftMotes',
      at: firstStart + 0.05,
      sprite: 'mote',
      count: Math.max(4, Math.round(moteCount * k * (calm ? 0.5 : 1))),
      emit: Math.max(0.32, gatherEnd - firstStart + 0.08),
      life: [0.34, 0.56],
      from: { shape: 'box', w: cloakW * 1.35, h: 0.4 * cloakW, at: [0, shoulderY + 0.22 * cloakW] },
      dir: UP,
      spread: 0.38,
      speed: [0.36, 0.78],
      gravity: -1.65,
      drag: 1.45,
      wobble: { amp: 0.06, freq: 1.6 },
      size: [0.052, 0.094],
      sizeOver: moteSizeOver,
      alphaOver: moteAlphaOver,
      color: ['accent', 'core', 'primary'],
      glow: soft ? 0.86 : 0.24,
    });
  }

  // ---- 6. Inner cloud-gathering glow (`light`)
  fx.light({
    name: 'light',
    dur: DURATION,
    pos: [0, shoulderY + 0.15 * cloakW],
    color: 'primary',
    intensity: (u) => mantleScale(u) * (0.35 + 0.65 * gatherCurve(u)),
    radius: cloakW * 2.2 + 1,
  });

  // ---- Audio & camera feel: breathy mist lift + taut woven chime
  fx.sound('whoosh', { at: firstStart, volume: 0.34, pitch: 0.78 });
  fx.sound('sparkle', { at: gatherEnd, volume: 0.42, pitch: 1.18 });
  fx.feel({ at: gatherEnd, shake: 0.025, zoom: 0.018 });
}

export default defineEffect({
  id: 'charge.cloud-cloak-gather',
  title: 'Cloud Cloak Gather',
  category: 'charge',
  kind: 'vapour',
  objects: [],
  source: 'cloud-cloak-gather/nimbus-thread-pull',
  use: 'Pale vapour threads lift from a robed figure shoulder and pull taut skyward, drawing surrounding mist into a woven cumulus cloak for wind-magic charge or stealth veil casts.',
  find: {
    en: [
      'cloud cloak',
      'mist gather',
      'vapour threads',
      'nimbus pull',
      'cloud mantle',
      'mist weave',
      'wind charge',
      'shapeshift cloud',
    ],
    zh: ['云袍汇聚', '聚雾披风', '气丝牵引', '云霭聚能', '化云斗篷', '织雾蓄力'],
  },
  events: ['spell.cast', 'charge.release'],
  timing: 'once',
  duration: DURATION,
  extent: 2.85,
  // At max pullHeight 2.3 and cloakWidth 1.8, skyCrown reaches y = 2.3*0.82 + 1.8*0.66 = 3.07 and cloak bottom reaches -0.68 - 2.2 = -2.88.
  extentMax: 4.15,
  elemental: true,
  params: {
    threadCount: {
      default: 6,
      min: 3,
      max: 10,
      about: 'Number of pale vapour threads lifting from the shoulders and pulling taut toward the sky; rounded to a whole number.',
    },
    pullSpeed: {
      default: 1,
      min: 0.5,
      max: 1.8,
      about: 'How quickly the vapour threads stagger upward and snap taut toward the overhead sky crown.',
    },
    pullHeight: {
      default: 1.6,
      min: 0.95,
      max: 2.3,
      about: 'Vertical reach of the taut rising vapour threads and overhead nimbus crown above the shoulders, in units.',
    },
    cloakWidth: {
      default: 1.25,
      min: 0.75,
      max: 1.8,
      about: 'Width and billow scale of the gathering cloud cloak around the robed figure shoulders, in units.',
    },
    threadWidth: {
      default: 0.075,
      min: 0.035,
      max: 0.14,
      about: 'Thickness of the rising pale vapour threads pulled skyward from the shoulders, in units.',
    },
    cloudLoft: {
      default: 1,
      min: 0.4,
      max: 1.8,
      about: 'Cumulus puffiness and cloud density of the woven shoulder mantle, overhead crown and surrounding mist.',
    },
    mistCount: {
      default: 18,
      min: 0,
      max: 38,
      about: 'Surrounding air-mist puffs drawn into the gathering cloud mantle; 0 for none.',
    },
    moteCount: {
      default: 16,
      min: 0,
      max: 36,
      about: 'Bright buoyant vapour specks lifted along the rising sky threads; 0 for none.',
    },
  },
  variants: {
    stormWeave: {
      about: 'A heavy thunderhead gathering: ten thick cobalt-and-gold threads snapping rapidly skyward through dense cumulus mist.',
      colors: ['#5cb8ff', '#223359', '#ffe17a'],
      params: { threadCount: 10, pullSpeed: 1.55, threadWidth: 0.11, cloudLoft: 1.5, mistCount: 32 },
    },
    dawnCirrus: {
      about: 'A slow sunrise veil rite: tall rose-gold and pearl threads lifting high toward a luminous morning crown.',
      colors: ['#ff9c78', '#4a3052', '#fff0b8'],
      speed: 0.78,
      params: { pullHeight: 2.15, pullSpeed: 0.65, threadCount: 5, moteCount: 28 },
    },
    emeraldGale: {
      about: 'A brisk mountain-squall cloak: wide jade-and-slate cumulus shoulders weaving fast with swirling air mist.',
      colors: ['#3ce6a8', '#1d384a', '#c9ff8a'],
      speed: 1.25,
      params: { cloakWidth: 1.65, threadCount: 8, pullSpeed: 1.45, mistCount: 28 },
    },
    singleStrand: {
      about: 'A quiet first-rite pull: three fine violet-silver vapour threads rising cleanly from a slender cloak with no haze.',
      colors: ['#c9a8ff', '#2b244d', '#f5ecff'],
      params: { threadCount: 3, threadWidth: 0.052, cloakWidth: 0.95, cloudLoft: 0.65 },
      parts: { mistPuffs: { off: true } },
    },
    moonlitShroud: {
      about: 'A compact midnight shroud: deep indigo cloud shoulders pulling short icy threads crowned with bright rising motes.',
      colors: ['#7ab8ff', '#182245', '#e8f6ff'],
      params: { pullHeight: 1.15, cloakWidth: 1.1, threadWidth: 0.095, moteCount: 30, mistCount: 0 },
    },
    underwaterMist: {
      about: 'Blue-green clouds of underwater mist rise with tiny flecks of light.',
      colors: ['#4ebcce', '#1b6490', '#adf7ef'],
      speed: 0.58,
      scale: 1.3,
      gravity: 7,
      glow: 0.35,
      density: 1.3,
      params: { cloakWidth: 0.75, cloudLoft: 1.8, pullSpeed: 1.2, mistCount: 38, moteCount: 32 },
      parts: {
        cloakMantle: { off: true },
        skyCrown: { off: true },
        vapourThreads: { off: true },
        light: { off: true },
        mistPuffs: { size: 5, opacity: 0.6 },
        driftMotes: { size: 0.8 },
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
