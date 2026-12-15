import { clamp01, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { cocoaMug, cocoaRipple, marshmallowRaft } from '../../shapes/ambient-hot-cocoa-marshmallow-melt.ts';

type Param =
  | 'sagDepth'
  | 'meltRate'
  | 'rimWidth'
  | 'marshmallowSize'
  | 'mugSize'
  | 'steamHeight'
  | 'rippleSpread'
  | 'foamBeads';

const DURATION = 1.8;
const s = (sec: number): number => sec / DURATION;

/**
 * Shared builder for normal and reduced-motion plays.
 * In `calm`, the marshmallow settles and melts steadily with gentle steam and no camera feel, keeping all parts and sounds.
 */
function buildCocoaMelt(fx: Fx<Param>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const k = Math.sqrt(fx.intensity);
  const own = (part: string): boolean => fx.recoloured(part, true);

  const mugR = fx.p.mugSize * k;
  const raftScale = fx.p.marshmallowSize * (mugR / 1.75);
  const sagDepth = fx.p.sagDepth;
  const meltRate = fx.p.meltRate;
  const rimWidth = fx.p.rimWidth;
  const steamH = fx.p.steamHeight * k;
  const ripSpread = fx.p.rippleSpread;

  // Per-play variation: mug handle side, marshmallow resting offset & tilt, steam swirl phase.
  const swirlSeed = fx.rand.next();
  const handleSide = fx.rand.next() < 0.5 ? -1 : 1;
  const raftOffX = fx.rand.range(-0.11, 0.11) * (mugR / 1.75);
  const raftTilt = fx.rand.range(-0.22, 0.22);

  // Cocoa liquid surface height in world coordinates (mug rim sits at uv.y = +0.22 inside mug quad).
  const mugQuad = mugR * 1.18;
  const mugMidY = -mugQuad * 0.22;
  const surfaceY = 0;

  // Melt progression helper paced by meltRate: reaches full rim state sooner at high meltRate, holds the pale rim cleanly.
  const meltProgress = (t: number): number => {
    const startT = 0.12;
    const span = 1.12 / Math.pow(meltRate, 0.72);
    return ease.inOut(clamp01((t - startT) / span));
  };

  // 1. Steaming ceramic mug & swirling cocoa pool.
  const mugDur = 1.56;
  const mugReveal = flat
    ? keys([0, 0.36], [0.09, 1], [0.82, 1], [0.90, 0.42], [0.91, 0], [1, 0])
    : keys([0, 0.24], [0.09, 1], [0.80, 1], [0.96, 0], [1, 0]);

  fx.shape(cocoaMug, {
    name: 'mug',
    at: 0,
    dur: mugDur,
    pos: [0, mugMidY],
    size: mugQuad,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: flat ? 1 : keys([0, 0.55], [0.08, 1], [0.80, 1], [0.96, 0], [1, 0]),
    glow: soft ? 0.30 : 0,
    p: {
      reveal: mugReveal,
      push: (u) => meltProgress(u * mugDur) * (0.65 + 0.35 * sagDepth),
      side: handleSide,
      swirl: (u) => swirlSeed + (calm ? u * 0.3 : u * 1.15),
    },
  });

  // 2. Outward elliptical cocoa displacement ripples pushed around the sagging marshmallow (contained inside the mug).
  const addRipple = (atTime: number, dur: number, maxRad: number, widthMul: number): void => {
    const ripSize = mugR * 0.72 * Math.min(1.06, 0.80 + 0.20 * ripSpread);
    fx.shape(cocoaRipple, {
      name: 'cocoaRipples',
      at: atTime,
      dur,
      pos: [raftOffX * 0.55, surfaceY],
      size: ripSize,
      color: own('cocoaRipples') ? 'primary' : 'accent',
      color2: 'primary',
      color3: 'secondary',
      alpha: flat ? 1 : keys([0, 0.55], [0.18, 1], [0.72, 0.85], [0.96, 0], [1, 0]),
      glow: soft ? 0.55 : 0,
      p: {
        radius: ramp(0.24, Math.min(0.82, maxRad * (0.74 + 0.26 * ripSpread)), ease.outCubic),
        width: flat
          ? keys([0, 0.06 * widthMul], [0.22, 0.105 * widthMul], [0.76, 0.055 * widthMul], [0.88, 0.03 * widthMul], [0.89, 0], [1, 0])
          : keys([0, 0.06 * widthMul], [0.22, 0.105 * widthMul], [0.76, 0.048 * widthMul], [0.96, 0], [1, 0]),
        reveal: 1,
      },
    });
  };

  addRipple(0.18, 0.80, 0.74, 1.0);
  addRipple(0.54, 0.82, 0.80, 0.90);

  // 3. Hero floating marshmallow raft sagging into a soft dome and melting down to a pale rim.
  const raftDur = 1.54;
  const raftQuad = 1.04 * raftScale;
  const raftReveal = flat
    ? keys([0, 0.38], [0.09, 1], [0.84, 1], [0.91, 0.42], [0.92, 0], [1, 0])
    : keys([0, 0.24], [0.09, 1], [0.82, 1], [0.97, 0], [1, 0]);
  const raftC0: Role = own('marshmallow') ? 'primary' : 'core';

  fx.shape(marshmallowRaft, {
    name: 'marshmallow',
    at: 0.02,
    dur: raftDur,
    pos: (u) => {
      const t = 0.02 + u * raftDur;
      const bob = calm ? 0 : Math.sin(t * 5.2 + swirlSeed * 6.283) * 0.028 * (1 - meltProgress(t));
      const settle = ease.outBack(clamp01(t / 0.16));
      return [raftOffX, surfaceY + 0.06 * (1 - settle) + bob];
    },
    size: raftQuad,
    color: raftC0,
    color2: 'primary',
    color3: 'accent',
    alpha: flat ? 1 : keys([0, 0.6], [0.08, 1], [0.80, 1], [0.96, 0], [1, 0]),
    glow: soft ? 0.34 : 0,
    p: {
      melt: (u) => meltProgress(0.02 + u * raftDur),
      sag: sagDepth,
      rimW: 0.125 * rimWidth,
      reveal: raftReveal,
      tilt: raftTilt,
    },
  });

  // 4. Graceful curling steam ribbons rising off the steaming cocoa mug.
  const steamColor: Role[] = own('steamCurls')
    ? ['primary', 'accent', 'secondary']
    : soft
      ? ['core', 'accent', 'primary']
      : ['accent', 'primary'];

  const addSteamCurl = (xFrac: number, atTime: number, dur: number, heightMul: number, phaseOff: number): void => {
    const startX = xFrac * mugR * 0.42;
    const rise = steamH * heightMul;
    const baseW = (0.125 + 0.04 * (mugR / 1.75)) * (pixel ? 1.15 : 1);
    const curlAmp = (calm ? 0.11 : 0.24) * (mugR / 1.75);

    fx.ribbon({
      name: 'steamCurls',
      at: atTime,
      dur,
      path: (sPos, u) => {
        const y = surfaceY + 0.26 + sPos * rise * (0.48 + 0.52 * ease.outCubic(u));
        const wave = Math.sin(sPos * 5.6 - u * (calm ? 2.0 : 5.4) + phaseOff + swirlSeed * 6.283);
        const drift = curlAmp * (0.35 + 0.65 * sPos) * wave * handleSide;
        return [startX + drift, y];
      },
      head: ramp(0.05, 1, ease.outCubic),
      tail: keys([0, 0], [0.30, 0], [0.90, 1], [1, 1]),
      width: keys([0, baseW * 0.45], [0.22, baseW], [0.68, baseW * 0.78], [0.90, 0], [1, 0]),
      taper: (sPos) => Math.sin(sPos * Math.PI),
      color: steamColor,
      alpha: flat ? 1 : keys([0, 0.55], [0.18, 0.92], [0.68, 0.72], [0.94, 0], [1, 0]),
      glow: soft ? 0.72 : 0,
      segments: 20,
    });
  };

  addSteamCurl(-0.72, 0.06, 1.36, 0.94, 0.0);
  addSteamCurl(0.06, 0.16, 1.36, 1.10, 2.1);
  addSteamCurl(0.76, 0.28, 1.26, 0.86, 4.2);

  // 5. Buoyant warm steam puffs drifting upward off the mug with real negative gravity.
  const puffCount = Math.max(6, Math.round((9 + 4 * (steamH / 1.65)) * fx.intensity));
  const puffSizeOver = flat
    ? keys([0, 0.48], [0.22, 1], [0.70, 0.58], [0.701, 0])
    : keys([0, 0.38], [0.24, 1], [0.72, 0.80], [1, 0]);
  fx.sprites({
    name: 'steamPuffs',
    sprite: 'mote',
    at: 0.10,
    emit: 0.84,
    count: puffCount,
    life: [0.42, 0.64],
    from: { shape: 'line', from: [-mugR * 0.42, surfaceY + 0.16], to: [mugR * 0.42, surfaceY + 0.16] },
    dir: Math.PI * 0.5,
    spread: calm ? 0.55 : 0.95,
    speed: [0.40 * (steamH / 1.65), 1.05 * (steamH / 1.65)],
    drag: 1.6,
    gravity: -2.4 * (steamH / 1.65),
    size: pixel ? [0.085, 0.12] : [0.09, 0.155],
    sizeOver: puffSizeOver,
    color: own('steamPuffs') ? ['primary', 'secondary'] : ['accent', 'primary', 'secondary'],
    alphaOver: flat ? fade(0, 0) : fade(0.14, 0.42),
    glow: soft ? 0.55 : 0,
  });

  // 6. Melted sugar & froth beads popping gently off the melting rim and settling onto the cocoa under real gravity.
  const totalBeads = fx.p.foamBeads * fx.intensity;
  if (totalBeads >= 1) {
    const beadColor: Role[] = own('sugarBeads')
      ? ['primary', 'accent', 'secondary']
      : soft
        ? ['core', 'primary', 'accent']
        : ['accent', 'primary', 'secondary'];
    const beadSizeOver = flat
      ? keys([0, 0.48], [0.18, 1], [0.70, 0.58], [0.701, 0])
      : keys([0, 0.42], [0.18, 1], [0.70, 0.78], [1, 0]);
    const beadAlphaOver = flat ? fade(0, 0) : fall(0.45);

    fx.sprites({
      name: 'sugarBeads',
      sprite: 'mote',
      at: 0.30,
      emit: 0.66,
      count: Math.max(2, Math.round(totalBeads)),
      life: [0.28, 0.50],
      from: { shape: 'ring', r: Math.max(0.22, 0.42 * raftScale), at: [raftOffX, surfaceY + 0.06] },
      dir: Math.PI * 0.5,
      spread: calm ? 1.5 : 2.5,
      speed: calm ? [0.65, 1.25] : [1.1, 2.25],
      drag: 1.8,
      gravity: 5.4,
      size: pixel ? [0.065, 0.095] : [0.065, 0.11],
      sizeOver: beadSizeOver,
      color: beadColor,
      alphaOver: beadAlphaOver,
      glow: soft ? 0.85 : 0,
    });
  }

  // Cozy warm mug light.
  fx.light({
    name: 'mug',
    at: 0.04,
    dur: 1.58,
    pos: [0, surfaceY + 0.15],
    color: 'primary',
    intensity: keys([0, 0.3], [s(0.25), 0.95], [s(0.85), 1.15], [s(1.30), 0.75], [1, 0]),
    radius: 3.2,
  });

  if (!calm) {
    fx.feel({ at: 0.10, zoom: 0.018 });
  }

  // Soft cozy audio cues.
  fx.sound('pop', { at: 0.08, pitch: 0.85, volume: 0.45 });
  fx.sound('whoosh', { at: 0.24, pitch: 0.72, volume: 0.32 });
  fx.sound('heal', { at: 0.62, pitch: 1.05, volume: 0.42 });
  fx.sound('sparkle', { at: 1.05, pitch: 1.15, volume: 0.38 });
}

export default defineEffect({
  id: 'ambient.hot-cocoa-marshmallow-melt',
  title: 'Hot Cocoa Marshmallow Melt',
  category: 'ambient',
  use: 'A marshmallow floats on a steaming mug of hot cocoa and sags from its edges inward into a soft dome and pale foam rim; place it for warm rest, cooking or cozy camp moments.',
  find: {
    en: [
      'hot cocoa marshmallow melt', 'hot chocolate', 'marshmallow melt', 'steaming mug', 'cocoa swirl',
      'cozy drink', 'marshmallow foam', 'warm mug', 'winter cocoa', 'sweet froth',
    ],
    zh: ['热可可棉花糖融化', '热巧克力', '棉花糖融化', '热饮马克杯', '温暖蒸汽', '可可泡沫'],
  },
  events: ['pickup.health', 'debuff.clear', 'checkpoint'],
  timing: 'once',
  duration: DURATION,
  extent: 2.55,
  extentMax: 3.6,
  center: [0, 0.35],
  source: 'hot-cocoa-marshmallow-melt/cocoa-marshmallow-raft-sag',
  params: {
    sagDepth: { default: 0.72, min: 0.30, max: 1.0, about: 'How deeply the marshmallow collapses into a wide dome before sinking to its foam rim.' },
    meltRate: { default: 1.0, min: 0.55, max: 1.65, about: 'How briskly the marshmallow softens from its edges inward and melts into the cocoa.' },
    rimWidth: { default: 1.0, min: 0.45, max: 1.85, about: 'Thickness of the pale melted marshmallow foam rim left floating on the surface.' },
    marshmallowSize: { default: 1.0, min: 0.65, max: 1.28, about: 'Size of the floating marshmallow raft relative to the mug.' },
    mugSize: { default: 1.75, min: 1.15, max: 2.30, about: 'Radius of the steaming ceramic cocoa mug, in units.' },
    steamHeight: { default: 1.65, min: 0.75, max: 2.45, about: 'How high the curling steam ribbons and vapour motes rise above the mug, in units.' },
    rippleSpread: { default: 1.0, min: 0.5, max: 1.5, about: 'How wide the pushed cocoa ripples travel across the mug surface.' },
    foamBeads: { default: 14, min: 0, max: 30, about: 'Number of melted sugar froth beads hopping from the pale rim; 0 for none.' },
  },
  variants: {
    darkGanache: {
      about: 'Rich dark chocolate cocoa with a thick cream foam rim and slow, velvety marshmallow sag.',
      colors: ['#c97a46', '#4a2314', '#ffe8c2', '#fff7eb'],
      speed: 0.8,
      params: { sagDepth: 0.95, meltRate: 0.7, rimWidth: 1.60, marshmallowSize: 1.18 },
    },
    peppermintMint: {
      about: 'Cool winter peppermint hot cocoa in frosted mint and candy pink with tall brisk steam curls.',
      colors: ['#5ce1c6', '#1f6f6a', '#ff7aa8', '#f2fffc'],
      params: { steamHeight: 2.25, meltRate: 1.4, rippleSpread: 1.35, foamBeads: 24 },
    },
    espressoShot: {
      about: 'A small piping-hot demitasse mug whose mini marshmallow melts rapidly with no froth beads.',
      scale: 0.76,
      speed: 1.35,
      params: { mugSize: 1.25, marshmallowSize: 0.75, meltRate: 1.6, foamBeads: 0 },
      parts: { sugarBeads: { off: true } },
    },
    spicedChai: {
      about: 'Warm cinnamon-amber spiced drink in a broad mug with tall curling steam plumes and a wide melting dome.',
      colors: ['#e89b3c', '#8c3d19', '#ffd166', '#fff5d6'],
      params: { mugSize: 2.05, marshmallowSize: 1.22, steamHeight: 2.2, rimWidth: 1.35, rippleSpread: 1.35 },
    },
  },
  build(fx) {
    buildCocoaMelt(fx, false);
  },
  reduced(fx) {
    buildCocoaMelt(fx, true);
  },
});
