import { bump, clamp01, defineEffect, ease, fade, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { bottleLampGlow, kettleSpout, rubberBottle } from '../../shapes/smoke-hot-water-bottle-steam.ts';

type Param =
  | 'pourRate'
  | 'steamDensity'
  | 'glowTint'
  | 'bottleSize'
  | 'steamRise'
  | 'fillLevel'
  | 'lampReach'
  | 'motes';

/**
 * Hot water bottle steam: a classic kettle tips over a ribbed rubber bottle, a slim stream of hot water
 * slides down the flared funnel neck, the first breath of warm haze curls up past the rim, and cozy lamp
 * light glows warmly through the filling rubber. `calm` keeps the gentle pouring glow with calmer steam drift.
 */
function hotWaterBottle(fx: Fx<Param>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const k = Math.sqrt(fx.intensity);

  const bScale = fx.p.bottleSize * k;
  const pourRate = fx.p.pourRate;
  const steamDens = fx.p.steamDensity;
  const glowTint = fx.p.glowTint;
  const rise = fx.p.steamRise;
  const fillTarget = fx.p.fillLevel;
  const lampR = fx.p.lampReach * bScale;

  // Layout coordinates scaled cleanly with bottleSize so kettle spout, pouring stream, neck and steam always align.
  const bottleY = -0.48 * bScale;
  const neckY = bottleY + 0.67 * bScale;
  const kettleHalfW = 0.72 * bScale;
  const kettleHalfH = 0.56 * bScale;
  const kettleCenterX = 0.9 * bScale;
  const kettleCenterY = neckY + 0.58 * bScale;

  // Timeline over 1.55 s: kettle enters & tips -> hot stream pours & fills bottle -> warm steam curls up -> settles cleanly.
  const pourStart = 0.14;
  const pourDur = Math.min(0.82, Math.max(0.44, 0.7 / Math.pow(pourRate, 0.42)));
  const pourEnd = pourStart + pourDur;
  const steamStart = pourStart + 0.1;

  // Kettle tilt curve shared between the kettle shape and the exact spout tip position of the pour stream.
  const kettleDur = Math.min(1.16, pourEnd + 0.22);
  const tipInU = pourStart / kettleDur;
  const tipOutU = pourEnd / kettleDur;
  const kettleTilt = keys([0, 0.18], [tipInU, 0.88], [tipOutU, 0.94], [1, 0.18]);

  // Exact world coordinates of the kettle spout tip at time tSec (exact inverse of GLSL column-major rot2(ang)).
  const spoutTipAt = (tSec: number): readonly [number, number] => {
    const ku = clamp01(tSec / kettleDur);
    const ang = (kettleTilt(ku) - 0.5) * 0.42;
    const dx = -0.76 - 0.24;
    const dy = -0.18 - -0.04;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const ux = 0.24 + c * dx - s * dy;
    const uy = -0.04 + s * dx + c * dy;
    return [kettleCenterX + ux * kettleHalfW, kettleCenterY + uy * kettleHalfH];
  };

  // Seeded organic curl phase so each seed has its own gentle steam sway.
  const swaySign = fx.rand.sign();
  const swayPhase = fx.rand.range(0, 3.14);

  // Bottle fill progress over effect time tSec.
  const fillAt = (tSec: number): number => {
    const u = clamp01((tSec - pourStart) / Math.max(pourDur, 0.05));
    return lerp(0.08, fillTarget, ease.inOut(u));
  };

  // 1. Cozy subsurface lamp glow radiating behind & around the filling rubber bottle (settles before bottle closes).
  const glowDur = 1.24;
  fx.shape(bottleLampGlow, {
    name: 'lampGlow',
    at: 0.04,
    dur: glowDur,
    pos: [0, bottleY - 0.04 * bScale],
    size: (u) => {
      const flatSwell = keys([0, 0.35], [0.2, 0.78], [0.6, 1.06], [0.82, 0.94], [0.9, 0.45], [0.901, 0], [1, 0])(u);
      return 1.2 * lampR * (flat ? flatSwell : lerp(0.55, 1.1, ease.outCubic(Math.min(1, u * 1.45))));
    },
    color: 'accent',
    color2: 'primary',
    color3: 'secondary',
    alpha: flat
      ? keys([0, 1], [0.89, 1], [0.9, 0], [1, 0])
      : keys([0, 0], [0.22, 0.65 + 0.28 * glowTint], [0.66, 0.78 + 0.2 * glowTint], [0.94, 0], [1, 0]),
    glow: soft ? 0.9 : 0,
    p: {
      spread: ramp(0.62, 0.95, ease.outCubic),
      warmth: (u) => glowTint * clamp01(0.35 + 0.65 * fillAt(0.04 + u * glowDur)),
      arcW: flat ? keys([0, 0.08], [0.65, 0.09], [0.86, 0.05], [0.9, 0], [1, 0]) : 0.075,
    },
  });

  // 2. Classic ribbed rubber hot water bottle sitting lower-centre, warming and glowing from within as it fills.
  const bottleDur = 1.4;
  fx.shape(rubberBottle, {
    name: 'bottle',
    dur: bottleDur,
    pos: [0, bottleY],
    size: [
      (u) => 0.96 * bScale * (flat ? keys([0, 0.68], [0.1, 1], [0.82, 1], [0.92, 0.45], [0.921, 0], [1, 0])(u) : keys([0, 0.86], [0.12, 1], [0.85, 1], [1, 0.9])(u)),
      (u) => 1.06 * bScale * (flat ? keys([0, 0.68], [0.1, 1], [0.82, 1], [0.92, 0.45], [0.921, 0], [1, 0])(u) : keys([0, 0.86], [0.12, 1], [0.85, 1], [1, 0.9])(u)),
    ],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: flat ? keys([0, 1], [0.91, 1], [0.92, 0], [1, 0]) : keys([0, 0], [0.1, 0.98], [0.8, 0.96], [1, 0]),
    glow: soft ? 0.36 + 0.32 * glowTint : 0,
    p: {
      fill: (u) => fillAt(u * bottleDur),
      glowTint,
      ribDepth: 0.54,
      pulse: (u) => 0.4 + 0.6 * Math.sin(clamp01(u) * Math.PI),
    },
  });

  // 3. Slim glistening stream of hot water sliding from the kettle spout tip down into the flared funnel neck.
  const streamW = (0.07 + 0.036 * pourRate) * bScale;
  const streamDur = pourDur + 0.07;
  fx.ribbon({
    name: 'pour',
    at: pourStart,
    dur: streamDur,
    segments: 16,
    path: (s, u) => {
      const [tipX, tipY] = spoutTipAt(pourStart + u * streamDur);
      const shimmer = calm ? 0 : Math.sin(s * 9 - u * 18) * 0.014 * bScale * Math.sin(s * Math.PI);
      const x = lerp(tipX, 0, ease.out(s)) + shimmer;
      const y = lerp(tipY, neckY - 0.04 * bScale, s * s * 0.72 + s * 0.28);
      return [x, y];
    },
    head: keys([0, 0.08], [0.16, 1], [1, 1]),
    tail: keys([0, 0], [0.82, 0], [0.97, 1], [1, 1]),
    width: (u) => streamW * keys([0, 0.45], [0.14, 1], [0.82, 0.95], [0.95, 0.22], [1, 0])(u),
    taper: (s) => 0.68 + 0.32 * Math.sin(s * Math.PI),
    color: ['core', 'accent', 'primary'],
    alpha: flat ? 1 : keys([0, 0.92], [0.85, 0.9], [1, 0]),
    glow: soft ? 0.78 : 0,
  });

  // Tiny hot-water splash droplets hopping inside the flared funnel lip while pouring (real downward gravity).
  fx.sprites({
    name: 'pour',
    sprite: 'mote',
    at: pourStart + 0.06,
    count: Math.max(3, 6 * pourRate * fx.intensity),
    emit: pourDur * 0.78,
    life: [0.18, 0.28],
    from: { shape: 'line', from: [-0.09 * bScale, neckY], to: [0.09 * bScale, neckY] },
    dir: Math.PI / 2,
    spread: 1.5,
    speed: calm ? [0.4, 0.85] : [0.75, 1.45],
    drag: 2.2,
    gravity: 5.2,
    size: pixel ? [0.055, 0.075] : [0.05, 0.08],
    sizeOver: flat ? keys([0, 0.35], [0.3, 1], [0.72, 0.48], [0.721, 0]) : bump(0.3),
    color: ['core', 'primary'],
    alpha: flat ? 1 : 0.9,
    alphaOver: flat ? 1 : fade(0.08, 0.4),
    glow: soft ? 0.8 : 0,
  });

  // 4. Classic domed stovetop kettle entering from upper-right, dipping during the pour, then lifting away cleanly.
  fx.shape(kettleSpout, {
    name: 'kettle',
    dur: kettleDur,
    pos: [kettleCenterX, kettleCenterY],
    size: [
      (u) => kettleHalfW * (flat ? keys([0, 0.58], [0.12, 1], [0.8, 1], [0.92, 0.42], [0.921, 0], [1, 0])(u) : keys([0, 0.82], [0.12, 1], [0.82, 1], [1, 0.84])(u)),
      (u) => kettleHalfH * (flat ? keys([0, 0.58], [0.12, 1], [0.8, 1], [0.92, 0.42], [0.921, 0], [1, 0])(u) : keys([0, 0.82], [0.12, 1], [0.82, 1], [1, 0.84])(u)),
    ],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: flat ? keys([0, 1], [0.91, 1], [0.92, 0], [1, 0]) : keys([0, 0], [0.12, 0.96], [0.78, 0.92], [1, 0]),
    glow: soft ? 0.32 : 0,
    p: {
      tilt: kettleTilt,
      sheen: 0.82,
    },
  });

  // 5. First breath of warm haze curling up past the bottle rim: two sinuous steam ribbons + buoyant puffs.
  const wispDur = Math.min(1.12, 1.4 - steamStart);
  const wispHeight = 1.3 * rise * bScale;
  const wispWidth = (0.12 + 0.065 * steamDens) * bScale;
  for (let i = 0; i < 2; i += 1) {
    const dirSign = i === 0 ? swaySign : -swaySign;
    const delay = i * 0.12;
    const dur = Math.max(0.55, wispDur - delay);
    const startX = (i === 0 ? -0.07 : 0.07) * bScale;
    fx.ribbon({
      name: 'steam',
      at: steamStart + delay,
      dur,
      segments: 16,
      path: (s, u) => {
        const climb = s * wispHeight * lerp(0.55, 1.05, ease.outCubic(u));
        const curlAmp = (calm ? 0.13 : 0.25) * bScale * ease.out(s);
        const curl = Math.sin(s * 5.2 - u * 4.2 + swayPhase + i * 1.7) * curlAmp * dirSign;
        const drift = dirSign * 0.14 * bScale * s * s;
        return [startX + curl + drift, neckY + 0.04 * bScale + climb];
      },
      head: keys([0, 0.1], [0.4, 1], [1, 1]),
      tail: keys([0, 0], [0.4, 0.04], [0.95, 1], [1, 1]),
      width: (u) => wispWidth * (i === 0 ? 1 : 0.82) * keys([0, 0.25], [0.24, 1], [0.76, 0.65], [0.94, 0.16], [1, 0])(u),
      taper: (s) => Math.sin(s * Math.PI),
      color: i === 0 ? ['accent', 'primary', 'secondary'] : ['primary', 'accent', 'secondary'],
      alpha: flat ? 1 : keys([0, 0], [0.18, 0.68], [0.72, 0.56], [1, 0]),
      glow: soft ? 0.58 : 0,
    });
  }

  // Buoyant warm steam puffs curling up from the funnel rim (real negative gravity so gravity: 0 & wind reach them).
  const puffCount = Math.max(4, Math.round(12 * steamDens * fx.intensity));
  const puffScale = bScale / Math.sqrt(fx.look.chunk);
  fx.sprites({
    name: 'steam',
    sprite: 'puff',
    at: steamStart + 0.04,
    count: puffCount,
    emit: Math.min(0.6, pourDur * 0.84),
    life: [0.4, 0.54],
    from: { shape: 'line', from: [-0.15 * bScale, neckY + 0.06 * bScale], to: [0.15 * bScale, neckY + 0.06 * bScale] },
    dir: Math.PI / 2,
    spread: 0.95,
    speed: calm ? [0.45 * rise, 0.85 * rise] : [0.72 * rise, 1.38 * rise],
    drag: 1.5,
    gravity: -2.4 * rise,
    wobble: { amp: calm ? 0.06 : 0.14, freq: 2.2 },
    size: [0.16 * puffScale, 0.27 * puffScale],
    sizeOver: flat
      ? keys([0, 0.38], [0.24, 1], [0.66, 0.84], [0.82, 0.46], [0.83, 0])
      : keys([0, 0.44], [0.35, 1.2], [0.85, 1.4], [1, 0.8]),
    rot: [0, 6.28],
    spin: [-0.8, 0.8],
    color: ['accent', 'primary', 'secondary'],
    alpha: flat ? 1 : 0.56,
    alphaOver: flat ? 1 : fade(0.16, 0.46),
    glow: soft ? 0.45 : 0,
  });

  // 6. Cozy floating vapour motes catching the warm lamp light around the steam and neck (real buoyant gravity).
  const nMotes = fx.p.motes * fx.intensity;
  if (nMotes >= 1) {
    const z = pixel ? 0.68 : 1;
    fx.sprites({
      name: 'motes',
      sprite: 'flare',
      at: steamStart + 0.08,
      count: nMotes,
      emit: 0.54,
      life: [0.34, 0.5],
      from: { shape: 'disc', r: 0.36 * bScale, at: [0, neckY + 0.24 * bScale] },
      dir: Math.PI / 2,
      spread: 1.35,
      speed: calm ? [0.28 * rise, 0.7 * rise] : [0.48 * rise, 1.15 * rise],
      drag: 1.9,
      gravity: -1.55 * rise,
      wobble: { amp: 0.08, freq: 2.4 },
      size: [0.09 * z, 0.16 * z],
      sizeOver: flat ? keys([0, 0.25], [0.3, 1], [0.72, 0.48], [0.721, 0]) : bump(0.32),
      rot: pixel ? 0 : [0, 1.57],
      spin: pixel ? 0 : [-1.8, 1.8],
      color: ['core', 'accent', 'primary'],
      alpha: flat ? 1 : 0.92,
      alphaOver: flat ? 1 : fade(0.12, 0.42),
      glow: soft ? 0.9 : 0,
    });
  }

  // Soft pulsing cozy light centred on the warming rubber bottle.
  fx.light({
    name: 'lampGlow',
    at: 0.06,
    dur: 1.32,
    pos: [0, bottleY],
    color: 'accent',
    intensity: keys([0, 0.2], [0.45, 1.38 * (0.6 + 0.4 * glowTint)], [0.8, 1.15], [1, 0]),
    radius: 3.2 * lampR,
  });

  // Gentle ritual audio: water pour tick, first warm steam breath, and cozy glowing warmth chime.
  fx.sound('pop', { at: pourStart + 0.04, pitch: 1.25, volume: 0.32 });
  fx.sound('whoosh', { at: steamStart + 0.08, pitch: 0.78, volume: 0.42 });
  fx.sound('heal', { at: pourStart + pourDur * 0.55, pitch: 0.95, volume: 0.48 });
  if (!calm) {
    fx.feel({ at: pourStart + pourDur * 0.5, zoom: 0.012 });
  }
}

export default defineEffect({
  id: 'smoke.hot-water-bottle-steam',
  title: 'Hot Water Bottle Steam',
  category: 'smoke',
  kind: 'vapour',
  objects: ['bottle', 'kettle'],
  source: 'hot-water-bottle-steam/kettle-pour-into-rubber-bottle',
  use: 'A kettle pours hot water into a ribbed rubber bottle as warm haze curls from the neck and lamp light glows through the rubber; ideal for cosy rest stops, camp heals, or winter warmth buffs.',
  find: {
    en: ['hot water bottle', 'kettle pour', 'warm steam', 'cosy steam', 'rubber bottle', 'bedtime warmth', 'comfort heal', 'lamp glow'],
    zh: ['热水袋', '热水壶倒水', '暖雾蒸汽', '温馨回血', '橡胶热水袋', '暖光'],
  },
  events: ['pickup.health', 'debuff.clear', 'checkpoint', 'ui.ready'],
  timing: 'once',
  duration: 1.55,
  extent: 2.0,
  extentMax: 3.4,
  elemental: true,
  params: {
    pourRate: { default: 1, min: 0.55, max: 1.7, about: 'How briskly the kettle pours hot water down the neck; faster pours widen the stream and fill sooner.' },
    steamDensity: { default: 1, min: 0.3, max: 2.2, about: 'How thick and plentiful the warm haze curling up past the bottle rim is.' },
    glowTint: { default: 0.65, min: 0, max: 1, about: 'Strength and warmth of the subsurface lamp light glowing through the filled rubber.' },
    bottleSize: { default: 1, min: 0.65, max: 1.4, about: 'Overall scale of the ribbed rubber bottle and pouring kettle spout.' },
    steamRise: { default: 1, min: 0.5, max: 1.65, about: 'How high the curling warm steam climbs above the bottle rim.' },
    fillLevel: { default: 0.85, min: 0.35, max: 0.98, about: 'How full the rubber bottle becomes by the end of the pour.' },
    lampReach: { default: 1, min: 0.45, max: 1.65, about: 'How wide the warm lamp halo spreads around the bottle.' },
    motes: { default: 8, min: 0, max: 20, about: 'How many warm floating vapour motes catch the lamp light; 0 for none.' },
  },
  variants: {
    amberLamp: {
      about: 'Classic cosy orange bedside lamp light glowing warmly through a deep red rubber bottle with rich curling steam.',
      colors: ['#e85838', '#8a221d', '#ffb44a', '#fff0c2'],
      params: { glowTint: 0.95, steamDensity: 1.35, lampReach: 1.3, motes: 12 },
    },
    herbalSteam: {
      about: 'A soothing sage-and-mint chamomile refill with tall billowing steam and soft seafoam warmth, for calm rests.',
      colors: ['#6bd9a8', '#246b5c', '#d8ff9e', '#f2fff5'],
      speed: 0.85,
      params: { steamDensity: 1.9, steamRise: 1.45, pourRate: 0.78, glowTint: 0.75, motes: 14 },
    },
    quickTopUp: {
      about: 'A brisk, compact splash of hot water with a fast stream, lighter haze and gentle glow.',
      colors: ['#ff9c54', '#7a3b2e', '#ffe082', '#ffffff'],
      speed: 1.25,
      params: { pourRate: 1.55, bottleSize: 0.82, steamDensity: 0.55, fillLevel: 0.6, motes: 4 },
    },
    emberHearth: {
      about: 'A big, deeply glowing hearthside bottle radiating a wide golden-amber halo with no kettle spout in view.',
      colors: ['#ff6e2e', '#6e1b22', '#ffd24c', '#fff4d4'],
      glow: 1.3,
      params: { bottleSize: 1.25, glowTint: 1, lampReach: 1.55, steamDensity: 1.5, motes: 16 },
      parts: { kettle: { off: true } },
    },
    napeFlush: {
      about: 'A warm pink glow spreads across the nape with a soft haze of rising heat.',
      colors: ['#ff5685', '#e12e63', '#ff729c', '#ffdfd8'],
      speed: 0.8,
      glow: 0.8,
      stretch: [1.08, 0.56],
      params: { bottleSize: 0.65, lampReach: 1.65, glowTint: 1, steamRise: 0.5, steamDensity: 0.85, motes: 0 },
      parts: {
        kettle: { off: true }, bottle: { off: true }, pour: { off: true },
        lampGlow: { size: 1.8 },
        steam: { colors: ['#8e344c', '#672341', '#a4475f'], size: 1.9 },
      },
    },
    steamBlanket: {
      about: 'A low blanket of peach steam glows softly as it curls upward.',
      colors: ['#f49869', '#b75843', '#ffd294', '#fff6de'],
      speed: 0.68,
      glow: 0.85,
      stretch: [2.3, 0.76],
      params: { steamRise: 0.55, steamDensity: 1.3, bottleSize: 1.25, pourRate: 0.7, motes: 0 },
      parts: {
        kettle: { off: true }, bottle: { off: true }, pour: { off: true }, lampGlow: { off: true },
        steam: { size: 2.8 },
      },
    },
  },
  build(fx) {
    hotWaterBottle(fx, false);
  },
  reduced(fx) {
    hotWaterBottle(fx, true);
  },
});
