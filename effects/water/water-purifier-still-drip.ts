import { clamp01, defineEffect, ease, fade, fall, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { oilDrumStill, stillFirebox } from '../../shapes/water-water-purifier-still-drip.ts';

type Param = 'flameHeight' | 'emberDrift' | 'drumScale' | 'dents' | 'flicker' | 'dripRate' | 'steam' | 'grateGlow';

const UP = Math.PI / 2;
const DOWN = -Math.PI / 2;
// Two seconds: a whole number of frames at both 15 fps (toon: 30) and 12 fps (pixel: 24), so loops close cleanly.
const PERIOD = 2;
// Seconds the still settles into place and the firebox catches.
const IGNITE = 0.28;
// Seconds the fire takes to die down after stop(): firebox sinks first, then drum heat & grate fade cleanly.
const RELEASE = 0.85;

/** Both normal and reduced-motion versions share one builder so they stay aligned. */
function make(fx: Fx<Param>, calm: boolean): void {
  const S = fx.p.drumScale;
  const H = fx.p.flameHeight;
  const flk = calm ? fx.p.flicker * 0.12 : fx.p.flicker;
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const seed = fx.rand.next();
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Assembly geometry anchored around the ground line (y = 0 at base of bricks).
  const drumW = 1.08 * S;
  const drumH = 1.06 * S;
  // Bricks sit at uv.y = -0.78 inside the drum quad, so centre the quad at y = 0.78 * drumH.
  const drumY = 0.78 * drumH;
  // Firebox quad sits across the lower brick gap and rises up the drum's belly with flameHeight.
  const fireW = 1.04 * S;
  const fireH = 0.72 * S * (0.62 + 0.42 * H);
  // Keep grate base (uv.y = -0.68) seated just above ground (y = 0.12 * S).
  const fireY = 0.68 * fireH + 0.08 * S;
  // Condenser spout tip in effect coordinates: uv = (+0.86, +0.20) in the drum quad.
  const spoutX = 0.86 * drumW;
  const spoutY = drumY + 0.2 * drumH;
  // Ground catch puddle directly beneath the condenser spout.
  const puddleY = 0.04 * S;

  // Seamless periodic flicker curve (0..1) syncing warmth pool, light and firebox pulse.
  const firePulse = (u: number): number => {
    const a = 0.5 + 0.35 * Math.sin(u * TAU * 2 + seed * TAU) + 0.15 * Math.cos(u * TAU * 3 - seed * 4.5);
    return 0.5 + (a - 0.5) * clamp01(flk * 0.75);
  };
  const gentleBreath = pulse(1);

  // Close curves over the release (0 at stop, 1 at end):
  // 1. Firebox flames die down first (0..0.46).
  const fireCloseSize = flat
    ? (e: number): number => {
      const s = 1 - ease.in(clamp01(e / 0.46));
      return s < 0.22 ? 0 : s;
    }
    : keys([0, 1], [0.1, 0.9], [0.46, 0]);
  const fireCloseHeight = keys([0, 1], [0.44, 0]);

  // 2. Drum holds briefly as crawling side-light drains off, then shrinks/fades cleanly out before release ends.
  const drumCloseSize = flat
    ? (e: number): number => {
      const s = e < 0.52 ? 1 : 1 - ease.in(clamp01((e - 0.52) / 0.3));
      return s < 0.26 ? 0 : s;
    }
    : keys([0, 1], [0.54, 1], [0.84, 0]);
  const drumCloseCrawl = keys([0, 1], [0.42, 0.18], [0.76, 0]);
  const drumCloseGrate = keys([0, 1], [0.48, 0.25], [0.78, 0]);

  const introAlpha = flat ? 1 : fade(0.14, 0);
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };

  // ---- Warm firelight pool under the three bricks (soft themes only).
  if (soft) {
    fx.shape(glow, {
      name: 'warmth', loop: false, dur: IGNITE, space: 'ground', pos: [0, 0.18 * S],
      size: (u) => 1.7 * S * (0.4 + 0.6 * ease.outCubic(u)),
      color: 'secondary', color2: 'primary', glow: 0.92,
      alpha: (u) => 0.4 * ease.out(u) * (u < 1 ? 1 : 0), p: { power: 1.75 },
    });
    fx.shape(glow, {
      name: 'warmth', at: IGNITE, space: 'ground', pos: [0, 0.18 * S],
      size: (u) => 1.7 * S * (0.94 + 0.1 * firePulse(u)),
      color: 'secondary', color2: 'primary', glow: 0.92,
      alpha: (u) => (0.32 + 0.14 * firePulse(u)) * (0.7 + 0.3 * clamp01(fx.p.grateGlow)),
      p: { power: 1.75 },
      close: { alpha: keys([0, 1], [0.45, 0.35], [0.8, 0]) },
    });
  }

  // ---- Drum: cut-down dented oil drum resting on three bricks with crawling firebox light and side spout.
  const drumBase = { dents: fx.p.dents, flicker: flk, seed };
  const drumIntroScale = (u: number): number => 0.32 + 0.68 * ease.outBack(u);
  fx.shape(oilDrumStill, {
    name: 'drum', loop: false, dur: IGNITE,
    pos: (u) => [0, 0.78 * drumH * drumIntroScale(u)],
    size: [(u) => drumW * drumIntroScale(u), (u) => drumH * drumIntroScale(u)],
    color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.22,
    alpha: (u) => (u < 1 ? (typeof introAlpha === 'number' ? introAlpha : introAlpha(u)) : 0),
    p: { ...drumBase, crawl: (u) => H * (0.2 + 0.8 * ease.out(u)), grate: (u) => fx.p.grateGlow * (0.25 + 0.75 * ease.out(u)) },
  });
  fx.shape(oilDrumStill, {
    name: 'drum', at: IGNITE, pos: [0, drumY], size: [drumW, drumH],
    color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.22,
    p: { ...drumBase, crawl: H, grate: fx.p.grateGlow },
    close: flat
      ? { size: drumCloseSize, p: { crawl: drumCloseCrawl, grate: drumCloseGrate } }
      : { size: drumCloseSize, alpha: keys([0, 1], [0.54, 1], [0.82, 0]), p: { crawl: drumCloseCrawl, grate: drumCloseGrate } },
  });

  // ---- Firebox: glowing scrap-wood grate and low flames licking up between the three support bricks.
  const fireBase = { height: 0.78, grate: fx.p.grateGlow, flicker: flk, seed };
  const fireIntroH = (u: number): number => fireH * (0.25 + 0.75 * ease.outBack(u));
  fx.shape(stillFirebox, {
    name: 'firebox', loop: false, dur: IGNITE,
    pos: (u) => [0, 0.68 * fireIntroH(u) + 0.08 * S],
    size: [(u) => fireW * (0.4 + 0.6 * ease.outBack(u)), fireIntroH],
    color: 'secondary', color2: 'primary', color3: 'core', glow: 0.85,
    alpha: (u) => (u < 1 ? (typeof introAlpha === 'number' ? introAlpha : introAlpha(u)) : 0),
    p: fireBase,
  });
  fx.shape(stillFirebox, {
    name: 'firebox', at: IGNITE, pos: [0, fireY], size: [fireW, fireH],
    color: 'secondary', color2: 'primary', color3: 'core', glow: 0.85,
    p: fireBase,
    close: { size: fireCloseSize, p: { height: fireCloseHeight } },
  });

  // ---- Steam: pale condensed wisps lifting out of the clamped lid rim via buoyant negative gravity.
  const steamRate = fx.p.steam * n;
  const puffScale = Math.sqrt(S) / Math.sqrt(chunk);
  const rise = (0.6 + 0.35 * H) * Math.sqrt(S);
  const steamSizeOver = flat
    ? keys([0, 0.38], [0.22, 1], [0.74, 0.85], [1, 0])
    : keys([0, 0.45], [0.25, 0.95], [1, 1.3]);
  const steamAlphaOver = pix ? undefined : fade(0.18, 0.45);

  // Over a light background, blending core (yellow in toon/pixel) into accent (blue) passes through green;
  // keep steam and drips pure accent on light backdrops so they stay clean and crisp.
  const coolPaint = fx.look.backdrop === 'light' ? 'accent' : (['core', 'accent', 'accent'] as const);

  if (steamRate > 0) {
    fx.sprites({
      name: 'steam', sprite: 'puff', at: IGNITE * 0.6, rate: steamRate, life: [0.65, 1.0],
      from: { shape: 'line', from: [-0.46 * drumW, drumY + 0.56 * drumH], to: [0.46 * drumW, drumY + 0.56 * drumH] },
      dir: UP, spread: 0.38, speed: [0.42 * rise, 0.78 * rise], gravity: -0.95 * rise, drag: 0.85,
      size: [0.2 * puffScale, 0.32 * puffScale], sizeOver: steamSizeOver,
      rot: [0, TAU], spin: calm ? 0 : [-0.7, 0.7],
      wobble: calm ? undefined : { amp: 0.08 * S, freq: 1.1 },
      color: coolPaint, alpha: flat ? 0.78 : 0.42, alphaOver: steamAlphaOver,
      glow: 0.25, close: shrinkOut,
    });
    // One last steam puff venting off the cooling lid when stopped.
    fx.sprites({
      name: 'steam', when: 'stop', at: 0.06, sprite: 'puff', count: Math.max(2, fx.p.steam * 0.45 * k), emit: 0.18,
      life: [0.28, 0.42], from: { shape: 'line', from: [-0.36 * drumW, drumY + 0.54 * drumH], to: [0.36 * drumW, drumY + 0.54 * drumH] },
      dir: UP, spread: 0.35, speed: [0.5 * rise, 0.88 * rise], gravity: -0.9 * rise, drag: 1.0,
      size: [0.18 * puffScale, 0.28 * puffScale], sizeOver: keys([0, 0.4], [0.25, 1], [0.75, 0.85], [1, 0]),
      rot: [0, TAU], alpha: flat ? 0.78 : 0.38, alphaOver: pix ? undefined : fade(0.1, 0.4),
      color: coolPaint, glow: 0.2,
    });
  }

  // ---- Drips: clean purified water drops falling from the condenser spout under real positive gravity,
  // plus a compact repeating splash ripple where drops strike the catch cup/puddle below.
  const dripRate = fx.p.dripRate * n;
  const dropFall = Math.max(0.35, spoutY - puddleY);
  const dropG = 6.4 * S;
  // Time to fall from spoutY to puddleY under real gravity: t = sqrt(2 * h / g).
  const fallTime = Math.min(0.9, Math.max(0.38, Math.sqrt((2 * dropFall) / dropG)));

  if (dripRate > 0) {
    fx.sprites({
      name: 'drips', sprite: 'drop', at: IGNITE, rate: dripRate, life: [fallTime * 0.88, fallTime],
      from: { shape: 'point', at: [spoutX, spoutY - 0.03 * S] },
      dir: DOWN, spread: 0.06, speed: [0.1, 0.25], gravity: dropG, drag: 0.08,
      size: [0.055 * Math.sqrt(S), 0.078 * Math.sqrt(S)], aspect: [1.1, 1.38], rot: 'velocity',
      sizeOver: pix ? keys([0, 0.65], [0.14, 1], [0.85, 0.9], [1, 0]) : keys([0, 0.6], [0.14, 1], [0.9, 0.9], [1, 0.3]),
      alphaOver: pix ? undefined : fade(0.05, 0.12),
      color: coolPaint, glow: 0.75, close: shrinkOut,
    });
    // Compact elliptical splash ripple where purified droplets land beneath the spout.
    const rippleW = 0.28 * S;
    const rippleH = 0.16 * S;
    const rippleCycles = (u: number): number => (u * 2) % 1;
    if (flat) {
      fx.shape(solidRing, {
        name: 'drips', at: IGNITE + fallTime * 0.5, space: 'ground', pos: [spoutX, puddleY],
        size: [rippleW, rippleH], color: 'accent', color2: 'core', glow: 0,
        p: {
          radius: (u) => 0.15 + 0.72 * ease.outCubic(rippleCycles(u)),
          width: (u) => 0.16 * chunk * Math.max(0, 1 - rippleCycles(u) * 1.15),
        },
        close: { size: keys([0, 1], [0.35, 0]) },
      });
    } else {
      fx.shape(ring, {
        name: 'drips', at: IGNITE + fallTime * 0.5, space: 'ground', pos: [spoutX, puddleY],
        size: [rippleW * 1.25, rippleH * 1.25], color: 'accent', color2: 'core', glow: 0.75,
        alpha: (u) => 0.85 * Math.max(0, 1 - ease.out(rippleCycles(u))),
        p: {
          radius: (u) => (0.14 + 0.7 * ease.outCubic(rippleCycles(u))) / 1.25,
          width: (u) => (0.15 - 0.1 * rippleCycles(u)) / 1.25,
        },
        close: { size: keys([0, 1], [0.4, 0]) },
      });
    }
  }

  // ---- Embers: warm sparks lifting from the firebox grate and drifting gently up & sideways past the drum.
  // Note: Vec2 gravity uses +y = up in core/layers.ts, so positive y gives real upward buoyancy (scaled by Styling.gravity).
  const drift = fx.p.emberDrift;
  const emberRate = 12 * drift * n;
  const driftPush = (calm ? 0.3 : 0.72) * drift;
  const emberSizeOver = pix
    ? keys([0, 0.5], [0.15, 1], [0.78, 0.8], [1, 0])
    : keys([0, 0.35], [0.15, 1], [0.78, 0.72], [1, 0.18]);
  const emberAlphaOver = pix ? undefined : fade(0.06, 0.32);

  if (emberRate > 0) {
    // Opening crackle as scrap wood catches under the drum.
    fx.sprites({
      name: 'embers', loop: false, at: 0.04, sprite: 'spark', count: Math.max(3, 5 * drift * k), emit: 0.12,
      life: [0.24, 0.44], from: { shape: 'line', from: [-0.52 * S, 0.2 * S], to: [0.52 * S, 0.2 * S] },
      dir: UP + 0.25 * clamp01(drift), spread: 1.0, speed: [0.9 * rise, 1.8 * rise],
      gravity: [-0.6 * driftPush, 1.6 * rise], drag: 1.1,
      size: [0.05, 0.08], aspect: [2.0, 3.6], sizeOver: fall(0.35), alphaOver: pix ? undefined : fall(0.42),
      color: ['core', 'primary', 'secondary'], glow: 1,
    });
    // Standing buoyant embers lifting out of the grate and drifting past the left/upper dented drum side.
    fx.sprites({
      name: 'embers', sprite: 'mote', rate: emberRate * 0.72, life: [0.65, 1.0],
      from: { shape: 'line', from: [-0.66 * S, 0.24 * S], to: [0.58 * S, 0.24 * S] },
      dir: UP + 0.26 * clamp01(drift), spread: 0.7, speed: [0.8 * rise, 1.45 * rise],
      gravity: [-1.05 * driftPush, 2.2 * rise], drag: 0.65,
      size: [0.058, 0.098], sizeOver: emberSizeOver, alphaOver: emberAlphaOver,
      wobble: calm ? undefined : { amp: (0.09 + 0.07 * drift) * S, freq: 1.5 },
      color: ['core', 'primary', 'secondary'], glow: 1, close: shrinkOut,
    });
    // Occasional fast firebox grate sparks curling out past the drum sides.
    fx.sprites({
      name: 'embers', sprite: 'spark', rate: emberRate * 0.28, life: [0.32, 0.5],
      from: { shape: 'line', from: [-0.56 * S, 0.2 * S], to: [0.52 * S, 0.2 * S] },
      dir: UP + 0.18 * clamp01(drift), spread: 0.85, speed: [1.05 * rise, 1.85 * rise],
      gravity: [-0.65 * driftPush, 1.9 * rise], drag: 1.0,
      size: [0.044, 0.072], aspect: [2.2, 3.8], sizeOver: pix ? keys([0, 0.5], [0.2, 1], [1, 0]) : fall(0.3),
      alphaOver: pix ? undefined : fade(0.05, 0.32),
      color: ['core', 'primary', 'secondary'], glow: 1, close: shrinkOut,
    });
    // Dying lift of embers as the firebox settles out on stop.
    fx.sprites({
      name: 'embers', when: 'stop', at: 0.04, sprite: 'mote', count: Math.max(3, 4 * drift * k), emit: 0.16,
      life: [0.22, 0.36], from: { shape: 'line', from: [-0.45 * S, 0.2 * S], to: [0.45 * S, 0.2 * S] },
      dir: UP + 0.18 * clamp01(drift), spread: 0.7, speed: [0.8 * rise, 1.5 * rise],
      gravity: [-0.5 * driftPush, 1.4 * rise], drag: 1.1,
      size: [0.052, 0.088], sizeOver: keys([0, 1], [0.65, 0.85], [1, 0]),
      color: ['core', 'primary', 'secondary'], glow: 1,
    });
  }

  // ---- Dynamic firebox light warming the camp around the still.
  fx.light({
    name: 'light', loop: false, dur: IGNITE, pos: [0, 0.5 * S], color: 'primary',
    intensity: ramp(0.2, 0.95, ease.out), radius: 3.2 * S + 0.8,
  });
  fx.light({
    name: 'light', at: IGNITE, pos: [0, 0.5 * S], color: 'primary',
    intensity: (u) => (0.8 + 0.3 * firePulse(u) + 0.1 * gentleBreath(u)) * (0.7 + 0.3 * H),
    radius: 3.2 * S + 0.8,
    close: { alpha: keys([0, 1], [0.45, 0.38], [0.82, 0]) },
  });

  // ---- Sound & subtle ignition feel.
  fx.sound('whoosh', { volume: 0.4, pitch: 0.85 });
  fx.sound('rain', { loop: true, volume: 0.24, pitch: 0.72 });
  fx.sound('pop', { when: 'stop', volume: 0.32, pitch: 0.78 });
  if (!calm) {
    fx.feel({ shake: 0.025 });
  }
}

