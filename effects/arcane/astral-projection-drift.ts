import { clamp01, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { astralForm, astralMat } from '../../shapes/arcane-astral-projection-drift.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'liftHeight'
  | 'glowWarmth'
  | 'matHum'
  | 'matSize'
  | 'bodyScale'
  | 'cordWidth'
  | 'rippleCount'
  | 'motes'
  | 'driftSway';

const UP = Math.PI / 2;
// Two seconds: exact whole frames in stepped themes (30 at 15 fps toon, 24 at 12 fps pixel).
const DUR = 2.0;
// Extra quad margin around soft rings so their outer bloom never clips at the quad edge.
const ROOM = 1.2;

/** Position of the hovering astral silhouette over its normalised layer time u in 0..1. */
function driftPos(
  u: number,
  liftHeight: number,
  driftSway: number,
  calm: boolean,
  side: number,
): Vec2 {
  const base = 0.22;
  let y = base;
  if (u < 0.30) {
    y = base + (liftHeight - base) * ease.outCubic(u / 0.30);
  } else if (u < 0.72) {
    const hu = (u - 0.30) / 0.42;
    const bob = (calm ? 0.015 : 0.11) * Math.sin(hu * TAU);
    y = liftHeight + bob;
  } else {
    const su = (u - 0.72) / 0.28;
    y = base + (liftHeight - base) * (1 - ease.inOut(su));
  }
  const env = Math.sin(clamp01((u - 0.06) / 0.88) * Math.PI);
  const swayAmp = driftSway * (calm ? 0.12 : 1);
  const x = side * swayAmp * env * (0.65 + 0.35 * Math.sin(u * TAU * 1.65));
  return [x, y];
}

function make(fx: Fx<Params>, calm: boolean): void {
  const lift = fx.p.liftHeight;
  const warmth = fx.p.glowWarmth;
  const hum = fx.p.matHum;
  const matR = fx.p.matSize;
  const bodyR = fx.p.bodyScale;
  const cordW = fx.p.cordWidth;
  const ripplesN = calm ? Math.min(2, Math.round(fx.p.rippleCount)) : Math.round(fx.p.rippleCount);
  const sway = fx.p.driftSway;
  const k = Math.sqrt(fx.intensity);
  const side = fx.rand.sign();

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // ---- 1. Practice mat on the ground: opens cleanly, hums with glowing corners, shrinks shut cleanly.
  const matScale = (u: number): number => {
    if (u < 0.14) return 0.22 + 0.78 * ease.outBack(u / 0.14);
    if (u < 0.84) return 1;
    return Math.max(0, 1 - ease.in((u - 0.84) / 0.16));
  };
  const matQuad = matR * 1.18 * k;
  const matHumCycles = calm ? 1 : 1 + 1.1 * hum;
  if (soft) {
    fx.shape(glow, {
      name: 'mat',
      at: 0,
      dur: 1.9,
      space: 'ground',
      size: (u) => matQuad * (1.05 + 0.25 * warmth) * matScale(u),
      color: 'secondary',
      color2: 'accent',
      glow: 0.75,
      alpha: (u) => (0.28 + 0.22 * warmth) * fade(0.12, 0.18)(u),
      p: { power: 1.7 },
    });
  }
  fx.shape(astralMat, {
    name: 'mat',
    at: 0,
    dur: 1.92,
    space: 'ground',
    size: (u) => matQuad * matScale(u),
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    glow: 0.65,
    alpha: flat ? 1 : fade(0.08, 0.12),
    p: {
      width: Math.max(0.055 * Math.sqrt(chunk), pix ? 0.085 : 0.055),
      hum,
      warmth,
      phase: (u) => u * matHumCycles,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2. Silver tether cord linking the mat centre to the silhouette's chest.
  const cordAt = 0.09;
  const cordDur = 1.78;
  const bodyAt = 0.08;
  const bodyDur = 1.80;
  const cordPath = (s: number, u: number): Vec2 => {
    const tAbs = cordAt + u * cordDur;
    const bu = clamp01((tAbs - bodyAt) / bodyDur);
    const [bx, by] = driftPos(bu, lift, sway, calm, side);
    const chestY = Math.max(0.08, by + 0.08 * bodyR);
    const arch = Math.sin(s * Math.PI);
    const wave = calm ? 0 : (0.05 + 0.12 * sway) * Math.sin(s * Math.PI * 2 - u * TAU * 2) * arch;
    const x = bx * ease.smooth(s) + wave;
    const y = 0.02 + (chestY - 0.02) * s;
    return [x, y];
  };
  const cordEnv = (u: number): number => {
    if (u < 0.14) return ease.outCubic(u / 0.14);
    if (u < 0.84) return 0.90 + 0.10 * Math.sin(u * TAU * 3);
    return Math.max(0, 1 - ease.in((u - 0.84) / 0.16));
  };
  if (soft) {
    fx.ribbon({
      name: 'cord',
      at: cordAt,
      dur: cordDur,
      path: cordPath,
      width: (u) => cordW * (2.35 + 0.85 * warmth) * k * cordEnv(u),
      taper: (s) => 0.55 + 0.45 * Math.sin(s * Math.PI),
      color: ['secondary', 'accent', 'core'],
      alpha: (u) => (0.42 + 0.24 * warmth) * fade(0.12, 0.14)(u),
      glow: 1,
      segments: 22,
    });
  }
  fx.ribbon({
    name: 'cord',
    at: cordAt,
    dur: cordDur,
    path: cordPath,
    width: (u) => Math.max(cordW * (flat ? Math.max(1.3, chunk * 0.95) : 1.05), pix ? 0.13 : 0) * k * cordEnv(u),
    taper: (s) => 0.7 + 0.3 * Math.sin(s * Math.PI),
    color: ['core', 'accent', 'core'],
    alpha: 1,
    glow: 0.95,
    segments: 22,
  });

  // ---- 3. Luminous astral silhouette: eases upward, hovers serenely, settles cleanly back.
  const bodySizeCurve = (u: number): number => {
    if (u < 0.18) return 0.18 + 0.82 * ease.outCubic(u / 0.18);
    if (u < 0.82) return 1 + (calm ? 0.01 : 0.035) * Math.sin(((u - 0.18) / 0.64) * TAU * 1.5);
    return Math.max(0, 1 - ease.in((u - 0.82) / 0.18));
  };
  const bodyPosCurve = (u: number): Vec2 => driftPos(u, lift, sway, calm, side);
  const bodyQuad = bodyR * 1.25 * k;
  if (soft) {
    fx.shape(glow, {
      name: 'silhouette',
      at: bodyAt,
      dur: bodyDur,
      pos: bodyPosCurve,
      size: (u) => bodyQuad * (1.15 + 0.55 * warmth) * bodySizeCurve(u),
      color: 'secondary',
      color2: 'core',
      glow: 0.95,
      alpha: (u) => (0.28 + 0.32 * warmth) * fade(0.14, 0.18)(u),
      p: { power: 1.75 },
    });
  }
  fx.shape(astralForm, {
    name: 'silhouette',
    at: bodyAt,
    dur: bodyDur,
    pos: bodyPosCurve,
    size: (u) => bodyQuad * bodySizeCurve(u),
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: 0.8,
    alpha: flat ? 1 : fade(0.10, 0.14),
    p: {
      warmth,
      phase: (u) => u * (calm ? 0.6 : 2.2),
      curl: (u) => (calm ? 0 : side * (sway / 0.55) * Math.sin(u * Math.PI)),
      solid: flat ? 1 : 0,
    },
  });

  // ---- 4. Psychic ripples: ground hum waves on lift/return + concentric hover ripples around the silhouette.
  const groundRipples: readonly { at: number; dur: number; peak: number }[] = [
    { at: 0.10, dur: 0.56, peak: matR * (1.05 + 0.18 * hum) * k },
    { at: 1.38, dur: 0.48, peak: matR * (0.95 + 0.16 * hum) * k },
  ];
  for (const gr of groundRipples) {
    if (flat) {
      fx.shape(solidRing, {
        name: 'ripples',
        at: gr.at,
        dur: gr.dur,
        space: 'ground',
        size: gr.peak,
        color: 'secondary',
        color2: 'accent',
        glow: 0,
        p: {
          radius: ramp(0.22, 0.92, ease.outCubic),
          width: keys([0, 0.08 * chunk], [0.25, 0.075 * chunk], [0.88, 0]),
        },
      });
    } else {
      fx.shape(ring, {
        name: 'ripples',
        at: gr.at,
        dur: gr.dur,
        space: 'ground',
        size: gr.peak * ROOM,
        color: 'secondary',
        color2: 'accent',
        glow: 0.8,
        alpha: keys([0, 0], [0.16, 0.68], [1, 0]),
        p: {
          radius: ramp(0.22 / ROOM, 0.92 / ROOM, ease.outCubic),
          width: ramp(0.10 / ROOM, 0.025 / ROOM, ease.out),
          bloom: 0.75,
        },
      });
    }
  }

  for (let i = 0; i < ripplesN; i += 1) {
    const frac = ripplesN === 1 ? 0.5 : i / (ripplesN - 1);
    const rAt = 0.38 + frac * 0.82;
    const rDur = 0.52;
    const rPeak = (bodyR * 1.48 + 0.24 * warmth) * k;
    const rPos = (u: number): Vec2 => {
      const bu = clamp01((rAt + u * rDur - bodyAt) / bodyDur);
      const [bx, by] = driftPos(bu, lift, sway, calm, side);
      return [bx, by + 0.08 * bodyR];
    };
    if (flat) {
      fx.shape(solidRing, {
        name: 'ripples',
        at: rAt,
        dur: rDur,
        pos: rPos,
        size: rPeak,
        color: 'accent',
        color2: 'core',
        glow: 0,
        p: {
          radius: ramp(0.28, 0.94, ease.outCubic),
          width: keys([0, 0.095 * chunk], [0.28, 0.085 * chunk], [0.88, 0]),
        },
      });
    } else {
      fx.shape(ring, {
        name: 'ripples',
        at: rAt,
        dur: rDur,
        pos: rPos,
        size: rPeak * ROOM,
        color: 'accent',
        color2: 'core',
        glow: 0.9,
        alpha: keys([0, 0], [0.18, 0.82], [1, 0]),
        p: {
          radius: ramp(0.28 / ROOM, 0.94 / ROOM, ease.outCubic),
          width: ramp(0.105 / ROOM, 0.028 / ROOM, ease.out),
          bloom: 0.9,
        },
      });
    }
  }

  // ---- 5. Buoyant astral motes rising softly around the drift (real negative gravity so gravity: 0 visibly changes them).
  if (fx.p.motes > 0) {
    fx.sprites({
      name: 'motes',
      at: 0.10,
      sprite: 'mote',
      count: fx.p.motes * fx.intensity,
      emit: 1.05,
      life: [0.45, 0.72],
      from: { shape: 'box', w: matR * 1.5, h: 0.35, at: [0, 0.12] },
      dir: UP,
      spread: 0.45,
      speed: [0.2, 0.55],
      gravity: -(1.25 + 0.45 * lift),
      drag: 1.35,
      size: [0.06, 0.115],
      sizeOver: pix
        ? keys([0, 0.35], [0.18, 1], [0.74, 0.75], [1, 0])
        : keys([0, 0.25], [0.18, 1], [0.75, 0.7], [1, 0.15]),
      alphaOver: pix ? undefined : fade(0.12, 0.32),
      wobble: calm ? undefined : { amp: 0.12, freq: 1.4 },
      color: ['accent', 'primary', 'secondary'],
      glow: 1,
    });
  }

  // ---- 6. Shimmering psychic glints peeling off the silhouette and silver cord.
  fx.sprites({
    name: 'sparks',
    at: 0.24,
    sprite: 'spark',
    count: (7 + 3.5 * hum) * fx.intensity,
    emit: 0.96,
    life: [0.35, 0.60],
    from: { shape: 'ring', r: bodyR * 0.55, at: [0, lift * 0.72] },
    dir: UP,
    spread: 1.45,
    speed: [0.35, 0.95],
    gravity: -0.95,
    drag: 2.1,
    size: [0.05, 0.08],
    aspect: [1.8, 3.0],
    sizeOver: pix ? keys([0, 0.4], [0.2, 1], [0.75, 0.65], [1, 0]) : fall(0.25),
    alphaOver: pix ? undefined : fade(0.10, 0.35),
    color: ['core', 'accent', 'secondary'],
    glow: 1,
  });

  // ---- 7. Soft ambient light rising with the silhouette.
  fx.light({
    name: 'light',
    at: 0.04,
    dur: 1.86,
    pos: [0, lift * 0.65],
    color: 'primary',
    intensity: (u) => (0.55 + 0.55 * warmth) * keys([0, 0], [0.26, 1.1], [0.74, 0.95], [1, 0])(u),
    radius: matR * 2.2 + lift,
  });

  // Subtle camera feel and timed psychic audio cues.
  fx.feel({ at: 0.14, zoom: 0.025, shake: 0.04 });
  fx.sound('rise', { at: 0.06, volume: 0.55, pitch: 0.95 });
  fx.sound('sparkle', { at: 0.64, volume: 0.4, pitch: 1.12 });
  fx.sound('whoosh', { at: 1.44, volume: 0.35, pitch: 0.85 });
}

export default defineEffect({
  id: 'arcane.astral-projection-drift',
  title: 'Astral Projection Drift',
  category: 'arcane',
  objects: ['mat', 'silhouette'],
  source: 'astral-projection-drift/veldrin-mat-float-lift',
  use: 'A character projects a luminous astral silhouette upward on a thin silver cord from a glowing practice mat, hovers with soft psychic ripples, and settles back cleanly. Play it at their feet.',
  find: {
    en: [
      'astral projection',
      'astral drift',
      'out of body',
      'silver cord',
      'soul lift',
      'psychic hover',
      'meditation mat',
      'spirit float',
      'ethereal silhouette',
    ],
    zh: ['星体投射', '灵魂出窍', '灵体漂浮', '银线牵引', '冥想垫', '精神浮空', '灵能涟漪'],
  },
  events: ['teleport.out', 'spell.cast'],
  timing: 'once',
  duration: DUR,
  extent: 2.45,
  center: [0, 0.95],
  // At max params (liftHeight 2.6, bodyScale 1.05, matSize 1.65, driftSway 0.55), the hover ripples and buoyant motes
  // reach ~4.8 units above origin (~3.85 above center [0, 0.95]), and the mat reaches -1.95 below origin (-2.9 from center).
  extentMax: 4.3,
  elemental: true,
  params: {
    liftHeight: {
      default: 1.72,
      min: 0.8,
      max: 2.6,
      about: 'How high the astral silhouette rises above the practice mat, in units.',
    },
    glowWarmth: {
      default: 0.65,
      min: 0.2,
      max: 1.0,
      about: 'Breadth and warmth of the luminous core inside the silhouette, mat medallion and corner runes.',
    },
    matHum: {
      default: 1.0,
      min: 0.2,
      max: 2.4,
      about: 'Pulse rate and intensity of the practice mat hum, corner glow and ground waves.',
    },
    matSize: {
      default: 1.05,
      min: 0.6,
      max: 1.65,
      about: 'Half-size of the glowing practice mat on the floor, in units.',
    },
    bodyScale: {
      default: 0.72,
      min: 0.4,
      max: 1.05,
      about: 'Size of the hovering astral silhouette and its psychic ripples, in units.',
    },
    cordWidth: {
      default: 0.1,
      min: 0.045,
      max: 0.19,
      about: 'Thickness of the luminous silver cord tethering the silhouette to the mat, in units.',
    },
    rippleCount: {
      default: 3,
      min: 1,
      max: 6,
      about: 'Number of psychic ripples radiating from the silhouette during hover; rounded to a whole number.',
    },
    motes: {
      default: 18,
      min: 0,
      max: 42,
      about: 'Buoyant astral motes rising around the projection; 0 for none.',
    },
    driftSway: {
      default: 0.22,
      min: 0,
      max: 0.55,
      about: 'Side-to-side drift sway of the hovering silhouette and silver cord; 0 holds straight vertical.',
    },
  },
  variants: {
    meditation: {
      about: 'A serene golden trance: a lower, slower hover with warm amber light, gentle sway and two calm ripples.',
      colors: ['#ffcf66', '#d97b29', '#fff2bd'],
      speed: 0.78,
      params: { liftHeight: 1.0, glowWarmth: 0.92, matHum: 0.55, driftSway: 0.08, rippleCount: 2 },
    },
    deepTrance: {
      about: 'A high violet-cyan ascent: wide mat, thick glowing cord, tall lift, five psychic ripples and dense rising motes.',
      colors: ['#956eff', '#3a1b9c', '#54f0ff'],
      params: { liftHeight: 2.25, matSize: 1.35, bodyScale: 0.82, cordWidth: 0.14, rippleCount: 5, motes: 36, driftSway: 0.42 },
    },
    snapback: {
      about: 'A crisp, quick emerald lift: brisk tempo, tight vertical tether, rapid mat hum and no drifting sparks.',
      colors: ['#4ff2a1', '#158f6e', '#c9fff0'],
      speed: 1.4,
      params: { liftHeight: 1.25, driftSway: 0, matHum: 1.9, motes: 10 },
      parts: { sparks: { off: true } },
    },
    echoSpirit: {
      about: 'A mid-air magenta projection with no floor mat: a larger luminous silhouette on a fine silver thread.',
      colors: ['#ff5ca8', '#7d1e6a', '#ffd1eb'],
      params: { bodyScale: 0.85, liftHeight: 1.7, glowWarmth: 0.95, cordWidth: 0.05 },
      parts: { mat: { off: true } },
    },
    fadingDrift: {
      about: 'A lone cool ice-blue silhouette with no mat, cord or ripples, drifting sideways on a dim frost glow before fading away.',
      colors: { primary: '#5ea8e6', secondary: '#1e3a6e', accent: '#7ec3f5', core: '#9ad4fa' },
      speed: 0.78,
      glow: 0.38,
      params: { liftHeight: 1.35, glowWarmth: 0.2, bodyScale: 0.92, driftSway: 0.55, motes: 0 },
      parts: { mat: { off: true }, cord: { off: true }, ripples: { off: true }, sparks: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
