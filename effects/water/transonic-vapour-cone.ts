import { bump, defineEffect, fall, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  lakebedRipples,
  reflectedCourseLine,
  saltCrustRim,
  saltMirrorSheet,
} from '../../shapes/water-transonic-vapour-cone.ts';

type Params =
  | 'sheenStrength'
  | 'rippleCount'
  | 'sheetRadius'
  | 'rippleBlur'
  | 'waveSpeed'
  | 'crustDetail'
  | 'courseWidth'
  | 'vapourMotes';

// Two-second seamless period: whole number of drawings in 15 fps toon (30) and 12 fps pixel (24).
const PERIOD = 2;
const RELEASE = 0.55;
const SHEET_UV = 0.66;

function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.sheetRadius;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const ripples = Math.max(2, Math.min(9, Math.round(fx.p.rippleCount)));
  const waves = Math.max(1, Math.min(4, Math.round(fx.p.waveSpeed)));
  const quad = (R * k) / SHEET_UV;

  // Clean evaporation shrink-to-zero over the release so flat themes leave zero ghosts or dither checkerboards.
  const closeSheet = {
    size: keys([0, 1], [0.1, 1.03], [0.6, 0]),
    ...(flat ? {} : { alpha: keys([0, 1], [0.62, 0]) }),
  };

  // ---- 1. Dry hexagonal salt-flat crust rim framing the shallow rainwater basin.
  fx.shape(saltCrustRim, {
    name: 'saltRim',
    space: 'ground',
    dur: PERIOD,
    size: quad,
    color: 'secondary',
    color2: 'core',
    color3: 'primary',
    glow: 0.25,
    close: closeSheet,
    p: {
      radius: SHEET_UV,
      crust: fx.p.crustDetail * Math.sqrt(chunk),
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2. Thin flat sheet water mirroring the pale sky over the salt lakebed.
  fx.shape(saltMirrorSheet, {
    name: 'saltSheet',
    space: 'ground',
    dur: PERIOD,
    size: quad,
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: 0.45,
    close: closeSheet,
    p: {
      radius: SHEET_UV,
      sheen: fx.p.sheenStrength,
      crust: fx.p.crustDetail * Math.sqrt(chunk),
      waves,
      calm: calm ? 1 : 0,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 3. Reflected straight timing course line & mile ticks broken, lifted and blurred by shallow ripples.
  // Breathes gently between calm glassy clarity and lifted sunlit ripple blur over the 2 s cycle.
  const rippleBreath = (u: number): number => (calm ? 0.55 : 0.35 + 0.65 * (0.5 - 0.5 * Math.cos(u * TAU)));
  fx.shape(reflectedCourseLine, {
    name: 'courseLine',
    space: 'ground',
    dur: PERIOD,
    size: quad,
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: 0.65,
    close: closeSheet,
    p: {
      radius: SHEET_UV,
      ripples,
      blur: (u) => fx.p.rippleBlur * (calm ? 0.45 : rippleBreath(u)),
      lineW: fx.p.courseWidth * Math.sqrt(chunk),
      waves,
      calm: calm ? 1 : 0,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 4. Shallow sunlit horizontal ripple crests gliding across the mirror sheet.
  fx.shape(lakebedRipples, {
    name: 'shallowRipples',
    space: 'ground',
    dur: PERIOD,
    size: quad,
    color: 'core',
    color2: 'primary',
    color3: 'accent',
    glow: 0.9,
    close: closeSheet,
    p: {
      radius: SHEET_UV,
      ripples,
      sheen: fx.p.sheenStrength,
      amount: rippleBreath,
      waves,
      calm: calm ? 1 : 0,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 5. Rising evaporation salt-vapour motes lifting off the warming sheet water under real buoyant (negative) gravity.
  // Longest life 1.0 s divides PERIOD (2 s) cleanly for seamless loops.
  if (fx.p.vapourMotes >= 1) {
    fx.sprites({
      name: 'vapourMotes',
      sprite: 'mote',
      rate: fx.p.vapourMotes * fx.intensity,
      life: [0.45, 1.0],
      from: { shape: 'disc', r: R * 0.72 },
      dir: Math.PI * 0.5,
      spread: 1.5,
      speed: [0.16, 0.48],
      drag: 1.5,
      gravity: -3.2,
      size: [0.055 * (pixel ? 0.85 : 1), 0.1 * (pixel ? 0.9 : 1)],
      sizeOver: bump(0.32),
      ...(flat ? {} : { alphaOver: fall(0.35) }),
      color: ['core', 'accent', 'primary'],
      glow: 0.85,
      close: { size: keys([0, 1], [0.35, 0]) },
    });
    // Brief rising evaporation puff when the sustained mirror dries off on stop().
    fx.sprites({
      name: 'vapourMotes',
      when: 'stop',
      sprite: 'puff',
      count: Math.max(3, Math.round(fx.p.vapourMotes * 0.55 * k)),
      emit: 0.08,
      life: [0.2, 0.36],
      from: { shape: 'disc', r: R * 0.65 },
      dir: Math.PI * 0.5,
      spread: 1.8,
      speed: [0.35, 0.85],
      drag: 2.2,
      gravity: -3.8,
      size: [0.09 * (pixel ? 0.82 : 1), 0.16 * (pixel ? 0.88 : 1)],
      sizeOver: bump(0.3),
      ...(flat ? {} : { alphaOver: fall(0.4) }),
      color: ['core', 'primary'],
      glow: 0.65,
    });
  }

  // ---- 6. Climbing sky-mirror light and gentle lakebed breeze sounds.
  fx.light({
    name: 'saltSheet',
    dur: PERIOD,
    color: 'primary',
    intensity: (u) => (0.7 + 0.35 * Math.cos(u * waves * TAU)) * fx.p.sheenStrength,
    radius: R * 2.2,
    close: { alpha: keys([0, 1], [0.55, 0]) },
  });

  fx.sound('sweep', { at: 0.03, pitch: 0.9, volume: 0.35 });
  fx.sound('sparkle', { at: 0.5, pitch: 1.2, volume: Math.min(0.6, 0.32 * fx.p.sheenStrength) });
  fx.sound('whoosh', { when: 'stop', pitch: 0.85, volume: 0.38 });
}

export default defineEffect({
  id: 'water.transonic-vapour-cone',
  title: 'Transonic Vapour Cone',
  category: 'water',
  kind: 'reflect',
  objects: ['saltRim', 'courseLine'],
  use: 'Thin rainwater lies across a dry salt lakebed in a flat sky-reflecting mirror that breaks into shallow sunlit ripples, lifting and blurring the reflected timing course line until the sheet evaporates.',
  find: {
    en: [
      'salt lakebed mirror',
      'sheet water',
      'lakebed ripples',
      'reflected course line',
      'salt flat reflection',
      'transonic vapour',
      'heat shimmer water',
      'mirage puddle',
    ],
    zh: ['盐湖镜面', '浅水反光', '盐滩涟漪', '赛道倒影', '浅水波纹', '盐壳水面'],
  },
  events: ['weather.fog', 'ambient.dust', 'objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.02,
  extent: 2.3,
  extentMax: 3.25,
  elemental: true,
  params: {
    sheenStrength: {
      default: 1,
      min: 0.35,
      max: 1.85,
      about: 'Brightness of the pale sky reflection and sunlit shallow ripple crests across the water sheet.',
    },
    rippleCount: {
      default: 5,
      min: 2,
      max: 9,
      about: 'Number of shallow ripple bands breaking across the salt lakebed mirror.',
    },
    sheetRadius: {
      default: 1.65,
      min: 0.95,
      max: 2.25,
      about: 'Radius of the thin sheet water basin across the salt lakebed in effect units.',
    },
    rippleBlur: {
      default: 1,
      min: 0.25,
      max: 1.9,
      about: 'How strongly the passing shallow ripples lift, warp and blur the reflected course line.',
    },
    waveSpeed: {
      default: 2,
      min: 1,
      max: 4,
      about: 'Cycles the shallow ripples drift across the mirror every 2 s (rounded to a whole number).',
    },
    crustDetail: {
      default: 1,
      min: 0.3,
      max: 1.8,
      about: 'Visibility and thickness of the hexagonal dry salt-crust seams framing and underlying the water.',
    },
    courseWidth: {
      default: 1,
      min: 0.45,
      max: 1.85,
      about: 'Width of the reflected speed-run course line and mile ticks running across the lakebed.',
    },
    vapourMotes: {
      default: 10,
      min: 0,
      max: 24,
      about: 'Evaporating salt-vapour motes lifting off the sunlit water per second; 0 for none.',
    },
  },
  variants: {
    bonnevilleNoon: {
      about: 'Blinding high-noon white-cyan salt flat glare with dense shimmering ripples heavily blurring a bold amber-red timing line.',
      colors: ['#8ce8ff', '#2b5878', '#ff6e40', '#ffffff'],
      params: { sheenStrength: 1.65, rippleCount: 8, rippleBlur: 1.75, vapourMotes: 20 },
    },
    dawnMirror: {
      about: 'A calm first-light sky reflection in rose and lavender with slow, sparse ripples keeping the reflected course line nearly straight.',
      colors: ['#f7b2d9', '#4a306d', '#ffe07d', '#fff7fc'],
      params: { rippleCount: 2, rippleBlur: 0.35, waveSpeed: 1, sheenStrength: 1.35, vapourMotes: 4 },
    },
    alkaliBasin: {
      about: 'Wide mineral-turquoise brine flats with prominent hexagonal salt-crust ridges and brisk shallow ripples.',
      colors: ['#32d9c8', '#15545c', '#c7ff6b', '#f2fffd'],
      params: { sheetRadius: 2.1, crustDetail: 1.7, rippleCount: 6, waveSpeed: 3, courseWidth: 1.5 },
    },
    narrowStrip: {
      about: 'A smaller sheet puddle spanning a single timing gate with a crisp narrow line and light shimmer.',
      scale: 0.76,
      params: { sheetRadius: 1.1, rippleCount: 3, courseWidth: 0.7, vapourMotes: 5 },
      volume: 0.6,
    },
    stillSalt: {
      about: 'A quiet lakebed mirror and reflected course line without outer salt crust ridges or rising evaporation motes.',
      params: { vapourMotes: 0, rippleBlur: 0.4, rippleCount: 3 },
      parts: { vapourMotes: { off: true }, saltRim: { off: true } },
    },
    icebergBlue: {
      about: 'A flat glacier-blue water reflection with slow icy cyan ripples and no salt rim, course line, or rising vapour.',
      colors: ['#0080ff', '#07356e', '#5ce1ff', '#dff7ff'],
      scale: 0.9,
      stretch: [1.08, 0.8],
      params: {
        sheenStrength: 1.25,
        rippleCount: 4,
        sheetRadius: 1.75,
        rippleBlur: 0.45,
        waveSpeed: 1,
        crustDetail: 0.3,
        vapourMotes: 0,
      },
      parts: {
        courseLine: { off: true },
        saltRim: { off: true },
        vapourMotes: { off: true },
      },
    },
    pavingStonePuddle: {
      about: 'Pale blue ripples shimmer across a shallow puddle over hexagonal paving stones.',
      colors: ['#63848d', '#29282a', '#82cbd5', '#c5e4e8'],
      params: { sheetRadius: 1.5, crustDetail: 1.8, rippleCount: 4, waveSpeed: 1, sheenStrength: 0.78, vapourMotes: 0 },
      parts: {
        courseLine: { off: true },
        saltRim: { colors: ['#736c60', '#aaaba4', '#3b3835'] },
        shallowRipples: { colors: ['#efffff', '#9ed6e4', '#a2dedb'], blend: 'add' },
      },
    },
    shiftingSkyPuddle: {
      about: 'A patch of blue sky and warm white cloud reflections shifts across a shallow puddle as ripples pass.',
      colors: ['#357fc8', '#192f51', '#ffdbb6', '#fff9ee'],
      stretch: [1.16, 0.85],
      speed: 0.8,
      glow: 0.4,
      params: { sheetRadius: 1.35, sheenStrength: 0.94, rippleCount: 2, waveSpeed: 1, crustDetail: 0.3, vapourMotes: 0 },
      parts: {
        courseLine: { off: true },
        saltRim: { off: true },
        vapourMotes: { off: true },
        shallowRipples: { colors: ['#fff4e2', '#c2e2ff', '#ffdbb6'], blend: 'add' },
      },
    },
    redSkyCircle: {
      about: 'A glowing crimson sky ring reflected across dark calm water with scarlet ripples and no course line or vapour.',
      colors: ['#ff3030', '#3a060b', '#ff5238', '#ff9e8a'],
      stretch: [0.84, 1.12],
      params: {
        sheenStrength: 1.05,
        rippleCount: 4,
        sheetRadius: 1.7,
        rippleBlur: 0.5,
        waveSpeed: 1,
        crustDetail: 1.7,
        vapourMotes: 0,
      },
      parts: {
        courseLine: { off: true },
        vapourMotes: { off: true },
        saltRim: {
          colors: ['#ff3030', '#ff8066', '#ff2020'],
          blend: 'add',
          glow: 1,
        },
        saltSheet: {
          colors: ['#320308', '#120103', '#7a0a14'],
        },
        shallowRipples: {
          colors: ['#ff5544', '#ff2424', '#cc0e16'],
          blend: 'add',
        },
      },
    },
  },
  source: 'transonic-vapour-cone/transonic-salt-lakebed-mirror',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
