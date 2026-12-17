import { bump, clamp01, defineEffect, ease, fade, keys, lerp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { lanternHalo, pacerCore, pacerGuideRing, paperLanternOrb } from '../../shapes/ambient-breathing-pacer-orb.ts';

type PacerParams =
  | 'swellDepth'
  | 'cyclePeriod'
  | 'coreGlow'
  | 'orbSize'
  | 'paperRibs'
  | 'haloSpread'
  | 'ringWeight'
  | 'moteCount';

// Three seconds: exact whole drawings in 15 fps toon (45) and 12 fps pixel (36), so the breath loop never stutters.
const PERIOD = 3;
const RELEASE = 0.7;
const ORB_FIT = 0.78;

function closeScale(flat: boolean): (e: number) => number {
  return (e) => {
    const s = e >= 0.86 ? 0 : 1 - ease.inCubic(e / 0.86);
    return flat && s < 0.14 ? 0 : s;
  };
}

function buildPacer(fx: Fx<PacerParams>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const k = Math.sqrt(fx.intensity);

  const peakR = fx.p.orbSize * (0.9 + 0.1 * k);
  const swell = calm ? 0.08 : fx.p.swellDepth;
  // Whole cycles inside the 3 s loop so every cyclePeriod choice stays mathematically seamless.
  const cycles = Math.max(1, Math.min(3, Math.round(PERIOD / fx.p.cyclePeriod)));
  const coreGlow = fx.p.coreGlow;
  const ribs = Math.round(fx.p.paperRibs);
  const haloSpread = fx.p.haloSpread;
  const ringWeight = fx.p.ringWeight;
  // Small per-play phase offset so different seeds begin at distinct moments of the calm breath.
  const phase = fx.rand.next();

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');
  const shut = closeScale(flat);

  // Compute min and peak radii inside the orb quad.
  const orbQuad = peakR / ORB_FIT;
  const maxOrbUv = ORB_FIT;
  const minOrbUv = clamp01(ORB_FIT * (1 - 0.74 * swell));

  // 1. Soft breathing atmospheric halo behind the paper lantern orb.
  const haloQuad = peakR * (1.36 + 0.4 * haloSpread);
  fx.shape(lanternHalo, {
    name: 'halo',
    size: haloQuad,
    color: 'accent',
    color2: 'secondary',
    color3: hot('halo'),
    alpha: flat ? 1 : 0.82,
    glow: soft ? 0.5 : 0,
    p: {
      baseR: clamp01(0.42 + 0.12 * (1 - swell)),
      swell: clamp01(0.32 * swell),
      cycles,
      spread: haloSpread,
      phase,
      solid: flat ? 1 : 0,
    },
    close: { size: shut },
  });

  // 2. Hero round paper-like lantern orb that swells slowly wide and eases back to a glowing core.
  fx.shape(paperLanternOrb, {
    name: 'orb',
    size: orbQuad,
    color: 'primary',
    color2: 'secondary',
    color3: hot('orb'),
    alpha: 1,
    glow: soft ? 0.22 : 0,
    p: {
      minR: minOrbUv,
      maxR: maxOrbUv,
      cycles,
      ribs,
      coreGlow,
      phase,
      solid: flat ? 1 : 0,
    },
    close: { size: shut },
  });

  // 3. Small glowing inner core at the heart of the lantern (plus breathing host light sharing 'core').
  const coreQuad = peakR * (0.44 + 0.12 * coreGlow);
  fx.shape(pacerCore, {
    name: 'core',
    size: coreQuad,
    color: hot('core'),
    color2: 'primary',
    color3: 'accent',
    alpha: flat ? 1 : 0.88,
    glow: soft ? 0.68 : 0,
    p: {
      radius: 0.42,
      cycles,
      glow: coreGlow,
      phase,
      solid: flat ? 1 : 0,
    },
    close: { size: shut },
  });
  fx.light({
    name: 'core',
    color: 'primary',
    intensity: (u) => {
      const b = 0.5 - 0.5 * Math.cos(TAU * (u * cycles + phase));
      return (0.55 + 0.55 * b) * coreGlow * 0.7 * k;
    },
    radius: peakR * (2.2 + 0.6 * haloSpread),
    close: { alpha: keys([0, 1], [0.85, 0]) },
  });

  // 4. Serene concentric pacing cadence ring with evenly spaced breath beads around the orb.
  const ringQuad = peakR * (1.2 + 0.18 * haloSpread);
  const ringMaxUv = 0.78;
  const ringMinUv = clamp01(0.78 * (1 - 0.5 * swell));
  fx.shape(pacerGuideRing, {
    name: 'pacerRing',
    size: ringQuad,
    color: 'secondary',
    color2: 'accent',
    color3: hot('pacerRing'),
    alpha: flat ? 1 : 0.88,
    glow: soft ? 0.52 : 0,
    p: {
      minR: ringMinUv,
      maxR: ringMaxUv,
      width: 0.024 * ringWeight,
      cycles,
      beads: 6,
      phase,
      solid: flat ? 1 : 0,
    },
    close: { size: shut },
  });

  // 5. Twin graceful breath-flow ribbons gliding gently outward on inhale and easing back on exhale.
  // Period 1.5 s divides PERIOD = 3 evenly for a seamless loop.
  const arcColors: readonly Role[] = own('breathArc')
    ? ['secondary', 'primary', 'primary']
    : ['accent', hot('breathArc'), 'primary'];
  const arcSpan = 0.95 + 0.25 * swell;
  const arcWidth = (0.055 + 0.03 * ringWeight) * (peakR / 1.25) * (pixel ? 1.2 : 1);
  for (let side = 0; side < 2; side += 1) {
    const baseAngle = side * Math.PI + phase * TAU;
    fx.ribbon({
      name: 'breathArc',
      dur: 1.5,
      path: (s, u) => {
        const b = 0.5 - 0.5 * Math.cos(TAU * u);
        const rad = peakR * lerp(0.68, 1.08, calm ? 0.45 : b);
        const drift = calm ? 0 : (u - 0.5) * 0.48;
        const a = baseAngle + drift + lerp(-arcSpan * 0.5, arcSpan * 0.5, s);
        return [Math.cos(a) * rad, Math.sin(a) * rad];
      },
      head: 1,
      tail: 0,
      width: (u) => {
        const env = calm ? 0.7 : Math.sin(u * Math.PI);
        const w = arcWidth * env;
        return flat && w < 0.022 ? 0 : w;
      },
      taper: (s) => Math.sin(s * Math.PI) ** 0.75,
      color: arcColors,
      alpha: flat ? 1 : keys([0, 0.2], [0.35, 0.88], [0.7, 0.72], [1, 0]),
      glow: soft ? 0.78 : 0,
      segments: 18,
      close: { size: keys([0, 1], [0.32, 0]), alpha: keys([0, 1], [0.32, 0]) },
    });
  }

  // 6. Quiet drifting lantern motes rising gently off the warm orb and settling lazily under real gravity.
  // Max life 1.0 s divides PERIOD = 4 evenly so the loop closes cleanly.
  if (fx.p.moteCount >= 1) {
    const moteRate = fx.p.moteCount * fx.intensity * (pixel ? 0.78 : 1);
    const moteColors: readonly Role[] = own('motes')
      ? ['primary', 'primary', 'secondary']
      : [hot('motes'), 'accent', 'secondary'];
    const moteSize: readonly [number, number] = pixel
      ? [0.065, 0.1]
      : flat
        ? [0.075, 0.12]
        : [0.075, 0.13];
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      rate: moteRate,
      life: [0.55, 1],
      from: { shape: 'ring', r: peakR * 0.82 },
      dir: Math.PI * 0.5,
      spread: 2.2,
      speed: calm ? [0.25, 0.65] : [0.85, 1.75],
      drag: 1.9,
      gravity: calm ? 1.2 : 2.6,
      size: moteSize,
      sizeOver: flat ? keys([0, 0.24], [0.22, 1], [0.72, 0.52], [0.721, 0]) : bump(0.32),
      color: moteColors,
      alphaOver: flat ? fade(0, 0) : fade(0.14, 0.36),
      glow: soft ? 0.88 : 0,
      close: { size: keys([0, 1], [0.32, 0]) },
    });
  }

  // Gentle ambient feel and unhurried looping + close chime sounds (kept in reduced motion).
  fx.feel({ at: 0.06, zoom: 0.008 });
  fx.sound('heal', { loop: true, pitch: 0.78, volume: 0.28 });
  fx.sound('sparkle', { when: 'stop', pitch: 0.8, volume: 0.32 });
}

