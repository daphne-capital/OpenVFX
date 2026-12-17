import { clamp01, defineEffect, ease, fade, keys, lerp, TAU } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { bobbingLightPool, cobbleBed, cobbleCastShadow } from '../../shapes/light-cobble-bob-shadow.ts';

type Params =
  | 'sway'
  | 'bobHeight'
  | 'poolRadius'
  | 'cobbleSize'
  | 'shadowBars'
  | 'shadowReach'
  | 'flicker'
  | 'motes';

// Two seconds: exact whole frames in both toon (30 at 15 fps) and pixel (24 at 12 fps).
const PERIOD = 2;
const OPEN = 0.3;
const RELEASE = 0.5;

/** Clean geometric closing curve reaching 0 well before release ends so flat themes never leave ghosts. */
function closeShut(e: number): number {
  if (e >= 0.58) return 0;
  const v = 1 - ease.in(e / 0.58);
  return v < 0.08 ? 0 : v;
}

/** Shared choreography for normal and reduced-motion (calm) modes. */
function make(fx: Fx<Params>, calm: boolean): void {
  const { sway, bobHeight, poolRadius, cobbleSize, shadowBars, shadowReach, flicker, motes } = fx.p;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const lightBg = fx.look.backdrop === 'light';
  const chunk = fx.look.chunk;
  const n = fx.intensity;
  const k = Math.sqrt(n);

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  // Seeded base lantern angle so each play has its own street orientation.
  const baseAngle = fx.rand.range(-0.45, 0.45);
  const swayAmp = (calm ? 0.16 : 1) * sway * 0.56;
  const bobAmp = (calm ? 0.08 : 1) * Math.min(0.42, bobHeight * 0.4);

  // Walking lantern figure-8 motion: side-to-side swing at 1 cycle/period, footstep bob at 2 cycles/period.
  const lxAt = (u: number): number => Math.sin(u * TAU) * swayAmp;
  const lyAt = (u: number): number => Math.cos(u * TAU * 2) * swayAmp * 0.34;
  const lzAt = (u: number): number => Math.max(0.24, bobHeight + Math.sin(u * TAU * 2 - 0.5) * bobAmp);
  const swingAt = (u: number): number => baseAngle + Math.sin(u * TAU) * (calm ? 0.12 : 0.62 * (0.45 + sway * 0.55));

  // Two-harmonic periodic flame flicker (0 at u=0 and u=1, exact seamless loop).
  const flickAt = (u: number): number => {
    if (flicker <= 0.001) return 0;
    const wave = 0.62 * Math.sin(u * TAU * 3) + 0.38 * Math.sin(u * TAU * 5);
    return (calm ? 0.35 : 1) * flicker * wave;
  };

  // Smooth opening scale curve matching u=0 of the looping phase.
  const introScale = (u: number): number => 0.2 + 0.8 * ease.outCubic(u);
  const lx0 = lxAt(0);
  const ly0 = lyAt(0);
  const lz0 = lzAt(0);
  const swing0 = swingAt(0);

  const bedW = poolRadius * 1.12;
  const bedH = poolRadius * 0.88;
  const bars = Math.max(2, Math.round(shadowBars));

  const shapeClose = { size: closeShut };
  const rayClose = { size: keys([0, 1], [0.5, 0]), alpha: keys([0, 1], [0.5, 0]) };
  const moteClose = { size: keys([0, 1], [0.34, 0]) };

  // ---- 1. Cobblestone pavement bed (object part: games with their own floor can set objects: false)
  fx.shape(cobbleBed, {
    name: 'cobbles',
    loop: false,
    dur: OPEN,
    space: 'ground',
    pos: [0, 0],
    size: [(u) => bedW * introScale(u), (u) => bedH * introScale(u)],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: 0,
    p: { radius: poolRadius, cobble: cobbleSize, lx: lx0, ly: ly0, lz: lz0, flick: 0, scale: 1 },
    close: shapeClose,
  });
  fx.shape(cobbleBed, {
    name: 'cobbles',
    at: OPEN,
    space: 'ground',
    pos: [0, 0],
    size: [bedW, bedH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: 0,
    p: { radius: poolRadius, cobble: cobbleSize, lx: lxAt, ly: lyAt, lz: lzAt, flick: flickAt, scale: 1 },
    close: shapeClose,
  });

  // ---- 2. Bobbing warm lamplight pool shifting and breathing across the ground
  const poolW = poolRadius * 1.06;
  const poolH = poolRadius * 0.84;
  fx.shape(bobbingLightPool, {
    name: 'lightPool',
    loop: false,
    dur: OPEN,
    space: 'ground',
    pos: [0, 0],
    size: [(u) => poolW * introScale(u), (u) => poolH * introScale(u)],
    color: 'primary',
    color2: hot('lightPool'),
    color3: 'accent',
    alpha: soft ? (u) => ease.out(u) * (lightBg ? 0.78 : 0.92) : 1,
    glow: soft && !lightBg ? 0.65 : 0,
    p: { radius: poolRadius, lx: lx0, ly: ly0, lz: lz0, flick: 0, scale: 1 },
    close: shapeClose,
  });
  fx.shape(bobbingLightPool, {
    name: 'lightPool',
    at: OPEN,
    space: 'ground',
    pos: [0, 0],
    size: [poolW, poolH],
    color: 'primary',
    color2: hot('lightPool'),
    color3: 'accent',
    alpha: soft ? (u) => clamp01((0.86 + 0.14 * flickAt(u)) * (lightBg ? 0.82 : 0.95)) : 1,
    glow: soft && !lightBg ? 0.7 : 0,
    p: { radius: poolRadius, lx: lxAt, ly: lyAt, lz: lzAt, flick: flickAt, scale: 1 },
    close: shapeClose,
  });

  // Dynamic bobbing point light for 3D / lit hosts.
  fx.light({
    name: 'lightPool',
    at: OPEN,
    pos: [0, 0],
    color: 'primary',
    radius: poolRadius * 1.65,
    intensity: (u) => clamp01(0.72 + 0.25 * flickAt(u) + (1.1 - lzAt(u)) * 0.22) * n,
    close: { alpha: keys([0, 1], [0.55, 0]) },
  });

  // ---- 3. Grazing lamplight rays sweeping across the cobbles underneath the cast shadows
  const rayWidth = (0.068 + 0.02 * poolRadius) * (flat ? Math.min(chunk, 1.2) : 1) * k;
  const rayLen = poolRadius * (0.62 + 0.14 * clamp01(shadowReach / 1.65));
  for (let i = 0; i < 3; i += 1) {
    const slotAngle = baseAngle + (i + 0.5) * (TAU / 3);
    fx.ribbon({
      name: 'lightRays',
      at: OPEN,
      space: 'ground',
      path: (s, u): Vec2 => {
        const lx = lxAt(u);
        const ly = lyAt(u);
        const ang = slotAngle + (swingAt(u) - baseAngle) + Math.sin(s * Math.PI) * 0.12;
        const reach = lerp(0.14, rayLen * (0.86 + 0.18 * flickAt(u)), s);
        const rx = lx + Math.cos(ang) * reach;
        const ry = (ly + Math.sin(ang) * reach) * 0.78;
        return [rx, ry];
      },
      width: (u) => rayWidth * (0.85 + 0.25 * Math.abs(flickAt(u))),
      taper: (s) => Math.sin(s * Math.PI) * (1 - s * 0.35),
      color: own('lightRays') ? ['primary', 'accent'] : ['core', 'primary', 'accent'],
      alpha: flat ? 1 : (u) => clamp01((0.52 + 0.22 * flickAt(u)) * (lightBg ? 0.65 : 0.92)),
      glow: soft && !lightBg ? 0.72 : 0,
      segments: 12,
      close: rayClose,
    });
  }

  // ---- 4. Moving cast shadows: swinging lantern-cage spokes & lengthening bearer shadow slicing cleanly over cobbles & rays
  fx.shape(cobbleCastShadow, {
    name: 'castShadow',
    loop: false,
    dur: OPEN,
    space: 'ground',
    pos: [0, 0],
    size: [(u) => bedW * introScale(u), (u) => bedH * introScale(u)],
    color: 'secondary',
    color2: 'accent',
    glow: 0,
    alpha: soft ? (u) => ease.out(u) : 1,
    p: {
      radius: poolRadius, cobble: cobbleSize,
      lx: lx0, ly: ly0, lz: lz0, swing: swing0, bars, reach: shadowReach, scale: 1,
    },
    close: shapeClose,
  });
  fx.shape(cobbleCastShadow, {
    name: 'castShadow',
    at: OPEN,
    space: 'ground',
    pos: [0, 0],
    size: [bedW, bedH],
    color: 'secondary',
    color2: 'accent',
    glow: 0,
    alpha: 1,
    p: {
      radius: poolRadius, cobble: cobbleSize,
      lx: lxAt, ly: lyAt, lz: lzAt, swing: swingAt, bars, reach: shadowReach, scale: 1,
    },
    close: shapeClose,
  });

  // ---- 5. Night-air dust motes rising in the warm lantern beam & cobble specks settling under gravity
  if (motes > 0) {
    const rate = motes * (calm ? 0.5 : 1) * n;
    const sz = (0.055 + 0.015 * poolRadius) * k;
    const moteSizeOver = pix
      ? keys([0, 0.45], [0.22, 1], [0.74, 0.8], [1, 0])
      : keys([0, 0.25], [0.22, 1], [0.76, 0.78], [1, 0]);

    // Buoyant warm dust drifting upward in the bobbing light (max life 1.0 s divides PERIOD 2 s).
    fx.sprites({
      name: 'streetMotes',
      sprite: 'mote',
      rate: rate * 0.68,
      life: [0.5, 1.0],
      from: { shape: 'disc', r: poolRadius * 0.58, at: [0, 0.05] },
      dir: Math.PI / 2,
      spread: 1.4,
      speed: [0.18, 0.52],
      gravity: calm ? -0.45 : -1.15,
      drag: 0.9,
      wobble: calm ? undefined : { amp: 0.1, freq: 1.5 },
      size: [sz * 0.75, sz * 1.3],
      sizeOver: moteSizeOver,
      alphaOver: pix ? undefined : fade(0.14, 0.34),
      color: own('streetMotes') ? ['primary', 'accent'] : ['core', 'accent', 'primary'],
      glow: soft && !lightBg ? 0.82 : 0,
      close: moteClose,
    });

    // Fine night-alley specks / mist glints settling under real downward gravity (max life 0.5 s divides PERIOD 2 s).
    fx.sprites({
      name: 'streetMotes',
      sprite: 'flare',
      rate: rate * 0.32,
      life: [0.25, 0.5],
      from: { shape: 'box', w: poolRadius * 1.1, h: poolRadius * 0.55, at: [0, 0.35] },
      dir: -Math.PI / 2,
      spread: 1.1,
      speed: [0.15, 0.48],
      gravity: calm ? 0.8 : 2.1,
      drag: 1.0,
      size: [sz * 0.7, sz * 1.15],
      sizeOver: moteSizeOver,
      alphaOver: pix ? undefined : fade(0.12, 0.32),
      color: ['accent', 'primary', 'secondary'],
      glow: soft && !lightBg ? 0.62 : 0,
      close: moteClose,
    });

    // Brief lamp-snuff wisp burst on stop() (ends cleanly inside RELEASE).
    fx.sprites({
      name: 'streetMotes',
      when: 'stop',
      sprite: 'mote',
      count: Math.max(4, Math.round(motes * 0.4 * n)),
      emit: 0.06,
      life: [0.14, 0.24],
      from: { shape: 'disc', r: poolRadius * 0.28, at: [0, 0.08] },
      dir: Math.PI / 2,
      spread: 1.1,
      speed: [0.6, 1.3],
      gravity: -1.3,
      drag: 1.4,
      size: [sz * 0.8, sz * 1.25],
      sizeOver: keys([0, 1], [0.68, 0.82], [1, 0]),
      alphaOver: pix ? undefined : fade(0.06, 0.26),
      color: ['core', 'primary', 'accent'],
      glow: soft && !lightBg ? 0.7 : 0,
    });
  }

  // Quiet rhythmic street-lantern ambience and soft douse sound on stop().
  fx.sound('whoosh', { at: 0.04, volume: 0.24, pitch: 0.82 });
  fx.sound('charge', { loop: true, volume: 0.16, pitch: 0.65 });
  fx.sound('sparkle', { when: 'stop', volume: 0.3, pitch: 0.88 });
}

export default defineEffect({
  id: 'light.cobble-bob-shadow',
  title: 'Bobbing cobble shadow',
  category: 'light',
  use: 'A swinging lantern bobs over uneven cobblestones, sweeping stretching shadows and raking highlights across the stones; place it on the ground or pass objects: false for your own floor.',
  find: {
    en: [
      'bobbing light shadow on cobbles',
      'bobbing light shadow',
      'cobblestone shadow',
      'swinging lantern shadow',
      'lantern on cobbles',
      'walking lantern light',
      'cobble lamplight',
      'moving street shadow',
      'streetlamp sway',
    ],
    zh: [
      '鹅卵石晃动光影',
      '石板路灯影',
      '提灯晃动阴影',
      '摇晃路灯光影',
      '鹅卵石灯光阴影',
      '走动灯笼影子',
    ],
  },
  events: ['ambient.fireflies', 'ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  attack: OPEN,
  release: RELEASE,
  extent: 2.35,
  center: [0, 0.05],
  extentMax: 3.6,
  kind: 'shadow',
  objects: ['cobbles'],
  elemental: true,
  params: {
    sway: {
      default: 0.75, min: 0.15, max: 1.35,
      about: 'How wide the bobbing lantern swings side-to-side across the cobblestones, in units.',
    },
    bobHeight: {
      default: 0.9, min: 0.35, max: 1.55,
      about: 'Height of the virtual light above the cobbles: lower throws longer, harsher raking shadows; higher widens the pool.',
    },
    poolRadius: {
      default: 1.75, min: 1.05, max: 2.55,
      about: 'Radius of the lit cobblestone patch and bobbing lamplight pool, in units.',
    },
    cobbleSize: {
      default: 0.46, min: 0.24, max: 0.72,
      about: 'Size of individual cobblestones in units: 0.24 for tight alley setts, 0.72 for broad plaza flagstones.',
    },
    shadowBars: {
      default: 4, min: 2, max: 7,
      about: 'Number of radial lantern-cage shadow bars sweeping across the cobbles. Rounded to a whole number.',
    },
    shadowReach: {
      default: 1.0, min: 0.4, max: 1.65,
      about: 'Length and boldness of the cast shadows stretching outward from the bobbing light.',
    },
    flicker: {
      default: 0.35, min: 0, max: 0.85,
      about: 'How strongly the lantern flame flickers and breathes as it bobs; 0 holds a steady lamp.',
    },
    motes: {
      default: 12, min: 0, max: 28,
      about: 'Night-air dust motes and warm lantern specks drifting through the bobbing beam per second; 0 for none.',
    },
  },
  variants: {
    amberWatch: {
      about: 'A warm amber watchman lantern swinging low over tight dark alley cobbles with long dramatic shadows.',
      colors: ['#ffb347', '#2b1e3d', '#ffe899'],
      params: { sway: 0.95, bobHeight: 0.62, cobbleSize: 0.3, shadowReach: 1.4, flicker: 0.48 },
    },
    gaslightMist: {
      about: 'A cool teal-cyan streetlamp swaying high over broad damp plaza flagstones with heavy drifting mist motes.',
      colors: ['#63e6e2', '#1b3552', '#d9fff8'],
      params: { sway: 0.45, bobHeight: 1.38, poolRadius: 2.2, cobbleSize: 0.64, shadowBars: 6, motes: 24 },
    },
    torchAlley: {
      about: 'A brisk, low crimson-gold torch bobbing fast with vivid flame flicker and sweeping shadow bars, rays off.',
      colors: ['#ff5e3a', '#3d1528', '#ffd966'],
      speed: 1.35,
      params: { bobHeight: 0.42, sway: 1.15, shadowBars: 3, shadowReach: 1.55, flicker: 0.8 },
      parts: { lightRays: { off: true } },
    },
    overlayOnly: {
      about: 'Bare violet-silver bobbing lamplight and sweeping cast shadows meant to project onto a game floor.',
      colors: ['#9e8cff', '#201842', '#e4dcff'],
      params: { poolRadius: 2.0, shadowBars: 5, shadowReach: 1.25 },
      parts: { cobbles: { off: true }, streetMotes: { off: true } },
    },
    dropLampCage: {
      about: 'Warm tungsten drop-lamp pool throwing crisp, swaying radial wire-cage shadows with subtle workshop dust.',
      colors: ['#ffcf5c', '#141926', '#fff2b8'],
      speed: 0.82,
      glow: 1.15,
      params: { sway: 1.05, bobHeight: 0.58, poolRadius: 2.15, shadowBars: 6, shadowReach: 1.55, flicker: 0.08, motes: 8 },
      parts: { cobbles: { off: true } },
    },
    snowLantern: {
      about: 'Swinging iron lantern casting cool blue shadows across bright snow with warm glow and drifting winter motes.',
      colors: ['#eef8ff', '#284a80', '#cde8ff'],
      speed: 0.78,
      glow: 1.15,
      params: { sway: 0.88, bobHeight: 0.78, poolRadius: 2.25, shadowBars: 4, shadowReach: 1.35, flicker: 0.22, motes: 22 },
      parts: {
        cobbles: { off: true },
        lightPool: { brightness: 1.2 },
        castShadow: { colors: ['#7ba4d4', '#214075', '#4c73a8'] },
        lightRays: { colors: ['#ffd57a', '#6b94c7', '#fff2cc'] },
        streetMotes: { colors: ['#f0f9ff', '#9ec5e8', '#ffffff'] },
      },
    },
    warmLanternBloom: {
      about: 'Warm amber-gold lantern glow with rich mahogany shadows slowly expanding and breathing outward without cobbles.',
      colors: ['#ff7a18', '#52170a', '#ffc145'],
      speed: 0.65,
      glow: 1.25,
      params: { sway: 0.15, bobHeight: 0.52, poolRadius: 2.45, shadowBars: 5, shadowReach: 1.62, flicker: 0.42, motes: 14 },
      parts: {
        cobbles: { off: true },
        lightPool: { brightness: 1.1, saturation: 1.35 },
        castShadow: { colors: ['#8a3014', '#54180a', '#b84214'] },
      },
    },
    deckShadowSweep: {
      about: 'A long, dark raking shadow sweeping slowly across an open ship deck under pale overcast light, with cobbles and motes off.',
      colors: ['#c4d4e6', '#070b14', '#dce8f5'],
      speed: 0.62,
      glow: 0,
      stretch: [1.28, 0.74],
      params: { sway: 1.32, bobHeight: 0.36, poolRadius: 2.35, cobbleSize: 0.72, shadowBars: 2, shadowReach: 1.65, flicker: 0, motes: 0 },
      parts: {
        cobbles: { off: true },
        lightRays: { off: true },
        streetMotes: { off: true },
        lightPool: { colors: ['#cad9eb', '#6a7f99', '#e2ecf7'], brightness: 0.92, saturation: 0.22 },
        castShadow: { colors: ['#101826', '#05080f', '#0d1522'], brightness: 0.68 },
      },
    },
    swingingDeckLamp: {
      about: 'A swinging lamp sweeps a warm oval of light and long blue-black shadows across a ship deck.',
      colors: ['#ffb457', '#102136', '#fff1be'],
      speed: 0.58,
      glow: 0.85,
      stretch: [1.12, 0.76],
      params: { sway: 1.32, bobHeight: 0.72, poolRadius: 1.95, shadowBars: 2, shadowReach: 1.44, flicker: 0.12, motes: 0 },
      parts: {
        cobbles: { off: true },
        lightRays: { off: true },
        lightPool: { colors: ['#ffaf36', '#b25219', '#ffe290'], brightness: 1.3, saturation: 1.4 },
        castShadow: { colors: ['#26354b', '#061124', '#1c2a42'] },
      },
    },
    sledSnowLights: {
      about: 'Low warm amber sled lamps gliding briskly over snow, throwing long cobalt-blue snow shadows and wind-blown ice motes.',
      colors: ['#ffcf54', '#123878', '#d4f0ff'],
      speed: 1.22,
      glow: 1.35,
      stretch: [1.26, 0.82],
      params: { sway: 0.52, bobHeight: 0.42, poolRadius: 2.25, cobbleSize: 0.68, shadowBars: 3, shadowReach: 1.58, flicker: 0.1, motes: 26 },
      parts: {
        cobbles: { off: true },
        lightPool: { colors: ['#ffd257', '#5a9be0', '#d8f2ff'], brightness: 1.15, saturation: 1.35 },
        castShadow: { colors: ['#285fa8', '#0d295c', '#4b86cc'] },
        lightRays: { colors: ['#ffe899', '#ffb830', '#fff8db'], brightness: 1.35, saturation: 1.3 },
        streetMotes: { colors: ['#edf8ff', '#a8d8fa', '#ffffff'] },
      },
    },
    dimGreyStreetlight: {
      about: 'A dim, overcast grey street light swaying slowly over muted slate cobblestones with long charcoal shadows and sparse mist.',
      colors: ['#9aa1ab', '#1c2026', '#cbd1d9'],
      speed: 0.72,
      glow: 0.35,
      params: { sway: 1.12, bobHeight: 1.04, poolRadius: 2.08, cobbleSize: 0.54, shadowBars: 3, shadowReach: 1.4, flicker: 0.24, motes: 9 },
      parts: {
        cobbles: { colors: ['#525862', '#1f232b', '#6f7682'], brightness: 0.78, saturation: 0.12 },
        lightPool: { colors: ['#a6acb6', '#383d47', '#d2d7e0'], brightness: 0.94, saturation: 0.1 },
        castShadow: { colors: ['#161a20', '#0a0c10', '#282d36'], brightness: 0.82 },
        lightRays: { colors: ['#b2b8c2', '#525863', '#d4d9e1'], brightness: 0.76, saturation: 0.1 },
        streetMotes: { colors: ['#bcc2cc', '#686e78', '#e0e4eb'], saturation: 0.08 },
      },
    },
    caveShadowShift: {
      about: 'A moving torchlight sweeps a warm ochre pool and long shifting dark cavern shadows across an open cave floor.',
      colors: ['#f0b262', '#16111c', '#ffe9bd'],
      speed: 0.66,
      glow: 0.92,
      stretch: [1.18, 0.82],
      params: { sway: 1.32, bobHeight: 0.36, poolRadius: 2.38, shadowBars: 3, shadowReach: 1.65, flicker: 0.52, motes: 12 },
      parts: {
        cobbles: { off: true },
        lightRays: { off: true },
        lightPool: { colors: ['#f2b668', '#6b472d', '#ffebc2'], brightness: 1.22, saturation: 1.05 },
        castShadow: { colors: ['#18121c', '#060409', '#2b2230'], brightness: 0.7 },
        streetMotes: { colors: ['#edd4aa', '#8c7456', '#fff3d9'] },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
