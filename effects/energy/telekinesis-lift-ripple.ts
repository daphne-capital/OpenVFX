import { defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  telekinesisBase,
  telekinesisColumn,
  telekinesisRippleRing,
} from '../../shapes/energy-telekinesis-lift-ripple.ts';

type Params =
  | 'ringCount'
  | 'haloWidth'
  | 'liftHeight'
  | 'wobble'
  | 'ringThickness'
  | 'strands'
  | 'motes'
  | 'dust';

const UP = Math.PI / 2;
const DURATION = 1.5;
// Perspective foreshortening of horizontal pond-ripple halos seen from a slight elevation.
const TILT = 0.42;
// Quad padding so wobbling halo rings and soft glows never clip at the quad border.
const ROOM = 1.42;

/** Shared builder for full and reduced-motion versions (`calm` stills ripple drift, swirl and camera feel). */
function make(fx: Fx<Params>, calm: boolean): void {
  const ringCount = Math.max(2, Math.round(fx.p.ringCount));
  const W = fx.p.haloWidth;
  const H = fx.p.liftHeight;
  const wobble = fx.p.wobble;
  const thick = fx.p.ringThickness;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const solidFlag = flat ? 1 : 0;
  const driftFlag = calm ? 0 : 1;
  const seedPhase = fx.rand.next();

  // ---- 1. Surface anchor pad beneath the lifted object
  // Opens crisply where the object rests on the surface, shimmers while the halo lifts, then contracts to nothing.
  const baseQuad = W * 0.86 * ROOM;
  const baseDur = 1.24;
  const baseSize = (u: number): number => {
    if (u < 0.16) return baseQuad * (0.22 + 0.78 * ease.outBack(u / 0.16));
    if (u < 0.76) return baseQuad * (1 + 0.04 * Math.sin(u * TAU * 2));
    const s = 1 - ease.inCubic(Math.min(1, (u - 0.76) / 0.24));
    return flat && s < 0.24 ? 0 : baseQuad * s;
  };
  fx.shape(telekinesisBase, {
    name: 'anchor',
    at: 0,
    dur: baseDur,
    pos: [0, 0],
    size: [baseSize, (u) => baseSize(u) * TILT],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.58 : 0,
    alpha: flat ? 1 : keys([0, 0], [0.1, 0.92], [0.74, 0.85], [1, 0]),
    p: {
      radius: 0.76 / ROOM,
      width: Math.min(0.15, 0.088 * thick * (flat ? Math.max(1.15, chunk * 0.78) : 1)),
      wobble,
      drift: driftFlag,
      solid: solidFlag,
      phase: seedPhase,
    },
  });

  // ---- 2. Rising telekinetic lift field connecting the surface to the lifted height
  const colDur = 1.04;
  fx.shape(telekinesisColumn, {
    name: 'liftField',
    at: 0.06,
    dur: colDur,
    pos: (u) => [0, H * (0.28 + 0.34 * ease.outCubic(Math.min(1, u / 0.55)))],
    size: [
      W * 0.7,
      (u) => H * (0.28 + 0.42 * ease.outCubic(Math.min(1, u / 0.55))),
    ],
    color: 'secondary',
    color2: 'primary',
    color3: 'core',
    glow: soft ? 0.75 : 0,
    alpha: flat ? 1 : keys([0, 0], [0.16, 0.85], [0.72, 0.78], [1, 0]),
    p: {
      width: (u) => {
        const env = keys([0, 0], [0.18, 1], [0.72, 0.9], [0.95, 0], [1, 0])(u);
        return 0.48 * env * (0.72 + 0.28 * Math.min(1.6, thick));
      },
      rise: ramp(0, 1, ease.out),
      drift: driftFlag,
      solid: solidFlag,
    },
  });

  // ---- 3. Stacked wobbling halo rings rising around the object and rippling outward like water on a pond
  const span = 0.48;
  const ringStep = ringCount > 1 ? span / (ringCount - 1) : 0;
  const ringDur = 0.7;
  const maxRingQuad = W * ROOM;
  const ringRoles = [
    ['primary', 'secondary'],
    ['secondary', 'accent'],
    ['accent', 'primary'],
  ] as const;
  for (let i = 0; i < ringCount; i += 1) {
    const frac = ringCount > 1 ? i / (ringCount - 1) : 0.5;
    const at = 0.04 + i * ringStep;
    const startY = H * (0.04 + 0.16 * frac);
    const peakY = H * (0.36 + 0.64 * frac);
    const baseW = Math.min(0.19, (0.105 * thick * (flat ? Math.max(1.22, chunk * 0.82) : 1)) / (ROOM / 1.24));
    const lobes = 4 + (i % 3);
    const ringPhase = (seedPhase + i * 0.27) % 1;
    const [mainRole, echoRole] = ringRoles[i % 3] ?? ringRoles[0];

    fx.shape(telekinesisRippleRing, {
      name: 'haloRings',
      at,
      dur: ringDur,
      pos: (u) => {
        // Rises smoothly along the full lift height so multiple rings stack evenly around the floating volume.
        const rise = ease.out(Math.min(1, u / 0.85));
        const hover = calm ? 0 : 0.035 * H * Math.sin(u * TAU * 1.5 + i);
        return [0, startY + (peakY - startY) * rise + hover * ease.out(u)];
      },
      size: [maxRingQuad, maxRingQuad * TILT],
      color: mainRole,
      color2: 'core',
      color3: echoRole,
      glow: soft ? 0.92 : 0,
      alpha: flat ? 1 : keys([0, 0], [0.14, 1], [0.68, 0.88], [1, 0]),
      p: {
        radius: ramp(0.22 / ROOM, 0.88 / ROOM, ease.outCubic),
        // Thins cleanly to 0 before u = 1 so flat and pixel themes vanish with zero ghost or dither.
        width: (u) => {
          const env = keys([0, 0.45], [0.14, 1], [0.64, 0.82], [0.94, 0], [1, 0])(u);
          return baseW * env;
        },
        wobble,
        lobes,
        drift: driftFlag,
        solid: solidFlag,
        phase: ringPhase,
      },
    });
  }

  // ---- 4. Ascending curved telekinetic energy strands spiralling upward around the lift
  if (fx.p.strands > 0) {
    const strandCount = Math.max(1, Math.round(fx.p.strands));
    const strandDur = 0.98;
    for (let i = 0; i < strandCount; i += 1) {
      const baseAngle = seedPhase * TAU + (i * TAU) / strandCount;
      const at = 0.08 + (i % 3) * 0.08;
      const twist = calm ? 0.35 : 1.15;
      fx.ribbon({
        name: 'strands',
        at,
        dur: strandDur,
        segments: 20,
        path: (s, u) => {
          const a = baseAngle + s * twist * Math.PI + (calm ? 0 : u * 1.4);
          const rad = W * (0.36 + 0.32 * Math.sin(s * Math.PI) + 0.14 * ease.out(u));
          const y = s * H * (0.72 + 0.34 * ease.outCubic(u)) + Math.sin(a) * rad * TILT * 0.25;
          return [Math.cos(a) * rad, y];
        },
        head: ramp(0.08, 1, ease.outCubic),
        tail: ramp(0, 0.98, ease.inOut),
        // Take width cleanly to 0 before u = 1 so toon/pixel leave zero trailing streak.
        width: (u) =>
          (0.06 + 0.032 * Math.min(1.5, thick)) *
          (pix ? 1.2 : 1) *
          keys([0, 0], [0.18, 1], [0.7, 0.85], [0.95, 0], [1, 0])(u),
        taper: (s) => Math.sin(s * Math.PI),
        color: i % 2 === 0 ? ['secondary', 'accent', 'core'] : ['primary', 'accent', 'core'],
        alpha: flat ? 1 : keys([0, 0], [0.16, 0.9], [0.75, 0.85], [1, 0]),
        glow: soft ? 0.9 : 0,
      });
    }
  }

  // ---- 5. Buoyant psychic motes lifting upward inside the halo
  // Real negative gravity so motes visibly rise and respond to a game's gravity: 0 and wind options.
  if (fx.p.motes > 0) {
    const moteCount = Math.max(1, Math.round(fx.p.motes * fx.intensity));
    const moteSizeOver = pix
      ? keys([0, 0.35], [0.18, 1], [0.74, 0.7], [1, 0])
      : keys([0, 0.3], [0.18, 1], [0.8, 0.72], [1, 0.15]);
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      at: 0.08,
      emit: 0.45,
      count: moteCount,
      life: [0.42, 0.7],
      from: { shape: 'box', w: W * 1.4, h: H * 0.45, at: [0, H * 0.26] },
      dir: UP,
      spread: 0.65,
      speed: calm ? [0.25 * H, 0.5 * H] : [0.45 * H, 0.92 * H],
      gravity: -2.4,
      drag: 1.5,
      wobble: calm ? undefined : { amp: 0.1 * Math.min(1.6, wobble), freq: 1.9 },
      size: [0.065, 0.12],
      sizeOver: moteSizeOver,
      alphaOver: pix ? undefined : fade(0.12, 0.38),
      color: ['core', 'accent', 'primary'],
      glow: 1,
    });
  }

  // ---- 6. Fine tabletop dust stirred outward beneath the lifted object
  // Positive downward gravity so disturbed specks arc gently outward and settle back toward the surface.
  if (fx.p.dust > 0) {
    const dustCount = Math.max(1, Math.round(fx.p.dust * fx.intensity));
    const dustSizeOver = pix
      ? keys([0, 0.4], [0.2, 1], [0.72, 0.65], [1, 0])
      : keys([0, 0.35], [0.2, 1], [0.82, 0.75], [1, 0.2]);
    fx.sprites({
      name: 'dust',
      sprite: 'puff',
      at: 0.04,
      emit: 0.22,
      count: dustCount,
      life: [0.38, 0.68],
      from: { shape: 'box', w: W * 0.85, h: 0.16, at: [0, 0.04] },
      speed: [0.75 * W, 1.55 * W],
      drag: 2.6,
      gravity: 2.2,
      size: [0.09, 0.17],
      sizeOver: dustSizeOver,
      alpha: soft ? 0.62 : 0.92,
      alphaOver: pix ? undefined : fade(0.12, 0.44),
      color: ['primary', 'secondary'],
      glow: soft ? 0.4 : 0,
    });
  }

  // ---- 7. Ambient psychic lift light, subtle feel and timed sounds
  fx.light({
    name: 'light',
    at: 0,
    dur: 1.32,
    pos: [0, H * 0.5],
    color: 'primary',
    intensity: keys([0, 0], [0.18, 1.15 * k], [0.6, 0.88 * k], [1, 0]),
    radius: W * 2.8 + 0.8,
  });

  if (!calm) {
    fx.feel({ at: 0.04, shake: 0.05, zoom: 0.02 });
  }

  fx.sound('rise', { at: 0, volume: 0.62, pitch: 1.06 });
  fx.sound('sparkle', { at: 0.24, volume: 0.48, pitch: 1.22 });
  fx.sound('whoosh', { at: 0.86, volume: 0.36, pitch: 1.28 });
}

