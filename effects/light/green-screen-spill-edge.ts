import { clamp01, defineEffect, ease, fade, keys, lerp, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { cycBatten, cycCloth, cycSpill } from '../../shapes/light-green-screen-spill-edge.ts';

type Params =
  | 'clothSag'
  | 'windRipple'
  | 'sheenWidth'
  | 'clothWidth'
  | 'clothHeight'
  | 'rippleCycles'
  | 'motes'
  | 'glints';

// 2 seconds: a whole number of frames at both 15 fps (toon: 30) and 12 fps (pixel: 24), so the loop never stutters.
const PERIOD = 2;
const GROW = 0.28;
const RELEASE = 0.6;

/** Late shrink-out for the batten and rolled-up cloth so the cloth stays full-width while rolling up first, then shuts cleanly with no hairline scrap. */
function closeLate(e: number): number {
  if (e < 0.5) return 1;
  if (e >= 0.74) return 0;
  const v = 1 - ease.in((e - 0.5) / 0.24);
  return v < 0.18 ? 0 : v;
}

/** Shared builder for full and reduced-motion versions so they stay in sync. */
function make(fx: Fx<Params>, calm: boolean): void {
  const sag = fx.p.clothSag;
  const ripple = fx.p.windRipple * (calm ? 0.25 : 1);
  const sheen = fx.p.sheenWidth;
  const width = fx.p.clothWidth;
  const height = fx.p.clothHeight;
  const cycles = calm ? 1 : Math.round(fx.p.rippleCycles);
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const lightBg = fx.look.backdrop === 'light';

  // Single-colour part overrides use primary/good in place of core so they keep the requested hue.
  const hot = (part: string, fallback: Role = 'primary'): Role => (fx.recoloured(part, true) ? fallback : 'core');
  // Unrecoloured, a green-screen cyc is studio chroma green (`good`); recoloured plays and elements shift it cleanly.
  const clothRole: Role = 'good';

  // Quad sizing keeps the cloth inside [-0.72, 0.72] of its quad so neither ink nor halo clips the border.
  const quadW = width / 1.32;
  const quadH = height / 1.36;
  const battenY = height * 0.54;
  const floorY = -height * 0.45;
  const phase = fx.rand.next() * TAU;
  const breathe = pulse(cycles);

  const closeRibbonSize = keys([0, 1], [0.42, 0], [1, 0]);
  const closeRibbonAlpha = keys([0, 1], [0.34, 1], [0.44, 0], [1, 0]);
  const closeParticles = { size: keys([0, 1], [0.34, 0]) };
  const introAlpha = flat ? 1 : keys([0, 0.48], [0.16, 1], [1, 1]);

  // ---- 1. Studio floor chroma spill pool beneath the hanging cyc hem (space: 'ground').
  fx.shape(cycSpill, {
    name: 'spill',
    loop: false,
    dur: GROW,
    space: 'ground',
    pos: [0, floorY],
    size: [(u) => quadW * 1.04 * (0.28 + 0.72 * ease.outCubic(u)), (u) => quadW * 0.28 * (0.28 + 0.72 * ease.outCubic(u))],
    color: clothRole,
    color2: 'secondary',
    color3: 'accent',
    alpha: introAlpha,
    glow: lightBg ? 0.08 : 0.42,
    p: { radius: 0.74, pulse: 0, bloom: soft && !lightBg ? 1 : 0 },
  });
  fx.shape(cycSpill, {
    name: 'spill',
    at: GROW,
    space: 'ground',
    pos: [0, floorY],
    size: [quadW * 1.04, quadW * 0.28],
    color: clothRole,
    color2: 'secondary',
    color3: 'accent',
    alpha: flat ? 1 : (u) => 0.76 + 0.18 * breathe(u),
    glow: lightBg ? 0.08 : 0.42,
    p: { radius: 0.74, pulse: breathe, bloom: soft && !lightBg ? 1 : 0 },
    close: { size: keys([0, 1], [0.58, 0], [1, 0]) },
  });

  // ---- 2. Hanging cyc cloth: unrolls smoothly from the batten on open, ripples continuously, rolls back up on stop().
  const clothParams = {
    sag,
    ripple,
    sheen,
    cycles,
    phase,
    bloom: soft && !lightBg ? 1 : 0,
  };
  fx.shape(cycCloth, {
    name: 'cloth',
    loop: false,
    dur: GROW,
    pos: [0, 0],
    size: [quadW, quadH],
    color: clothRole,
    color2: 'secondary',
    color3: 'accent',
    alpha: introAlpha,
    glow: lightBg ? 0.08 : 0.34,
    p: { ...clothParams, cycles: 0, unroll: ramp(0.14, 1, ease.outCubic) },
  });
  fx.shape(cycCloth, {
    name: 'cloth',
    at: GROW,
    pos: [0, 0],
    size: [quadW, quadH],
    color: clothRole,
    color2: 'secondary',
    color3: 'accent',
    alpha: flat ? 1 : 0.96,
    glow: lightBg ? 0.08 : 0.34,
    p: { ...clothParams, unroll: 1 },
    close: {
      size: closeLate,
      alpha: flat ? 1 : keys([0, 1], [0.52, 1], [0.74, 0], [1, 0]),
      p: { unroll: (e) => clamp01(1 - ease.inOut(Math.min(1, e / 0.56))) },
    },
  });

  // ---- 3. Spill-edge light ribbons hugging the left and right billowing cloth edges, carrying moving rig-light bands.
  // They close smoothly during the first 42% of release while the cloth is still full-width so they never float detached.
  const sheenHot = hot('sheen');
  const makeSpillRibbon = (side: -1 | 1) => {
    const edgePath = (s: number, u: number): readonly [number, number] => {
      const y = lerp(battenY - 0.08, floorY + 0.02, s);
      const waveAngle = phase + u * TAU * cycles;
      const billow = Math.sin(s * 7.5 - waveAngle) * ripple * 0.095 * Math.min(1, s / 0.45);
      const centerShift = Math.sin(s * 5.2 - waveAngle) * ripple * 0.055 * s;
      const halfW = (0.66 + 0.06 * s * s + billow * (0.45 + 0.55 * Math.sin(lerp(0.68, -0.68, s) * 5 - waveAngle * 0.5))) * quadW;
      return [centerShift * quadW + side * halfW, y];
    };
    const ribbonW = Math.max(0.065, 0.075 + sheen * 0.14);
    fx.ribbon({
      name: 'sheen',
      at: GROW,
      path: edgePath,
      head: 1,
      tail: 0,
      width: (u) => ribbonW * (0.82 + 0.24 * breathe(u)),
      taper: (s) => Math.sin(Math.pow(s, 0.85) * Math.PI) * (1 - 0.3 * s),
      color: ['accent', sheenHot, clothRole],
      alpha: flat ? 1 : (u) => 0.72 + 0.22 * breathe(u),
      glow: lightBg ? 0.18 : 0.88,
      segments: 24,
      close: { size: closeRibbonSize, alpha: closeRibbonAlpha },
    });
  };
  makeSpillRibbon(-1);
  makeSpillRibbon(1);

  // ---- 4. Overhead steel batten and studio rig lamps across the top edge.
  const battenH = Math.max(0.24, height * 0.15);
  fx.shape(cycBatten, {
    name: 'batten',
    loop: false,
    dur: GROW,
    pos: [0, battenY],
    size: [(u) => quadW * 1.02 * (0.4 + 0.6 * ease.outBack(u)), battenH],
    color: 'secondary',
    color2: 'primary',
    color3: hot('batten'),
    alpha: introAlpha,
    glow: lightBg ? 0.12 : 0.55,
    p: { pulse: ramp(0.2, 0.5), bloom: soft && !lightBg ? 1 : 0 },
  });
  fx.shape(cycBatten, {
    name: 'batten',
    at: GROW,
    pos: [0, battenY],
    size: [quadW * 1.02, battenH],
    color: 'secondary',
    color2: 'primary',
    color3: hot('batten'),
    alpha: flat ? 1 : 0.98,
    glow: lightBg ? 0.12 : 0.55,
    p: { pulse: breathe, bloom: soft && !lightBg ? 1 : 0 },
    close: { size: closeLate, alpha: flat ? 1 : keys([0, 1], [0.52, 1], [0.74, 0], [1, 0]) },
  });

  // ---- 5. Studio dust motes drifting downward & gently across the cloth under real gravity (longest life 1 s divides PERIOD = 2 s).
  const moteRate = fx.p.motes * fx.intensity;
  const moteSize = pix
    ? keys([0, 0.55], [0.16, 1], [0.76, 0.8], [0.95, 0], [1, 0])
    : keys([0, 0.35], [0.16, 1], [0.76, 0.82], [1, 0.15]);
  const moteAlpha = pix ? undefined : fade(0.14, 0.32);

  if (moteRate > 0) {
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      rate: moteRate,
      life: [0.65, 1.0],
      from: { shape: 'box', w: width * 1.05, h: height * 0.42, at: [0, height * 0.24] },
      dir: -Math.PI * 0.42,
      spread: 0.7,
      speed: calm ? [0.18, 0.42] : [0.35, 0.85],
      gravity: 1.45,
      drag: 0.8,
      wobble: calm ? undefined : { amp: 0.08 * ripple, freq: 1.0 },
      size: [0.055, 0.105],
      sizeOver: moteSize,
      alphaOver: moteAlpha,
      color: ['accent', clothRole, 'secondary'],
      glow: lightBg ? 0.14 : 0.85,
      close: closeParticles,
    });
  }

  // ---- 6. Rig-light glints twinkling along the illuminated cloth crests & batten lamps (longest life 0.5 s divides PERIOD = 2 s).
  const glintRate = fx.p.glints * fx.intensity;
  if (glintRate > 0) {
    const glintHot = hot('glints');
    fx.sprites({
      name: 'glints',
      sprite: 'flare',
      rate: glintRate,
      life: [0.32, 0.5],
      from: { shape: 'box', w: width * 0.92, h: height * 0.65, at: [0, height * 0.14] },
      dir: Math.PI * 0.5,
      spread: 0.9,
      speed: calm ? [0.1, 0.25] : [0.22, 0.52],
      gravity: -0.65,
      drag: 1.6,
      size: [0.075, 0.135],
      sizeOver: pix ? keys([0, 0.6], [0.22, 1], [0.75, 0.78], [1, 0]) : keys([0, 0.25], [0.22, 1], [0.7, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fade(0.15, 0.35),
      rot: [-0.6, 0.6],
      spin: [-2.2, 2.2],
      color: [glintHot, 'accent', clothRole],
      glow: lightBg ? 0.2 : 1,
      close: closeParticles,
    });
  }

  // ---- 7. Closing wrap-up burst: a soft gust of final studio motes lifting out as the rig shuts down.
  if (moteRate > 0) {
    fx.sprites({
      name: 'motes',
      when: 'stop',
      sprite: 'mote',
      count: Math.max(4, Math.round(fx.p.motes * 0.45 * k)),
      emit: 0.08,
      life: [0.2, 0.28],
      from: { shape: 'box', w: width * 0.8, h: height * 0.28, at: [0, 0.05] },
      dir: -Math.PI * 0.5,
      spread: 1.1,
      speed: [0.6, 1.4],
      gravity: 1.8,
      drag: 1.5,
      size: [0.055, 0.095],
      sizeOver: keys([0, 1], [0.65, 0.82], [0.95, 0], [1, 0]),
      alphaOver: pix ? undefined : fade(0.08, 0.35),
      color: ['accent', clothRole],
      glow: lightBg ? 0.14 : 0.8,
    });
  }

  // ---- 8. Dynamic studio chroma spill light & ambient rig audio.
  fx.light({
    name: 'light',
    loop: false,
    dur: GROW,
    pos: [0, 0.15],
    color: clothRole,
    intensity: ramp(0.25, 1.0 * k, ease.out),
    radius: Math.max(2.6, width * 1.45),
  });
  fx.light({
    name: 'light',
    at: GROW,
    pos: [0, 0.15],
    color: clothRole,
    intensity: (u) => (0.88 + 0.24 * breathe(u)) * k,
    radius: Math.max(2.6, width * 1.45),
    close: { alpha: keys([0, 1], [0.8, 0]) },
  });

  fx.sound('whoosh', { loop: false, volume: 0.45, pitch: 0.92 });
  fx.sound('rain', { loop: true, volume: 0.26, pitch: 0.78 });
  fx.sound('sweep', { when: 'stop', volume: 0.42, pitch: 0.84 });
}

export default defineEffect({
  id: 'light.green-screen-spill-edge',
  title: 'Green Screen Spill Edge',
  category: 'light',
  kind: 'strips',
  objects: ['cloth', 'batten'],
  use: 'A hanging studio green-screen cyc cloth ripples continuously under a floor fan while overhead rig lamps cast rolling sheen bands and chroma spill light onto the floor until stopped.',
  find: {
    en: ['green screen', 'cyc cloth', 'studio backdrop', 'chroma spill', 'spill edge', 'stage curtain', 'studio lights', 'fan ripple'],
    zh: ['绿幕', '摄影棚幕布', '溢色光', '边缘反光', '舞台灯带', '布料波动'],
  },
  events: ['ambient.dust', 'weather.fog'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: GROW,
  extent: 2.05,
  // At clothWidth 3.1, clothHeight 3.0, windRipple 1.15:
  // batten/cloth/spill span ±2.4 horizontally and ±2.2 vertically, with drifting motes up to ~2.7.
  extentMax: 2.95,
  elemental: true,
  source: 'green-screen-spill-edge/cyc-cloth-ripple-hang',
  params: {
    clothSag: {
      default: 0.34,
      min: 0.05,
      max: 0.78,
      about: 'How deeply the top edge of the cyc cloth sags between its steel batten clamps.',
    },
    windRipple: {
      default: 0.58,
      min: 0.1,
      max: 1.15,
      about: 'Amplitude of the fan-driven billows rippling down the hanging cloth edges and folds.',
    },
    sheenWidth: {
      default: 0.44,
      min: 0.14,
      max: 0.82,
      about: 'Width of the luminous rig-light sheen bands rolling down the cloth folds.',
    },
    clothWidth: {
      default: 2.0,
      min: 1.15,
      max: 3.1,
      about: 'Width in units of the hanging cyc cloth and overhead steel batten.',
    },
    clothHeight: {
      default: 2.1,
      min: 1.25,
      max: 3.0,
      about: 'Drop height in units of the cyc cloth from the overhead batten to the studio floor.',
    },
    rippleCycles: {
      default: 2,
      min: 1,
      max: 4,
      about: 'Number of ripple wave cycles travelling down the cloth per 2 s loop; rounded to a whole number.',
    },
    motes: {
      default: 14,
      min: 0,
      max: 34,
      about: 'Studio dust motes drifting through the rig light per second; 0 for none.',
    },
    glints: {
      default: 7,
      min: 0,
      max: 18,
      about: 'Rig-light specular glints twinkling along the batten and fold crests per second; 0 for none.',
    },
  },
  variants: {
    blueScreen: {
      about: 'A classic cinema blue-screen cyc: cobalt drape with cyan rig sheen, taut hang and calm studio air.',
      colors: ['#2563eb', '#1e3a8a', '#38bdf8'],
      params: { clothSag: 0.14, windRipple: 0.34, sheenWidth: 0.5, motes: 8 },
    },
    galeFan: {
      about: 'A high-output studio wind fan: deep billows, rapid four-cycle ripples, broad lime sheen bands and swirling dust.',
      colors: ['#16a34a', '#14532d', '#84cc16'],
      params: { windRipple: 1.1, rippleCycles: 4, clothSag: 0.64, sheenWidth: 0.72, motes: 32, glints: 14 },
    },
    workLight: {
      about: 'A quiet amber-and-slate rigging check: narrow cyc drop, subtle ripples, no floor spill pool and no dust motes.',
      colors: ['#d97706', '#334155', '#f59e0b'],
      speed: 0.76,
      params: { clothWidth: 1.45, windRipple: 0.25, sheenWidth: 0.26, motes: 0, glints: 5 },
      parts: { spill: { off: true } },
    },
    greenVioletCurtain: {
      about: 'Bands of violet light ripple down a floating green curtain.',
      colors: ['#08ff48', '#5500a1', '#c720ff'],
      glow: 1.6,
      params: {
        clothWidth: 2.9, clothHeight: 2.65, clothSag: 0.16, windRipple: 1.05,
        rippleCycles: 1, sheenWidth: 0.66, motes: 0, glints: 4,
      },
      parts: { batten: { off: true }, spill: { off: true }, sheen: { colors: ['#bc52ff'] } },
    },
    soundstageWide: {
      about: 'A wide teal-and-magenta soundstage backdrop: broad hanging cyc with bright magenta sheen bands and lively rig glints.',
      colors: ['#0d9488', '#312e81', '#ec4899'],
      params: { clothWidth: 2.8, clothHeight: 2.5, sheenWidth: 0.68, glints: 16 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
