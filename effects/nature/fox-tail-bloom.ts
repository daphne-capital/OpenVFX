import { defineEffect, ease, keys, ramp } from '../../core/index.ts';
import { foxTailBrush, waistbandSeam } from '../../shapes/nature-fox-tail-bloom.ts';

const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
const smoothstep = (e0: number, e1: number, x: number): number => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

// Matches the foxTailBrush shader spine in world units so ribbons and shed particles track the exact tail contour.
function tailPointWorld(
  s: number,
  g: number,
  curlAmt: number,
  swayAmt: number,
  seamX: number,
  seamY: number,
  quadHalf: number,
): [number, number] {
  const grow = smoothstep(0, 1, g);
  const len = 0.22 + (1.38 - 0.22) * grow;
  const unroll = 1 - smoothstep(0.08, 0.88, g);
  const dip = -0.20 * Math.sin(s * Math.PI) * Math.pow(1 - s, 0.9);
  const rise = (0.26 * Math.pow(s, 1.45) + 0.17 * Math.pow(s, 2.8)) * curlAmt;
  const wag = swayAmt * 0.08 * s * s;
  const hook = unroll * 1.32 * s * s;
  const xBase = len * s;
  const x = xBase * (1 + (Math.cos(hook * 0.58) - 1) * unroll * 0.65) - 0.08 * unroll * Math.sin(hook) * s;
  const y = (dip + rise + wag) * (0.45 + 0.55 * grow) + 0.16 * unroll * Math.sin(hook) * s;
  return [seamX + x * quadHalf, seamY + y * quadHalf];
}

