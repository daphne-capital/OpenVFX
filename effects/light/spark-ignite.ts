import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { sparkIgniteGlow } from '../../shapes/spark-ignite.ts';

type Param =
  | 'glowRadius'
  | 'coronaRays'
  | 'sparkReach'
  | 'sparks'
  | 'sparkSpeed'
  | 'ringRadius'
  | 'motes'
  | 'flicker';

/** Shared builder for normal and reduced-motion versions so both stay in sync. */
function sparkIgnite(fx: Fx<Param>, calm: boolean): void {
  const G = fx.p.glowRadius;
  const reach = fx.p.sparkReach;
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const g = flat ? 0 : 1;

  // Deterministic diagonal incoming spark angle from the upper-left quadrant so the strike reads dynamically.
  const entryAngle = 2.38 + (fx.rand.next() - 0.5) * 0.68;
  const sx = Math.cos(entryAngle) * reach;
  const sy = Math.sin(entryAngle) * reach;
  const px = -Math.sin(entryAngle);
  const py = Math.cos(entryAngle);
  const kinkA = (fx.rand.next() > 0.5 ? 1 : -1) * 0.22 * reach;
  const kinkB = -kinkA * 0.72;

  // 1. Radiant glow pool (drawn beneath the crisp sparks and motes): catches right as the spark strikes,
  //    blooms wide with breathing starlight rays, and shrinks cleanly to zero before the duration ends.
  const bloomCurve = calm
    ? keys([0, 0.06], [0.22, 0.94], [0.56, 0.86], [0.84, 0.36], [0.95, 0.05], [1, 0])
    : keys([0, 0.05], [0.16, 1.0], [0.32, 0.98], [0.6, 0.82], [0.84, 0.36], [0.95, 0.05], [1, 0]);
  fx.shape(sparkIgniteGlow, {
    name: 'glowPool',
    at: 0.1,
    dur: 0.84,
    size: G * 1.24 * k,
    color: 'secondary',
    color2: 'accent',
    color3: 'core',
    alpha: 1,
    glow: flat ? 0 : 0.96,
    p: {
      bloom: bloomCurve,
      rays: Math.round(fx.p.coronaRays),
      flicker: calm ? fx.p.flicker * 0.25 : fx.p.flicker,
      spin: calm ? 0.15 : 1.0,
      halo: soft ? 1 : 0,
    },
  });

  // 2. Expanding radiant corona wave ring as the glow catches, thinning cleanly to zero.
  if (fx.p.ringRadius > 0.05) {
    const ringDur = calm ? 0.36 : 0.32;
    if (flat) {
      fx.shape(solidRing, {
        name: 'coronaRing',
        at: 0.12,
        dur: ringDur,
        size: fx.p.ringRadius * k,
        color: 'accent',
        color2: 'secondary',
        alpha: 1,
        glow: 0,
        p: {
          radius: ramp(0.24, 0.94, ease.outCubic),
          width: keys([0, 0.17], [0.22, 0.19], [0.7, 0.08], [0.9, 0], [1, 0]),
        },
      });
    } else {
      fx.shape(ring, {
        name: 'coronaRing',
        at: 0.12,
        dur: ringDur,
        size: fx.p.ringRadius * k,
        color: 'accent',
        color2: 'secondary',
        alpha: fall(0.18, ease.out),
        glow: 0.88,
        p: { radius: ramp(0.24, 0.94, ease.outCubic), width: ramp(0.15, 0.02, ease.out), bloom: 0.92 },
      });
    }
  }

  // 3. Incoming igniting spark arc (primary + hot core tip) streaking in from frame 1 to strike the centre.
  fx.ribbon({
    name: 'sparkArc',
    at: 0,
    dur: calm ? 0.28 : 0.24,
    path: (s, u) => {
      const t = ease.out(s);
      const zig =
        Math.sin(s * Math.PI) *
        (s < 0.52 ? kinkA * Math.sin(s * Math.PI * 2.1) : kinkB * Math.sin((s - 0.5) * Math.PI * 2.2));
      const buzz = calm ? 0 : Math.sin(s * 18 + u * 20) * 0.032 * reach * Math.sin(s * Math.PI);
      return [sx * (1 - t) + px * (zig + buzz), sy * (1 - t) + py * (zig + buzz)];
    },
    head: ramp(0.28, 1, ease.outCubic),
    tail: keys([0, 0], [0.36, 0], [0.94, 1], [1, 1]),
    width: keys([0, 0.16 * k], [0.28, 0.2 * k], [0.76, 0.09 * k], [1, 0]),
    taper: (s) => 0.32 + 0.68 * Math.pow(s, 0.6),
    color: ['primary', 'primary', 'core'],
    alpha: 1,
    glow: flat ? 0 : 0.98,
    segments: 20,
  });

  // Secondary electric fork snapping away on strike (skipped in reduced motion).
  if (!calm) {
    const forkAngle = entryAngle - Math.PI + (fx.rand.next() - 0.5) * 0.85;
    const fLen = 0.58 * reach;
    const fx2 = Math.cos(forkAngle) * fLen;
    const fy2 = Math.sin(forkAngle) * fLen;
    const fpx = -Math.sin(forkAngle);
    const fpy = Math.cos(forkAngle);
    fx.ribbon({
      name: 'sparkArc',
      at: 0.05,
      dur: 0.21,
      path: (s) => {
        const zig = Math.sin(s * Math.PI * 2.0) * 0.1 * fLen;
        return [fx2 * s + fpx * zig, fy2 * s + fpy * zig];
      },
      head: ramp(0.1, 1, ease.outExpo),
      tail: keys([0, 0], [0.32, 0], [0.95, 1], [1, 1]),
      width: keys([0, 0.09 * k], [0.26, 0.13 * k], [0.76, 0.05 * k], [1, 0]),
      taper: (s) => 1 - 0.62 * s,
      color: ['core', 'primary', 'primary'],
      alpha: 1,
      glow: flat ? 0 : 0.95,
      segments: 14,
    });
  }

  // 4. Sharp ignition starburst popping open right at the strike point (primary spikes, hot core centre).
  const starSize = (0.54 + 0.34 * reach) * k;
  fx.shape(burst, {
    name: 'sparkStar',
    at: 0.05,
    dur: calm ? 0.24 : 0.22,
    rot: fx.rand.angle(),
    size: flat
      ? keys([0, 0.24 * starSize], [0.28, starSize], [0.74, 0.5 * starSize], [1, 0])
      : ramp(0.28 * starSize, starSize, ease.outExpo),
    color: 'primary',
    color2: 'core',
    alpha: flat ? 1 : fall(0.32, ease.out),
    glow: flat ? 0 : 0.98,
    p: { spikes: 6, sharp: 2.3, inner: ramp(0.28, 0.12), jitter: 0.42 },
  });

  // 5. Crisp ignition sparks flying out in front of the blooming glow under real gravity.
  const topSpeed = calm ? fx.p.sparkSpeed * 0.55 : fx.p.sparkSpeed;
  fx.sprites({
    name: 'sparks',
    sprite: 'spark',
    at: 0.06,
    count: fx.p.sparks * n,
    emit: calm ? 0.09 : 0.05,
    life: [0.22, 0.4],
    from: { shape: 'point' },
    spread: 6.28,
    speed: [topSpeed * 0.52, topSpeed],
    drag: 3.7,
    gravity: calm ? 1.8 : 3.6,
    size: [0.065, 0.11],
    aspect: [2.4, 4.4],
    sizeOver: keys([0, 0.88], [0.18, 1], [0.74, 0.55], [1, 0]),
    alphaOver: flat ? undefined : fall(0.45),
    color: ['core', 'primary', 'primary'],
    glow: g,
  });

  // 6. Buoyant luminous motes rising out of the ignited glow under real negative gravity.
  if (fx.p.motes >= 1) {
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      at: 0.16,
      count: fx.p.motes * n,
      emit: 0.28,
      life: [0.32, 0.48],
      from: { shape: 'ring', r: 0.44 * G },
      spread: 6.28,
      speed: calm ? [0.45, 0.95] : [0.75, 1.65],
      drag: 2.1,
      gravity: calm ? -1.6 : -3.0,
      size: [0.065, 0.115],
      sizeOver: keys([0, 0.44], [0.22, 1], [0.76, 0.68], [1, 0]),
      alphaOver: flat ? undefined : fade(0.08, 0.35),
      wobble: calm ? undefined : { amp: 0.1 * fx.p.flicker, freq: 3.4 },
      color: ['accent', 'secondary', 'secondary'],
      glow: g,
    });
  }

  // 7. Dynamic light spiking on the spark strike and holding warm across the glow bloom.
  fx.light({
    name: 'light',
    at: 0.03,
    dur: 0.91,
    color: 'secondary',
    intensity: calm
      ? keys([0, 0], [0.22, 1.6], [0.6, 1.1], [1, 0])
      : keys([0, 0.9], [0.08, 2.3], [0.26, 2.5], [0.62, 1.3], [1, 0]),
    radius: 3.6 * G,
  });

  if (!calm) {
    fx.feel({ shake: 0.08, zoom: 0.015 });
  }
  fx.sound('zap', { at: 0.02, pitch: 1.35, volume: 0.72 });
  fx.sound('rise', { at: 0.13, pitch: 1.1, volume: 0.75 });
}

