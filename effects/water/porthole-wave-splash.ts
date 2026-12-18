import { bump, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx, Paint } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { glassRefract, impactCrest, portholeRing, spraySheet } from '../../shapes/water-porthole-wave-splash.ts';

type Params = 'portholeSize' | 'sheetWidth' | 'streakSpeed' | 'glassBlur' | 'rivulets' | 'streaks' | 'droplets' | 'foam';

const DOWN = -Math.PI / 2;
const DURATION = 1.05;
const ATTACK = 0.14;

/** Shared builder for full wave-slap impact and reduced-motion stillness (`calm`). */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.portholeSize;
  const fan = fx.p.sheetWidth;
  const spd = fx.p.streakSpeed;
  const blur = fx.p.glassBlur;
  const rivs = Math.round(fx.p.rivulets);
  const n = fx.intensity;
  const k = Math.sqrt(n);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const lightBg = fx.look.backdrop === 'light';
  const chunk = fx.look.chunk;

  const portholeQuad = R * 1.24;
  const glassQuad = R * 1.22;
  const ringThick = Math.max(0.16 * Math.min(chunk, 1.38), pix ? 0.175 : 0);

  const flatCutoff = (v: number, minV: number): number => (v < minV ? 0 : v);
  const shapeAlpha = flat ? 1 : keys([0, 0], [0.06, 1], [0.68, 0.92], [0.92, 0]);
  // Shared porthole opening/closing scale so water sheet & slap crest stay hermetically sealed inside the bezel.
  const portholeScale = (u: number): number => {
    const s = u < 0.14 ? 0.55 + 0.45 * ease.outBack(u / 0.14) : u < 0.68 ? 1 : Math.max(0, 1 - ease.inCubic((u - 0.68) / 0.24));
    return flat ? flatCutoff(s, 0.36) : s;
  };

  const streakPaint: Paint = lightBg ? 'primary' : ['core', 'primary'];
  const dropPaint: Paint = 'secondary';
  const foamPaint: Paint = lightBg ? 'accent' : ['core', 'accent'];

  const fallSize = pix ? keys([0, 0.5], [0.16, 1], [0.76, 0.82], [1, 0]) : keys([0, 0.35], [0.16, 1], [0.76, 0.8], [1, 0.16]);
  const fallAlpha = pix ? undefined : fade(0.08, 0.32);

  // ---- 1. Refractive deck-light glass warp (`sheet`, active when host provides sceneImage and not calm)
  if (!calm) {
    fx.post(glassRefract, {
      name: 'sheet',
      anchored: true,
      dur: DURATION * 0.9,
      alpha: keys([0, 0], [0.1, 1], [0.64, 0.8], [1, 0]),
      fallback: 'none',
      p: {
        radius: R * 0.9,
        slide: (u) => 0.72 - (1.28 + 0.45 * spd) * ease.outCubic(u),
        blur,
        rivulets: rivs,
      },
    });
  }

  // ---- 2. Soft deck-light refraction glow behind the wet glass (`slap`, soft themes only)
  if (soft) {
    fx.shape(glow, {
      name: 'slap',
      dur: DURATION * 0.84,
      pos: (u) => [0.06 * ease.out(u), 0.18 * R - 0.36 * R * ease.outCubic(u)],
      size: R * (0.94 + 0.18 * blur),
      color: 'accent',
      color2: 'core',
      glow: 0.85,
      alpha: keys([0, 0], [0.12, 0.36 * Math.min(blur, 1.5)], [0.5, 0.24], [0.92, 0]),
      p: { power: 1.75 },
    });
  }

  // ---- 3. Slapping bow-spray sheet and organic draining runnels clipped inside the glass (`sheet`)
  fx.shape(spraySheet, {
    name: 'sheet',
    dur: DURATION * 0.9,
    size: (u) => glassQuad * portholeScale(u),
    color: 'primary',
    color2: 'accent',
    color3: 'core',
    glow: 0.82,
    alpha: shapeAlpha,
    p: {
      glassR: 0.71,
      // Slaps onto upper glass then slides steadily down off the bottom rim, faster at higher streakSpeed.
      slide: (u) => 0.68 - (1.25 + 0.42 * spd) * (calm ? u : ease.outCubic(u)),
      fan,
      thick: (u) => {
        const s = u < 0.16 ? 0.24 + 0.76 * ease.outExpo(u / 0.16) : u < 0.56 ? 1 - 0.16 * ((u - 0.16) / 0.4) : Math.max(0, 0.84 * (1 - ease.inCubic((u - 0.56) / 0.34)));
        const t = 0.64 * s;
        return flat ? flatCutoff(t, 0.1) : t;
      },
      rivulets: rivs,
      blur,
      bloom: 0.85,
    },
  });

  // ---- 4. Curved wave-slap breaking crest clipped cleanly inside the porthole pane (`slap`)
  fx.shape(impactCrest, {
    name: 'slap',
    dur: DURATION * 0.48,
    size: (u) => glassQuad * portholeScale(u * (0.48 / 0.9)),
    color: 'accent',
    color2: 'primary',
    color3: 'core',
    glow: 0.92,
    alpha: flat ? 1 : keys([0, 0], [0.1, 1], [0.46, 0.86], [0.92, 0]),
    p: {
      glassR: 0.72,
      radius: (u) => 0.22 + 0.76 * ease.outCubic(u),
      spread: fan,
      width: (u) => {
        const w = 0.18 * (1 - ease.in(Math.max(0, (u - 0.18) / 0.76))) * Math.min(chunk, 1.35);
        return flat ? flatCutoff(w, 0.032) : w;
      },
      bloom: 0.9,
    },
  });

  // ---- 5. Round riveted ship's cabin porthole bezel (`porthole`) framing the wet glass
  // On flat themes keep the collar solid width while shrinking out cleanly (no skinny dashed hairline at tail).
  fx.shape(portholeRing, {
    name: 'porthole',
    dur: DURATION * 0.9,
    size: (u) => portholeQuad * portholeScale(u),
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: 0.72,
    alpha: shapeAlpha,
    p: {
      radius: 0.78,
      width: flat ? ringThick : (u) => ringThick * (u < 0.72 ? 1 : Math.max(0, 1 - (u - 0.72) / 0.22)),
      rivets: 8,
      bloom: 0.75,
    },
  });

  // Refracted deck light pulse paired with `slap`.
  fx.light({
    name: 'slap',
    dur: DURATION * 0.74,
    color: 'accent',
    intensity: keys([0, 0.2], [0.12, 1.35], [0.6, 0.65], [1, 0]),
    radius: R * 2.4 + 1.0,
  });

  // ---- 6. Fast diagonal/downward water streaks (`streaks`) racing down the glass under real gravity
  if (fx.p.streaks > 0) {
    fx.sprites({
      name: 'streaks',
      at: 0.04,
      sprite: 'spark',
      count: Math.max(3, fx.p.streaks * k),
      emit: 0.2,
      life: [0.3, 0.54],
      from: { shape: 'box', w: R * (0.95 + 0.35 * fan), h: R * 0.65, at: [-0.08 * R, 0.34 * R] },
      dir: DOWN + 0.22,
      spread: 0.48,
      speed: [0.65 * spd, 1.55 * spd],
      gravity: 4.8 * spd,
      drag: 0.85,
      size: [0.055, 0.09],
      aspect: pix ? [1.6, 2.5] : [2.4, 4.2],
      rot: 'velocity',
      sizeOver: fallSize,
      alphaOver: fallAlpha,
      color: streakPaint,
      glow: 0.88,
    });
  }

  // ---- 7. Salt-water beads (`droplets`) flung off the slap and rolling downward under real gravity
  if (fx.p.droplets > 0) {
    fx.sprites({
      name: 'droplets',
      at: 0.03,
      sprite: 'mote',
      count: Math.max(3, fx.p.droplets * k),
      emit: 0.2,
      life: [0.36, 0.64],
      from: { shape: 'ring', r: R * 0.72, at: [-0.06 * R, 0.12 * R] },
      dir: DOWN + 0.25,
      spread: 2.3,
      speed: [0.75 * spd, 1.85 * spd],
      gravity: 5.2 * spd,
      drag: 0.48,
      size: [0.068, 0.118],
      sizeOver: fallSize,
      alphaOver: fallAlpha,
      color: dropPaint,
      glow: 0.78,
    });
  }

  // ---- 8. Frothy bow-spray mist and glints (`foam`) bursting around the porthole rim
  if (fx.p.foam > 0) {
    fx.sprites({
      name: 'foam',
      at: 0.02,
      sprite: 'puff',
      count: Math.max(2, fx.p.foam * 0.6 * k),
      emit: 0.15,
      life: [0.32, 0.54],
      from: { shape: 'arc', r: R * 0.82, a0: 0.3, a1: 2.8 },
      speed: [0.85, 1.85],
      gravity: 2.8,
      drag: 2.0,
      size: [0.11, 0.19],
      sizeOver: bump(0.28),
      alphaOver: fallAlpha,
      color: foamPaint,
      glow: 0.72,
    });
    fx.sprites({
      name: 'foam',
      at: 0.05,
      sprite: 'flare',
      count: Math.max(2, fx.p.foam * 0.45 * k),
      emit: 0.18,
      life: [0.28, 0.5],
      from: { shape: 'disc', r: R * 0.78 },
      speed: [0.35, 0.95],
      gravity: 1.6,
      drag: 1.2,
      size: [0.085, 0.15],
      sizeOver: pix ? keys([0, 0.4], [0.25, 1], [0.75, 0.85], [1, 0]) : bump(0.38),
      alphaOver: pix ? undefined : bump(0.38),
      spin: calm ? 0 : [-3, 3],
      color: foamPaint,
      glow: 0.95,
    });
  }

  // ---- Audio & subtle hull wave thud
  fx.sound('whoosh', { volume: 0.75, pitch: 0.85 });
  fx.sound('pop', { at: 0.02, volume: 0.45, pitch: 0.92 });
  fx.sound('rain', { at: 0.06, volume: 0.5, pitch: 1.12 });
  if (!calm) {
    fx.feel({ shake: 0.11, zoom: 0.015 });
  }
}

