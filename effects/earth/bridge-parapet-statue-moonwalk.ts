import { bump, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { parapetPlinth, wardenLantern, wardenSentinel } from '../../shapes/earth-bridge-parapet-statue-moonwalk.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'wardenHeight'
  | 'rimWidth'
  | 'lampGlow'
  | 'plinthWidth'
  | 'stepSway'
  | 'mistRate'
  | 'gritSparks'
  | 'frostGlints';

// 2 seconds: exact whole frames in both toon (30 at 15 fps) and pixel (24 at 12 fps).
const PERIOD = 2;
// Awakening stone-shift opening. Standing layers start here, matching the opening's end pose.
const OPEN = 0.35;
// Settling back to carved stone on stop().
const RELEASE = 0.6;
// All standing layers reach zero well before the release ends.
const GONE = 0.78;
// Extra quad room for rings so soft bloom never clips against quad edges.
const ROOM = 1.25;
const UP = Math.PI / 2;

/** Closing size curve over the release: brief heavy settle-plant, then shrinks cleanly to 0 before GONE. */
function settleSize(flat: boolean): (e: number) => number {
  return (e) => {
    if (e < 0.12) return 1 + 0.05 * ease.out(e / 0.12);
    if (e >= GONE) return 0;
    const x = (e - 0.12) / (GONE - 0.12);
    const s = 1.05 * (1 - ease.inCubic(x));
    return flat && s < 0.2 ? 0 : s;
  };
}

function make(fx: Fx<Params>, calm: boolean): void {
  const H = fx.p.wardenHeight;
  const W = fx.p.plinthWidth;
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Sentinel quad sizing: figure runs from uv.y = -0.80 (feet) to +0.70 (hood tip), span = 1.50 of quad half-height.
  const sentHalfH = (H / 1.5) * 1.04;
  const sentHalfW = Math.max(H * 0.68, W * 0.98);
  // Center of the sentinel quad so uv.y = -0.80 lands cleanly on the plinth at y = 0.02.
  const sentY = 0.02 + 0.8 * sentHalfH;
  const swayUv = calm ? 0 : 0.044 * fx.p.stepSway;
  const swayWorld = swayUv * 0.45 * sentHalfW;
  const rimUv = 0.048 * fx.p.rimWidth * (flat ? Math.sqrt(chunk) : 1);

  // Lantern position in the sentinel's clasped hands (front chest level).
  const lampY = 0.02 + 0.45 * H;
  const lampQuad = (0.38 + 0.22 * fx.p.lampGlow) * Math.sqrt(H / 2);
  const lampRadius = 0.28 + 0.1 * fx.p.lampGlow;

  // Compact grounded parapet plinth at feet (0, -0.04) so it frames the feet without swallowing the statue in top-down view.
  const plinthQuad = W * 0.9;
  const crackW = 0.024 + 0.026 * fx.p.stepSway;

  const shut = settleSize(flat);
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };
  const introAlpha = flat ? 1 : fade(0.18, 0);

  // Particle curves tuned for crisp flat themes and smooth soft themes.
  const particleSize = pix
    ? keys([0, 0.35], [0.16, 1], [0.72, 0.85], [1, 0])
    : keys([0, 0.25], [0.16, 1], [0.75, 0.8], [1, 0.15]);
  const particleAlpha = pix ? undefined : fade(0.12, 0.35);

  // ====================================================================
  // 1. PLINTH (space: 'ground'): carved stone parapet base & step rings
  // ====================================================================
  const plinthParams = {
    radius: 0.78,
    rim: Math.max(0.068 * Math.sqrt(chunk), pix ? 0.09 / Math.max(plinthQuad, 0.5) : 0),
    crack: crackW,
    pulse: calm ? 0 : 0.38,
  };
  fx.shape(parapetPlinth, {
    name: 'plinth', loop: false, dur: OPEN, space: 'ground', pos: [0, -0.04],
    size: (u) => plinthQuad * (0.35 + 0.65 * ease.outBack(u)),
    color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.35,
    alpha: (u) => (u < 1 ? (flat ? 1 : ease.out(Math.min(1, u / 0.25))) : 0),
    p: { ...plinthParams, pulse: 0 },
  });
  fx.shape(parapetPlinth, {
    name: 'plinth', at: OPEN, space: 'ground', pos: [0, -0.04],
    size: plinthQuad,
    color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.35,
    p: plinthParams,
    close: { size: shut },
  });

  // Awakening parapet step ring
  if (flat) {
    fx.shape(solidRing, {
      name: 'plinth', loop: false, dur: 0.34, space: 'ground', pos: [0, -0.04],
      size: plinthQuad * 1.16, color: 'primary', color2: 'core', glow: 0,
      p: { radius: ramp(0.28, 0.94, ease.outCubic), width: ramp(0.14 * Math.sqrt(chunk), 0) },
    });
    // Settling stone thud ring on stop
    fx.shape(solidRing, {
      name: 'plinth', when: 'stop', dur: 0.34, space: 'ground', pos: [0, -0.04],
      size: plinthQuad * 1.16, color: 'primary', color2: 'accent', glow: 0,
      p: { radius: ramp(0.88, 0.32, ease.outCubic), width: ramp(0.13 * Math.sqrt(chunk), 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'plinth', loop: false, dur: 0.36, space: 'ground', pos: [0, -0.04],
      size: plinthQuad * ROOM, color: 'primary', color2: 'core', glow: 0.8,
      alpha: fall(0.2, ease.out),
      p: { radius: ramp(0.25 / ROOM, 0.96 / ROOM, ease.outCubic), width: ramp(0.12 / ROOM, 0.03 / ROOM, ease.out) },
    });
    fx.shape(ring, {
      name: 'plinth', when: 'stop', dur: 0.38, space: 'ground', pos: [0, -0.04],
      size: plinthQuad * ROOM, color: 'primary', color2: 'accent', glow: 0.75,
      alpha: keys([0, 0.1], [0.2, 0.85], [1, 0]),
      p: { radius: ramp(0.9 / ROOM, 0.3 / ROOM, ease.outCubic), width: ramp(0.11 / ROOM, 0.03 / ROOM, ease.out) },
    });
  }

  // ====================================================================
  // 2. SENTINEL BODY: carved hooded stone mantle rising into vigil
  // ====================================================================
  const introGrow = (u: number): number => 0.25 + 0.75 * ease.outBack(u);
  const introSentPos = (u: number): [number, number] => [0, 0.02 + 0.8 * sentHalfH * introGrow(u)];

  fx.shape(wardenSentinel, {
    name: 'sentinel', loop: false, dur: OPEN,
    pos: introSentPos,
    size: [(u) => sentHalfW * (0.72 + 0.28 * ease.outCubic(u)), (u) => sentHalfH * introGrow(u)],
    color: 'secondary', color2: 'primary', color3: 'core', glow: 0,
    alpha: (u) => (u < 1 ? (typeof introAlpha === 'number' ? introAlpha : introAlpha(u)) : 0),
    p: { sway: 0, rim: rimUv, body: 1, rimAmt: 0, eyes: ramp(0, 1, ease.outCubic), phase: 0 },
  });
  fx.shape(wardenSentinel, {
    name: 'sentinel', at: OPEN,
    pos: [0, sentY],
    size: [sentHalfW, sentHalfH],
    color: 'secondary', color2: 'primary', color3: 'core', glow: 0,
    p: { sway: swayUv, rim: rimUv, body: 1, rimAmt: 0, eyes: 1, phase: 0 },
    close: { size: shut },
  });

  // ====================================================================
  // 3. RIM-HALO: cold moonlit edge light tracing hood and shoulders
  // ====================================================================
  fx.shape(wardenSentinel, {
    name: 'rimHalo', loop: false, dur: OPEN,
    pos: introSentPos,
    size: [(u) => sentHalfW * (0.72 + 0.28 * ease.outCubic(u)), (u) => sentHalfH * introGrow(u)],
    color: 'primary', color2: 'core', color3: 'accent', glow: 0.9,
    alpha: (u) => (u < 1 ? (typeof introAlpha === 'number' ? introAlpha : introAlpha(u)) : 0),
    p: { sway: 0, rim: rimUv, body: 0, rimAmt: flat ? 1 : ramp(0.35, 1, ease.outCubic), eyes: 0, phase: 0 },
  });
  fx.shape(wardenSentinel, {
    name: 'rimHalo', at: OPEN,
    pos: [0, sentY],
    size: [sentHalfW, sentHalfH],
    color: 'primary', color2: 'core', color3: 'accent', glow: 0.9,
    p: { sway: swayUv, rim: rimUv, body: 0, rimAmt: 1, eyes: 0, phase: 0 },
    close: { size: shut },
  });

  // ====================================================================
  // 4. LANTERN: cold rail-warden lamp held in clasped stone hands
  // ====================================================================
  const lanternPulse = calm ? 0 : 0.14;
  fx.shape(wardenLantern, {
    name: 'lantern', loop: false, dur: OPEN,
    pos: [0, lampY],
    size: (u) => lampQuad * (0.15 + 0.85 * ease.outBack(u)),
    color: 'accent', color2: 'core', color3: 'primary', glow: 0.95,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: { radius: lampRadius * (1 + lanternPulse), glow: fx.p.lampGlow, pulse: 0 },
  });
  fx.shape(wardenLantern, {
    name: 'lantern', at: OPEN,
    pos: (u) => [swayWorld * Math.sin(u * TAU), lampY],
    size: lampQuad,
    color: 'accent', color2: 'core', color3: 'primary', glow: 0.95,
    p: { radius: lampRadius, glow: fx.p.lampGlow, pulse: lanternPulse },
    close: { size: shut },
  });
  if (soft) {
    // Focused moonlit cast around the lantern on glowing themes without washing out the carved cloak
    fx.shape(glow, {
      name: 'lantern', at: OPEN,
      pos: (u) => [swayWorld * Math.sin(u * TAU), lampY],
      size: lampQuad * 1.15,
      color: 'accent', color2: 'core', glow: 0.9,
      alpha: (u) => (0.17 + 0.06 * Math.cos(u * TAU * 2)) * Math.min(1.2, fx.p.lampGlow * 0.75),
      p: { power: 2.6 },
      close: { alpha: keys([0, 1], [0.5, 0]) },
    });
    // Brief snuff glimmer on stop
    fx.shape(glow, {
      name: 'lantern', when: 'stop', dur: 0.22,
      pos: [0, lampY],
      size: lampQuad * 0.85,
      color: 'accent', color2: 'core', glow: 0.9,
      alpha: keys([0, 0.45], [0.25, 0.65], [1, 0]),
      p: { power: 2.0 },
    });
  }
  fx.light({
    name: 'lantern', at: OPEN, pos: [0, lampY],
    color: 'accent',
    intensity: (u) => (0.75 + 0.2 * Math.cos(u * TAU * 2)) * fx.p.lampGlow,
    radius: (2.2 + 1.4 * fx.p.lampGlow) * Math.sqrt(H / 2),
    close: { alpha: keys([0, 1], [0.7, 0]) },
  });

  // ====================================================================
  // 5. MIST: frosty parapet mist curling outward around the plinth
  // ====================================================================
  if (fx.p.mistRate > 0) {
    const mistScale = Math.sqrt(W) * (flat ? 0.68 : 1.08);
    fx.sprites({
      name: 'mist', sprite: 'puff', rate: fx.p.mistRate * fx.intensity,
      life: [0.65, 1.0],
      from: { shape: 'box', w: W * 2.1, h: 0.28, at: [0, 0.14] },
      dir: UP, spread: 2.75, speed: [0.5 * W, 1.15 * W],
      // Heavy cold parapet mist sinks gently toward the bridge deck (scaled by io.gravity)
      gravity: 0.48, drag: 1.45,
      wobble: calm ? undefined : { amp: 0.16, freq: 1.1 },
      size: [0.19 * mistScale, 0.32 * mistScale],
      sizeOver: pix ? keys([0, 0.35], [0.2, 1], [0.7, 0.8], [1, 0]) : keys([0, 0.35], [0.25, 1], [1, 0.4]),
      alpha: flat ? 0.85 : 0.68,
      alphaOver: pix ? undefined : fade(0.18, 0.42),
      color: ['accent', 'primary'], glow: 0.35,
      close: shrinkOut,
    });
    // Low cold dust-mist puff as the sentinel settles back onto the stone rail
    fx.sprites({
      name: 'mist', when: 'stop', at: 0.02, sprite: 'puff',
      count: Math.max(4, fx.p.mistRate * 0.45) * k, emit: 0.08,
      life: [0.24, 0.38],
      from: { shape: 'box', w: W * 1.4, h: 0.16, at: [0, 0.06] },
      dir: UP, spread: 2.8, speed: [0.8 * W, 1.5 * W],
      gravity: 0.55, drag: 2.2,
      size: [0.16 * mistScale, 0.25 * mistScale],
      sizeOver: keys([0, 0.5], [0.2, 1], [0.72, 0.85], [1, 0]),
      alpha: flat ? 0.85 : 0.62,
      alphaOver: pix ? undefined : fade(0.08, 0.4),
      color: ['accent', 'primary'], glow: 0.25,
    });
  }

  // ====================================================================
  // 6. GRIT SPARKS: heavy stone-grit sparks & chips beneath shifting feet
  // ====================================================================
  if (fx.p.gritSparks > 0) {
    const stepBoost = 0.8 + 0.25 * fx.p.stepSway;
    // Opening awakening stone-scrape burst
    fx.sprites({
      name: 'gritSparks', loop: false, at: 0.04, sprite: 'spark',
      count: Math.max(5, fx.p.gritSparks * 0.8) * k, emit: 0.12,
      life: [0.26, 0.46],
      from: { shape: 'box', w: W * 1.2, h: 0.1, at: [0, 0.08] },
      dir: UP, spread: 2.45, speed: [1.8 * stepBoost, 3.3 * stepBoost],
      gravity: 6.4, drag: 1.1,
      size: [0.06, 0.095], aspect: [2.4, 4.0],
      sizeOver: fall(0.35), alphaOver: pix ? undefined : fall(0.5),
      color: ['core', 'accent', 'primary'], glow: 0.95,
    });
    // Standing shifting-feet grit sparks (max life 0.5 divides PERIOD = 2)
    fx.sprites({
      name: 'gritSparks', at: OPEN, sprite: 'spark',
      rate: fx.p.gritSparks * 0.68 * fx.intensity,
      life: [0.3, 0.5],
      from: { shape: 'box', w: W * 1.25, h: 0.1, at: [0, 0.08] },
      dir: UP, spread: 2.5, speed: [1.5 * stepBoost, 2.8 * stepBoost],
      gravity: 6.2, drag: 1.1,
      size: [0.055, 0.09], aspect: [2.2, 3.8],
      sizeOver: particleSize, alphaOver: particleAlpha,
      color: ['core', 'accent', 'primary'], glow: 0.95,
      close: shrinkOut,
    });
    // Heavy stone mortar chips kicking out and dropping under gravity
    fx.sprites({
      name: 'gritSparks', at: OPEN, sprite: 'shard',
      rate: fx.p.gritSparks * 0.36 * fx.intensity,
      life: [0.32, 0.5],
      from: { shape: 'box', w: W * 1.15, h: 0.12, at: [0, 0.1] },
      dir: UP, spread: 2.35, speed: [1.2 * stepBoost, 2.4 * stepBoost],
      gravity: 6.8, drag: 0.85,
      size: [0.065, 0.105], aspect: pix ? [1, 1.3] : [1.15, 1.85],
      rot: pix ? 0 : [0, TAU], spin: calm || pix ? 0 : [-7, 7],
      sizeOver: particleSize, alphaOver: pix ? undefined : fall(0.55),
      color: ['accent', 'secondary'], glow: 0.35,
      close: shrinkOut,
    });
    // Heavy settling stone burst on stop
    fx.sprites({
      name: 'gritSparks', when: 'stop', at: 0.02, sprite: 'spark',
      count: Math.max(6, fx.p.gritSparks * 0.9) * k, emit: 0.08,
      life: [0.22, 0.38],
      from: { shape: 'box', w: W * 1.25, h: 0.1, at: [0, 0.08] },
      dir: UP, spread: 2.55, speed: [1.6 * stepBoost, 3.1 * stepBoost],
      gravity: 6.6, drag: 1.3,
      size: [0.06, 0.095], aspect: [2.4, 4.0],
      sizeOver: keys([0, 1], [0.65, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fall(0.45),
      color: ['core', 'accent', 'primary'], glow: 0.95,
    });
  }

  // ====================================================================
  // 7. FROST GLINTS: pale moonlit crystal motes rising past the cloak
  // ====================================================================
  if (fx.p.frostGlints > 0) {
    fx.sprites({
      name: 'frostGlints', at: OPEN, sprite: 'flare',
      rate: fx.p.frostGlints * fx.intensity,
      life: [0.65, 1.0],
      from: { shape: 'box', w: sentHalfW * 1.45, h: H * 0.72, at: [0, 0.1 + 0.48 * H] },
      dir: UP, spread: 0.55, speed: [0.28, 0.7],
      // Buoyant cold crystal glints rising gently (scaled by io.gravity)
      gravity: -0.9, drag: 0.4,
      wobble: calm ? undefined : { amp: 0.09, freq: 1.2 },
      size: [0.08, 0.14],
      sizeOver: pix ? keys([0, 0.35], [0.2, 1], [0.75, 0.85], [1, 0]) : bump(0.35),
      alphaOver: pix ? undefined : fade(0.15, 0.35),
      spin: calm || pix ? 0 : [-2.5, 2.5],
      color: ['core', 'accent'], glow: 1,
      close: shrinkOut,
    });
    // Final frost glints lifting off as the sentinel returns to stone
    fx.sprites({
      name: 'frostGlints', when: 'stop', sprite: 'mote',
      count: Math.max(4, fx.p.frostGlints * 0.7) * k, emit: 0.1,
      life: [0.22, 0.34],
      from: { shape: 'box', w: sentHalfW * 0.95, h: H * 0.6, at: [0, 0.1 + 0.42 * H] },
      dir: UP, spread: 0.45, speed: [0.8, 1.6], gravity: -1.1, drag: 0.8,
      size: [0.06, 0.10],
      sizeOver: keys([0, 1], [0.65, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fade(0.08, 0.3),
      color: ['core', 'accent'], glow: 1,
    });
  }

  // ====================================================================
  // SOUND & CAMERA FEEL
  // ====================================================================
  fx.sound('heavy', { volume: 0.65, pitch: 0.72 });
  fx.sound('rise', { at: 0.06, volume: 0.45, pitch: 0.9 });
  fx.sound('charge', { loop: true, volume: 0.32, pitch: 0.68 });
  fx.sound('heavy', { when: 'stop', volume: 0.7, pitch: 0.65 });
  fx.sound('whoosh', { when: 'stop', at: 0.08, volume: 0.35, pitch: 0.85 });

  if (!calm) {
    const tremor = Math.min(1.5, fx.p.stepSway);
    fx.feel({ shake: 0.12 * tremor, zoom: 0.012 });
    fx.feel({ when: 'stop', shake: 0.15 * tremor });
  }
}

export default defineEffect({
  id: 'earth.bridge-parapet-statue-moonwalk',
  title: 'Bridge Parapet Statues Step',
  category: 'earth',
  kind: 'rim',
  objects: ['plinth', 'sentinel', 'lantern'],
  source: 'bridge-parapet-statue-moonwalk/ysrin-rail-warden-lamp',
  use: 'A moonlit stone sentinel awakens on a bridge parapet with a cold lantern rim-halo, frosty mist and heavy stone-grit sparks beneath its shifting feet; play at the statue feet and stop when it settles back to stone.',
  find: {
    en: [
      'living statue', 'stone sentinel', 'bridge parapet', 'golem', 'warden', 'moonlit statue',
      'cold lantern', 'rim halo', 'stone step', 'parapet mist', 'grit sparks', 'awakening statue',
    ],
    zh: ['活体雕像', '石像守卫', '桥栏雕像', '石像鬼', '月光石像', '冷光提灯', '石像觉醒', '寒雾石屑'],
  },
  events: ['buff.defense', 'debuff.petrify', 'ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 1.9,
  center: [0, 0.9],
  // At wardenHeight 2.8, plinthWidth 1.45, lampGlow 1.8 and gritSparks 36, frost glints climb near y=4.0 and sparks drop near y=-1.3.
  extentMax: 3.6,
  elemental: true,
  params: {
    wardenHeight: {
      default: 2.0, min: 1.2, max: 2.8,
      about: 'Height of the awakened stone sentinel in units; 2.0 stands tall above a character.',
    },
    rimWidth: {
      default: 1.0, min: 0.4, max: 2.0,
      about: 'Thickness of the cold moonlit rim-halo tracing the sentinel hood and shoulders.',
    },
    lampGlow: {
      default: 1.0, min: 0.4, max: 1.8,
      about: 'Size and brilliance of the cold lantern held in the sentinel hands.',
    },
    plinthWidth: {
      default: 1.0, min: 0.65, max: 1.45,
      about: 'Half-width of the carved octagonal parapet plinth and step-ring beneath the feet, in units.',
    },
    stepSway: {
      default: 1.0, min: 0.2, max: 2.0,
      about: 'How heavily the sentinel shifts weight and cracks the stone plinth with each slow step.',
    },
    mistRate: {
      default: 12, min: 0, max: 28,
      about: 'Frosty parapet mist puffs rolling around the plinth per second; 0 for none.',
    },
    gritSparks: {
      default: 16, min: 0, max: 36,
      about: 'Heavy stone-grit sparks and mortar chips kicked out beneath the shifting feet per second; 0 for none.',
    },
    frostGlints: {
      default: 10, min: 0, max: 24,
      about: 'Pale frost crystal glints drifting up past the stone cloak per second; 0 for none.',
    },
  },
  variants: {
    frostbound: {
      about: 'A glacial midnight sentinel wreathed in heavy parapet mist, broad ice-blue rim light and abundant frost glints.',
      colors: ['#7ce8ff', '#2b4a8c', '#d4f7ff'],
      params: { rimWidth: 1.7, mistRate: 26, frostGlints: 22, gritSparks: 6 },
    },
    emberWarden: {
      about: 'A forge-lit basalt golem with a blazing amber lantern, heavy stone-grit sparks and no cold mist.',
      colors: ['#ff8a2b', '#4d2b24', '#ffd84a'],
      params: { lampGlow: 1.7, gritSparks: 32, stepSway: 1.7, mistRate: 0 },
      parts: { mist: { off: true } },
      shake: 1.5, pitch: 0.85,
    },
    tallObelisk: {
      about: 'A towering bridge colossus with a narrow lunar rim, wide plinth and slow heavy cadence.',
      speed: 0.65,
      params: { wardenHeight: 2.7, plinthWidth: 1.35, rimWidth: 0.55, lampGlow: 0.7 },
      pitch: 0.75,
    },
    silentWatch: {
      about: 'A compact, still rail guardian with a dim lantern and quiet frost glints, without sparks or mist.',
      params: { wardenHeight: 1.4, lampGlow: 0.55, stepSway: 0.3, mistRate: 0, gritSparks: 0, frostGlints: 8 },
      parts: { mist: { off: true }, gritSparks: { off: true } },
      volume: 0.5, shake: 0,
    },
    warmingSparks: {
      about: 'Cold grey carved stone warmed from below by bright amber-gold sparks, rising embers and a warm lower edge glow.',
      colors: ['#b8c5d4', '#9aa8b8', '#7c8a99'],
      params: {
        rimWidth: 0.8,
        lampGlow: 0.45,
        plinthWidth: 1.1,
        stepSway: 0.95,
        mistRate: 0,
        gritSparks: 36,
        frostGlints: 24,
      },
      parts: {
        mist: { off: true },
        lantern: { off: true },
        rimHalo: { colors: ['#a6b7c9', '#5a6673', '#ff8c24'], opacity: 0.72, glow: 0.75 },
        gritSparks: { colors: ['#ff7a14', '#7d8a99', '#ffc845'], size: 0.95, density: 1.3 },
        frostGlints: { colors: ['#ff9429', '#ff5914', '#ffe680'], size: 1.2, density: 1.35 },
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
