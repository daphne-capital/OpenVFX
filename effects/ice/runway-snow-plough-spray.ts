import { bump, clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  ploughRunwayStrip,
  ploughSnowWindrow,
  ploughSteelBlade,
} from '../../shapes/ice-runway-snow-plough-spray.ts';

type Params =
  | 'windrowHeight'
  | 'curlTightness'
  | 'bladeTilt'
  | 'passSpeed'
  | 'bladeScale'
  | 'laneLength'
  | 'sprayRate'
  | 'chipRate';

// Two seconds: exact whole number of frames in toon (30 at 15 fps) and pixel (24 at 12 fps).
const PERIOD = 2;
const OPEN = 0.30;
const RELEASE = 0.55;

/** Smooth closing scale over release e in 0..1: shrinks cleanly to zero well before RELEASE ends. */
function closeScale(e: number): number {
  const x = clamp01(e / 0.78);
  return 1 - ease.inCubic(x);
}

/** Shared builder for both normal and reduced-motion plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const winH = fx.p.windrowHeight;
  const curl = fx.p.curlTightness;
  const tilt = fx.p.bladeTilt;
  const speed = calm ? fx.p.passSpeed * 0.35 : fx.p.passSpeed;
  const bladeSc = fx.p.bladeScale;
  const laneHalfW = fx.p.laneLength;
  const sprayR = fx.p.sprayRate;
  const chipR = fx.p.chipRate;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // Bold ground-anchored layout: runway tarmac along y = -0.68; heavy steel blade on left pushing a tall curling snow wave.
  const tarmacY = -0.68;
  const tarmacHalfH = 0.34;
  const bladeHalfW = 0.76 * bladeSc;
  const bladeHalfH = 0.86 * bladeSc;
  const bladeX = -0.74;
  const bladeY = tarmacY + bladeHalfH * 0.66;
  const windrowHalfW = 1.28 + 0.20 * winH;
  const windrowHalfH = 1.08 * (0.72 + 0.28 * winH);
  const windrowX = bladeX + bladeHalfW * 0.54 + windrowHalfW * 0.50;
  const windrowY = tarmacY + windrowHalfH * 0.74;

  // Seamless periodic pass motion (returns to identical phase at u = 0 and u = 1 for clean looping).
  const passRoll = (u: number): number => (calm ? u * 0.5 : u * Math.max(1, Math.round(speed * 2)));
  const bladeVibe = (u: number): number => (calm ? 0 : 0.025 * Math.sin(u * TAU * 4));
  const bladeTiltNow = (u: number): number => tilt + (calm ? 0 : 0.03 * Math.sin(u * TAU * 2));
  // Windrow subtly pulses fuller as each snow swell rolls over the lip.
  const heightNow = (u: number): number => winH * (0.94 + 0.06 * (0.5 - 0.5 * Math.cos(u * TAU * 2)));

  const grow = (u: number): number => 0.14 + 0.86 * ease.outCubic(u);
  const introOpen = (u: number): number => (u < 1 ? grow(u) : 0);
  const closeCut = flat ? 0.34 : 0.14;
  const closeSize = (e: number): number => {
    const s = closeScale(e);
    return s < closeCut ? 0 : s;
  };
  const closeArcSize = (e: number): number => {
    const s = 1 - ease.inCubic(clamp01(e / 0.52));
    return s < (flat ? 0.30 : 0.10) ? 0 : s;
  };
  const closeArcAlpha = (e: number): number => (closeArcSize(e) <= 0 ? 0 : 1 - ease.inCubic(clamp01(e / 0.52)));
  const closeObj = { size: closeSize };
  const closeArcObj = { size: closeArcSize, alpha: closeArcAlpha };
  const shrinkParticle = { size: keys([0, 1], [0.32, 0]) };

  // ---- 1. Opening engagement (0 .. OPEN): blade drops onto the runway and lifts the initial snow lip seamlessly to U = 0.
  fx.shape(ploughRunwayStrip, {
    name: 'runwayStrip', loop: false, dur: OPEN, pos: [0, tarmacY],
    size: [laneHalfW, tarmacHalfH], color: 'secondary', color2: 'accent', color3: 'core', glow: soft ? 0.14 : 0,
    p: { scroll: 0, open: introOpen },
  });
  fx.shape(ploughSnowWindrow, {
    name: 'snowWindrow', loop: false, dur: OPEN,
    pos: (u) => [windrowX * grow(u), tarmacY + (windrowY - tarmacY) * grow(u)],
    size: [windrowHalfW, windrowHalfH], color: 'primary', color2: 'core', color3: 'secondary', glow: soft ? 0.24 : 0.04,
    p: { height: winH * 0.94, curl, roll: 0, open: introOpen },
  });
  fx.shape(ploughSteelBlade, {
    name: 'ploughBlade', loop: false, dur: OPEN,
    pos: (u) => [bladeX * grow(u), tarmacY + (bladeY - tarmacY) * grow(u)],
    rot: tilt,
    size: [bladeHalfW, bladeHalfH], color: 'accent', color2: 'secondary', color3: 'core', glow: soft ? 0.22 : 0,
    p: { open: introOpen },
  });

  // ---- 2. Sustained clearing pass (at OPEN, looping seamlessly every PERIOD = 2 s).
  fx.shape(ploughRunwayStrip, {
    name: 'runwayStrip', at: OPEN, pos: [0, tarmacY],
    size: [laneHalfW, tarmacHalfH], color: 'secondary', color2: 'accent', color3: 'core', glow: soft ? 0.14 : 0,
    p: { scroll: (u) => passRoll(u) * 2.222, open: 1 },
    close: closeObj,
  });
  fx.shape(ploughSnowWindrow, {
    name: 'snowWindrow', at: OPEN,
    pos: [windrowX, windrowY],
    size: [windrowHalfW, windrowHalfH], color: 'primary', color2: 'core', color3: 'secondary', glow: soft ? 0.24 : 0.04,
    p: { height: heightNow, curl, roll: passRoll, open: 1 },
    close: closeObj,
  });
  fx.shape(ploughSteelBlade, {
    name: 'ploughBlade', at: OPEN,
    pos: (u) => [bladeX, bladeY + bladeVibe(u)],
    rot: bladeTiltNow,
    size: [bladeHalfW, bladeHalfH], color: 'accent', color2: 'secondary', color3: 'core', glow: soft ? 0.22 : 0,
    p: { open: 1 },
    close: closeObj,
  });

  // ---- 3. Twin lush rolling snow-sheet curl ribbons hugging the top of the blade & cresting forward over the snow barrel.
  const arcOriginX = bladeX + bladeHalfW * 0.44;
  const arcOriginY = tarmacY + 0.24 + 0.30 * bladeSc;
  const arcSpanX = 0.82 + 0.44 * curl;
  const arcRiseY = 0.44 + 0.34 * winH;
  for (let i = 0; i < 2; i++) {
    const phaseOff = i * 0.5;
    fx.ribbon({
      name: 'curlArcs',
      at: OPEN,
      segments: 22,
      path: (s, u) => {
        const cyc = (u * (calm ? 1 : 2) + phaseOff) % 1;
        const a = s * (1.75 + 0.80 * curl);
        const rx = arcOriginX + s * arcSpanX * (0.86 + 0.16 * Math.sin(cyc * TAU)) + 0.18 * curl * Math.sin(a);
        const ry = arcOriginY + Math.sin(s * Math.PI * 0.90) * arcRiseY - (0.34 * curl) * s * s + 0.07 * i;
        return [rx, Math.max(tarmacY + 0.12, ry)];
      },
      head: 1,
      tail: 0,
      width: (u) => {
        const pulse = 0.82 + 0.18 * Math.sin((u * 2 + phaseOff) * TAU);
        return (0.16 + 0.08 * winH) * pulse;
      },
      taper: (s) => Math.sin(clamp01(s) * Math.PI) * (0.60 + 0.40 * (1 - s)),
      color: ['core', 'primary', 'accent'],
      alpha: flat ? 0.95 : 0.85,
      glow: soft ? 0.36 : 0.04,
      close: closeArcObj,
    });
  }

  // ---- 4. Heavy powder spray plume thrown upward and forward off the curling crest (max life 1.0 divides PERIOD = 2).
  if (sprayR > 0) {
    const puffScale = (soft ? 0.24 : 0.145) / Math.sqrt(fx.look.chunk);
    const puffSizeOver = pix
      ? keys([0, 0.35], [0.22, 0.95], [0.74, 0.90], [1, 0])
      : keys([0, 0.35], [0.25, 1.02], [0.78, 1.30], [1, 0]);
    fx.sprites({
      name: 'sprayPlume',
      sprite: 'puff',
      rate: sprayR * fx.intensity,
      life: [0.55, 1.0],
      from: { shape: 'line', from: [arcOriginX + 0.05, arcOriginY + 0.12], to: [arcOriginX + 0.55, arcOriginY + 0.42 * winH] },
      dir: 0.68 - tilt * 0.5,
      spread: 0.75,
      speed: [0.75 * (0.75 + 0.25 * speed), 1.55 * (0.75 + 0.25 * speed)],
      gravity: calm ? 1.25 : 2.55,
      drag: 1.15,
      size: [puffScale * 0.72, puffScale * 1.24],
      sizeOver: puffSizeOver,
      rot: [0, TAU],
      spin: calm ? 0 : [-1.2, 1.2],
      wobble: calm ? undefined : { amp: 0.10, freq: 1.6 },
      color: ['core', 'primary', 'accent'],
      alpha: flat ? 0.74 : 0.64,
      alphaOver: pix ? undefined : fade(0.12, 0.38),
      glow: soft ? 0.28 : 0.04,
      close: shrinkParticle,
    });
  }

  // ---- 5. Packed ice clods & frost shards flung off the steel cutting edge (max life 0.5 divides PERIOD = 2).
  if (chipR > 0) {
    const chipSize: readonly [number, number] = soft ? [0.068, 0.115] : [0.058, 0.095];
    const chipSizeOver = pix
      ? keys([0, 0.45], [0.2, 1], [0.74, 0.78], [1, 0])
      : keys([0, 0.5], [0.2, 1], [0.76, 0.7], [1, 0]);
    fx.sprites({
      name: 'iceChips',
      sprite: 'shard',
      rate: chipR * fx.intensity,
      life: [0.30, 0.50],
      from: { shape: 'box', w: 0.35, h: 0.16, at: [arcOriginX + 0.22, tarmacY + 0.24] },
      dir: 0.48 - tilt * 0.4,
      spread: 0.65,
      speed: [0.95 * (0.75 + 0.25 * speed), 1.85 * (0.75 + 0.25 * speed)],
      gravity: calm ? 1.65 : 3.40,
      drag: 0.72,
      size: chipSize,
      sizeOver: chipSizeOver,
      aspect: [1.1, 1.8],
      rot: 'velocity',
      color: ['core', 'primary', 'secondary'],
      alphaOver: pix ? undefined : fade(0.08, 0.30),
      glow: soft ? 0.48 : 0.08,
      close: shrinkParticle,
    });
  }

  // ---- 6. Airport amber beacon lamp glow pulsing gently over the blade & curling ridge.
  fx.light({
    name: 'ploughBlade',
    at: OPEN,
    pos: [bladeX, bladeY + 0.48],
    color: 'accent',
    intensity: (u) => 0.48 + (calm ? 0.08 : 0.36 * (0.5 + 0.5 * Math.sin(u * TAU * 2))),
    radius: laneHalfW * 1.4 + 1.0,
    close: { alpha: keys([0, 1], [0.76, 0]) },
  });

  // ---- 7. Closing blade-lift snow settle burst (when: 'stop'): finishes cleanly well before RELEASE.
  if (sprayR > 0) {
    const puffScale = (soft ? 0.20 : 0.13) / Math.sqrt(fx.look.chunk);
    fx.sprites({
      name: 'sprayPlume',
      when: 'stop',
      sprite: 'puff',
      count: Math.max(3, Math.round(sprayR * 0.35 * k)),
      emit: 0.08,
      life: [0.18, 0.30],
      from: { shape: 'box', w: 0.9, h: 0.25, at: [windrowX * 0.7, tarmacY + 0.35] },
      dir: 0.6,
      spread: 1.4,
      speed: [0.45, 0.95],
      gravity: calm ? 1.1 : 2.1,
      drag: 1.4,
      size: [puffScale * 0.7, puffScale * 1.15],
      sizeOver: keys([0, 1], [0.65, 0.8], [1, 0]),
      rot: [0, TAU],
      alpha: flat ? 0.65 : 0.56,
      alphaOver: pix ? undefined : fade(0.08, 0.26),
      color: ['core', 'primary'],
      glow: soft ? 0.22 : 0.04,
    });
  }

  // Grounded blade-engagement feel and winter clearing sounds.
  fx.feel({ at: 0.08, shake: 0.07, zoom: 0.015 });
  fx.feel({ when: 'stop', at: 0.10, shake: 0.04, zoom: -0.01 });
  fx.sound('heavy', { at: 0.05, volume: 0.32, pitch: 0.85 });
  fx.sound('whoosh', { at: OPEN, loop: true, volume: 0.28, pitch: 0.82 });
  fx.sound('whoosh', { when: 'stop', volume: 0.26, pitch: 0.72 });
}

export default defineEffect({
  id: 'ice.runway-snow-plough-spray',
  title: 'Runway Snow Plough Spray',
  category: 'ice',
  kind: 'spray',
  objects: ['runwayStrip', 'ploughBlade'],
  source: 'runway-snow-plough-spray/plough-blade-windrow-curl',
  use: 'A tilted steel plough blade scrapes a runway lane and rolls a heavy lip of snow into a tight curling ridge with thrown powder spray; stop when the clearing pass ends.',
  find: {
    en: ['snow plough', 'snowplow', 'runway clearing', 'windrow curl', 'snow ridge', 'plough blade', 'snow spray', 'winter airport', 'ice scrape'],
    zh: ['跑道除雪', '除雪铲', '雪垄卷浪', '铲雪飞雪', '机场除雪', '冰刃推雪'],
  },
  events: ['weather.snow', 'slide'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.30,
  center: [0.15, -0.04],
  // At laneLength 2.55, windrowHeight 1.50, curlTightness 1.65, passSpeed 1.75 and spray throwing up/right, max reach stays under 3.45.
  extentMax: 3.55,
  elemental: true,
  params: {
    windrowHeight: { default: 1.0, min: 0.60, max: 1.50, about: 'Height of the heavy snow windrow lip curling up ahead of the plough blade.' },
    curlTightness: { default: 1.0, min: 0.45, max: 1.65, about: 'How tightly the heavy snow lip curls forward over itself into a clean rolled ridge.' },
    bladeTilt: { default: 0.0, min: -0.22, max: 0.22, about: 'Forward or back tilt angle of the steel plough blade in radians.' },
    passSpeed: { default: 1.0, min: 0.55, max: 1.75, about: 'Speed of the runway clearing pass and snow curl roll across the blade.' },
    bladeScale: { default: 1.0, min: 0.72, max: 1.32, about: 'Overall scale of the heavy curved steel plough blade.' },
    laneLength: { default: 2.0, min: 1.45, max: 2.55, about: 'Half-length of the cleared runway tarmac strip beneath the plough in units.' },
    sprayRate: { default: 18, min: 0, max: 36, about: 'Powder snow spray puffs thrown off the curling windrow per second; 0 for none.' },
    chipRate: { default: 14, min: 0, max: 30, about: 'Packed ice clods and frost shards flung off the scraper edge per second; 0 for none.' },
  },
  variants: {
    amberNight: {
      about: 'Night runway clearing with high-visibility amber blade stripes, bright snow ridge and slate tarmac.',
      colors: ['#d8f0ff', '#2d4563', '#ffaa2b'],
      params: { windrowHeight: 1.15, sprayRate: 22 },
    },
    blizzardBank: {
      about: 'Deep-winter snow bank curling tightly over a tilted blade amid a heavy powder spray plume.',
      colors: ['#b5e4ff', '#2e4e73', '#6bc5ff'],
      params: { windrowHeight: 1.45, curlTightness: 1.55, bladeTilt: 0.14, sprayRate: 34 },
    },
    deiceSlush: {
      about: 'Low wet tarmac scrape clearing turquoise de-icing slush with heavy tumbling ice chips.',
      colors: ['#63e6c8', '#224a4f', '#f5d24c'],
      params: { windrowHeight: 0.68, curlTightness: 0.55, chipRate: 28, sprayRate: 8 },
    },
    sunriseRidge: {
      about: 'Warm dawn light catching a tall clean white snow ridge beside a quiet chip-free lane.',
      colors: ['#ffd9c2', '#4f4566', '#ff926b'],
      params: { windrowHeight: 1.35, curlTightness: 1.45, chipRate: 0, passSpeed: 0.7 },
    },
    rapidSweep: {
      about: 'High-speed runway pass with forward-pitched steel blade and dense sweeping snow spray.',
      colors: ['#e0f4ff', '#3a3f4d', '#ff5938'],
      params: { passSpeed: 1.7, bladeTilt: -0.18, laneLength: 2.4, sprayRate: 30 },
    },
    blowingSnowCurls: {
      about: 'Wind lifts loose powder from a low snowdrift in two curling streams.',
      colors: ['#def3ff', '#86afce', '#a9d8f7'],
      scale: 1.35,
      params: { curlTightness: 1.6, windrowHeight: 0.88, passSpeed: 1.65, bladeScale: 0.75, bladeTilt: -0.2, sprayRate: 36, chipRate: 0 },
      parts: {
        ploughBlade: { off: true }, runwayStrip: { off: true }, snowWindrow: { stretch: [1.12, 0.32] },
        curlArcs: { size: 0.55 }, sprayPlume: { size: 1.12 },
      },
    },
    pulsingRidge: {
      about: 'A bank of snow builds up on a ridge and swells in gentle pulses along the crest.',
      colors: ['#e3f3ff', '#85a9ca', '#c7e5fa'],
      speed: 0.8,
      scale: 1.05,
      params: { windrowHeight: 1.5, curlTightness: 0.45, passSpeed: 0.6, bladeScale: 0.72, sprayRate: 0, chipRate: 0 },
      parts: {
        ploughBlade: { off: true }, runwayStrip: { off: true }, curlArcs: { off: true },
        snowWindrow: { stretch: [1.35, 0.78] },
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