export default defineEffect<PacerParams>({
  id: 'ambient.breathing-pacer-orb',
  title: 'Breathing Pacer Orb',
  category: 'ambient',
  kind: 'glow',
  objects: [],
  use: 'A calm paper-like lantern orb swells smoothly outward until its edge is soft and wide, then eases back to a warm glowing core on an unhurried loop.',
  find: {
    en: ['breathing orb', 'pacer orb', 'paper lantern', 'calm pulse', 'slow glow', 'lantern swell', 'ambient orb', 'focus pacer'],
    zh: ['呼吸光球', '纸灯笼光球', '舒缓脉动', '呼吸节拍', '柔光灯球'],
  },
  events: ['buff.regen', 'ambient.fireflies'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.25,
  extent: 2.45,
  extentMax: 4.35,
  elemental: true,
  source: 'breathing-pacer-orb/pacer-orb-lantern-swell',
  params: {
    swellDepth: {
      default: 0.52,
      min: 0.18,
      max: 0.85,
      about: 'How wide the paper orb swells relative to its resting core on each inhale.',
    },
    cyclePeriod: {
      default: 1.5,
      min: 1,
      max: 3,
      about: 'Seconds per full breath cycle inside the 3 s loop; snaps to whole cycles so the loop stays seamless.',
    },
    coreGlow: {
      default: 1,
      min: 0.35,
      max: 1.75,
      about: 'Size and warmth of the glowing inner core when the orb eases back.',
    },
    orbSize: {
      default: 1.25,
      min: 0.65,
      max: 1.95,
      about: 'Peak swollen radius of the paper lantern orb in units.',
    },
    paperRibs: {
      default: 8,
      min: 4,
      max: 14,
      about: 'Number of fine bamboo lantern ribs curving across the paper orb; rounded to a whole number.',
    },
    haloSpread: {
      default: 1,
      min: 0.45,
      max: 1.65,
      about: 'How wide the soft breathing halo blooms around the paper orb.',
    },
    ringWeight: {
      default: 1,
      min: 0.35,
      max: 1.8,
      about: 'Thickness and prominence of the outer pacing cadence ring and beads.',
    },
    moteCount: {
      default: 12,
      min: 0,
      max: 32,
      about: 'Quiet drifting lantern motes rising and settling around the orb per second; 0 for none.',
    },
  },
  variants: {
    paperLantern: {
      about: 'Warm rice-paper lantern glow in amber and cream with fine bamboo ribs, rich core warmth and drifting motes.',
      colors: ['#ffe8b8', '#b5672c', '#ffbe6b', '#fffdf2'],
      params: { paperRibs: 12, coreGlow: 1.45, swellDepth: 0.62, moteCount: 22 },
    },
    deepBreath: {
      about: 'A slow, full-depth single breath in cool moonlit teal with a wide soft halo and unhurried rhythm.',
      colors: ['#8ee8de', '#266b78', '#b8f7ff', '#f0ffff'],
      params: { cyclePeriod: 3, swellDepth: 0.82, orbSize: 1.65, haloSpread: 1.5, moteCount: 8 },
      speed: 0.85,
    },
    quietCore: {
      about: 'A compact low-light twilight orb with a shallow gentle pulse, fine guide ring and no motes or ribbons.',
      colors: ['#a399e8', '#3c3473', '#6b85d6', '#e6e3ff'],
      params: { orbSize: 0.82, swellDepth: 0.25, coreGlow: 0.6, ringWeight: 0.55, moteCount: 0 },
      parts: { breathArc: { off: true } },
    },
    lotusDawn: {
      about: 'Soft rose-petal dawn lantern breathing at a brisker cadence with bold pacing rings and a bright golden halo.',
      colors: ['#ffb3c9', '#993d66', '#ffd28a', '#fff5f8'],
      params: { cyclePeriod: 1, ringWeight: 1.55, haloSpread: 1.35, paperRibs: 6, moteCount: 24 },
    },
    ribcageLantern: {
      about: 'Warm breathing lantern glow pulsing behind dark curved ribs with a soft ember halo, rising motes and no outer guide rings.',
      colors: ['#ffa236', '#120a07', '#cf4f12', '#fff0bd'],
      glow: 0.95,
      speed: 0.85,
      params: {
        paperRibs: 10,
        cyclePeriod: 3,
        swellDepth: 0.72,
        coreGlow: 1.2,
        orbSize: 1.35,
        haloSpread: 1.15,
        moteCount: 10,
      },
      parts: {
        pacerRing: { off: true },
        breathArc: { off: true },
        halo: { stretch: [0.88, 1.12] },
        core: { size: 1.15, brightness: 0.62 },
        orb: { rotation: Math.PI / 2, stretch: [1.18, 0.82] },
      },
    },
    steamyLantern: {
      about: 'Warm amber lantern pulsing gently inside a wide pale mist halo with drifting steam wisps and rising vapor motes.',
      colors: ['#ffc978', '#6e4e35', '#e4ecf0', '#fff8e6'],
      glow: 0.95,
      params: {
        swellDepth: 0.65,
        cyclePeriod: 1.5,
        coreGlow: 1.45,
        orbSize: 1.2,
        paperRibs: 8,
        haloSpread: 1.65,
        moteCount: 28,
      },
      parts: {
        pacerRing: { off: true },
        halo: { colors: ['#dce6eb', '#8c9aa3', '#ffe4b5'], size: 1.25 },
        breathArc: { colors: ['#edf3f7', '#ffffff', '#d4dfe6'], size: 1.15 },
        motes: { colors: ['#f2f6f9', '#dce6eb', '#b8c7d1'], size: 1.4 },
      },
    },
  },
  build(fx) {
    buildPacer(fx, false);
  },
  reduced(fx) {
    buildPacer(fx, true);
  },
});