export default defineEffect({
  id: 'water.porthole-wave-splash',
  title: 'Cabin Porthole Splash',
  source: 'porthole-wave-splash/bow-spray-sheet-on-cabin-glass',
  category: 'water',
  kind: 'drops',
  objects: ['porthole'],
  use: 'A breaking bow wave slaps across a round cabin porthole: play over a window or screen centre as a salt-water fan refracts the scene behind it and streams down the glass.',
  find: {
    en: [
      'cabin porthole splash',
      'porthole wave splash',
      'bow spray',
      'water splash on glass',
      'window splash',
      'sea spray',
      'porthole',
      'ship window',
      'water streaks',
      'rain on glass',
    ],
    zh: ['舷窗水花', '浪花拍窗', '船窗飞沫', '玻璃水痕', '海水飞溅', '船舱舷窗', '水帘'],
  },
  events: ['water.splash', 'hit.light', 'land'],
  timing: 'once',
  duration: DURATION,
  attack: ATTACK,
  extent: 2.4,
  center: [0, -0.15],
  extentMax: 3.7,
  elemental: true,
  needs: ['scene-image'],
  params: {
    portholeSize: {
      default: 1.35,
      min: 0.85,
      max: 2.05,
      about: 'Radius of the round riveted cabin porthole bezel and glass pane, in units.',
    },
    sheetWidth: {
      default: 1,
      min: 0.4,
      max: 1.75,
      about: 'Width and spread of the fan-shaped bow spray sheet slapping across the glass.',
    },
    streakSpeed: {
      default: 1,
      min: 0.45,
      max: 1.9,
      about: 'How fast the water sheet, rivulets and glass streaks slide down the porthole pane.',
    },
    glassBlur: {
      default: 1,
      min: 0.25,
      max: 2,
      about: 'Strength of the refractive wave ripple bending deck lights behind the wet glass.',
    },
    rivulets: {
      default: 6,
      min: 3,
      max: 10,
      about: 'Number of draining water channels streaming down the porthole pane; rounded to a whole number.',
    },
    streaks: {
      default: 16,
      min: 0,
      max: 36,
      about: 'Fast diagonal water streaks sliding down the porthole glass; 0 for none.',
    },
    droplets: {
      default: 16,
      min: 0,
      max: 36,
      about: 'Salt-water beads flung from the wave slap and rolling downward past the rim; 0 for none.',
    },
    foam: {
      default: 12,
      min: 0,
      max: 28,
      about: 'Frothy bow-spray mist puffs and glints bursting around the porthole; 0 for none.',
    },
  },
  variants: {
    stormSquall: {
      about: 'A heavy gale wave slamming across a wide steel porthole with surging foam, fast streaks and thick spray.',
      colors: ['#47d7ff', '#1e426e', '#d6faff'],
      params: { portholeSize: 1.75, sheetWidth: 1.65, streakSpeed: 1.6, streaks: 32, droplets: 30, foam: 24 },
      shake: 1.8,
    },
    brassHarbour: {
      about: 'Warm golden harbour lights refracting through gentle bow spray on a polished brass cabin window.',
      colors: ['#5ce1e6', '#c98a2c', '#ffe38a'],
      params: { sheetWidth: 0.85, streakSpeed: 0.75, glassBlur: 1.5, foam: 10 },
      speed: 0.85,
    },
    nightPhosphor: {
      about: 'Bioluminescent teal-indigo sea spray glowing across dark glass with vivid refractive trails and no foam.',
      colors: ['#26ffe6', '#162c6e', '#8cffba'],
      params: { glassBlur: 1.85, rivulets: 9, streaks: 28, foam: 0 },
      parts: { foam: { off: true } },
    },
    lightMisting: {
      about: 'A brisk, narrow flick of fine sea mist on a small hatch porthole with light droplets.',
      params: { portholeSize: 0.95, sheetWidth: 0.55, streakSpeed: 1.35, streaks: 8, droplets: 8, foam: 6 },
      speed: 1.25,
      volume: 0.65,
      shake: 0.4,
    },
    crimsonBeacon: {
      about: 'A red deck warning lamp bending dramatically through heavy splashing water sheets in rough seas.',
      colors: ['#ff5e6c', '#6e1c2a', '#ffd27a'],
      params: { sheetWidth: 1.5, glassBlur: 1.9, rivulets: 8, droplets: 26, foam: 20 },
    },
    glassLightSplash: {
      about: 'A luminous glass globe cracking open in a bright flash and spilling golden light streaks and icy glints.',
      colors: ['#ffe082', '#9eeeff', '#fff9e6'],
      glow: 1.45,
      speed: 1.25,
      shake: 0.7,
      params: { portholeSize: 1.3, sheetWidth: 1.6, streakSpeed: 1.45, glassBlur: 1.85, streaks: 36, droplets: 34, foam: 28 },
      parts: {
        porthole: { off: true },
        sheet: { off: true },
        slap: { glow: 1.5, size: 1.05 },
        streaks: { size: 1.25, glow: 1.4 },
        droplets: { size: 1.1, glow: 1.35 },
        foam: { size: 1.45, glow: 1.5 },
      },
    },
    underwaterRefraction: {
      about: 'A broad turquoise wave bends the underwater view as tiny suspended motes drift through its wake.',
      colors: ['#168dae', '#9ae9ef', '#53e7d8'],
      stretch: [1.5, 0.6],
      glow: 0.75,
      shake: 0,
      volume: 0.15,
      lift: 1.6,
      params: { portholeSize: 1.78, sheetWidth: 1.5, streakSpeed: 0.5, glassBlur: 1.9, rivulets: 8, streaks: 0, droplets: 15, foam: 0 },
      parts: {
        porthole: { off: true },
        slap: { off: true },
        sheet: { opacity: 0.46 },
        droplets: { size: 0.68, opacity: 0.76 },
      },
    },
    windblownSeaSpray: {
      about: 'A curling ocean wave crest whipping frothy sea spray, foam mist and salt droplets sideways in the wind.',
      colors: ['#9ef0ff', '#2a8fbf', '#ffffff'],
      wind: 8.5,
      lift: 4.2,
      stretch: [1.35, 0.85],
      params: { portholeSize: 1.25, sheetWidth: 1.65, streakSpeed: 0.95, streaks: 36, droplets: 34, foam: 28 },
      parts: {
        porthole: { off: true },
        sheet: { off: true },
        slap: { rotation: 2.9, offset: [-0.2, -0.05], size: 1.05, opacity: 0.85 },
        foam: { size: 1.45, glow: 1.15 },
        streaks: { size: 1.15 },
        droplets: { size: 1.15 },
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