export default defineEffect({
  id: 'water.water-purifier-still-drip',
  title: 'Water Purifier Still Drip',
  category: 'water',
  use: 'A makeshift cut-down oil drum water still rests on three bricks over a low scrap-wood firebox, with firelight crawling up its dented side, rising embers, lid steam and clean water dripping from its spout.',
  find: {
    en: ['water still', 'oil drum still', 'water purifier', 'firebox glow', 'drip still', 'camp still', 'distiller', 'scrap boiler', 'purifier drip'],
    zh: ['净水器', '蒸馏器', '油桶炉', '滤水滴落', '营地净水', '蒸馏水'],
  },
  events: ['fire.burn'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: IGNITE,
  extent: 2.3,
  center: [0.15, 0.95],
  // At drumScale 1.55, flameHeight 1.8 and emberDrift 2.2, rising steam/embers and spout drips fit within 4.2 units.
  extentMax: 4.2,
  elemental: true,
  source: 'water-purifier-still-drip/oil-drum-still-firebox-glow',
  params: {
    flameHeight: { default: 1, min: 0.4, max: 1.8, about: 'Height of the firebox flames and how far warm light crawls up the dented oil drum.' },
    emberDrift: { default: 1, min: 0, max: 2.2, about: 'Amount and sideways drift of glowing embers lifting from the scrap-wood grate; 0 for none.' },
    drumScale: { default: 1, min: 0.6, max: 1.55, about: 'Size of the cut-down oil drum, brick supports and firebox assembly.' },
    dents: { default: 1, min: 0, max: 2, about: 'Depth of the hammered dents and light-catching ripples along the drum side; 0 for a smooth drum.' },
    flicker: { default: 1, min: 0, max: 2, about: 'How strongly the firebox flames and crawling drum-side firelight flicker; 0 holds a steady burn.' },
    dripRate: { default: 6, min: 0, max: 18, about: 'Purified water droplets falling from the condenser spout per second; 0 for none.' },
    steam: { default: 6, min: 0, max: 16, about: 'Steam wisps curling out from the clamped lid seam per second; 0 for none.' },
    grateGlow: { default: 1, min: 0.35, max: 1.8, about: 'Brightness of the glowing scrap-wood embers packed between the three support bricks.' },
  },
  variants: {
    steadySimmer: {
      about: 'A quiet fuel-saving camp still: low steady flame, gentle embers, slow clean drip and light lid steam.',
      colors: ['#ff9426', '#9e2e0b', '#5ce1ff'], speed: 0.8, volume: 0.6,
      params: { flameHeight: 0.55, flicker: 0.25, emberDrift: 0.5, dripRate: 4, steam: 3 },
    },
    hardBoil: {
      about: 'A roaring scrap-wood firing: tall flames crawling to the lid, heavy drifting embers, fast drips and thick venting steam.',
      colors: ['#ff7b14', '#b81d00', '#96f2ff'], volume: 1.25,
      params: { drumScale: 1.3, flameHeight: 1.65, emberDrift: 2.0, flicker: 1.7, dripRate: 15, steam: 14, grateGlow: 1.6 },
    },
    acidDistill: {
      about: 'A corroded chemical-recovery still: sickly green firebox light crawling up a heavily dented drum with toxic lime drips.',
      colors: ['#8cff2b', '#266b12', '#c8ff66'],
      params: { dents: 1.9, flameHeight: 1.35, emberDrift: 1.6, steam: 12, dripRate: 10 },
    },
    dryFirebox: {
      about: 'A glowing scrap-wood firebox warming an empty drum before boil: crawling heat and drifting embers with no steam or drips.',
      colors: ['#ff8021', '#851e08', '#ffd266'], speed: 0.9,
      params: { dripRate: 0, steam: 0, flameHeight: 1.15, grateGlow: 1.5, emberDrift: 1.4 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
