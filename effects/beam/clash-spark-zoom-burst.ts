import { clamp01, defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { burst, disc, glow, ring } from '../../shapes/basic.ts';
import { clashZoomLines } from '../../shapes/clash-zoom-burst.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param =
  | 'beamReach'
  | 'beamWidth'
  | 'zoomRadius'
  | 'zoomRays'
  | 'clashSize'
  | 'sparks'
  | 'sparkSpeed'
  | 'sparkSpread'
  | 'embers';

const DURATION = 0.50;
const ROOM = 1.32;

function make(fx: Fx<Param>, calm: boolean): void {
  const {
    beamReach,
    beamWidth,
    zoomRadius,
    zoomRays,
    clashSize,
    sparks,
    sparkSpeed,
    sparkSpread,
    embers,
  } = fx.p;

  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // When a single part is recoloured on its own, paint its hot core in primary so the chosen colour dominates.
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  const rotOffset = fx.rand.angle();
  const beamDur = 0.34;
  const zoomDur = 0.35;
  const coreDur = 0.32;
  const ringDur = 0.30;

  // ---- 1. Two opposing energy beams slamming head-on into the collision point (0, 0) ----
  const beamPath = (dir: number) => (s: number, u: number): [number, number] => {
    const x = dir * beamReach * (1 - s);
    const wave = calm ? 0.05 : 0.16;
    const freq = calm ? 2 : 5;
    const bend = Math.sin(Math.PI * s) * Math.sin(TAU * (freq * u + 0.5 * dir) + s * 4.5);
    const y = dir * beamWidth * wave * bend * (1 - 0.35 * u);
    return [x, y];
  };

  // Flared wider right into the collision point where the two opposing blasts compress.
  const beamTaper = (s: number): number => 0.48 + 0.85 * s ** 0.7;
  const beamW = (u: number): number => {
    const env = u < 0.12
      ? ease.outExpo(u / 0.12)
      : u < 0.56
        ? 1 + (calm ? 0.04 : 0.15) * Math.sin(TAU * 4 * u)
        : 1 - ease.inCubic((u - 0.56) / 0.44);
    return Math.max(0, beamWidth * k * env);
  };

  // Left beam leads with primary, right beam leads with secondary so the two opposing blasts contrast cleanly.
  const leftBeamCol: readonly Role[] = ['primary', 'primary', hot('beams')];
  const rightBeamCol: readonly Role[] = own('beams')
    ? ['primary', 'secondary', hot('beams')]
    : ['secondary', 'secondary', hot('beams')];

  fx.ribbon({
    name: 'beams',
    at: 0,
    dur: beamDur,
    path: beamPath(-1),
    head: (u) => Math.min(1, ease.outExpo(Math.min(1, u * 7))),
    tail: (u) => (u < 0.56 ? 0 : ease.inCubic((u - 0.56) / 0.44)),
    width: beamW,
    taper: beamTaper,
    color: leftBeamCol,
    alpha: 1,
    glow: soft ? 0.95 : 0.2,
    segments: 24,
  });

  fx.ribbon({
    name: 'beams',
    at: 0,
    dur: beamDur,
    path: beamPath(1),
    head: (u) => Math.min(1, ease.outExpo(Math.min(1, u * 7))),
    tail: (u) => (u < 0.56 ? 0 : ease.inCubic((u - 0.56) / 0.44)),
    width: beamW,
    taper: beamTaper,
    color: rightBeamCol,
    alpha: 1,
    glow: soft ? 0.95 : 0.2,
    segments: 24,
  });

  // Thin bright inner filament riding down both shafts into the clash point.
  for (const dir of [-1, 1]) {
    fx.ribbon({
      name: 'beams',
      at: 0.01,
      dur: beamDur - 0.05,
      path: beamPath(dir),
      head: (u) => Math.min(1, ease.outExpo(Math.min(1, u * 8))),
      tail: (u) => (u < 0.45 ? 0 : ease.in((u - 0.45) / 0.55)),
      width: (u) => beamW(u) * (flat ? 0.28 : 0.26),
      taper: (s) => 0.3 + 0.7 * s,
      color: [hot('beams'), 'accent'],
      alpha: 1,
      glow: soft ? 1 : 0.2,
      segments: 18,
    });
  }

  // ---- 2. Radial zoom-burst speed lines snapping outward around the clash ----
  const zoomInner = clamp01(0.20 + (clashSize / Math.max(zoomRadius, 1.5)) * 0.36);
  fx.shape(clashZoomLines, {
    name: 'zoomBurst',
    at: 0.02,
    dur: zoomDur,
    pos: [0, 0],
    size: zoomRadius * k,
    color: own('zoomBurst') ? 'primary' : 'accent',
    color2: 'primary',
    color3: 'secondary',
    alpha: 1,
    glow: soft ? 0.9 : 0.15,
    p: {
      rays: Math.round(zoomRays),
      inner: zoomInner,
      outer: 0.95,
      width: (u) => {
        const wBase = flat ? 0.78 * Math.min(1.25, chunk * 0.75) : 0.58;
        if (u > 0.9) return 0;
        const env = u < 0.12 ? ease.out(u / 0.12) : 1 - ease.inCubic((u - 0.12) / 0.78);
        return wBase * (calm ? 0.75 : 1) * env;
      },
      sweep: calm ? (u) => 0.24 + 0.72 * u : (u) => ease.out(u),
      twist: calm ? rotOffset : (u) => rotOffset + 0.14 * ease.outCubic(u),
    },
  });

  // ---- 3. Shockwave ring racing outward from the collision ----
  const ringReach = Math.min(zoomRadius * 0.92, Math.max(clashSize * 1.9, beamReach * 0.76)) * k;
  if (flat) {
    fx.shape(solidRing, {
      name: 'shockRing',
      at: 0.03,
      dur: ringDur,
      pos: [0, 0],
      size: ringReach,
      color: own('shockRing') ? 'primary' : 'secondary',
      color2: own('shockRing') ? 'secondary' : 'accent',
      glow: 0.1,
      p: {
        radius: ramp(0.22, 0.94, ease.outCubic),
        width: (u) => (u > 0.88 ? 0 : 0.14 * chunk * (1 - ease.out(u / 0.88))),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'shockRing',
      at: 0.03,
      dur: ringDur,
      pos: [0, 0],
      size: ringReach * ROOM,
      color: own('shockRing') ? 'primary' : 'secondary',
      color2: own('shockRing') ? 'secondary' : 'accent',
      glow: 0.9,
      alpha: keys([0, 0.2], [0.1, 0.95], [0.88, 0.1], [1, 0]),
      p: {
        radius: ramp(0.22 / ROOM, 0.92 / ROOM, ease.outCubic),
        width: ramp(0.14 / ROOM, 0.02 / ROOM, ease.out),
        bloom: 0.85,
      },
    });
  }

  // ---- 4. Blazing clash core: starburst pop, solid collision orb, soft bloom & dynamic light ----
  if (soft) {
    fx.shape(glow, {
      name: 'clashCore',
      at: 0,
      dur: coreDur,
      pos: [0, 0],
      size: (u) => clashSize * 1.9 * k * (0.65 + 0.45 * ease.outCubic(u)),
      color: 'accent',
      color2: 'primary',
      glow: 0.95,
      alpha: keys([0, 0.2], [0.12, 0.78], [0.85, 0.08], [1, 0]),
      p: { radius: 0.95, power: 1.85 },
    });
  }

  fx.shape(burst, {
    name: 'clashCore',
    at: 0,
    dur: 0.28,
    pos: [0, 0],
    size: (u) => {
      if (u > 0.90) return 0;
      const env = u < 0.10 ? 0.55 + 0.45 * ease.outExpo(u / 0.10) : 1 - ease.inCubic((u - 0.10) / 0.80);
      return clashSize * 1.62 * k * env;
    },
    rot: calm ? rotOffset : (u) => rotOffset + 0.42 * u,
    color: 'accent',
    color2: hot('clashCore'),
    alpha: 1,
    glow: soft ? 0.95 : 0.15,
    p: {
      spikes: calm ? 8 : 11,
      sharp: 2.3,
      inner: ramp(0.36, 0.12),
      jitter: 0.56,
    },
  });

  fx.shape(disc, {
    name: 'clashCore',
    at: 0,
    dur: coreDur,
    pos: [0, 0],
    size: (u) => {
      if (u > 0.86) return 0;
      const pulse = calm ? 1 : 1 + 0.14 * Math.sin(TAU * 5 * u);
      const env = u < 0.12 ? ease.outExpo(u / 0.12) : 1 - ease.inCubic((u - 0.12) / 0.74);
      return clashSize * 0.38 * k * pulse * env;
    },
    color: 'primary',
    color2: hot('clashCore'),
    alpha: 1,
    glow: soft ? 1 : 0.15,
    p: { radius: 0.85, hole: -0.1, bloom: 0.75 },
  });

  fx.light({
    name: 'clashCore',
    at: 0,
    dur: 0.32,
    color: 'accent',
    intensity: keys([0, 0.4], [0.1, 1.5], [1, 0]),
    radius: beamReach * 1.3 + clashSize,
  });

  // ---- 5. Violent clash sparks bursting perpendicular to the beams (upward & downward fans) ----
  const halfSparks = Math.max(4, Math.round(sparks * 0.5)) * n;
  const topSpeed = calm ? sparkSpeed * 0.55 : sparkSpeed;
  const sparkCol: readonly Role[] = own('sparks')
    ? ['primary', 'secondary']
    : [hot('sparks'), 'primary', 'accent', 'secondary'];

  for (const dir of [Math.PI * 0.5, -Math.PI * 0.5]) {
    fx.sprites({
      name: 'sparks',
      sprite: 'spark',
      at: 0.02,
      emit: 0.10,
      count: halfSparks,
      life: [0.18, 0.31],
      from: { shape: 'disc', r: clashSize * 0.45 },
      dir,
      spread: sparkSpread,
      speed: [topSpeed * 0.48, topSpeed],
      drag: 3.6,
      gravity: 6.2,
      size: pix ? [0.075, 0.12] : [0.09, 0.15],
      aspect: pix ? [1.4, 2.0] : [3.0, 5.4],
      sizeOver: keys([0, 0.5], [0.16, 1], [0.74, 0.78], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.25),
      color: sparkCol,
      glow: soft ? 1 : 0.2,
    });
  }

  // ---- 6. Lingering buoyant plasma embers cooling around the clash ----
  if (embers >= 1) {
    const emberCol: readonly Role[] = own('embers')
      ? ['primary', 'secondary']
      : ['secondary', 'primary', 'accent'];
    fx.sprites({
      name: 'embers',
      sprite: 'mote',
      at: 0.05,
      emit: 0.12,
      count: Math.round(embers) * n,
      life: [0.16, 0.26],
      from: { shape: 'ring', r: clashSize * 0.75 },
      spread: TAU,
      speed: calm ? [0.6, 1.4] : [1.4, 3.4],
      drag: 2.8,
      gravity: -2.2,
      size: pix ? [0.08, 0.125] : [0.095, 0.155],
      sizeOver: keys([0, 0.35], [0.2, 1], [0.75, 0.78], [1, 0]),
      alphaOver: pix ? undefined : fade(0.08, 0.28),
      color: emberCol,
      glow: soft ? 0.92 : 0.15,
    });
  }

  if (!calm) {
    fx.feel({ shake: 0.42, zoom: 0.2, hitstop: 50 });
  }
  fx.sound('heavy', { at: 0, pitch: 1.05 });
  fx.sound('zap', { at: 0.02, pitch: 1.15, volume: 0.8 });
  fx.sound('explosion', { at: 0.05, pitch: 1.25, volume: 0.6 });
}

export default defineEffect({
  id: 'beam.clash-spark-zoom-burst',
  title: 'Beam clash spark zoom burst',
  category: 'beam',
  use: 'Two opposing energy beams slam head-on with a violent spark fan and radial zoom-burst speed lines. Place it on the collision point where the two beams meet.',
  find: {
    en: [
      'beam clash spark zoom burst',
      'beam clash',
      'energy clash',
      'beam collision',
      'zoom burst',
      'spark burst',
      'speed lines impact',
      'beam impact',
      'anime clash',
    ],
    zh: ['光束对撞', '能量碰撞爆发', '放射线爆发', '对波火花', '冲击放射线'],
  },
  events: ['hit.crit', 'hit.heavy', 'charge.release', 'shield.break'],
  timing: 'once',
  duration: DURATION,
  extent: 3.3,
  extentMax: 4.6,
  elemental: true,
  kind: 'spray',
  objects: [],
  params: {
    beamReach: { default: 2.8, min: 1.8, max: 4.0, about: 'Half the span of the two colliding beams in units.' },
    beamWidth: { default: 0.42, min: 0.16, max: 0.78, about: 'Thickness of each colliding beam shaft in units.' },
    zoomRadius: { default: 3.0, min: 1.8, max: 4.2, about: 'Outer reach of the radial zoom-burst speed lines in units.' },
    zoomRays: { default: 24, min: 10, max: 42, about: 'Number of radial zoom-burst speed wedges around the clash.' },
    clashSize: { default: 0.85, min: 0.45, max: 1.35, about: 'Radius of the blazing collision core and starburst in units.' },
    sparks: { default: 28, min: 8, max: 60, about: 'Total number of sparks thrown from the beam clash.' },
    sparkSpeed: { default: 11.5, min: 5, max: 16, about: 'Top launch speed of the clash sparks in units per second.' },
    sparkSpread: { default: 2.0, min: 0.5, max: 3.14, about: 'Angular fan width of the upward and downward spark sprays in radians.' },
    embers: { default: 10, min: 0, max: 24, about: 'How many lingering plasma embers drift off after the burst; 0 for none.' },
  },
  variants: {
    anime: {
      about: 'High-contrast crimson and cyan clash with dense speed lines, a huge core, and tight vertical spark jets.',
      colors: ['#ff2e63', '#00e5ff', '#ffe66d'],
      params: { zoomRays: 38, zoomRadius: 3.8, clashSize: 1.2, sparkSpread: 0.85, sparks: 46 },
      shake: 1.4,
      zoom: 1.4,
    },
    overload: {
      about: 'A massive golden solar collision with thick beams, a wide explosive spark storm, and heavy lingering embers.',
      colors: ['#ffbe0b', '#ff5400', '#fff3b0'],
      params: { beamWidth: 0.72, clashSize: 1.28, sparks: 52, sparkSpread: 3.0, embers: 20 },
      speed: 0.8,
    },
    needle: {
      about: 'A crisp, fast violet-electric micro-clash with thin precision beams, sparse speed lines, and no embers.',
      colors: ['#b56bff', '#4cc9f0', '#ff4d9e'],
      params: { beamWidth: 0.18, zoomRays: 12, zoomRadius: 2.1, clashSize: 0.5, sparks: 14, embers: 0 },
      speed: 1.3,
    },
    surge: {
      about: 'An emerald plasma clash with long reaching beams, rapid sparks, heavy embers, and no shock ring.',
      colors: ['#2dff7a', '#00c49a', '#e2ff4d'],
      params: { beamReach: 3.8, zoomRays: 16, sparks: 22, sparkSpeed: 14, embers: 22 },
      parts: { shockRing: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
