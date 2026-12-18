import { clamp01, defineEffect, ease, fade, keys, lerp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { slalomFlag, slalomPole } from '../../shapes/wind-slalom-gate-flags.ts';

type Params = 'flagRipple' | 'windGust' | 'flagStiffness' | 'gateHeight' | 'snapCycles' | 'flagWidth' | 'gustRibbons' | 'snow';

// Two seconds: a whole number of drawings in both stepped themes (30 at 15 fps, 24 at 12 fps), so the loop never stutters.
const PERIOD = 2;
const OPEN = 0.24;
const RELEASE = 0.55;

/** Closing collapse over the release: shrinks cleanly to zero well before the release ends (zero flat-theme ghosts). */
function closeGate(flat: boolean, endAt = 0.62): (e: number) => number {
  return (e) => {
    if (e >= endAt) return 0;
    const v = 1 - ease.in(clamp01(e / endAt));
    return flat && v < 0.24 ? 0 : v;
  };
}

/** Shared builder for normal and reduced-motion plays. `calm` reduces whip motion and removes camera feel. */
function make(fx: Fx<Params>, calm: boolean): void {
  const H = fx.p.gateHeight;
  const ripple = calm ? fx.p.flagRipple * 0.35 : fx.p.flagRipple;
  const gust = fx.p.windGust;
  const stiff = fx.p.flagStiffness;
  const cycles = calm ? 1 : Math.round(fx.p.snapCycles);
  const fWidth = fx.p.flagWidth;
  const gustW = fx.p.gustRibbons;
  const k = Math.sqrt(fx.intensity);
  const phase = fx.rand.next();

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Pole base sits near origin (0, 0) while shaft and fluttering flag rise cleanly upward and downwind (+x).
  const quadW = H * 1.38;
  const quadH = H * 1.08;
  const pos: Vec2 = [0.48 * quadW, 0.74 * quadH];
  const openScale = (u: number): number => 0.35 + 0.65 * ease.outBack(clamp01(u));
  const openAlpha = flat ? 1 : fade(0.2, 0);
  const shut = closeGate(flat, 0.62);
  const closeRib = closeGate(flat, 0.4);
  const closeRibAlpha = keys([0, 1], [0.4, 1], [0.44, 0]);

  // ---- 1. Snow-anchored alpine slalom gate pole flexing subtly downwind in each crosswind gust.
  fx.shape(slalomPole, {
    name: 'pole',
    loop: false,
    dur: OPEN,
    pos,
    size: [(u) => quadW * openScale(u), (u) => quadH * openScale(u)],
    color: 'secondary',
    color2: 'core',
    color3: 'accent',
    glow: soft ? 0.35 : 0.05,
    alpha: openAlpha,
    p: { gust, flex: 0, solid: flat ? 1 : 0 },
  });
  fx.shape(slalomPole, {
    name: 'pole',
    at: OPEN,
    pos,
    size: [quadW, quadH],
    color: 'secondary',
    color2: 'core',
    color3: 'accent',
    glow: soft ? 0.35 : 0.05,
    p: { gust, flex: calm ? 0.2 : 1, solid: flat ? 1 : 0 },
    close: { size: shut },
  });

  // ---- 2. Snapping slalom racing banner rippling in cold crosswind waves and sagging between gusts.
  const flagP = { ripple, gust, stiff, cycles, width: fWidth, phase, solid: flat ? 1 : 0 };
  fx.shape(slalomFlag, {
    name: 'flag',
    loop: false,
    dur: OPEN,
    pos,
    size: [(u) => quadW * openScale(u), (u) => quadH * openScale(u)],
    color: 'primary',
    color2: 'accent',
    color3: 'core',
    glow: soft ? 0.48 : 0.05,
    alpha: openAlpha,
    p: { ...flagP, flex: 0 },
  });
  fx.shape(slalomFlag, {
    name: 'flag',
    at: OPEN,
    pos,
    size: [quadW, quadH],
    color: 'primary',
    color2: 'accent',
    color3: 'core',
    glow: soft ? 0.48 : 0.05,
    p: { ...flagP, flex: calm ? 0.2 : 1 },
    close: { size: shut },
  });
  fx.light({
    name: 'flag',
    at: OPEN,
    pos: [0.45 * H, 1.05 * H],
    color: 'primary',
    intensity: (u) => (0.55 + 0.3 * (0.5 - 0.5 * Math.cos(u * Math.PI * 2))) * k,
    radius: H * 2.6,
    close: { alpha: keys([0, 1], [0.6, 0]) },
  });

  // ---- 3. Cold alpine crosswind draft ribbons framing the top and lower hem of the snapping flag during each gust.
  const ribBaseW = (0.042 + 0.028 * gustW) * Math.sqrt(H) * (flat ? Math.sqrt(chunk) * 0.85 : 1);
  for (let i = 0; i < 2; i += 1) {
    const yBase = (0.64 + 0.92 * i) * H;
    const xStart = -0.14 * H;
    const xEnd = (1.0 + 0.45 * fWidth) * H;
    const path = (s: number, u: number): Vec2 => {
      const x = lerp(xStart, xEnd, s);
      const wave = Math.sin(s * 6.5 - u * (calm ? 0 : 6.283) + i * 2.1 + phase * 6.283) * 0.09 * H * (0.4 + 0.5 * ripple);
      return [x, yBase + wave];
    };
    const startU = 0.1 + 0.08 * i;
    const endU = 0.84 + 0.06 * i;
    fx.ribbon({
      name: 'gusts',
      at: OPEN,
      path,
      head: (u) => ease.outCubic(clamp01((u - startU) / 0.4)),
      tail: (u) => ease.in(clamp01((u - (startU + 0.34)) / Math.max(0.1, endU - (startU + 0.34)))),
      width: (u) => {
        const gEnv = u <= startU || u >= endU ? 0 : Math.sin(clamp01((u - startU) / (endU - startU)) * Math.PI);
        const w = ribBaseW * gEnv;
        return flat && gEnv < 0.2 ? 0 : w;
      },
      taper: (s) => Math.sin(Math.min(1, s) * Math.PI) ** 0.7,
      color: i === 0 ? ['secondary', 'core', 'accent'] : ['primary', 'core', 'secondary'],
      alpha: flat ? 1 : 0.75,
      glow: soft ? 0.85 : 0.08,
      segments: 20,
      close: { size: closeRib, alpha: closeRibAlpha },
    });
  }

  // ---- 4. Wind-blown alpine snow flecks & ice glints streaming downwind off the flag hem under real gravity.
  // Max life 1.0 divides PERIOD (2 s) cleanly so the continuous stream loops seamlessly.
  const snowRate = fx.p.snow * fx.intensity;
  const pScale = Math.sqrt(H / 1.45) * (pix ? 0.78 : 1);
  const snowSizeOver = pix ? keys([0, 0.45], [0.16, 1], [0.76, 0.8], [1, 0]) : keys([0, 0.25], [0.18, 1], [0.78, 0.8], [1, 0]);
  const snowAlphaOver = pix ? undefined : fade(0.12, 0.32);
  const shrinkOut = { size: keys([0, 1], [0.3, 0]) };

  fx.sprites({
    name: 'snow',
    sprite: 'mote',
    rate: snowRate * 0.65,
    life: [0.55, 1],
    from: { shape: 'box', w: 0.55 * H, h: 1.05 * H, at: [0.18 * H, 0.95 * H] },
    dir: -0.08,
    spread: 0.42,
    speed: [0.85 * gust, 1.95 * gust],
    gravity: 1.45,
    drag: 0.95,
    wobble: calm ? undefined : { amp: 0.08, freq: 1.8 },
    size: [0.055 * pScale, 0.1 * pScale],
    sizeOver: snowSizeOver,
    alphaOver: snowAlphaOver,
    color: ['core', 'secondary', 'primary'],
    glow: 0.9,
    close: shrinkOut,
  });

  fx.sprites({
    name: 'snow',
    sprite: 'spark',
    rate: snowRate * 0.35,
    life: [0.4, 1],
    from: { shape: 'box', w: 0.6 * H * fWidth, h: 0.65 * H, at: [0.35 * H, 1.05 * H] },
    dir: -0.05,
    spread: 0.35,
    speed: [1.1 * gust, 2.3 * gust],
    gravity: 1.15,
    drag: 1.1,
    rot: 'velocity',
    size: [0.038 * pScale, 0.068 * pScale],
    aspect: [2.2, 3.8],
    sizeOver: snowSizeOver,
    alphaOver: snowAlphaOver,
    color: ['core', 'accent', 'secondary'],
    glow: 0.95,
    close: shrinkOut,
  });

  // Final gust shed puff when stopped, finishing cleanly inside RELEASE.
  fx.sprites({
    name: 'snow',
    when: 'stop',
    sprite: 'mote',
    count: Math.round(fx.p.snow * 0.5 * k),
    emit: 0.04,
    life: [0.18, 0.3],
    from: { shape: 'box', w: 0.7 * H, h: 0.8 * H, at: [0.32 * H, 0.95 * H] },
    dir: -0.05,
    spread: 0.6,
    speed: [1.1 * gust, 2.2 * gust],
    gravity: 1.6,
    drag: 2.0,
    size: [0.055 * pScale, 0.095 * pScale],
    sizeOver: keys([0, 0.5], [0.2, 1], [0.75, 0.8], [1, 0]),
    alphaOver: pix ? undefined : fade(0.06, 0.3),
    color: ['core', 'accent', 'primary'],
    glow: 0.9,
  });

  // ---- Audio & subtle cold crosswind feel
  fx.sound('whoosh', { at: 0.02, pitch: 1.05, volume: 0.45 });
  fx.sound('rain', { loop: true, pitch: 1.25, volume: 0.35 });
  fx.sound('sweep', { when: 'stop', pitch: 1.15, volume: 0.45 });
  if (!calm) {
    fx.feel({ at: 0.04, shake: 0.02, zoom: 0.01 });
  }
}

export default defineEffect({
  id: 'wind.slalom-gate-flags',
  title: 'Slalom Gate Flags',
  category: 'wind',
  kind: 'strips',
  objects: ['pole', 'flag'],
  source: 'slalom-gate-flags/slalom-red-gate-flag-flutter',
  use: 'An alpine slalom gate flag snaps and ripples in a cold crosswind while shedding snow flecks, then sags calmly toward its snow-anchored pole between gusts; place at the foot of a course gate.',
  find: {
    en: ['slalom flag', 'ski gate flag', 'winter wind flag', 'fluttering banner', 'alpine gate', 'crosswind cloth', 'snow pole', 'racing flag'],
    zh: ['回转旗门', '滑雪旗帜', '寒风旗帜', '飘扬赛道旗', '雪道旗杆', '风吹布料'],
  },
  events: ['weather.snow', 'objective'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.16,
  extent: 2.3,
  // Pole stands upright from (0,0) with banner and snow flecks streaming downwind (+x).
  center: [0.62, 0.82],
  // At gateHeight 2.1, flagWidth 1.5, windGust 2: downwind snow flecks and gust ribbons reach ~4.1 from center.
  extentMax: 4.3,
  elemental: true,
  params: {
    flagRipple: { default: 1, min: 0.25, max: 2, about: 'Amplitude and sharpness of the snapping cloth waves travelling down the flag hem.' },
    windGust: { default: 1, min: 0.3, max: 2, about: 'Strength of the cold crosswind lifting the flag outward and driving snow flecks downwind.' },
    flagStiffness: { default: 0.45, min: 0.1, max: 1, about: 'Stiffness of the cloth: 0.1 sags deeply toward the pole between gusts, 1 holds stiff like frosted fabric.' },
    gateHeight: { default: 1.55, min: 0.85, max: 2.1, about: 'Overall height scale of the slalom gate pole and racing flag, in units.' },
    snapCycles: { default: 3, min: 1, max: 6, about: 'Cloth wave snaps travelling down the banner per 2 s gust loop; rounded to a whole number.' },
    flagWidth: { default: 1, min: 0.6, max: 1.5, about: 'Downwind length of the slalom racing banner streaming off the pole.' },
    gustRibbons: { default: 1, min: 0.35, max: 2, about: 'Thickness of the sweeping cold alpine crosswind ribbons passing across the flag.' },
    snow: { default: 20, min: 0, max: 48, about: 'Wind-blown snow flecks and ice crystals streaming off the flag per second; 0 for none.' },
  },
  variants: {
    redSlalom: {
      about: 'A classic racing-red alpine slalom flag snapping crisply in brisk crosswind gusts with flying powder.',
      colors: ['#ef4444', '#94a3b8', '#fde047', '#ffffff'],
      params: { flagRipple: 1.35, windGust: 1.35, snapCycles: 4, snow: 28 },
    },
    blueSlalom: {
      about: 'A cobalt-blue turn gate banner fluttering steadily with wide ripples and bright ice flecks.',
      colors: ['#2563eb', '#64748b', '#38bdf8', '#f0f9ff'],
      params: { flagWidth: 1.25, flagRipple: 1.15, snapCycles: 3, gustRibbons: 1.4 },
    },
    frostStiff: {
      about: 'A frozen, rime-crusted cyan-and-silver flag held almost rigid in calm mountain air with sparse snow.',
      colors: ['#06b6d4', '#475569', '#a5f3fc', '#ecfeff'],
      speed: 0.72,
      params: { flagStiffness: 0.95, flagRipple: 0.35, windGust: 0.45, snow: 6 },
    },
    galeSquall: {
      about: 'A furious alpine gale whipping a long amber-orange storm flag with fierce rapid snaps and driving snow.',
      colors: ['#f97316', '#334155', '#facc15', '#fffbeb'],
      speed: 1.35,
      params: { windGust: 1.9, flagRipple: 1.85, snapCycles: 6, gustRibbons: 1.8, snow: 44 },
    },
    snappingRibbons: {
      about: 'A bright pink streamer snaps in a gust between two sweeping ribbons of turquoise and gold.',
      colors: ['#ff246e', '#00e7de', '#ffaf16', '#fff779'],
      speed: 1.55,
      params: { flagWidth: 1.5, flagRipple: 1.9, windGust: 1.8, flagStiffness: 0.65, snapCycles: 5, gustRibbons: 2, snow: 0 },
      parts: { pole: { off: true }, flag: { stretch: [1.18, 0.36], offset: [-0.08, 1.16] }, gusts: { size: 2.6 } },
    },
    calmLull: {
      about: 'A quiet, low-wind practice gate hanging softly on a compact pole with gentle draft lines and no blowing snow.',
      params: { gateHeight: 0.95, windGust: 0.35, flagStiffness: 0.15, snow: 0, gustRibbons: 0.5 },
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