export default defineEffect({
  id: 'nature.fox-tail-bloom',
  title: 'Fox Tail Bloom',
  category: 'nature',
  kind: 'peel',
  objects: ['foxTail'],
  source: 'fox-tail-bloom/tailroot-waistband-unfurl',
  use:
    'Play at a character belt line or hips when a shapeshift begins and a luminous seam parts to unfurl a full fox-tail brush behind them.',
  find: {
    en: ['fox tail', 'tail bloom', 'shapeshift', 'unfurl', 'waistband seam', 'russet brush', 'kitsune', 'ember fur'],
    zh: ['狐尾', '狐狸尾巴', '变身', '腰带裂光', '绒尾绽放', '灵狐'],
  },
  events: ['spawn', 'levelup'],
  timing: 'once',
  duration: 1.85,
  elemental: true,
  extent: 1.85,
  center: [0.02, 0.08],
  extentMax: 2.95,
  params: {
    unfurlSpeed: {
      default: 1.0,
      min: 0.6,
      max: 1.8,
      about: 'How swiftly the emerging tuft lengthens and unrolls into a full brush',
    },
    rootWidth: {
      default: 1.0,
      min: 0.6,
      max: 1.5,
      about: 'Height of the parted waistband seam and thickness of the tail root',
    },
    waistbandGlow: {
      default: 1.0,
      min: 0.25,
      max: 1.75,
      about: 'Brightness and halo reach of the parting belt-line light seam',
    },
    tailLength: {
      default: 1.0,
      min: 0.7,
      max: 1.35,
      about: 'Overall reach of the unfurled fox tail brush behind the hips',
    },
    brushFullness: {
      default: 1.0,
      min: 0.65,
      max: 1.4,
      about: 'Plumpness and ruffled fur-tuft volume of the brush belly',
    },
    tailCurl: {
      default: 1.0,
      min: 0.4,
      max: 1.5,
      about: 'S-curve sweep and upward tip curl of the settled tail',
    },
    motes: {
      default: 18,
      min: 0,
      max: 36,
      about: 'Buoyant warm light motes rising from the unfurling brush; 0 for none',
    },
    sparks: {
      default: 16,
      min: 0,
      max: 32,
      about: 'Shed fur wisps and ember flecks drifting down from the tail; 0 for none',
    },
  },
  variants: {
    sunfirePlume: {
      about: 'Blazing amber and crimson brush that unfurls swiftly with abundant rising embers.',
      colors: ['#e84a1b', '#8c1d18', '#ff9e2c', '#fff0b8'],
      params: { unfurlSpeed: 1.45, waistbandGlow: 1.5, brushFullness: 1.3, motes: 32, sparks: 26 },
    },
    frostBrush: {
      about: 'Arctic winter brush in silver-blue with a plush wide plume and crisp snow glints.',
      colors: ['#4fa8e8', '#1f4e8c', '#8ee5ff', '#f4fbff'],
      params: { brushFullness: 1.38, tailCurl: 1.35, waistbandGlow: 1.3, motes: 26, sparks: 24 },
      scale: 1.12,
    },
    compactBud: {
      about: 'Short, briskly emerging tuft with a tight low curl and quiet seam for quick shifts.',
      params: {
        tailLength: 0.72,
        brushFullness: 0.74,
        rootWidth: 0.72,
        tailCurl: 0.5,
        unfurlSpeed: 1.65,
        waistbandGlow: 0.4,
        motes: 6,
        sparks: 4,
      },
      scale: 0.85,
    },
    spiritLantern: {
      about: 'Luminous emerald-teal spirit brush with a soaring curl, wide glowing seam and silk veils.',
      colors: ['#18b88a', '#0c5c52', '#7dffb3', '#ebfff7'],
      params: { tailLength: 1.25, tailCurl: 1.48, rootWidth: 1.35, waistbandGlow: 1.65, motes: 34, sparks: 18 },
      parts: { unfurlRibbons: { size: 1.35 } },
    },
    duskShadow: {
      about: 'Deep plum and copper twilight brush that unrolls slowly with heavy falling embers.',
      colors: ['#7b2cbf', '#2d114d', '#e07a3c', '#ffd6a5'],
      params: { unfurlSpeed: 0.68, brushFullness: 1.22, tailLength: 1.18, tailCurl: 0.6, waistbandGlow: 0.85, motes: 8, sparks: 30 },
    },
    jadeGrab: {
      about: 'A quick pickup flash sends a curling tail of green light through a scatter of mint sparks.',
      colors: ['#22dd55', '#048437', '#57ff75', '#d4ffd0'],
      speed: 2.6,
      scale: 1.05,
      glow: 2,
      params: {
        unfurlSpeed: 1.8,
        rootWidth: 0.6,
        waistbandGlow: 1.6,
        tailLength: 1.08,
        brushFullness: 0.65,
        tailCurl: 1.15,
        motes: 22,
        sparks: 0,
      },
      parts: {
        waistbandSeam: { size: 0.45 },
        foxTail: { off: true },
        unfurlRibbons: { size: 4.5 },
        seamSparks: { size: 1.6 },
        emberMotes: { size: 2.1 },
      },
    },
    tailSweep: {
      about: 'Brisk, low-slung fluffy brush sweeping horizontally with breezy air trails and kicked-up dust wisps for a skid stop.',
      colors: ['#c97b42', '#6e3d1e', '#e3d2bc', '#efe0c8'],
      speed: 1.9,
      glow: 0.12,
      stretch: [1.12, 0.92],
      params: {
        unfurlSpeed: 1.8,
        brushFullness: 1.4,
        tailCurl: 0.4,
        tailLength: 1.25,
        rootWidth: 0.85,
        waistbandGlow: 0.25,
        motes: 0,
        sparks: 30,
      },
      parts: {
        waistbandSeam: { off: true },
        seamSparks: { off: true },
        seamLight: { off: true },
        unfurlRibbons: { colors: ['#e8d9c4', '#c9b398', '#f5eadb'], opacity: 0.46, glow: 0.05, size: 1.35 },
        furWisps: { colors: ['#e2d2bc', '#a68d70', '#f4e8d6'], size: 1.65, glow: 0.05 },
      },
    },
  },
  build(fx) {
    const p = fx.p;
    const flat = fx.look.solid > 0;
    const k = Math.sqrt(fx.intensity);
    const D = fx.duration;

    // Anchor the parted belt-line seam on the left and lock the tail root mathematically to it.
    const seamX = -1.04 * (0.85 + 0.15 * p.tailLength);
    const seamY = -0.18;
    const tailQuad = 1.56 * p.tailLength * (0.88 + 0.12 * k);

    // Expressive unfurl choreography: seam parts first -> curled fur bud pushes out -> lengthens & unrolls -> settles.
    const unfurlEnd = Math.max(0.34, Math.min(0.84, 0.70 / p.unfurlSpeed));
    const unfurlCurve = (u: number): number => {
      if (u <= 0.05) return 0.04;
      if (u >= unfurlEnd) return 1.0;
      const t = (u - 0.05) / (unfurlEnd - 0.05);
      // S-shaped bloom: deliberate bud emergence, then brisk unroll into a full brush.
      return 0.04 + 0.96 * ease.inOut(t);
    };
    const swayCurve = (u: number): number => {
      if (u < unfurlEnd * 0.72) return 0;
      const t = (u - unfurlEnd * 0.72) / Math.max(1 - unfurlEnd * 0.72, 0.16);
      return Math.sin(t * Math.PI * 2.4) * Math.exp(-t * 2.3);
    };

    // Scale quad size cleanly to 0 on flat themes (so ink outlines shrink proportionally with zero splinter lines).
    const seamScale = flat ? keys([0, 0.25], [0.08, 1], [0.76, 1], [0.89, 0], [1, 0]) : 1;

    // 1. Parted waistband light seam (opens first, glows as the bud pushes out, closes cleanly around the settled root).
    const seamBaseSize = (0.64 + 0.20 * p.rootWidth) * (0.90 + 0.10 * p.waistbandGlow) * (0.90 + 0.10 * k);
    const seamAlpha = flat
      ? keys([0, 1], [0.89, 1], [0.91, 0], [1, 0])
      : keys([0, 0], [0.06, 1], [0.72, 0.95], [0.94, 0], [1, 0]);
    fx.shape(waistbandSeam, {
      name: 'waistbandSeam',
      dur: D,
      pos: [seamX, seamY],
      size: typeof seamScale === 'number' ? seamBaseSize : (u) => seamBaseSize * seamScale(u),
      rot: -0.14,
      color: 'core',
      color2: 'accent',
      color3: 'secondary',
      alpha: seamAlpha,
      glow: flat ? 0 : 0.74,
      p: {
        open: keys([0, 0.05], [0.14, 1.0], [unfurlEnd, 0.88], [0.78, 0.42], [0.90, 0.05], [1, 0.02]),
        glow: (u) => p.waistbandGlow * (0.45 + 0.75 * Math.sin(Math.min(u / 0.88, 1) * Math.PI)),
        rootW: p.rootWidth,
      },
    });

    // 2. Sculptural unfurling fox tail brush (emerges right after seam parts; root stays locked to seam).
    const tailAt = D * 0.05;
    const tailDur = D - tailAt;
    const tailScaleCurve = flat ? keys([0, 0.30], [0.08, 1], [0.78, 1], [0.91, 0], [1, 0]) : 1;
    const tailAlpha = flat
      ? keys([0, 1], [0.91, 1], [0.93, 0], [1, 0])
      : keys([0, 0], [0.06, 0.65], [0.14, 1], [0.78, 1], [0.95, 0], [1, 0]);
    fx.shape(foxTailBrush, {
      name: 'foxTail',
      at: tailAt,
      dur: tailDur,
      pos: (u) => {
        const s = typeof tailScaleCurve === 'number' ? 1 : tailScaleCurve(u);
        const q = tailQuad * s;
        return [seamX + 0.74 * q, seamY + 0.14 * q];
      },
      size: typeof tailScaleCurve === 'number' ? tailQuad : (u) => tailQuad * tailScaleCurve(u),
      color: 'primary',
      color2: 'secondary',
      color3: 'core',
      alpha: tailAlpha,
      glow: flat ? 0 : 0.22,
      p: {
        unfurl: (u) => unfurlCurve(0.05 + u * 0.95),
        rootW: p.rootWidth,
        fullness: (u) => p.brushFullness * (0.62 + 0.38 * smoothstep(0.04, Math.min(unfurlEnd + 0.05, 0.9), u)),
        curl: p.tailCurl,
        tipGlow: (u) => (0.58 + 0.42 * p.waistbandGlow) * (0.65 + 0.35 * smoothstep(0.12, unfurlEnd, u)),
        sway: (u) => swayCurve(0.05 + u * 0.95),
      },
    });

    // 3. Paired silk/light unfurl ribbons hugging and spiralling along the brush as it unrolls.
    const ribDur = D * 0.82;
    const ribWidth = (0.056 + 0.022 * p.waistbandGlow) * (0.85 + 0.15 * k);
    for (let side = -1; side <= 1; side += 2) {
      const sideSign = side;
      fx.ribbon({
        name: 'unfurlRibbons',
        at: D * 0.05,
        dur: ribDur,
        segments: 18,
        color: sideSign > 0 ? ['core', 'accent', 'primary'] : ['accent', 'primary', 'secondary'],
        glow: flat ? 0 : 0.76,
        head: (u) => Math.min(1, ease.inOut(Math.min(1, u / Math.max(unfurlEnd * 0.96, 0.28)))),
        tail: (u) => ease.inCubic(clamp01((u - 0.40) / 0.42)),
        taper: (s) => Math.sin(s * Math.PI),
        width: flat
          ? keys([0, ribWidth * 0.3], [0.12, ribWidth], [0.64, ribWidth], [0.80, 0], [1, 0])
          : keys([0, ribWidth * 0.2], [0.14, ribWidth], [0.60, ribWidth * 0.85], [0.90, 0], [1, 0]),
        alpha: flat
          ? keys([0, 1], [0.80, 1], [0.82, 0], [1, 0])
          : keys([0, 0], [0.08, 0.9], [0.62, 0.72], [0.92, 0], [1, 0]),
        path: (s, u) => {
          const tu = Math.min(1, 0.05 + u * 0.82);
          const g = unfurlCurve(tu);
          const sw = swayCurve(tu);
          const [wx, wy] = tailPointWorld(s, g, p.tailCurl, sw, seamX, seamY, tailQuad);
          const belly = Math.pow(Math.sin(s * Math.PI), 0.76) * 0.19 * p.brushFullness * tailQuad;
          const helix = Math.cos(s * 5.2 - u * 4.6 + (sideSign > 0 ? 0 : Math.PI));
          return [wx, wy + (sideSign * belly * 0.78 + helix * 0.075 * tailQuad)];
        },
      });
    }

    // 4. Crisp parting sparks bursting briefly from the waistband seam as the light splits open.
    const seamSparkCount = Math.max(4, Math.round((6 + 7 * p.waistbandGlow) * fx.intensity));
    fx.sprites({
      name: 'seamSparks',
      sprite: 'spark',
      at: D * 0.03,
      emit: D * 0.22,
      count: seamSparkCount,
      from: { shape: 'line', from: [seamX, seamY - 0.42 * p.rootWidth], to: [seamX, seamY + 0.42 * p.rootWidth] },
      dir: 0,
      spread: 1.75,
      speed: [0.9, 2.4],
      drag: 2.8,
      gravity: 1.4,
      life: [0.22, 0.50],
      size: [0.042, 0.078],
      aspect: [2.0, 3.4],
      rot: 'velocity',
      sizeOver: keys([0, 0.4], [0.18, 1], [0.85, 0.2], [1, 0]),
      color: ['core', 'accent', 'primary'],
      alpha: 1,
      alphaOver: flat ? 1 : keys([0, 1], [0.72, 0.85], [1, 0]),
      glow: flat ? 0 : 0.9,
    });

    // 5. Buoyant warm ember motes rising off the unfurling brush (timed with unfurl so none spawn in empty air).
    const moteCount = Math.round(p.motes * fx.intensity);
    if (moteCount > 0) {
      const startPt = tailPointWorld(0.24, 0.85, p.tailCurl, 0, seamX, seamY, tailQuad);
      const tipEnd = tailPointWorld(0.92, 1.0, p.tailCurl, 0, seamX, seamY, tailQuad);
      fx.sprites({
        name: 'emberMotes',
        sprite: 'mote',
        at: D * 0.24,
        emit: D * 0.40,
        count: moteCount,
        from: { shape: 'line', from: [startPt[0], startPt[1]], to: [tipEnd[0], tipEnd[1]] },
        dir: 1.35,
        spread: 1.75,
        speed: [0.22, 0.78],
        drag: 1.5,
        gravity: -1.35,
        wobble: { amp: 0.24, freq: 3.2 },
        life: [0.28, 0.58],
        size: [0.038, 0.072],
        sizeOver: keys([0, 0.2], [0.22, 1], [0.75, 0.55], [1, 0]),
        color: ['core', 'accent', 'primary'],
        alpha: 1,
        alphaOver: flat ? 1 : keys([0, 0], [0.16, 0.95], [0.72, 0.65], [1, 0]),
        glow: flat ? 0 : 0.85,
      });
    }

    // 6. Shed russet fur wisps & ember flecks falling with real downward gravity (sleek tapered wisps, not harsh shards).
    const wispCount = Math.round(p.sparks * fx.intensity);
    if (wispCount > 0) {
      const midTail = tailPointWorld(0.35, 0.92, p.tailCurl, 0, seamX, seamY, tailQuad);
      const tipTail = tailPointWorld(0.90, 1.0, p.tailCurl, 0, seamX, seamY, tailQuad);
      fx.sprites({
        name: 'furWisps',
        sprite: 'spark',
        at: D * 0.28,
        emit: D * 0.36,
        count: wispCount,
        from: { shape: 'line', from: [midTail[0], midTail[1]], to: [tipTail[0], tipTail[1]] },
        dir: 0.05,
        spread: 1.35,
        speed: [0.32, 0.98],
        drag: 1.9,
        gravity: 2.55,
        rot: 'velocity',
        life: [0.28, 0.56],
        size: [0.038, 0.068],
        aspect: [1.9, 3.2],
        sizeOver: keys([0, 0.3], [0.2, 1], [0.82, 0.35], [1, 0]),
        color: ['primary', 'secondary', 'accent'],
        alpha: 1,
        alphaOver: flat ? 1 : keys([0, 0.95], [0.7, 0.72], [1, 0]),
        glow: flat ? 0 : 0.4,
      });
    }

    // 7. Warm belt-line light bloom pulsing as the seam parts and the brush fills out.
    fx.light({
      name: 'seamLight',
      dur: D,
      pos: [seamX + 0.25 * tailQuad, seamY + 0.06],
      color: 'accent',
      radius: 2.5 * (0.75 + 0.25 * p.waistbandGlow),
      intensity: (u) =>
        1.2 *
        p.waistbandGlow *
        fx.intensity *
        keys([0, 0], [0.10, 1], [unfurlEnd, 0.85], [0.80, 0.25], [0.95, 0], [1, 0])(u),
    });

    // Subtle tactile feel & layered soft shapeshift audio.
    fx.feel({ at: D * 0.05, shake: 0.055, zoom: 0.02 });
    fx.sound('sparkle', { at: 0.02, pitch: 1.08, volume: 0.55 });
    fx.sound('whoosh', { at: D * 0.14, pitch: 0.95 + 0.15 * p.unfurlSpeed, volume: 0.65 });
    fx.sound('sweep', { at: D * Math.min(unfurlEnd * 0.75, 0.58), pitch: 1.15, volume: 0.45 });
  },
  reduced(fx) {
    const p = fx.p;
    const flat = fx.look.solid > 0;
    const D = fx.duration;
    const seamX = -1.04 * (0.85 + 0.15 * p.tailLength);
    const seamY = -0.18;
    const tailQuad = 1.56 * p.tailLength;
    const unfurlEnd = Math.max(0.34, Math.min(0.84, 0.70 / p.unfurlSpeed));
    const seamScale = flat ? keys([0, 0.4], [0.12, 1], [0.76, 1], [0.89, 0], [1, 0]) : 1;
    const tailScale = flat ? keys([0, 0.45], [0.14, 1], [0.78, 1], [0.91, 0], [1, 0]) : 1;
    const seamBase = (0.60 + 0.18 * p.rootWidth) * (0.9 + 0.1 * p.waistbandGlow);

    fx.shape(waistbandSeam, {
      name: 'waistbandSeam',
      dur: D,
      pos: [seamX, seamY],
      size: typeof seamScale === 'number' ? seamBase : (u) => seamBase * seamScale(u),
      rot: -0.14,
      color: 'core',
      color2: 'accent',
      color3: 'secondary',
      alpha: flat ? keys([0, 1], [0.89, 1], [0.91, 0], [1, 0]) : keys([0, 0], [0.14, 0.9], [0.76, 0.8], [0.95, 0], [1, 0]),
      glow: flat ? 0 : 0.45,
      p: {
        open: 0.72,
        glow: 0.75 * p.waistbandGlow,
        rootW: p.rootWidth,
      },
    });

    fx.shape(foxTailBrush, {
      name: 'foxTail',
      dur: D,
      pos: (u) => {
        const s = typeof tailScale === 'number' ? 1 : tailScale(u);
        const q = tailQuad * s;
        return [seamX + 0.74 * q, seamY + 0.14 * q];
      },
      size: typeof tailScale === 'number' ? tailQuad : (u) => tailQuad * tailScale(u),
      color: 'primary',
      color2: 'secondary',
      color3: 'core',
      alpha: flat ? keys([0, 1], [0.91, 1], [0.93, 0], [1, 0]) : keys([0, 0], [0.16, 1], [0.78, 1], [0.95, 0], [1, 0]),
      glow: flat ? 0 : 0.16,
      p: {
        unfurl: ramp(0.28, 1.0, ease.out),
        rootW: p.rootWidth,
        fullness: p.brushFullness,
        curl: p.tailCurl,
        tipGlow: 0.55 + 0.25 * p.waistbandGlow,
        sway: 0,
      },
    });

    fx.light({
      name: 'seamLight',
      dur: D,
      pos: [seamX + 0.25 * tailQuad, seamY + 0.06],
      color: 'accent',
      radius: 2.2,
      intensity: (u) => 0.75 * p.waistbandGlow * keys([0, 0], [0.15, 1], [0.78, 0.6], [0.95, 0], [1, 0])(u),
    });

    fx.sound('sparkle', { at: 0.02, pitch: 1.08, volume: 0.55 });
    fx.sound('whoosh', { at: D * 0.14, pitch: 0.95 + 0.15 * p.unfurlSpeed, volume: 0.65 });
    fx.sound('sweep', { at: D * Math.min(unfurlEnd * 0.75, 0.58), pitch: 1.15, volume: 0.45 });
  },
});
