import { defineEffect, ease, fade, keys, pulse, ramp } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { tuckSlipstreamShell, tuckStreakFan, tuckWakeCone } from '../../shapes/dash-downhill-speed-tuck-lines.ts';

type Param =
  | 'streakCount'
  | 'fanSpread'
  | 'streakFade'
  | 'streakLength'
  | 'streakWidth'
  | 'tuckSize'
  | 'powderSpray'
  | 'windSparks';

/** One breath: 5/3 s is a whole number of frames at both 12 fps (pixel) and 15 fps (toon), so stepped themes loop seamlessly. */
const PERIOD = 5 / 3;
const ATTACK = 0.25;
const RELEASE = 0.45;
const BACK = Math.PI;

/** Smoothly collapses a standing sustained layer over release, snapping cleanly in flat themes before tiny scraps form. */
function closeScale(flat: boolean): (e: number) => number {
  return (e: number) => {
    const sc = 1 - ease.in(Math.min(1, e / 0.72));
    return flat && sc < 0.34 ? 0 : sc;
  };
}

/** Shared builder for normal and reduced-motion plays. `calm` keeps the full aerodynamic fan & sounds without frantic pulse/flutter. */
function make(fx: Fx<Param>, calm: boolean): void {
  const count = Math.round(fx.p.streakCount);
  const spread = fx.p.fanSpread;
  const sFade = fx.p.streakFade;
  const len = fx.p.streakLength;
  const width = fx.p.streakWidth;
  const tuckS = fx.p.tuckSize;
  const k = Math.sqrt(fx.intensity);

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const px = fx.look.theme.pixel;

  const hotRole: Role = fx.look.backdrop === 'light' ? 'accent' : 'core';
  const ribbonColors: readonly Role[] = fx.look.backdrop === 'light' ? ['primary', 'accent', 'secondary'] : ['core', 'primary', 'secondary'];
  const powderColors: readonly Role[] = ['secondary', 'primary', 'accent'];
  const sparkColors: readonly Role[] = fx.look.backdrop === 'light' ? ['accent', 'primary', 'secondary'] : ['core', 'accent', 'primary'];

  const breathe = pulse(1);
  const closeOut = closeScale(flat);
  const shrinkOut = { size: keys([0, 1], [0.38, 0]) };

  // Anchor points: crouched helmet & shoulders sit forward-right; streaks fan dramatically backward (-x)
  const shellX = 0.68 * tuckS;
  const fanW = 1.44 * len;
  const fanH = (0.72 + 0.44 * spread) * tuckS;
  const fanCenterX = shellX + 0.18 * tuckS - fanW * 0.68;

  // ---- 1. Crouched racer aerodynamic slipstream shell (folds down on attack, hums in tuck, rises cleanly on stop) ----
  fx.shape(tuckSlipstreamShell, {
    name: 'tuckShell',
    loop: false,
    dur: ATTACK,
    pos: [shellX, 0],
    size: [
      (u) => 1.02 * tuckS * (0.72 + 0.28 * ease.outBack(u)),
      (u) => 0.76 * tuckS * (0.72 + 0.28 * ease.outBack(u)),
    ],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: flat ? 0.14 : 0.64,
    alpha: (u) => (u < 1 ? (flat ? 1 : 0.55 + 0.45 * ease.out(u)) : 0),
    p: { phase: 0, fold: ramp(0.22, 1, ease.outCubic), px },
  });
  fx.shape(tuckSlipstreamShell, {
    name: 'tuckShell',
    at: ATTACK,
    pos: [shellX, 0],
    size: [1.02 * tuckS, 0.76 * tuckS],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: flat ? 0.14 : 0.64,
    alpha: flat ? 1 : (u) => 0.9 + 0.1 * (calm ? 0.5 : breathe(u)),
    p: { phase: calm ? 0 : (u) => u, fold: 1, px },
    close: flat ? { size: closeOut } : { size: closeOut, alpha: keys([0, 1], [0.76, 0]) },
  });

  // ---- 2. Multi-streak aerodynamic fan lengthening & thinning behind helmet and shoulders ----
  fx.shape(tuckStreakFan, {
    name: 'streakFan',
    loop: false,
    dur: ATTACK,
    pos: (u) => {
      const grow = 0.42 + 0.58 * ease.outCubic(u);
      return [shellX + 0.18 * tuckS - fanW * grow * 0.68, 0];
    },
    size: [
      (u) => fanW * (0.42 + 0.58 * ease.outCubic(u)),
      (u) => fanH * (0.76 + 0.24 * (0.42 + 0.58 * ease.outCubic(u))),
    ],
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    glow: flat ? 0.18 : 0.92,
    alpha: (u) => (u < 1 ? (flat ? 1 : 0.45 + 0.55 * ease.out(u)) : 0),
    p: {
      count,
      spread: (u) => spread * (0.7 + 0.3 * ease.out(u)),
      fade: sFade,
      phase: 0,
      thick: width,
      px,
    },
  });
  fx.shape(tuckStreakFan, {
    name: 'streakFan',
    at: ATTACK,
    pos: [fanCenterX, 0],
    size: [fanW, fanH],
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    glow: flat ? 0.18 : 0.92,
    alpha: flat ? 1 : (u) => 0.94 + 0.06 * (calm ? 0.5 : breathe(u)),
    p: {
      count,
      spread,
      fade: sFade,
      phase: calm ? 0 : (u) => u,
      thick: width,
      px,
    },
    close: flat
      ? { size: closeOut }
      : { p: { thick: keys([0, 1], [0.76, 0.15]) }, alpha: keys([0, 1], [0.76, 0]) },
  });

  // ---- 3. Twin live slipstream ribbons whipping off the helmet crown and lower shoulder ----
  const makeRibbonPath = (side: -1 | 1) => (s: number, u: number): Vec2 => {
    // s = 0 is the vanishing rear tip, s = 1 is the leading shoulder/helmet anchor
    const back = 1 - s;
    const reach = len * (1.28 + 0.18 * (1.85 - sFade) / 1.5);
    const x = shellX + 0.16 * tuckS - back * reach * 1.15;
    const flutter = calm ? 0 : Math.sin((u * 2 + back * 1.4) * Math.PI * 2) * 0.055 * spread * back;
    const y = side * (0.26 * tuckS + 0.42 * spread * tuckS * Math.pow(back, 0.85)) + flutter;
    return [x, y];
  };
  const ribbonFadeTail = Math.max(0.16, Math.min(0.65, 0.18 + 0.25 * sFade));
  for (const side of [-1, 1] as const) {
    fx.ribbon({
      name: 'shoulderRibbons',
      at: ATTACK,
      segments: 24,
      path: makeRibbonPath(side),
      head: 1,
      tail: (u) => (calm ? ribbonFadeTail * 0.45 : ribbonFadeTail * (0.35 + 0.25 * breathe(u))),
      width: 0.105 * width * (flat ? 1.22 : 1),
      taper: (s) => Math.pow(s, 0.85 + 0.45 * sFade),
      color: ribbonColors,
      alpha: flat ? 1 : 0.86,
      glow: flat ? 0.16 : 0.9,
      close: {
        size: closeOut,
        alpha: flat ? keys([0, 1], [0.58, 1], [0.62, 0]) : keys([0, 1], [0.76, 0]),
      },
    });
  }

  // ---- 4. Aerodynamic pressure wake chevron: drop-in snap, steady schuss pulse, and stand-up release ----
  fx.shape(tuckWakeCone, {
    name: 'wakeWave',
    loop: false,
    dur: 0.42,
    pos: [shellX - 0.12 * tuckS, 0],
    size: [1.28 * tuckS, 0.98 * tuckS],
    color: 'accent',
    color2: 'primary',
    color3: 'secondary',
    glow: flat ? 0.16 : 0.86,
    alpha: flat ? keys([0, 1], [0.78, 1], [0.85, 0]) : keys([0, 0.25], [0.16, 0.94], [1, 0]),
    p: { prog: ramp(0, 1, ease.outCubic), spread, thick: width * 1.15, px },
  });
  fx.shape(tuckWakeCone, {
    name: 'wakeWave',
    at: ATTACK,
    pos: [shellX - 0.18 * tuckS, 0],
    size: [1.28 * tuckS, 0.92 * tuckS],
    color: 'accent',
    color2: 'primary',
    color3: 'secondary',
    glow: flat ? 0.14 : 0.74,
    alpha: flat ? keys([0, 0], [0.1, 1], [0.58, 1], [0.64, 0], [1, 0]) : keys([0, 0], [0.18, 0.65], [0.78, 0], [1, 0]),
    p: { prog: keys([0, 0], [0.8, 1], [1, 1]), spread, thick: width, px },
    close: flat ? { size: closeOut } : { size: closeOut, alpha: keys([0, 1], [0.7, 0]) },
  });
  fx.shape(tuckWakeCone, {
    name: 'wakeWave',
    when: 'stop',
    dur: RELEASE * 0.72,
    pos: [shellX - 0.2 * tuckS, 0],
    size: [
      (u) => 1.28 * tuckS * (1 + 0.16 * ease.out(u)),
      (u) => 0.98 * tuckS * (1 + 0.26 * ease.out(u)),
    ],
    color: 'accent',
    color2: 'primary',
    color3: 'secondary',
    glow: flat ? 0.14 : 0.78,
    alpha: flat ? keys([0, 1], [0.74, 1], [0.82, 0]) : keys([0, 0.78], [1, 0]),
    p: { prog: ramp(0.15, 1, ease.outCubic), spread: spread * 1.15, thick: width * 0.9, px },
  });

  // ---- 5. Cold powder spray crystals torn backward off the shoulders & falling under real gravity ----
  const spraySize = pix ? keys([0, 0.55], [0.2, 1], [0.72, 0.7], [1, 0]) : keys([0, 0.3], [0.18, 1], [0.7, 0.55], [1, 0]);
  const sprayRate = fx.p.powderSpray * k;
  const spraySpeedMin = 1.65 * len;
  const spraySpeedMax = 2.95 * len;
  fx.sprites({
    name: 'powderSpray',
    sprite: 'mote',
    rate: sprayRate,
    life: [0.34, 0.62],
    from: { shape: 'box', w: 0.52 * tuckS, h: 0.72 * tuckS, at: [shellX - 0.1 * tuckS, -0.08 * tuckS] },
    dir: BACK,
    spread: 0.28 + 0.24 * spread,
    speed: [spraySpeedMin, spraySpeedMax],
    gravity: 2.35,
    drag: 1.9,
    size: [0.065, 0.12],
    sizeOver: spraySize,
    alphaOver: pix ? undefined : fade(0.08, 0.4),
    color: powderColors,
    glow: flat ? 0.16 : 0.8,
    close: shrinkOut,
  });
  fx.sprites({
    name: 'powderSpray',
    when: 'stop',
    sprite: 'mote',
    count: fx.p.powderSpray * 0.35 * k,
    emit: 0.06,
    life: [0.14, 0.2],
    from: { shape: 'box', w: 0.45 * tuckS, h: 0.56 * tuckS, at: [shellX - 0.12 * tuckS, 0] },
    dir: BACK,
    spread: 0.42 * spread,
    speed: [1.3 * len, 2.3 * len],
    gravity: 2.35,
    drag: 2.3,
    size: [0.06, 0.105],
    sizeOver: keys([0, 1], [0.65, 0.82], [1, 0]),
    alphaOver: pix ? undefined : fade(0.06, 0.35),
    color: powderColors,
    glow: flat ? 0.16 : 0.74,
  });

  // ---- 6. Razor-thin ice-glint wind flecks darting backward through the slipstream fan ----
  const sparkSize = pix ? keys([0, 0.6], [0.16, 1], [0.7, 0.65], [1, 0]) : keys([0, 0.3], [0.16, 1], [0.72, 0.5], [1, 0]);
  fx.sprites({
    name: 'windSparks',
    sprite: 'spark',
    rate: fx.p.windSparks * k,
    life: [0.22, 0.4],
    from: { shape: 'box', w: 0.58 * tuckS, h: 0.64 * spread * tuckS, at: [shellX, 0] },
    dir: BACK,
    spread: 0.18 + 0.18 * spread,
    speed: [2.4 * len, 3.9 * len],
    gravity: 0.75,
    drag: 1.85,
    size: [0.055 * width, 0.095 * width],
    aspect: [3.6, 5.4],
    sizeOver: sparkSize,
    alphaOver: pix ? undefined : fade(0.08, 0.38),
    color: sparkColors,
    glow: flat ? 0.2 : 0.95,
    close: shrinkOut,
  });

  // ---- 7. Cool rushing slipstream light on the helmet & shoulders ----
  fx.light({
    name: 'light',
    loop: false,
    dur: ATTACK + 0.2,
    pos: [shellX, 0.06 * tuckS],
    color: 'primary',
    intensity: keys([0, 0.2], [0.35, 1.15], [1, 0]),
    radius: 2.4 * tuckS + 0.6 * len,
  });
  fx.light({
    name: 'light',
    at: ATTACK,
    pos: [shellX - 0.15 * len, 0],
    color: hotRole === 'core' ? 'primary' : 'accent',
    intensity: (u) => 0.65 + 0.28 * (calm ? 0.5 : breathe(u)),
    radius: 2.2 * tuckS + 0.7 * len,
    close: { alpha: keys([0, 1], [0.85, 0]) },
  });

  // ---- Crisp wind-cut entry, rushing slipstream bed, and stand-up air release ----
  if (!calm) {
    fx.feel({ at: 0.04, zoom: 0.025 });
  }
  fx.sound('whoosh', { at: 0, pitch: 1.35, volume: 0.52 });
  fx.sound('whoosh', { at: ATTACK, pitch: 1.12, volume: 0.32 });
  fx.sound('sweep', { when: 'stop', pitch: 0.92, volume: 0.4 });
}