export default defineEffect({
  id: 'energy.telekinesis-lift-ripple',
  title: 'Telekinesis Lift Ripple',
  category: 'energy',
  kind: 'rings',
  objects: [],
  source: 'telekinesis-lift-ripple/tarn-cup-halo-lift',
  use: 'An object lifts off a surface under telekinetic grip as wobbling pale halo rings rise around it and ripple outward. Play it at the base of the lifted prop or character.',
  find: {
    en: [
      'telekinesis',
      'lift ripple',
      'levitation',
      'psychic lift',
      'halo rings',
      'hover',
      'mind lift',
      'kinetic halo',
    ],
    zh: ['念力抬升', '意念浮空', '念动力', '光环涟漪', '悬浮', '心灵致动'],
  },
  events: ['spell.cast', 'ui.ready'],
  timing: 'once',
  duration: DURATION,
  center: [0, 0.7],
  extent: 2,
  // At haloWidth 2.0 and liftHeight 2.3, rising rings and buoyant motes stay within 3.5 units of [0, 0.7].
  extentMax: 3.5,
  elemental: true,
  params: {
    ringCount: {
      default: 4,
      min: 2,
      max: 6,
      about: 'Number of wobbling halo rings rising around the object and spreading outward; rounded to a whole number.',
    },
    haloWidth: {
      default: 1.25,
      min: 0.65,
      max: 2,
      about: 'Maximum horizontal radius the halo ripples reach in units before fading.',
    },
    liftHeight: {
      default: 1.35,
      min: 0.55,
      max: 2.3,
      about: 'How high the telekinetic halo rings and strands rise above the surface in units.',
    },
    wobble: {
      default: 1,
      min: 0.15,
      max: 2,
      about: 'How strongly each halo ring undulates like a ripple on a pond: 0.15 smooth, 2 lively waves.',
    },
    ringThickness: {
      default: 1,
      min: 0.45,
      max: 1.9,
      about: 'Band thickness of each halo ripple: 0.45 fine luminous threads, 1.9 broad pulsing waves.',
    },
    strands: {
      default: 3,
      min: 0,
      max: 6,
      about: 'Curved telekinetic energy ribbons spiralling upward around the lift; 0 for none. Rounded to a whole number.',
    },
    motes: {
      default: 16,
      min: 0,
      max: 36,
      about: 'Buoyant psychic motes rising off the surface inside the halo; 0 for none.',
    },
    dust: {
      default: 10,
      min: 0,
      max: 24,
      about: 'Fine surface dust stirred outward beneath the lifted object; 0 for none.',
    },
  },
  variants: {
    psychicSurge: {
      about: 'A forceful telekinetic heave: six bold magenta-violet rings surging high with dense rising strands and motes.',
      colors: ['#d45eff', '#5a22b8', '#4ff0ff', '#fff0ff'],
      params: { ringCount: 6, liftHeight: 2, haloWidth: 1.7, ringThickness: 1.6, strands: 5, motes: 28 },
    },
    gentleHover: {
      about: 'A delicate featherweight lift: two slender mint rings floating low with smooth ripples and no surface dust.',
      colors: ['#78ffd6', '#218c78', '#b8fff0', '#ffffff'],
      speed: 0.75,
      params: { ringCount: 2, liftHeight: 0.75, haloWidth: 0.95, wobble: 0.35, ringThickness: 0.6, strands: 2, dust: 0 },
    },
    gravityWell: {
      about: 'A heavy kinetic pull: wide golden-amber pond ripples with lively wobble, thick bands and heavy kicked-up dust.',
      colors: ['#ffbd3b', '#b85014', '#ffe875', '#fff8db'],
      params: { haloWidth: 1.85, wobble: 1.85, ringThickness: 1.5, strands: 0, dust: 22 },
    },
    flick: {
      about: 'A quick wrist-flick lift: compact, crisp and fast with three tight rings and no lingering strands.',
      speed: 1.4,
      params: { ringCount: 3, haloWidth: 0.75, liftHeight: 0.85, strands: 0, motes: 8, dust: 4 },
    },
    floatingIceRipples: {
      about: 'Blue ripples with frosty white rims drift upward through glints of ice.',
      colors: ['#65ceff', '#2761c4', '#bffaff', '#f6ffff'],
      speed: 0.65,
      glow: 0.35,
      params: {
        ringCount: 3,
        haloWidth: 1.65,
        liftHeight: 1.55,
        wobble: 0.48,
        ringThickness: 0.62,
        strands: 0,
        motes: 22,
        dust: 0,
      },
      parts: { anchor: { off: true }, liftField: { off: true }, motes: { size: 1.45 } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