export default defineEffect({
  id: 'light.spark-ignite',
  title: 'Spark ignite',
  category: 'light',
  use: 'A crisp spark strikes a point and ignites a warm blooming glow with radiant rays and rising motes. Place at the ignition point.',
  find: {
    en: [
      'spark ignite',
      'blue spark igniting yellow glow',
      'spark igniting glow',
      'ignite glow',
      'ignition glow',
      'pilot spark',
      'spark bloom',
      'light kindle',
      'electric spark glow',
      'spark catches light',
    ],
    zh: ['火花点燃光芒', '蓝火花点亮黄光', '火花引燃光晕', '点亮光芒', '火花光晕', '引火亮光'],
  },
  events: ['spell.cast', 'charge.release', 'checkpoint'],
  timing: 'once',
  duration: 1.05,
  extent: 1.85,
  extentMax: 2.95,
  elemental: true,
  kind: 'glow',
  objects: [],
  params: {
    glowRadius: {
      default: 1.15,
      min: 0.55,
      max: 1.85,
      about: 'Radius of the ignited glow pool in units at peak bloom.',
    },
    coronaRays: {
      default: 8,
      min: 4,
      max: 14,
      about: 'Number of radiant corona rays around the ignited glow; rounded to a whole number.',
    },
    sparkReach: {
      default: 1.1,
      min: 0.45,
      max: 1.8,
      about: 'Distance in units that the igniting spark arcs in from before striking the centre.',
    },
    sparks: {
      default: 14,
      min: 4,
      max: 30,
      about: 'Number of crisp sparks snapping outward when the ignition strikes.',
    },
    sparkSpeed: {
      default: 6.5,
      min: 3,
      max: 11,
      about: 'Top launch speed of the ignition sparks in units per second.',
    },
    ringRadius: {
      default: 1.55,
      min: 0,
      max: 2.35,
      about: 'Radius of the expanding corona wave ring in units as the glow catches; 0 for none.',
    },
    motes: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Number of buoyant luminous motes rising from the ignited glow; 0 for none.',
    },
    flicker: {
      default: 0.65,
      min: 0.1,
      max: 1.4,
      about: 'How strongly the ignited glow shimmers and stretches its corona rays as it blooms.',
    },
  },
  variants: {
    blueGold: {
      about: 'An electric blue spark snapping in to ignite a bright golden-yellow glow with lively rays.',
      colors: ['#1e90ff', '#ffdc2e', '#ff9e1b'],
      params: { glowRadius: 1.3, coronaRays: 10, sparks: 18, motes: 18, flicker: 0.85 },
    },
    pilotLight: {
      about: 'A compact cyan pilot spark kindling a calm, steady amber hearth glow with no outer wave ring.',
      colors: ['#4ce8ff', '#ffaa2b', '#ff6a1a'],
      scale: 0.82,
      params: { glowRadius: 0.9, coronaRays: 6, sparkReach: 0.8, sparks: 8, ringRadius: 0, motes: 10, flicker: 0.25 },
    },
    solarFlare: {
      about: 'A sweeping sky-blue arc igniting a wide radiant sun-burst with dense sparks and a broad wave ring.',
      colors: ['#63c5ff', '#ffe44d', '#ff5e2b'],
      params: { glowRadius: 1.65, coronaRays: 12, sparkReach: 1.6, sparks: 26, sparkSpeed: 9.5, ringRadius: 2.1, motes: 26, flicker: 1.25 },
    },
    arcaneWisp: {
      about: 'A slow violet spark blooming into an eerie emerald-mint lantern glow with drifting motes and no sparks.',
      colors: ['#8c52ff', '#2ee89a', '#63f5ff'],
      speed: 0.72,
      params: { glowRadius: 1.35, coronaRays: 5, sparkReach: 1.3, motes: 28, flicker: 0.9 },
      parts: { sparks: { off: true } },
    },
    staticSnap: {
      about: 'A rapid high-voltage blue spark flashing into a tight magenta pulse with sharp rays and no motes.',
      colors: ['#00c8ff', '#ff3ea5', '#ffd84d'],
      speed: 1.35,
      params: { glowRadius: 0.8, coronaRays: 14, sparkReach: 1.5, sparks: 24, sparkSpeed: 10, ringRadius: 1.3, motes: 0, flicker: 1.1 },
    },
  },
  build(fx) {
    sparkIgnite(fx, false);
  },
  reduced(fx) {
    sparkIgnite(fx, true);
  },
});
