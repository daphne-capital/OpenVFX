import { clamp01, defineEffect, ease, fade, keys, pulse, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { hangingCloudTowel, valleyRainPool } from '../../shapes/water-rain-wringing-towels.ts';

type Params =
  | 'sagDepth'
  | 'waterWeight'
  | 'sheenLevel'
  | 'towelSpan'
  | 'poolRadius'
  | 'sway'
  | 'drops'
  | 'mist';

// Two seconds: exact whole number of frames in both 15 fps (toon) and 12 fps (pixel) for seamless looping.
const PERIOD = 2;
const GROW = 0.28;
const RELEASE = 0.56;

/** Closing shrink curve for the hanging towel and valley puddle: fades cleanly to 0 before release finishes. */
function closeCloth(flat: boolean): (e: number) => number {
  return (e) => {
    const v = 1 - ease.in(clamp01((e - 0.14) / 0.66));
    return flat && v < 0.22 ? 0 : v;
  };
}

/** Shared builder for standard and reduced-motion versions so both stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const sag = fx.p.sagDepth;
  const weight = fx.p.waterWeight;
  const sheen = fx.p.sheenLevel;
  const span = fx.p.towelSpan;
  const poolR = fx.p.poolRadius;
  const sway = calm ? fx.p.sway * 0.25 : fx.p.sway;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const lightBg = fx.look.backdrop === 'light';

  const phase = fx.rand.next();
  const rippleWaves = calm ? 1 : 2;
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  const closeShape = { size: closeCloth(flat) };
  const closeRibbon = { size: keys([0, 1], [0.46, 0]), alpha: keys([0, 1], [0.36, 1], [0.48, 0]) };
  const shrinkOut = { size: keys([0, 1], [0.34, 0]) };

  // Towel geometry anchors (fx.shape size is half-extent [rx, ry] mapping uv [-1,1] to [pos +/- rx, pos +/- ry]).
  const towelY = 0.46;
  const clothHalfW = span * 0.72;
  const towelRx = clothHalfW / 0.78;
  const towelRy = 0.90 + 0.22 * sag;
  const pegY = towelY + 0.78 * towelRy;
  const botLocalCenter = -0.02 - (0.34 + 0.56 * sag) * 0.96;
  const bellyY = towelY + botLocalCenter * towelRy;
  const lineHalf = clothHalfW * 1.24;

  // ---- 1. Valley rain-catch puddle with concentric expanding ripples beneath the dripping sag belly.
  const poolW = (poolR / 0.84) * 1.12;
  const poolH = (poolR / 0.84) * 0.40;
  const poolPos: [number, number] = [0, -1.06];
  fx.shape(valleyRainPool, {
    name: 'valleyPool',
    loop: false,
    dur: GROW,
    space: 'ground',
    pos: poolPos,
    size: [(u) => poolW * (0.35 + 0.65 * ease.outBack(u)), (u) => poolH * (0.35 + 0.65 * ease.outBack(u))],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: (u) => (u < 1 ? 1 : 0),
    glow: soft && !lightBg ? 0.22 : 0,
    p: { radius: 0.84, waves: 1, sheen, phase },
  });
  fx.shape(valleyRainPool, {
    name: 'valleyPool',
    at: GROW,
    space: 'ground',
    pos: poolPos,
    size: [poolW, poolH],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft && !lightBg ? 0.24 : 0,
    p: { radius: 0.84, waves: rippleWaves, sheen, phase },
    close: closeShape,
  });

  // ---- 2. Taut sky clothesline strung cleanly through and past both ridge pegs supporting the cloud-towel.
  const linePath = (s: number, u: number): [number, number] => {
    const t = clamp01(s);
    const x = -lineHalf + lineHalf * 2 * t;
    const dip = Math.sin(t * Math.PI) * (0.06 + 0.08 * sag) * (1 + 0.06 * Math.cos(u * TAU * 2));
    return [x, pegY + 0.02 - dip];
  };
  fx.ribbon({
    name: 'clothesline',
    loop: false,
    dur: GROW,
    path: (s) => linePath(s, 0),
    head: (u) => ease.outCubic(u),
    tail: 0,
    width: 0.068,
    taper: (s) => 0.45 + 0.55 * Math.sin(clamp01(s) * Math.PI) ** 0.35,
    color: own('clothesline') ? ['secondary', 'primary'] : ['secondary', 'accent', 'secondary'],
    alpha: (u) => (u < 1 ? (flat ? 1 : 0.92) : 0),
    glow: soft && !lightBg ? 0.26 : 0,
    segments: 26,
  });
  fx.ribbon({
    name: 'clothesline',
    at: GROW,
    path: linePath,
    head: 1,
    tail: 0,
    width: 0.068,
    taper: (s) => 0.45 + 0.55 * Math.sin(clamp01(s) * Math.PI) ** 0.35,
    color: own('clothesline') ? ['secondary', 'primary'] : ['secondary', 'accent', 'secondary'],
    alpha: flat ? 1 : 0.9,
    glow: soft && !lightBg ? 0.26 : 0,
    segments: 26,
    close: closeRibbon,
  });

  // ---- 3. Hanging water-logged cloud-towel pinned at two corners and bowing low under its rain load.
  fx.shape(hangingCloudTowel, {
    name: 'towelSheet',
    loop: false,
    dur: GROW,
    pos: [0, towelY],
    size: [
      (u) => towelRx * (0.45 + 0.55 * ease.outBack(u)),
      (u) => towelRy * (0.45 + 0.55 * ease.outBack(u)),
    ],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: (u) => (u < 1 ? 1 : 0),
    glow: soft && !lightBg ? 0.24 : 0,
    p: { sag, weight, sheen, sway: 0 },
  });
  fx.shape(hangingCloudTowel, {
    name: 'towelSheet',
    at: GROW,
    pos: [0, towelY],
    size: [towelRx, towelRy],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft && !lightBg ? 0.26 : 0,
    p: { sag, weight, sheen, sway },
    close: closeShape,
  });

  // ---- 4. Luminous wet-fabric sheen ribbon flush along the heavy bowed bottom hem of the soaked towel.
  const sheenPath = (s: number, u: number): [number, number] => {
    const t = clamp01(s);
    const nx = -0.78 + 1.56 * t;
    const bell = Math.max(0, 1 - nx * nx) ** 1.18;
    const breath = 0.5 + 0.5 * Math.cos(u * TAU * 2);
    const sagPull = (0.34 + 0.56 * sag) * (0.9 + 0.12 * breath);
    const localY = -0.02 - sagPull * bell + 0.03;
    const swayX = Math.sin(u * TAU) * sway * 0.22 * (0.68 - localY) * towelRx;
    return [nx * clothHalfW + swayX, towelY + localY * towelRy];
  };
  fx.ribbon({
    name: 'wetSheen',
    at: GROW,
    path: sheenPath,
    head: 1,
    tail: 0,
    width: (u) => (0.07 + 0.10 * sheen) * (0.82 + 0.24 * Math.cos(u * TAU * 2)),
    taper: (s) => Math.sin(clamp01(s) * Math.PI) ** 0.65,
    color: own('wetSheen') ? ['primary', 'secondary'] : ['accent', hot('wetSheen'), 'accent'],
    alpha: flat ? 1 : 0.74 + 0.22 * sheen,
    glow: soft ? (lightBg ? 0.24 : 0.78) : 0.14,
    segments: 28,
    close: closeRibbon,
  });

  // ---- 5. Heavy glistening raindrops streaming from the bowed water belly into the valley puddle + splash crown.
  const dropRate = fx.p.drops * (0.55 + 0.6 * weight) * fx.intensity;
  if (dropRate > 0) {
    fx.sprites({
      name: 'rainDrops',
      sprite: 'drop',
      rate: dropRate,
      // Max life 0.5 divides PERIOD (2) cleanly and lands directly in the valley puddle.
      life: [0.24, 0.5],
      from: {
        shape: 'line',
        from: [-span * 0.3, bellyY + 0.06],
        to: [span * 0.3, bellyY + 0.06],
      },
      dir: -Math.PI * 0.5,
      spread: 0.2,
      speed: [0.75, 1.55],
      // Strong downward gravity so drops accelerate like real heavy rain and respond to game gravity, wind and floor options.
      gravity: 6.2,
      drag: 0.35,
      size: [0.09 + 0.038 * weight, 0.155 + 0.055 * weight],
      rot: 'velocity',
      sizeOver: pix ? keys([0, 0.5], [0.14, 1], [0.78, 0.88], [1, 0]) : keys([0, 0.35], [0.14, 1], [0.82, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fade(0.06, 0.26),
      color: own('rainDrops') ? ['primary', 'secondary'] : [hot('rainDrops'), 'accent', 'primary'],
      glow: soft ? (lightBg ? 0.24 : 0.78) : 0.15,
      close: shrinkOut,
    });
    // Crisp splash-crown droplets popping off the valley puddle surface where the rain stream lands.
    fx.sprites({
      name: 'rainDrops',
      sprite: 'drop',
      rate: dropRate * 0.55,
      life: [0.18, 0.36],
      from: {
        shape: 'line',
        from: [-poolR * 0.42, poolPos[1] + 0.06],
        to: [poolR * 0.42, poolPos[1] + 0.06],
      },
      dir: Math.PI * 0.5,
      spread: 1.5,
      speed: [0.65, 1.35],
      gravity: 5.8,
      drag: 1.1,
      size: [0.058, 0.105],
      rot: 'velocity',
      sizeOver: keys([0, 0.5], [0.2, 1], [0.75, 0.72], [1, 0]),
      alphaOver: pix ? undefined : fade(0.08, 0.32),
      color: own('rainDrops') ? ['primary', 'secondary'] : [hot('rainDrops'), 'accent'],
      glow: soft ? (lightBg ? 0.22 : 0.72) : 0.14,
      close: shrinkOut,
    });
    // Final wring-release raindrop burst on stop() settling into the valley puddle.
    fx.sprites({
      name: 'rainDrops',
      when: 'stop',
      sprite: 'drop',
      count: Math.max(6, Math.round(fx.p.drops * 0.45 * k)),
      emit: 0.1,
      life: [0.2, 0.34],
      from: {
        shape: 'line',
        from: [-span * 0.26, bellyY + 0.04],
        to: [span * 0.26, bellyY + 0.04],
      },
      dir: -Math.PI * 0.5,
      spread: 0.32,
      speed: [0.75, 1.5],
      gravity: 6.2,
      drag: 0.45,
      size: [0.085, 0.14],
      rot: 'velocity',
      sizeOver: keys([0, 1], [0.74, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.06, 0.3),
      color: own('rainDrops') ? ['primary', 'secondary'] : [hot('rainDrops'), 'accent'],
      glow: soft ? (lightBg ? 0.2 : 0.68) : 0.12,
    });
  }

  // ---- 6. Soft damp cloud-mist puffs curling off the soaked folds of the hanging towel.
  const mistRate = fx.p.mist * fx.intensity;
  if (mistRate > 0) {
    fx.sprites({
      name: 'dampMist',
      sprite: 'puff',
      rate: mistRate,
      life: [0.28, 0.5],
      from: {
        shape: 'line',
        from: [-span * 0.44, towelY - 0.18],
        to: [span * 0.44, towelY - 0.18],
      },
      dir: -Math.PI * 0.5,
      spread: 1.55,
      speed: [0.35, 0.85],
      gravity: 0.9,
      drag: 2.1,
      size: [0.15, 0.30],
      rot: [-1.4, 1.4],
      spin: calm ? 0 : [-1.8, 1.8],
      sizeOver: pix ? keys([0, 0.5], [0.2, 1], [0.74, 0.8], [1, 0]) : keys([0, 0.35], [0.22, 1], [0.74, 0.72], [1, 0]),
      alphaOver: pix ? undefined : (u) => fade(0.16, 0.42)(u) * 0.78,
      color: own('dampMist') ? ['primary', 'secondary'] : ['primary', 'secondary', 'accent'],
      glow: soft && !lightBg ? 0.24 : 0,
      close: shrinkOut,
    });
  }

  // ---- 7. Soft diffuse overcast-sheen sky light glowing across the damp towel and valley pool.
  const sheenBeat = pulse(2);
  fx.light({
    name: 'light',
    at: GROW,
    pos: [0, towelY - 0.18],
    color: 'accent',
    intensity: (u) => (0.35 + 0.45 * sheen) * (0.72 + 0.28 * sheenBeat(u)),
    radius: span * 0.85 + poolR,
    close: { alpha: keys([0, 1], [0.64, 0]) },
  });

  // ---- 8. Cloth billow on open, steady rain-patter loop, and soft settle pop on stop.
  fx.sound('whoosh', { volume: 0.36, pitch: 0.82 });
  fx.sound('rain', { loop: true, volume: 0.34, pitch: 0.88 + 0.16 * weight });
  fx.sound('pop', { when: 'stop', volume: 0.34, pitch: 0.95 });
}

export default defineEffect({
  id: 'water.rain-wringing-towels',
  title: 'Rain Wringing Towels',
  category: 'water',
  kind: 'drops',
  objects: ['clothesline', 'towelSheet'],
  use: 'A giant cloud-towel hangs on a clothesline between two ridges, bowing low under a darkening load of rainwater while wet sheen spreads across the cloth and heavy drops stream into a rippling valley puddle.',
  find: {
    en: ['cloud towel', 'rain towel', 'clothesline', 'wringing rain', 'sagging cloud', 'wet cloth', 'rain puddle', 'drip', 'monsoon'],
    zh: ['拧雨云巾', '云朵毛巾', '晾衣云布', '雨水垂坠', '滴雨涟漪', '湿润云幕'],
  },
  events: ['weather.rain', 'weather.storm', 'weather.fog'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: GROW,
  extent: 2.35,
  center: [0, -0.06],
  // At towelSpan 2.85, poolRadius 1.55, sagDepth 1.0 and sway 0.45 together, the clothesline, towel and valley pool reach ~2.9 units from center.
  extentMax: 3.35,
  elemental: true,
  params: {
    sagDepth: { default: 0.58, min: 0.12, max: 1.0, about: 'How deeply the water-logged middle of the cloud-towel bows downward toward the valley.' },
    waterWeight: { default: 0.68, min: 0.15, max: 1.0, about: 'How heavily soaked and darkened the central water bulge grows inside the hanging cloth.' },
    sheenLevel: { default: 0.72, min: 0.15, max: 1.0, about: 'Brightness of the wet sheen waves spreading outward across the damp fabric and puddle.' },
    towelSpan: { default: 2.2, min: 1.4, max: 2.85, about: 'Width of the hanging cloud-towel strung across the sky clothesline, in units.' },
    poolRadius: { default: 1.05, min: 0.6, max: 1.55, about: 'Radius of the rippling rain-catch puddle on the valley floor beneath the sag, in units.' },
    sway: { default: 0.18, min: 0.04, max: 0.45, about: 'Gentle wind sway rocking the soaked cloud-towel along the line.' },
    drops: { default: 30, min: 0, max: 56, about: 'Heavy raindrops detaching from the bowed towel belly per second; 0 for none.' },
    mist: { default: 14, min: 0, max: 34, about: 'Damp cloud-mist puffs curling off the wet towel folds per second; 0 for none.' },
  },
  variants: {
    stormBelly: {
      about: 'A heavy thunderhead cloud-towel bowed low with deep slate-violet water load, pouring dense rain into a wide valley puddle.',
      colors: ['#8ea8cc', '#25314a', '#a8f0ff', '#f0fbff'],
      params: { sagDepth: 0.96, waterWeight: 0.98, drops: 52, mist: 28, poolRadius: 1.48 },
    },
    sunlitLinen: {
      about: 'A warm golden-hour clothesline sheet drying in a breezy sky: shallow light sag, glowing cream sheen, gentle sway and sparse drips.',
      colors: ['#ffdf99', '#8c6747', '#fff2bd', '#ffffff'],
      speed: 0.8,
      params: { sagDepth: 0.22, waterWeight: 0.24, sheenLevel: 0.96, sway: 0.36, drops: 10 },
    },
    mistVeil: {
      about: 'A wide pale-jade monsoon curtain hanging taut with zero raindrops, breathing only soft damp mist over a quiet pool.',
      colors: ['#8ce0c8', '#234a4d', '#d2fff0', '#f7fffe'],
      params: { towelSpan: 2.7, drops: 0, mist: 32 },
      parts: { rainDrops: { off: true } },
    },
    paleSkyLine: {
      about: 'A dry blue linen sheet sways gently on a dark clothesline in pale daylight.',
      colors: ['#b2d4e0', '#435f80', '#edf9ff', '#fffdf5'],
      speed: 0.7,
      glow: 0,
      params: { towelSpan: 1.7, sagDepth: 0.12, waterWeight: 0.15, sheenLevel: 0.15, sway: 0.26, drops: 0, mist: 0 },
      parts: {
        clothesline: { colors: ['#55463d', '#937962'], size: 1.6 },
        valleyPool: { off: true },
        wetSheen: { off: true },
        rainDrops: { off: true },
        dampMist: { off: true },
        light: { off: true },
      },
    },
    fadingWetSheen: {
      about: 'A silver sheen along the hem of damp indigo fabric fades as the cloth draws in on release.',
      colors: ['#49648c', '#1c2948', '#96c9df', '#f3fcff'],
      speed: 0.42,
      glow: 0.55,
      params: { towelSpan: 2.55, sagDepth: 0.28, waterWeight: 0.56, sheenLevel: 0.94, sway: 0.05, drops: 0, mist: 5 },
      parts: {
        clothesline: { off: true },
        valleyPool: { off: true },
        rainDrops: { off: true },
        towelSheet: { colors: ['#455782', '#243151', '#627aa0'] },
        wetSheen: { size: 1.65 },
        dampMist: { colors: ['#547098', '#324666'], size: 0.55 },
      },
    },
    frostSheet: {
      about: 'A compact winter sleet-towel gleaming with icy cyan-white sheen and brisk heavy drops over a small puddle with no mist.',
      colors: ['#b5e8ff', '#2a466e', '#75d8ff', '#ffffff'],
      params: { towelSpan: 1.62, poolRadius: 0.72, sheenLevel: 0.95, drops: 44, mist: 0 },
      parts: { dampMist: { off: true } },
    },
  },
  source: 'rain-wringing-towels/cloud-towel-sag-valley',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
