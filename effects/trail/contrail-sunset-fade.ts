import { bump, clamp01, defineEffect, ease, fade, keys, lerp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { contrailJet, contrailSun, contrailVapour } from '../../shapes/trail-contrail-sunset-fade.ts';

type Param =
  | 'roseHueShift'
  | 'sunAngle'
  | 'rampSpeed'
  | 'trailLength'
  | 'trailWidth'
  | 'sunGlow'
  | 'wisps'
  | 'crystals';

/**
 * Contrail sunset fade: a long twin-engine vapour trail hangs across the evening sky while a low setting sun
 * on the horizon walks its colour from pale daylight vapour through gold into dusk rose along its full length.
 * `calm` keeps the serene colour walk and wisps with gentler motion and no camera feel.
 */
function contrail(fx: Fx<Param>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const k = Math.sqrt(fx.intensity);

  const roseShift = fx.p.roseHueShift;
  const tilt = fx.p.sunAngle;
  const rampSpeed = fx.p.rampSpeed;
  const length = fx.p.trailLength * k;
  const width = fx.p.trailWidth * k;
  const sunGlow = fx.p.sunGlow * k;

  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);
  const halfSpan = length * 0.5;
  const skyY = 0.26 * k;

  // Convert trail-local (lx, ly) to world coordinates rotated by sunAngle, elevated nicely in the upper sky.
  const toWorld = (lx: number, ly: number): readonly [number, number] => [
    lx * cosT - ly * sinT,
    skyY + lx * sinT + ly * cosT,
  ];

  // Low setting sun sits cleanly on the lower-left evening horizon, well separated beneath the high contrail!
  const sunPos: readonly [number, number] = [-halfSpan * 0.68, -0.82 * k];
  const trailDur = 1.56;

  // Subtle seeded cirrus drift offset.
  const wispSign = fx.rand.sign();
  const phase = fx.rand.range(0, 3.14);

  // 1. Low setting sun resting on the evening horizon at lower-left, lighting the sunward end of the contrail.
  const sunDur = 1.44;
  fx.shape(contrailSun, {
    name: 'sun',
    dur: sunDur,
    pos: sunPos,
    size: (u) => {
      const flatEnv = keys([0, 0.55], [0.14, 1], [0.76, 0.96], [0.9, 0.35], [0.91, 0], [1, 0])(u);
      const softEnv = keys([0, 0.72], [0.2, 1.05], [0.78, 0.95], [1, 0.78])(u);
      return 0.68 * sunGlow * (flat ? flatEnv : softEnv);
    },
    color: 'accent',
    color2: 'primary',
    color3: 'secondary',
    alpha: flat ? keys([0, 1], [0.9, 1], [0.91, 0], [1, 0]) : keys([0, 0], [0.14, 0.95], [0.74, 0.88], [1, 0]),
    glow: soft ? 0.92 : 0,
    p: {
      radius: 0.4,
      rays: keys([0, 0.45], [0.32, 1.08], [0.72, 0.85], [1, 0.25]),
      warmth: roseShift,
    },
  });

  // 2. Hero twin-engine billowing jet contrail stretching cleanly across the upper evening sky.
  const quadW = halfSpan / 0.78;
  const quadH = (width * 2.25) / 0.75;
  fx.shape(contrailVapour, {
    name: 'contrail',
    dur: trailDur,
    pos: [0, skyY],
    rot: tilt,
    size: [quadW, quadH],
    color: 'accent',
    color2: 'primary',
    color3: 'secondary',
    alpha: flat
      ? keys([0, 1], [0.9, 1], [0.91, 0], [1, 0])
      : keys([0, 0], [0.1, 0.96], [0.76, 0.92], [0.95, 0], [1, 0]),
    glow: soft ? 0.58 : 0,
    p: {
      walk: (u) => lerp(-0.22, 1.38, ease.inOut(clamp01(u * (0.78 + 0.48 * rampSpeed)))),
      roseShift,
      billow: calm ? 0.4 : 0.75,
      thick: 0.38,
      thinTail: flat
        ? keys([0, 0.48], [0.1, 1], [0.76, 1], [0.89, 0.34], [0.9, 0], [1, 0])
        : keys([0, 0.65], [0.12, 1], [0.82, 1], [1, 0.45]),
    },
  });

  // 3. Twin luminous vapour core ribbons carrying the sunlit white->gold->rose crest along the twin tracks.
  const waveDur = Math.min(1.42, Math.max(0.9, 1.28 / Math.pow(rampSpeed, 0.3)));
  for (let i = 0; i < 2; i += 1) {
    const side = i === 0 ? 1 : -1;
    fx.ribbon({
      name: 'wave',
      at: 0.04 + i * 0.03,
      dur: waveDur,
      segments: 18,
      path: (s, u) => {
        const lx = lerp(-halfSpan * 0.92, halfSpan * 0.94, s);
        const sep = side * quadH * lerp(0.19, 0.075, s);
        const drift = Math.sin(s * 4.2 + phase + u * (calm ? 0.6 : 1.6)) * 0.035 * width * wispSign;
        return toWorld(lx, sep + drift);
      },
      head: keys([0, 0.15], [0.34, 1], [1, 1]),
      tail: keys([0, 0], [0.58, 0.06], [0.95, 1], [1, 1]),
      width: (u) => width * 0.2 * keys([0, 0.35], [0.22, 1], [0.74, 0.7], [0.94, 0.16], [1, 0])(u),
      taper: (s) => Math.sin(s * Math.PI),
      color: i === 0 ? ['primary', 'accent', 'core'] : ['secondary', 'primary', 'accent'],
      alpha: flat ? 1 : keys([0, 0], [0.14, 0.85], [0.76, 0.78], [1, 0]),
      glow: soft ? 0.82 : 0,
    });
  }

  // 4. Crisp sunlit swept-wing aircraft glinting cleanly ahead of the fresh leading contrail tip.
  const jetDur = 0.68;
  fx.shape(contrailJet, {
    name: 'aircraft',
    dur: jetDur,
    rot: tilt,
    pos: (u) => {
      const lx = lerp(halfSpan * 0.82, halfSpan * 1.18, ease.out(u));
      return toWorld(lx, 0);
    },
    size: (u) => 0.3 * k * (flat ? keys([0, 0.75], [0.15, 1], [0.78, 0.92], [0.9, 0.38], [0.91, 0], [1, 0])(u) : keys([0, 0.85], [0.2, 1], [1, 0.72])(u)),
    color: 'core',
    color2: 'primary',
    color3: 'accent',
    alpha: flat ? keys([0, 1], [0.9, 1], [0.91, 0], [1, 0]) : keys([0, 0], [0.12, 0.96], [0.74, 0.9], [1, 0]),
    glow: soft ? 0.78 : 0,
    p: { glint: keys([0, 0.5], [0.35, 1], [1, 0.2]) },
  });

  // 5. Feathered cirrus wisps peeling gently off the flushed sunward section (real buoyant negative gravity).
  const nWisps = fx.p.wisps * fx.intensity;
  if (nWisps >= 1) {
    const startPt = toWorld(-halfSpan * 0.86, 0);
    const endPt = toWorld(halfSpan * 0.45, 0);
    const puffScale = Math.sqrt(width / 0.34) / Math.sqrt(fx.look.chunk);
    fx.sprites({
      name: 'wisps',
      sprite: 'puff',
      at: 0.32,
      count: nWisps,
      emit: 0.56,
      life: [0.42, 0.6],
      from: { shape: 'line', from: startPt, to: endPt },
      dir: tilt + Math.PI / 2,
      spread: 2.2,
      speed: calm ? [0.18, 0.42] : [0.32, 0.75],
      drag: 2.1,
      gravity: -0.9,
      wobble: { amp: calm ? 0.04 : 0.1, freq: 1.8 },
      size: [0.13 * puffScale, 0.22 * puffScale],
      sizeOver: flat
        ? keys([0, 0.35], [0.26, 1], [0.68, 0.8], [0.84, 0.45], [0.85, 0])
        : keys([0, 0.45], [0.35, 1.15], [0.85, 1.35], [1, 0.75]),
      rot: [0, 6.28],
      spin: [-0.6, 0.6],
      color: ['accent', 'primary', 'secondary'],
      alpha: flat ? 1 : 0.48,
      alphaOver: flat ? 1 : fade(0.18, 0.46),
      glow: soft ? 0.38 : 0,
    });
  }

  // 6. High-altitude ice-crystal glints catching the low sun along the trail (real gentle falling gravity).
  const nCrystals = fx.p.crystals * fx.intensity;
  if (nCrystals >= 1) {
    const startPt = toWorld(-halfSpan * 0.82, 0);
    const endPt = toWorld(halfSpan * 0.82, 0);
    const z = pixel ? 0.66 : 1;
    fx.sprites({
      name: 'crystals',
      sprite: 'flare',
      at: 0.2,
      count: nCrystals,
      emit: 0.68,
      life: [0.32, 0.52],
      from: { shape: 'line', from: startPt, to: endPt },
      spread: 6.28,
      speed: calm ? [0.14, 0.36] : [0.25, 0.65],
      drag: 2.6,
      gravity: 1.6,
      size: [0.09 * z, 0.17 * z],
      sizeOver: flat ? keys([0, 0.25], [0.3, 1], [0.72, 0.48], [0.721, 0]) : bump(0.34),
      rot: pixel ? 0 : [0, 1.57],
      spin: calm || pixel ? 0 : [-2.0, 2.0],
      color: ['core', 'accent', 'primary'],
      alpha: flat ? 1 : 0.92,
      alphaOver: flat ? 1 : fade(0.1, 0.42),
      glow: soft ? 0.92 : 0,
    });
  }

  // Warm sunset light centred at the setting horizon sun, illuminating the sky as the colour wave walks across.
  fx.light({
    name: 'sun',
    at: 0.04,
    dur: 1.44,
    pos: sunPos,
    color: 'accent',
    intensity: keys([0, 0.25], [0.38, 1.35], [0.78, 1.05], [1, 0]),
    radius: 3.6 * sunGlow,
  });

  // Serene high-altitude evening audio: soft jet rush, warm colour-sweep swell, and crisp ice-crystal sparkle.
  fx.sound('whoosh', { at: 0.04, pitch: 0.72, volume: 0.35 });
  fx.sound('sweep', { at: 0.24, pitch: 0.95, volume: 0.44 });
  fx.sound('sparkle', { at: 0.56, pitch: 1.25, volume: 0.34 });
  if (!calm) {
    fx.feel({ at: 0.24, zoom: 0.01 });
  }
}