export default defineEffect({
  id: 'dash.downhill-speed-tuck-lines',
  title: 'Downhill Speed Tuck Lines',
  category: 'dash',
  kind: 'trail',
  objects: ['tuckShell'],
  use: 'Show a downhill racer or high-speed runner folding into a low aerodynamic tuck with thin slipstream streaks fanning back from the helmet and shoulders until the tuck ends.',
  find: {
    en: ['downhill speed', 'tuck lines', 'speed streaks', 'slipstream', 'aero crouch', 'ski schuss', 'dash wind', 'speed fan'],
    zh: ['速降速度线', '俯冲气流', '滑行速度线', '风阻尾流', '冲刺气旋', '空气动力学线条'],
  },
  events: ['buff.speed', 'slide', 'graze'],
  timing: 'sustained',
  duration: PERIOD,
  attack: ATTACK,
  release: RELEASE,
  center: [-0.45, 0],
  extent: 2.75,
  extentMax: 4.9,
  elemental: true,
  source: 'downhill-speed-tuck-lines/tuck-crouch-streak-fan',
  params: {
    streakCount: {
      default: 9,
      min: 4,
      max: 14,
      about: 'Number of aerodynamic speed streaks fanning back from the helmet and shoulders; rounded to a whole number.',
    },
    fanSpread: {
      default: 1,
      min: 0.4,
      max: 1.8,
      about: 'How widely the slipstream streaks fan out vertically behind the shoulders and helmet.',
    },
    streakFade: {
      default: 1,
      min: 0.35,
      max: 1.85,
      about: 'How quickly the trailing speed streaks thin out and vanish behind the figure: lower keeps long full trails, higher vanishes sharply.',
    },
    streakLength: {
      default: 1.55,
      min: 0.85,
      max: 2.35,
      about: 'Backward reach of the slipstream streak fan and shoulder ribbons, in units.',
    },
    streakWidth: {
      default: 1,
      min: 0.55,
      max: 1.75,
      about: 'Thickness of the aerodynamic speed streaks and trailing shoulder ribbons.',
    },
    tuckSize: {
      default: 1,
      min: 0.65,
      max: 1.5,
      about: 'Scale of the crouched helmet-and-shoulder slipstream shell and pressure wake cone.',
    },
    powderSpray: {
      default: 18,
      min: 0,
      max: 42,
      about: 'Cold powder crystals torn backward off the racer shoulders and falling under gravity per second; 0 for none.',
    },
    windSparks: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Razor-thin ice-glint speed flecks darting backward along the slipstream fan per second; 0 for none.',
    },
  },
  variants: {
    alpineSchuss: {
      about: 'Full-tuck Olympic downhill schuss: icy glacier-blue streaks stretched long and narrow with brisk powder spray and sharp ice glints.',
      colors: ['#5ce1ff', '#2a5896', '#dff8ff'],
      params: { streakCount: 11, fanSpread: 0.68, streakFade: 0.5, streakLength: 2.1, powderSpray: 30, windSparks: 24 },
    },
    sunsetSlalom: {
      about: 'Twilight alpine race glow: warm amber-and-crimson wide speed fan, bold thick streaks, larger aero shell and lively spray.',
      colors: ['#ff8a3d', '#5e2448', '#ffe066'],
      params: { fanSpread: 1.55, streakWidth: 1.45, tuckSize: 1.25, powderSpray: 28 },
    },
    stealthAero: {
      about: 'Minimal wind-tunnel silhouette: tight narrow violet fan, fast-vanishing fine lines and zero powder spray or sparks.',
      colors: ['#9b7dff', '#262040', '#50e8d0'],
      params: { streakCount: 6, fanSpread: 0.5, streakFade: 1.65, streakWidth: 0.65, powderSpray: 0, windSparks: 0 },
      parts: { powderSpray: { off: true }, windSparks: { off: true } },
    },
    hyperBoost: {
      about: 'Arcade overdrive schuss at 1.5x speed: maximum 14 electric lime-and-magenta streaks fanning wide with dense sparks.',
      colors: ['#7dff47', '#301a5c', '#ff3cc7'],
      speed: 1.5,
      params: { streakCount: 14, fanSpread: 1.65, streakFade: 0.45, streakLength: 2.15, windSparks: 30 },
    },
    downhillCoast: {
      about: 'A faint blue light trail tapers away behind a rider coasting downhill.',
      colors: ['#5586b4', '#344d78', '#75b9d5'],
      speed: 0.65,
      intensity: 0.58,
      glow: 0.68,
      params: {
        streakCount: 4, fanSpread: 0.4, streakFade: 0.55, streakLength: 2.1,
        streakWidth: 1.32, tuckSize: 0.8, powderSpray: 0, windSparks: 0,
      },
      parts: { tuckShell: { off: true }, wakeWave: { off: true } },
    },
    streaksOnly: {
      about: 'Pure trailing speed-line fan and ribbons with the crouched aero shell and wake cone switched off, ready to attach behind a racer sprite.',
      colors: ['#6cf5ff', '#3a4f7a', '#ffda5c'],
      params: { streakCount: 12, fanSpread: 1.25, streakLength: 1.9, streakWidth: 1.2 },
      parts: { tuckShell: { off: true }, wakeWave: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
