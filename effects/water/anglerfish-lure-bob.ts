import { defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { lureBulb, lureHalo } from '../../shapes/water-anglerfish-lure-bob.ts';

type Params =
  | 'haloRadius'
  | 'bulbSize'
  | 'bulbWarmth'
  | 'pulseRate'
  | 'bobDepth'
  | 'rodLength'
  | 'specks'
  | 'driftSpeed';

// Two seconds: a whole number of drawings in both stepped themes (30 at 15 fps toon, 24 at 12 fps pixel).
// Sub-cycles of 1, 2 or 3 pulses per period (2, 1 and 2/3 s) are also exact whole frame counts in both.
const PERIOD = 2;
const RELEASE = 0.6;
// Extra quad room around expanding soft rings so their outer bloom never clips into flat quad edges.
const ROOM = 1.18;

/** Cubic Bezier point at t in 0..1. */
function bezier(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
  const m = 1 - t;
  const m2 = m * m;
  const t2 = t * t;
  return [
    m2 * m * p0[0] + 3 * m2 * t * p1[0] + 3 * m * t2 * p2[0] + t2 * t * p3[0],
    m2 * m * p0[1] + 3 * m2 * t * p1[1] + 3 * m * t2 * p2[1] + t2 * t * p3[1],
  ];
}

/** Smooth closing scale over the release (0 at stop, 1 at end): brief final swell, then gone cleanly by e = 0.78. */
function closeScale(e: number): number {
  if (e < 0.1) return 1 + 0.05 * ease.out(e / 0.1);
  return 1.05 * (1 - ease.in(Math.min(1, (e - 0.1) / 0.68)));
}

/** Smooth closing width for flat-theme solid rings and the rod ribbon: reaches 0 cleanly by e = 0.74. */
function closeThin(e: number): number {
  return 1 - ease.in(Math.min(1, e / 0.74));
}

/** Shared builder for normal and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const haloR = fx.p.haloRadius;
  const bulbR = fx.p.bulbSize;
  const warmth = fx.p.bulbWarmth;
  const pulses = calm ? 1 : Math.round(fx.p.pulseRate);
  const bob = calm ? 0 : fx.p.bobDepth;
  const rodL = fx.p.rodLength;
  const drift = (calm ? 0.45 : 1) * fx.p.driftSpeed;
  const k = Math.sqrt(fx.intensity);
  const phase = fx.rand.next();

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const onLight = fx.look.backdrop === 'light';

  // Bulb position over the 2 s period: gentle underwater pendular bob and slight figure-oval sway.
  const bulbAt = (u: number): Vec2 => [
    bob * 0.34 * Math.cos(u * TAU),
    -bob * Math.sin(u * TAU),
  ];

  // Pulse curve synchronized with the bulb and halo shaders (0 at u = 0 and u = 1 for any integer pulse count).
  const breathAt = (u: number): number => 0.5 - 0.5 * Math.cos(u * TAU * pulses);
  // Per-pulse sub-phase 0..1 repeating `pulses` times per PERIOD; continuous because alpha & width are 0 at 0 and 1.
  const pulsePhase = (u: number): number => {
    const x = u * pulses;
    return x - Math.floor(x);
  };

  // ---- 1. Breathing underwater halo behind the bulb ----
  const haloQuad = haloR / 0.88;
  const flatArcWidth = Math.max(0.075 * chunk, pix ? 0.11 / haloQuad : 0);
  fx.shape(lureHalo, {
    name: 'halo',
    pos: bulbAt,
    size: haloQuad,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.9 : 0,
    alpha: flat ? 1 : 0.92,
    p: {
      radius: 0.88,
      pulses,
      warmth,
      solid: flat ? 1 : 0,
      width: flatArcWidth,
      phase,
    },
    close: flat
      ? {
          size: (e) => (closeScale(e) < 0.28 ? 0 : closeScale(e)),
          p: { width: (e) => (closeThin(e) < 0.32 ? 0 : closeThin(e)) },
        }
      : { size: closeScale, alpha: keys([0, 1], [0.76, 0]) },
  });

  // ---- 2. Expanding breathing pulse ring(s), centred on the bobbing bulb at every pulse rate ----
  const pulseWidthFlat = (pu: number): number => {
    if (pu < 0.08 || pu > 0.80) return 0;
    const t = (pu - 0.08) / 0.72;
    return (0.092 - 0.046 * ease.in(t)) * chunk;
  };
  const pulseAlphaSoft = keys([0, 0], [0.15, 0.56 + 0.18 * warmth], [0.88, 0]);
  const rStartFlat = Math.min(0.45, (bulbR * 1.1) / (haloR * 1.02));
  const rStartSoft = Math.min(0.42, bulbR / (haloR * ROOM));
  if (flat) {
    fx.shape(solidRing, {
      name: 'pulse',
      pos: bulbAt,
      size: haloR * 1.02,
      color: 'accent',
      color2: 'secondary',
      glow: 0,
      p: {
        radius: (u) => rStartFlat + (0.90 - rStartFlat) * ease.outCubic(pulsePhase(u)),
        width: (u) => pulseWidthFlat(pulsePhase(u)),
      },
      close: {
        size: (e) => (closeScale(e) < 0.28 ? 0 : closeScale(e)),
        p: { width: (e) => (closeThin(e) < 0.35 ? 0 : closeThin(e)) },
      },
    });
  } else {
    fx.shape(ring, {
      name: 'pulse',
      pos: bulbAt,
      size: haloR * ROOM,
      color: 'accent',
      color2: 'secondary',
      glow: 0.85,
      alpha: (u) => pulseAlphaSoft(pulsePhase(u)),
      p: {
        radius: (u) => rStartSoft + (0.90 / ROOM - rStartSoft) * ease.outCubic(pulsePhase(u)),
        width: (u) => (0.088 - 0.060 * ease.out(pulsePhase(u))) / ROOM,
        bloom: 0.75,
      },
      close: { size: closeScale, alpha: keys([0, 1], [0.72, 0]) },
    });
  }

  // ---- 3. Slender arched anglerfish rod (illicium) ----
  // Sweeps up from the lower-left and arches gracefully over to plug cleanly into the top collar of the bobbing bulb.
  const rodWidth = (pix ? 0.105 : 0.082) * Math.max(0.85, Math.sqrt(chunk));
  const rodPath = (s: number, u: number): Vec2 => {
    const [bx, by] = bulbAt(u);
    const flex = bob * 0.25 * Math.sin(u * TAU);
    const p0: Vec2 = [-0.94 * rodL, -0.28 * rodL];
    const p1: Vec2 = [-0.88 * rodL, 0.98 * rodL - flex * 0.3];
    const p2: Vec2 = [bx - 0.16 * rodL, by + 0.88 * rodL - flex * 0.5];
    const p3: Vec2 = [bx, by + bulbR * 0.48];
    return bezier(p0, p1, p2, p3, s);
  };
  fx.ribbon({
    name: 'rod',
    path: rodPath,
    width: rodWidth,
    taper: (s) => {
      // Taper gently out of the dark water at the base (no blunt cut) and narrow gracefully toward the bulb tip.
      const base = Math.sin(Math.min(1, s / 0.16) * (Math.PI / 2));
      return (0.18 + 0.82 * base) * (1.28 - 0.54 * s);
    },
    color: ['secondary', 'primary', 'accent'],
    alpha: 1,
    glow: soft ? 0.38 : 0,
    segments: 24,
    close: flat
      ? {
          size: (e) => (closeThin(e) < 0.28 ? 0 : closeThin(e)),
          alpha: (e) => (closeThin(e) < 0.28 ? 0 : 1),
        }
      : { size: closeThin, alpha: keys([0, 1], [0.76, 0]) },
  });

  // ---- 4. Round pale glowing lure bulb at the tip of the rod ----
  // Over a light backdrop, themes turn 'core' dark for contrast; keep the bulb's hot heart luminous with 'primary'
  // blended toward 'accent' on light backdrops when unrecoloured so it never turns into a dark bullseye.
  const bulbCoreRole: Role = onLight && !fx.recoloured('bulb') ? 'accent' : 'core';
  const bulbQuad = bulbR / 0.68;
  fx.shape(lureBulb, {
    name: 'bulb',
    pos: bulbAt,
    size: (u) => bulbQuad * (0.96 + 0.07 * breathAt(u)),
    color: 'primary',
    color2: bulbCoreRole,
    color3: 'accent',
    glow: soft ? 0.9 : 0.1,
    alpha: 1,
    p: {
      radius: 0.68,
      pulses,
      warmth,
      solid: flat ? 1 : 0,
      phase,
    },
    close: flat
      ? { size: (e) => (closeScale(e) < 0.24 ? 0 : closeScale(e)) }
      : { size: closeScale },
  });

  // ---- 5. Water specks inside the halo drifting outward and vanishing ----
  // Longest life (1 s) divides PERIOD (2 s) cleanly so the particle stream closes seamlessly.
  // Real upward thermal buoyancy (negative gravity) ensures Styling.gravity and wind visibly reach them.
  const speckRate = fx.p.specks * fx.intensity;
  const speckPaint: readonly Role[] = onLight
    ? ['accent', 'primary', 'secondary']
    : ['core', 'accent', 'primary', 'secondary'];
  const speckSizeOver = pix
    ? keys([0, 0.35], [0.16, 1], [0.72, 0.85], [1, 0])
    : keys([0, 0.2], [0.16, 1], [0.75, 0.78], [1, 0.15]);
  const speckAlphaOver = pix ? undefined : fade(0.14, 0.36);

  if (speckRate > 0) {
    fx.sprites({
      name: 'specks',
      sprite: 'mote',
      rate: speckRate,
      life: [0.55, 1],
      from: { shape: 'ring', r: Math.max(bulbR * 0.95, haloR * 0.34) },
      speed: [0.38 * drift, 0.82 * drift],
      gravity: -0.95,
      drag: 0.78,
      wobble: { amp: calm ? 0.02 : 0.08, freq: 1.1 },
      size: [0.055, 0.095],
      sizeOver: speckSizeOver,
      alphaOver: speckAlphaOver,
      color: speckPaint,
      glow: 0.9,
      close: { size: keys([0, 1], [0.32, 0]) },
    });

    // Closing scatter when stopped: a few final specks drift away as the bulb dims.
    fx.sprites({
      name: 'specks',
      when: 'stop',
      sprite: 'mote',
      count: Math.max(4, Math.round(fx.p.specks * 0.35 * k)),
      emit: 0.12,
      life: [0.2, 0.32],
      from: { shape: 'ring', r: bulbR * 1.1 },
      speed: [0.68 * drift, 1.3 * drift],
      gravity: -0.95,
      drag: 1.4,
      size: [0.055, 0.085],
      sizeOver: keys([0, 1], [0.65, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0),
      color: speckPaint,
      glow: 0.9,
    });
  }

  // ---- 6. Dynamic point light pulsing in time with the lure ----
  fx.light({
    name: 'light',
    color: 'primary',
    intensity: (u) => 0.72 + 0.55 * breathAt(u),
    radius: haloR * 2.8,
    close: { alpha: keys([0, 1], [0.78, 0]) },
  });

  // Subtle opening focus pull and deep-sea ambient resonance.
  fx.feel({ at: 0.05, zoom: 0.015 });
  fx.sound('portal', { loop: true, volume: 0.35, pitch: 0.68 });
  fx.sound('pop', { when: 'stop', volume: 0.35, pitch: 0.82 });
}

export default defineEffect({
  id: 'water.anglerfish-lure-bob',
  title: 'Anglerfish Lure Bob',
  category: 'water',
  kind: 'glow',
  objects: ['rod', 'bulb'],
  source: 'anglerfish-lure-bob/bob-bulb-warm-halo',
  use: 'A pale glowing lure bulb hangs at the tip of a thin curved rod in dark water while a pulsing halo breathes outward and drifting water specks vanish; place it at the lure anchor and stop it when the light goes out.',
  find: {
    en: [
      'anglerfish lure', 'deep sea lure', 'bioluminescent bulb', 'glowing lure', 'underwater lantern',
      'anglerfish', 'deep water glow', 'abyssal beacon', 'bobbing light',
    ],
    zh: ['鮟鱇鱼诱饵', '深海灯笼', '发光诱饵', '生物发光', '水下光球', '深海微光', '灯笼鱼'],
  },
  events: ['ambient.fireflies', 'objective'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.25,
  extent: 1.9,
  extentMax: 3.6,
  elemental: true,
  params: {
    haloRadius: {
      default: 1.25, min: 0.7, max: 2.4,
      about: 'Radius of the breathing underwater halo and its pulse rings, in units.',
    },
    bulbSize: {
      default: 0.42, min: 0.24, max: 0.68,
      about: 'Radius of the glowing lure bulb hanging at the tip of the rod, in units.',
    },
    bulbWarmth: {
      default: 0.45, min: 0, max: 1,
      about: 'Warmth of the luminous inner organ: 0 is a cool pale core, 1 fills the bulb with warm inner glow.',
    },
    pulseRate: {
      default: 2, min: 1, max: 3,
      about: 'Breathing pulses per 2 s loop; rounded to a whole number so the loop stays seamless.',
    },
    bobDepth: {
      default: 0.18, min: 0.04, max: 0.4,
      about: 'How far the lure bulb bobs and sways at the tip of the rod, in units.',
    },
    rodLength: {
      default: 1.1, min: 0.55, max: 1.85,
      about: 'Reach of the slender arched rod holding the lure bulb, in units.',
    },
    specks: {
      default: 18, min: 0, max: 48,
      about: 'Drifting water specks born inside the halo per second; 0 for none.',
    },
    driftSpeed: {
      default: 0.85, min: 0.35, max: 1.8,
      about: 'How quickly water specks drift outward from the bulb before vanishing.',
    },
  },
  variants: {
    abyssal: {
      about: 'A cold deep-sea blue-green lure: wide slow-breathing teal halo, cool pale bulb and gentle drifting specks.',
      colors: ['#5cf2e8', '#0e6a85', '#9bffd4'],
      params: { haloRadius: 1.75, bulbWarmth: 0.22, pulseRate: 1, bobDepth: 0.26, specks: 24 },
    },
    ember: {
      about: 'A warm amber abyssal lantern: hot glowing core, brisk pulses and lively rising specks.',
      colors: ['#ffb84d', '#99330a', '#ffe678'],
      params: { bulbSize: 0.5, bulbWarmth: 0.95, pulseRate: 3, driftSpeed: 1.35, specks: 32 },
    },
    tiny: {
      about: 'A small compact lure: petite bulb on a short rod with a tight halo and sparse specks.',
      params: { haloRadius: 0.8, bulbSize: 0.24, rodLength: 0.65, bobDepth: 0.08, specks: 8 },
    },
    spriteFlutter: {
      about: 'A tiny mint-green bulb flutters up and down among a few drifting sparks.',
      colors: ['#26cf96', '#144569', '#ca821c'],
      scale: 0.92,
      speed: 2.8,
      params: { haloRadius: 1.15, bulbSize: 0.25, bulbWarmth: 0.6, pulseRate: 2, bobDepth: 0.4, specks: 7, driftSpeed: 0.48 },
      parts: { rod: { off: true }, pulse: { off: true }, specks: { size: 0.85 } },
    },
    beacon: {
      about: 'A wide hypnotic floating beacon: large glowing orb with a broad slow-breathing halo and no rod.',
      speed: 0.72,
      params: { haloRadius: 2.05, bulbSize: 0.54, bulbWarmth: 0.7, bobDepth: 0.3, specks: 34 },
      parts: { rod: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