export default defineEffect({
  id: 'trail.contrail-sunset-fade',
  title: 'Contrail Sunset Fade',
  category: 'trail',
  kind: 'trail',
  objects: ['sun', 'aircraft'],
  source: 'contrail-sunset-fade/vapour-rose-ribbon-turn',
  use: 'A long twin-engine vapour trail hangs across the evening sky as low sunlight walks its colour from pale white through gold to dusk rose; ideal for flight milestones, scenic transitions, or dusk sky atmosphere.',
  find: {
    en: ['contrail', 'vapour trail', 'sunset trail', 'rose contrail', 'sky streak', 'jet trail', 'dusk ribbon', 'evening sky', 'cirrus trail'],
    zh: ['尾迹云', '日落云带', '飞机尾迹', '晚霞拖尾', '玫瑰晚霞', '航迹云'],
  },
  events: ['level.complete', 'checkpoint', 'dash', 'ui.ready'],
  timing: 'once',
  duration: 1.65,
  extent: 2.1,
  extentMax: 3.4,
  elemental: true,
  params: {
    roseHueShift: { default: 0.65, min: 0, max: 1, about: 'Depth of the evening rose-to-dusk flush behind the travelling sunset wave: 0 stays pale gold, 1 deepens dusk rose.' },
    sunAngle: { default: 0.24, min: -0.45, max: 0.55, about: 'Tilt angle of the contrail across the evening sky, in radians.' },
    rampSpeed: { default: 1, min: 0.5, max: 1.75, about: 'How briskly the sunset colour wave walks from the sunward end along the full length of the trail.' },
    trailLength: { default: 2.8, min: 1.6, max: 3.9, about: 'Full length of the vapour contrail across the sky, in units.' },
    trailWidth: { default: 0.34, min: 0.18, max: 0.58, about: 'Width and billow of the twin vapour band, in units.' },
    sunGlow: { default: 0.85, min: 0.42, max: 1.5, about: 'Size and radiance of the low setting sun and horizon glow at lower-left.' },
    wisps: { default: 12, min: 0, max: 28, about: 'How many feathered cirrus wisps peel off the edges of the trail; 0 for none.' },
    crystals: { default: 10, min: 0, max: 24, about: 'How many ice-crystal glints catch the low sun along the trail; 0 for none.' },
  },
  variants: {
    roseGold: {
      about: 'Classic evening contrail walking from bright pale vapour through amber-gold into lush dusty rose.',
      colors: ['#ff6e8a', '#7c488a', '#ffd266', '#fff7e8'],
      params: { roseHueShift: 0.85, sunGlow: 1.15, wisps: 16, crystals: 14 },
    },
    blueHour: {
      about: 'Late twilight vapour trail cooling from silver-peach into deep dusk indigo with slow colour drift.',
      colors: ['#ff88a8', '#3c4c9e', '#ffc285', '#eef4ff'],
      speed: 0.8,
      params: { roseHueShift: 1, rampSpeed: 0.65, sunAngle: -0.22, trailWidth: 0.44, wisps: 20 },
    },
    afterburnerDawn: {
      about: 'A steep, brisk sunrise streak climbing across the sky in fiery gold and coral with sparkling ice needles.',
      colors: ['#ff5e47', '#9e2a5b', '#ffe066', '#ffffff'],
      glow: 1.25,
      params: { sunAngle: 0.48, rampSpeed: 1.55, trailLength: 3.4, crystals: 22, sunGlow: 1.35 },
    },
    highCirrus: {
      about: 'A serene high-altitude vapour ribbon with no low sun orb or ice sparkles, for quiet sky transitions.',
      colors: ['#f59bb2', '#6a6596', '#ffe4ad', '#ffffff'],
      params: { trailWidth: 0.28, roseHueShift: 0.55, crystals: 0, wisps: 10 },
      parts: { sun: { off: true } },
    },
    skyRibbons: {
      about: 'Twin ribbons of green and violet light sweep across the sky and fade from the tail.',
      colors: ['#a044ff', '#702aff', '#20ff81', '#80ffbc'],
      speed: 0.55,
      glow: 1.25,
      params: { sunAngle: 0.19, rampSpeed: 0.5, trailLength: 3.85, trailWidth: 0.56, wisps: 0, crystals: 13 },
      parts: {
        aircraft: { off: true },
        sun: { off: true },
        contrail: { off: true },
        wave: { size: 4.6 },
        crystals: { size: 0.8 },
      },
    },
    projectileStreak: {
      about: 'A golden projectile streak sweeps across the sky and fades from the tail forward.',
      colors: ['#ff8a24', '#7d200b', '#ffdf83', '#fffefa'],
      speed: 1.85,
      glow: 1.6,
      params: { sunAngle: 0.36, rampSpeed: 0.85, trailLength: 3.9, trailWidth: 0.18, wisps: 0, crystals: 5 },
      parts: {
        aircraft: { off: true },
        sun: { off: true },
        contrail: { off: true },
        wave: { size: 9.5 },
        crystals: { size: 0.55 },
      },
    },
  },
  build(fx) {
    contrail(fx, false);
  },
  reduced(fx) {
    contrail(fx, true);
  },
});
