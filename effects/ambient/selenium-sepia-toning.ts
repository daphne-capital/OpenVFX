import { bump, defineEffect, ease, fade, fall, keys, pulse, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { albumenPlate, toningCorners, windowLight } from '../../shapes/ambient-selenium-sepia-toning.ts';

type Params =
  | 'warmAmount'
  | 'shiftSpeed'
  | 'printGrain'
  | 'plateSize'
  | 'vignette'
  | 'beamAngle'
  | 'dustAmount'
  | 'glintAmount';

const UP = Math.PI / 2;
// Two seconds: 30 frames at 15 fps (toon) and 24 frames at 12 fps (pixel) for a stutter-free seamless loop.
const PERIOD = 2;
// Opening duration in seconds; standing looping layers take over seamlessly at OPEN.
const OPEN = 0.35;
// Release duration after stop(): the print warms cleanly out and retracts with zero ghosts.
const RELEASE = 0.55;

/** Clean release size curve: subtle final toning crest, then smooth collapse to 0 before the release ends. */
function plateCloseSize(flat: boolean): (e: number) => number {
  return (e) => {
    if (e < 0.12) return 1 + 0.05 * ease.out(e / 0.12);
    if (e >= 0.6) return 0;
    const s = 1.05 * (1 - ease.in((e - 0.12) / 0.48));
    return flat && s < 0.28 ? 0 : s;
  };
}

/** Shared builder for normal and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const warm = fx.p.warmAmount;
  const cycles = calm ? 0 : Math.round(fx.p.shiftSpeed);
  const grain = fx.p.printGrain;
  const plateR = fx.p.plateSize;
  const vignette = fx.p.vignette;
  const angle = fx.p.beamAngle;
  const n = fx.intensity;
  const k = Math.sqrt(n);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const softBoost = soft ? 1.38 : 1;

  const phase = fx.rand.next();
  // Leave generous quad margin (~0.24 uv) around the plate so corner mounts and their halos never touch the quad border.
  const halfW = 0.62;
  const halfH = 0.74;
  const innerHalfW = halfW - 0.1;
  const innerHalfH = halfH - 0.11;
  const plateQuad = plateR / halfH;
  const cornerSize = 0.16 + 0.04 * Math.min(1.5, vignette);
  const closeSize = plateCloseSize(flat);
  const shrinkOut = { size: keys([0, 1], [0.32, 0]) };

  const plateParams = { halfW, halfH, warm, cycles, grain, vignette, solid: flat ? 1 : 0, phase };
  const beamParams = { angle, cycles, warm, halfW: innerHalfW, halfH: innerHalfH, solid: flat ? 1 : 0, phase };
  const cornerParams = { halfW, halfH, corner: cornerSize, expand: 0, solid: flat ? 1 : 0 };

  // ---- Opening (0 .. OPEN): archival albumen print settles onto the sill, light shafts slide in, corners lock.
  const introScale = (u: number): number => 0.35 + 0.65 * ease.outCubic(u);
  fx.shape(albumenPlate, {
    name: 'plate',
    loop: false,
    dur: OPEN,
    size: (u) => plateQuad * introScale(u),
    color: 'secondary',
    color2: 'primary',
    color3: 'core',
    glow: soft ? 0.12 : 0,
    p: { ...plateParams, cycles: 0 },
  });
  fx.shape(windowLight, {
    name: 'lightBeam',
    loop: false,
    dur: OPEN,
    size: (u) => plateQuad * introScale(u),
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: soft ? 0.38 : 0,
    alpha: flat ? 1 : ramp(0.25, 1, ease.out),
    p: { ...beamParams, cycles: 0 },
  });
  fx.shape(toningCorners, {
    name: 'vignette',
    loop: false,
    dur: OPEN,
    size: (u) => plateQuad * introScale(u),
    color: 'accent',
    color2: 'secondary',
    color3: 'core',
    glow: soft ? 0.35 : 0,
    p: { ...cornerParams, expand: ramp(0.14, 0, ease.outCubic) },
  });

  if (soft) {
    fx.shape(glow, {
      name: 'lightBeam',
      loop: false,
      dur: 0.28,
      size: plateR * 1.15,
      color: 'accent',
      color2: 'core',
      glow: 0.85,
      alpha: ramp(0.35, 0, ease.out),
      p: { power: 1.8 },
    });
  }

  // ---- Standing hold (at: OPEN, seamless PERIOD loop): warm toning wave creeps across the grain under slanted sill light.
  fx.shape(albumenPlate, {
    name: 'plate',
    at: OPEN,
    size: plateQuad,
    color: 'secondary',
    color2: 'primary',
    color3: 'core',
    glow: soft ? 0.12 : 0,
    p: plateParams,
    close: { size: closeSize },
  });
  fx.shape(windowLight, {
    name: 'lightBeam',
    at: OPEN,
    size: plateQuad,
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: soft ? 0.38 : 0,
    p: beamParams,
    close: { size: closeSize },
  });
  fx.shape(toningCorners, {
    name: 'vignette',
    at: OPEN,
    size: plateQuad,
    color: 'accent',
    color2: 'secondary',
    color3: 'core',
    glow: soft ? 0.35 : 0,
    p: {
      ...cornerParams,
      expand: calm ? 0 : (u) => 0.025 * Math.sin(u * Math.PI * 2 * Math.max(1, cycles)),
    },
    close: { size: closeSize, p: { expand: ramp(0, 0.14, ease.out) } },
  });

  // Buoyant windowsill dust motes lifting clearly upward through the warm sunbeam (negative gravity = buoyancy).
  if (fx.p.dustAmount > 0) {
    const liftMult = calm ? 0.45 : 1;
    fx.sprites({
      name: 'dust',
      sprite: 'mote',
      rate: fx.p.dustAmount * n,
      life: [0.55, 1],
      from: { shape: 'box', w: plateR * 1.5, h: plateR * 1.4, at: [0, 0.15] },
      dir: UP,
      spread: 0.55,
      speed: [0.35 * liftMult, 0.85 * liftMult],
      gravity: -1.75 * liftMult,
      drag: 0.65,
      size: [0.072 * softBoost, 0.125 * softBoost],
      sizeOver: pix ? keys([0, 0.4], [0.2, 1], [0.75, 0.85], [1, 0]) : keys([0, 0.3], [0.22, 1], [1, 0.18]),
      alphaOver: pix ? undefined : fade(0.14, 0.35),
      wobble: calm ? undefined : { amp: 0.09, freq: 1.7 },
      color: ['core', 'accent', 'primary'],
      glow: 0.9,
      close: shrinkOut,
    });
  }

  // Silver-halide surface glints winking across the paper highlights and tiny settling flecks.
  if (fx.p.glintAmount > 0) {
    fx.sprites({
      name: 'glints',
      sprite: 'flare',
      rate: fx.p.glintAmount * 0.6 * n,
      life: [0.28, 0.5],
      from: { shape: 'box', w: plateR * 1.25, h: plateR * 1.45 },
      speed: [0.04, 0.18],
      drag: 3,
      size: [0.085 * softBoost, 0.145 * softBoost],
      sizeOver: bump(0.32),
      alphaOver: pix ? undefined : bump(0.32),
      spin: calm ? 0 : [-1.8, 1.8],
      color: ['core', 'accent', 'primary'],
      glow: 1,
      close: shrinkOut,
    });
    fx.sprites({
      name: 'glints',
      sprite: 'spark',
      rate: fx.p.glintAmount * 0.45 * n,
      life: [0.3, 0.5],
      from: { shape: 'box', w: plateR * 1.3, h: plateR * 1.2 },
      dir: -UP,
      spread: 1.2,
      speed: [calm ? 0.18 : 0.35, calm ? 0.42 : 0.85],
      gravity: 1.6,
      drag: 1.5,
      size: [0.05 * softBoost, 0.08 * softBoost],
      aspect: [1.4, 2.2],
      sizeOver: pix ? keys([0, 0.5], [0.2, 1], [1, 0]) : fall(0.35),
      alphaOver: pix ? undefined : fade(0.1, 0.4),
      color: ['core', 'primary', 'secondary'],
      glow: 0.8,
      close: shrinkOut,
    });
  }

  // Warm breathing windowsill light.
  const breathe = pulse(Math.max(1, cycles));
  fx.light({
    name: 'light',
    at: OPEN,
    pos: [0, 0.15],
    color: 'accent',
    intensity: (u) => 0.6 + (calm ? 0 : 0.25 * breathe(u)),
    radius: plateR * 3.2,
    close: { alpha: keys([0, 1], [0.18, 1.25], [0.68, 0]) },
  });

  // ---- Ending (when: 'stop'): archival corner brackets sweep cleanly outward and thin to 0; brief dust lift.
  fx.shape(toningCorners, {
    name: 'vignette',
    when: 'stop',
    dur: 0.26,
    size: plateQuad,
    color: 'core',
    color2: 'accent',
    color3: 'primary',
    glow: soft ? 0.9 : 0,
    alpha: flat ? 1 : fall(0.25, ease.out),
    p: {
      halfW,
      halfH,
      corner: ramp(cornerSize * 1.1, 0.01, ease.out),
      expand: ramp(0, 0.18, ease.outCubic),
      solid: flat ? 1 : 0,
    },
  });
  if (fx.p.dustAmount > 0) {
    fx.sprites({
      name: 'dust',
      when: 'stop',
      sprite: 'mote',
      count: Math.max(4, fx.p.dustAmount * 0.4) * k,
      emit: 0.06,
      life: [0.16, 0.28],
      from: { shape: 'box', w: plateR * 1.2, h: plateR * 1.3 },
      dir: UP,
      spread: 0.8,
      speed: [0.5, 1.2],
      gravity: -1.6,
      drag: 1.2,
      size: [0.06 * softBoost, 0.1 * softBoost],
      sizeOver: keys([0, 1], [0.6, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.4),
      color: ['core', 'accent', 'primary'],
      glow: 0.95,
    });
  }

  // Gentle darkroom/windowsill sound palette.
  fx.sound('sweep', { volume: 0.35, pitch: 0.9 });
  fx.sound('rain', { loop: true, volume: 0.22, pitch: 0.72 });
  fx.sound('sparkle', { when: 'stop', volume: 0.45, pitch: 1.1 });
}

export default defineEffect({
  id: 'ambient.selenium-sepia-toning',
  title: 'Selenium Sepia Toning',
  category: 'ambient',
  source: 'selenium-sepia-toning/albumen-grey-print-warming',
  use: 'An archival albumen print plate sits in slanted windowsill light as a warm toning cast creeps across its paper grain from highlights into shadows until cleared.',
  find: {
    en: [
      'selenium sepia toning',
      'albumen print',
      'vintage photo toning',
      'sepia warming',
      'archival paper grain',
      'darkroom print',
      'windowsill sunbeam',
      'photo vignette',
      'aged photograph',
    ],
    zh: ['硒调色棕褐化', '复古相纸调色', '蛋白相片泛黄', '暗房显影泛暖', '老照片暗角', '窗台光束微尘'],
  },
  events: ['ambient.dust', 'weather.fog'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.3,
  center: [0, 0.2],
  extentMax: 3.6,
  elemental: true,
  params: {
    warmAmount: {
      default: 1,
      min: 0.3,
      max: 1.8,
      about: 'Depth of the warm toning cast spreading from the paper highlights into the print shadows.',
    },
    shiftSpeed: {
      default: 1,
      min: 0,
      max: 3,
      about: 'Cycles of the slow toning wave and windowsill light drift per 2 s loop; 0 holds steady. Rounded to a whole number.',
    },
    printGrain: {
      default: 1,
      min: 0.2,
      max: 2,
      about: 'Coarseness and contrast of the silver-halide paper grain textured across the albumen print.',
    },
    plateSize: {
      default: 1.15,
      min: 0.65,
      max: 1.7,
      about: 'Half-size of the vintage albumen print plate and archival mount border, in units.',
    },
    vignette: {
      default: 0.85,
      min: 0.25,
      max: 1.6,
      about: 'How deeply the archival shadow border and photo-mount corner vignette creep inward across the sheet.',
    },
    beamAngle: {
      default: 0.55,
      min: -0.9,
      max: 0.9,
      about: 'Tilt angle of the slanted windowsill sunlight shafts falling across the print, in radians.',
    },
    dustAmount: {
      default: 16,
      min: 0,
      max: 36,
      about: 'Buoyant windowsill dust motes lifting upward through the warm light per second; 0 for none.',
    },
    glintAmount: {
      default: 10,
      min: 0,
      max: 26,
      about: 'Silver-halide surface glints and settling paper flecks per second; 0 for none.',
    },
  },
  variants: {
    sepiaSun: {
      about: 'Warm golden-brown sepia print soaking in strong afternoon windowsill light with rich paper grain.',
      colors: ['#e8b878', '#4a2b14', '#ffe29a'],
      params: { warmAmount: 1.65, printGrain: 1.45, beamAngle: 0.72, dustAmount: 26 },
    },
    seleniumPlum: {
      about: 'Cool silver-plum selenium bath tone with deep creeping shadow vignette and fine metallic glints.',
      colors: ['#c7b8d6', '#33203d', '#ff9cd6'],
      params: { vignette: 1.45, warmAmount: 1.2, printGrain: 0.7, glintAmount: 22 },
      speed: 0.75,
    },
    cyanotype: {
      about: 'Prussian-blue architectural blueprint sheet under crisp slanted light with no floating dust.',
      colors: ['#4fa3ff', '#0c274d', '#d9f2ff'],
      params: { plateSize: 1.35, beamAngle: -0.6, dustAmount: 0, vignette: 0.55 },
      parts: { dust: { off: true } },
    },
    fadedAlbumen: {
      about: 'A small, softly aged ivory cabinet card with heavy coarse paper grain and quiet steady light.',
      colors: ['#ede0c8', '#756450', '#fff8eb'],
      params: { plateSize: 0.8, printGrain: 1.9, shiftSpeed: 0, vignette: 1.25, dustAmount: 8, glintAmount: 4 },
      volume: 0.5,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
