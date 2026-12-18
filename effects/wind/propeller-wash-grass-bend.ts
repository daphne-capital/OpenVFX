import { bump, defineEffect, ease, fade, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { propBlurDisc, propHub } from '../../shapes/wind-propeller-wash-grass-bend.ts';

type Params =
  | 'spinRate'
  | 'blurLength'
  | 'discOpacity'
  | 'discRadius'
  | 'sunGlint'
  | 'washStrength'
  | 'hubSize'
  | 'dustRate';

/** One cruising cycle: 2 s is an exact integer frame count at 12 fps (pixel) and 15 fps (toon). */
const PERIOD = 2;
const RELEASE = 0.5;
const OPEN = 0.28;

function windDown(e: number): number {
  if (e < 0.14) return 1 + 0.04 * ease.out(e / 0.14);
  return 1.04 * Math.max(0, 1 - ease.in(Math.min(1, (e - 0.14) / 0.48)));
}

function make(fx: Fx<Params>, calm: boolean): void {
  const spins = calm ? 1 : Math.max(1, Math.round(fx.p.spinRate));
  const blur = fx.p.blurLength;
  const discOp = fx.p.discOpacity;
  const R = fx.p.discRadius;
  const glint = fx.p.sunGlint;
  const wash = fx.p.washStrength;
  const hubS = fx.p.hubSize;
  const dust = fx.p.dustRate;
  const k = Math.sqrt(fx.intensity);

  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const phase = fx.rand.next();
  const big = R / 1.25;
  const by = (a: number, b: number, s: number): [number, number] => [a * s, b * s];

  const discQuad = R / 0.8;
  const hubQuad = 0.48 * hubS * big;

  // Clean synchronized endings: disc, tip track and central hub wind down together cleanly with zero lingering dot.
  const discClose = flat
    ? { size: (e: number): number => (windDown(e) < 0.28 ? 0 : windDown(e)), p: { rim: keys([0, 1], [0.58, 0.35], [0.64, 0]) } }
    : { size: windDown, alpha: keys([0, 1], [0.35, 1], [0.62, 0]), p: { rim: keys([0, 1], [0.62, 0]) } };
  const hubClose = flat
    ? { size: (e: number): number => (windDown(e) < 0.28 ? 0 : windDown(e)) }
    : { size: windDown, alpha: keys([0, 1], [0.35, 1], [0.62, 0]) };
  const ribClose = { size: keys([0, 1], [0.35, 0]), alpha: keys([0, 1], [0.35, 0]) };
  const shrinkParticles = { size: keys([0, 1], [0.35, 0]) };

  // ---- 1. Translucent blurred propeller disc: spins up from distinct blades during OPEN, holds cruising speed.
  const openGrow = (u: number): number => 0.45 + 0.55 * ease.outCubic(u);
  fx.shape(propBlurDisc, {
    name: 'blurDisc',
    loop: false,
    dur: OPEN,
    size: (u) => discQuad * openGrow(u),
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: 0.62,
    alpha: flat ? (u) => (u < 1 ? 1 : 0) : (u) => (u < 1 ? ease.out(u) : 0),
    p: {
      spins: 1,
      blur: ramp(0.32, blur, ease.outCubic),
      opacity: discOp,
      glint,
      solid: flat ? 1 : 0,
      phase,
      rim: 1,
    },
    close: discClose,
  });
  fx.shape(propBlurDisc, {
    name: 'blurDisc',
    at: OPEN,
    size: discQuad,
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    glow: 0.62,
    p: {
      spins,
      blur,
      opacity: discOp,
      glint,
      solid: flat ? 1 : 0,
      phase,
      rim: 1,
    },
    close: discClose,
  });

  // ---- 2. Central metallic propeller hub & opposing root collars (strong secondary anchor).
  fx.shape(propHub, {
    name: 'hub',
    loop: false,
    dur: OPEN,
    size: (u) => hubQuad * (0.45 + 0.55 * ease.outBack(u)),
    color: 'secondary',
    color2: 'core',
    color3: 'accent',
    glow: 0.28,
    alpha: flat ? (u) => (u < 1 ? 1 : 0) : (u) => (u < 1 ? ease.out(u) : 0),
    p: { spins: 1, solid: flat ? 1 : 0, phase },
    close: hubClose,
  });
  fx.shape(propHub, {
    name: 'hub',
    at: OPEN,
    size: hubQuad,
    color: 'secondary',
    color2: 'core',
    color3: 'accent',
    glow: 0.28,
    p: { spins, solid: flat ? 1 : 0, phase },
    close: hubClose,
  });

  // ---- 3. Sunlight sliding across the propeller disc's outer edge with each pass (two balanced edge crescents).
  const rimWidth = (0.042 + 0.04 * glint) * big * (pix ? 1.25 : 1);
  for (let i = 0; i < 2; i += 1) {
    const off = i * Math.PI + phase * TAU + 0.6;
    const arcLen = (0.62 + 0.28 * glint) * (i === 0 ? 1 : 0.72);
    fx.ribbon({
      name: 'sunRim',
      at: OPEN,
      segments: 20,
      path: (s, u): Vec2 => {
        const head = off + (calm ? 0.35 * Math.sin(u * TAU) : u * spins * TAU);
        const a = head - (1 - s) * arcLen;
        return [Math.cos(a) * R * 0.98, Math.sin(a) * R * 0.98];
      },
      width: rimWidth * (i === 0 ? 1 : 0.72),
      taper: (s) => Math.sin(s * Math.PI),
      color: i === 0 ? ['accent', 'core', 'primary'] : ['primary', 'core', 'accent'],
      alpha: flat ? 1 : 0.92,
      glow: 0.92,
      close: ribClose,
    });
  }

  // ---- 4. Helical propeller-wash slipstream ribbons curving across the disc at cruising speed.
  const washW = (0.044 + 0.036 * wash) * big * (pix ? 1.25 : 1);
  for (let i = 0; i < 2; i += 1) {
    const sign = i === 0 ? 1 : -1;
    const yBase = sign * R * 0.46;
    fx.ribbon({
      name: 'slipstream',
      at: OPEN,
      segments: 22,
      path: (s, u): Vec2 => {
        const shift = calm ? 0 : (u * spins) % 1;
        const x = (-1.05 + s * 2.1) * R * (0.85 + 0.15 * wash);
        const wave = Math.sin(s * TAU - shift * TAU + i * Math.PI) * 0.12 * wash * big;
        const bow = Math.sin(s * Math.PI) * sign * 0.16 * wash * big;
        return [x, yBase + bow + wave];
      },
      width: washW,
      taper: (s) => Math.sin(s * Math.PI),
      color: ['secondary', 'secondary', 'primary'],
      alpha: flat ? 1 : 0.78,
      glow: 0.65,
      close: ribClose,
    });
  }

  // ---- 5. Sunlit grass flecks & airfield dust stirred by the propeller wash (real gravity, wind, floor).
  // Max life 0.5 s divides PERIOD (2 s) cleanly 4 times so the sustained stream loops with zero seam.
  if (dust > 0) {
    const neonBoost = flat ? 1 : 1.22;
    const moteSizeOver = pix ? keys([0, 0.5], [0.2, 1], [0.75, 0.75], [1, 0]) : bump(0.35);
    const moteAlpha = flat ? undefined : fade(0.12, 0.35);

    fx.sprites({
      name: 'washMotes',
      at: OPEN,
      sprite: 'shard',
      rate: dust * 0.55 * fx.intensity,
      life: [0.3, 0.5],
      from: { shape: 'ring', r: R * 0.88 },
      speed: by(calm ? 0.3 : 0.65, calm ? 0.7 : 1.4, big * (0.75 + 0.25 * wash)),
      orbit: calm ? 0 : [0.8 * spins, 1.5 * spins],
      gravity: 2.2,
      drag: 2.2,
      size: by(0.055, 0.095, big * neonBoost),
      aspect: pix ? [1, 1.4] : [1.4, 2.5],
      rot: pix ? 0 : [0, TAU],
      spin: calm || pix ? 0 : [-8, 8],
      sizeOver: moteSizeOver,
      ...(moteAlpha ? { alphaOver: moteAlpha } : {}),
      color: ['accent', 'secondary'],
      glow: 0.55,
      close: shrinkParticles,
    });
    fx.sprites({
      name: 'washMotes',
      at: OPEN,
      sprite: 'mote',
      rate: dust * 0.45 * fx.intensity,
      life: [0.28, 0.5],
      from: { shape: 'disc', r: R * 0.95 },
      speed: by(calm ? 0.25 : 0.5, calm ? 0.6 : 1.15, big * (0.75 + 0.25 * wash)),
      orbit: calm ? 0 : [0.6 * spins, 1.2 * spins],
      gravity: 1.6,
      drag: 2.4,
      size: by(0.05, 0.08, big * neonBoost),
      sizeOver: moteSizeOver,
      ...(moteAlpha ? { alphaOver: moteAlpha } : {}),
      color: ['core', 'primary'],
      glow: 0.8,
      close: shrinkParticles,
    });
  }

  // ---- 6. Orbiting sunlight edge glint & soft cruising halo.
  const sunPos = (u: number): Vec2 => {
    const a = phase * TAU + 0.6 + (calm ? 0.35 * Math.sin(u * TAU) : u * spins * TAU);
    return [Math.cos(a) * R * 0.95, Math.sin(a) * R * 0.95];
  };
  fx.light({
    name: 'sunLight',
    at: OPEN,
    color: 'core',
    radius: R * 1.9,
    intensity: (u) => (0.55 + 0.3 * glint * pulse(spins)(u)) * k,
    close: { alpha: keys([0, 1], [0.55, 0]) },
  });
  if (soft) {
    fx.shape(glow, {
      name: 'sunLight',
      at: OPEN,
      pos: sunPos,
      size: 0.45 * glint * big,
      color: 'accent',
      color2: 'core',
      glow: 0.95,
      alpha: (u) => (0.34 + 0.18 * pulse(spins)(u)) * Math.min(1.2, glint),
      p: { power: 1.8 },
      close: { size: keys([0, 1], [0.45, 0]), alpha: keys([0, 1], [0.45, 0]) },
    });
  }

  // ---- Steady cruising propeller hum & wind-down audio
  fx.sound('whoosh', { volume: 0.42, pitch: 0.85 + 0.1 * spins, loop: true });
  fx.sound('sweep', { when: 'stop', volume: 0.45, pitch: 0.68 });
  if (!calm) {
    fx.feel({ shake: 0.022 });
    fx.feel({ when: 'stop', shake: 0.04 });
  }
}

export default defineEffect({
  id: 'wind.propeller-wash-grass-bend',
  title: 'Propeller Wash Grass Bend',
  category: 'wind',
  kind: 'orbit',
  objects: ['hub', 'blurDisc'],
  use: 'A two-blade aircraft propeller blurs into a steady pale translucent cruising disc with sunlight sliding across its rim and slipstream wash streaming past until engine cut.',
  find: {
    en: [
      'propeller blur disc',
      'propeller wash',
      'spinning prop',
      'aircraft propeller',
      'slipstream',
      'sunlight rim',
      'blade blur',
      'cruising prop',
    ],
    zh: ['螺旋桨虚影盘', '桨洗气流', '旋转螺旋桨', '飞机螺旋桨', '气流尾流', '边缘反光'],
  },
  events: ['ambient.dust', 'slide'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.0,
  extentMax: 3.3,
  source: 'propeller-wash-grass-bend/tandem-prop-blur-disc',
  params: {
    spinRate: {
      default: 2,
      min: 1,
      max: 4,
      about: 'Full passes the blurred blades and edge sunlight make per 2 s cycle; rounded to a whole number.',
    },
    blurLength: {
      default: 1,
      min: 0.35,
      max: 1.7,
      about: 'Arc breadth of the blurred propeller blades: low shows two separate swept blades, high merges into one full disc.',
    },
    discOpacity: {
      default: 1,
      min: 0.4,
      max: 1.6,
      about: 'Density and presence of the pale translucent propeller blur disc and tip track.',
    },
    discRadius: {
      default: 1.25,
      min: 0.75,
      max: 1.9,
      about: 'Outer radius of the spinning propeller blur disc in units.',
    },
    sunGlint: {
      default: 1,
      min: 0.35,
      max: 1.8,
      about: 'Brightness and arc width of the sunlight sliding along the disc edge with each pass.',
    },
    washStrength: {
      default: 1,
      min: 0.35,
      max: 1.8,
      about: 'Width and wave sweep of the slipstream wash ribbons streaming across the propeller.',
    },
    hubSize: {
      default: 1,
      min: 0.55,
      max: 1.65,
      about: 'Size of the central metallic propeller hub and blade-root collars.',
    },
    dustRate: {
      default: 18,
      min: 0,
      max: 40,
      about: 'Grass flecks and sunlit airfield dust stirred per second by the wash; 0 for none.',
    },
  },
  variants: {
    sunsetCruise: {
      about: 'Warm golden-hour sunlight sliding across a broad cruising disc with amber tip tracks and lively airfield dust.',
      colors: ['#ffe0a3', '#6b5344', '#ff9b42'],
      params: { spinRate: 3, blurLength: 1.45, sunGlint: 1.6, discOpacity: 1.25, dustRate: 30 },
    },
    idleCrank: {
      about: 'A slow low-RPM idle where the two blades remain clearly distinct with narrow blur wedges and calm wash.',
      colors: ['#d8e8f5', '#4b5a6b', '#ff595e'],
      params: { spinRate: 1, blurLength: 0.42, discOpacity: 0.85, washStrength: 0.55, dustRate: 8 },
      speed: 0.75,
      pitch: 0.75,
    },
    highAltitude: {
      about: 'A crisp pale-silver full-throttle cruising disc in clean high air with bright edge sunlight and no airfield dust.',
      colors: ['#dff4ff', '#4b688a', '#7ce8ff'],
      params: { spinRate: 4, blurLength: 1.6, sunGlint: 1.5, dustRate: 0 },
      parts: { washMotes: { off: true } },
      pitch: 1.2,
    },
    grassCutter: {
      about: 'A spinning steel blade flicks curls of fresh grass and loose clippings from its tips.',
      colors: ['#7798b2', '#364c56', '#96df38'],
      glow: 0.18,
      density: 1.35,
      params: {
        spinRate: 3, blurLength: 0.35, discOpacity: 1.4, hubSize: 0.7,
        washStrength: 1.8, dustRate: 40, sunGlint: 1.55,
      },
      parts: {
        blurDisc: { size: 0.82 },
        sunLight: { off: true },
        sunRim: { colors: ['#32952b', '#c5ef45', '#75c83b'], size: 1.65 },
        slipstream: { colors: ['#74c738', '#409124', '#bcf450'] },
        washMotes: { colors: ['#6ab72c', '#338a28', '#c1ed47'], size: 1.25 },
      },
    },
    compactProp: {
      about: 'A smaller ultralight propeller disc with tighter radius, bold central hub and quiet hum.',
      params: { discRadius: 0.82, hubSize: 1.35, washStrength: 0.65, dustRate: 10 },
      volume: 0.65,
      shake: 0.4,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
