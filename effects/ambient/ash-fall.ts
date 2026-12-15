import { clamp01, defineEffect, ease, fade, keys, pulse, TAU } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { ashHaze } from '../../shapes/ash-haze.ts';

type Params = 'density' | 'glowShare' | 'wind' | 'area' | 'height' | 'flakeSize' | 'flutter' | 'haze';

// Four seconds: a whole number of drawings in every stepped theme (60 at 15 fps, 48 at 12 fps), so loops never stutter.
const PERIOD = 4;
// Seconds the flakes take to thin out after stop().
const RELEASE = 1;
// Air drag on drifting ash. Terminal fall speed is g / DRAG: slow, airy flakes rather than fast rain streaks.
const DRAG = 3.2;
// Cap total in-air flakes so extreme density + wide area + intensity 3 stays well inside the particle budget.
const MOST = 720;

/** Shared builder for both full and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const half = fx.p.area / 2;
  const top = fx.p.height / 2;
  const wind = fx.p.wind;
  // In reduced motion the core halves counts and farFlakes is omitted, so each calm flake draws slightly fuller to stay legible.
  const flakeScale = fx.p.flakeSize * (calm ? 1.25 : 1) * (fx.look.theme.pixel ? 1 : 1.2);
  const flutter = calm ? 0 : fx.p.flutter;
  const glowShare = fx.p.glowShare;
  const hazeAmt = fx.p.haze;

  // Flat themes (toon, pixel) draw solid crisp marks with no semi-transparent paint; soft themes allow soft fades.
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  // Soft themes blur edges and have chunk 1 (vs 1.5-1.7 in flat themes), so flakes scale up there to keep crisp weight.
  const softBoost = 1 + 0.78 * fx.look.edge;
  // Let the theme supply soot and paper until a game paints that layer.
  const soot = (name: string) => fx.recoloured(name) ? 'primary' as const : 'dark' as const;

  // Base terminal fall speed (~1.5 to 2.0 u/s at default height), scaling mildly with height so tall areas stay filled.
  const tall = Math.max(0.75, fx.p.height / 6.2);
  const gMain = 5.2 * tall * (calm ? 0.72 : 1);
  const gFar = 3.6 * tall;
  const gCinder = 6.0 * tall * (calm ? 0.72 : 1);
  // Upwind offset so wind-slanted flakes still enter cleanly across the full width of the area.
  const driftSpan = wind * Math.min(2.4, top * 0.75);
  const spawnW = fx.p.area * 1.04 + Math.abs(driftSpan) * 0.6;
  const spawnH = fx.p.height * 0.92;
  const spawnAt = [-driftSpan * 0.35, top * 0.14] as const;

  // Particle budget scaling: keep a balanced total count while glowShare shifts the mix toward glowing cinders.
  const areaFactor = (fx.p.area * fx.p.height) / (7.2 * 6.2);
  const coldShare = 1 - 0.42 * glowShare;
  const farRateBase = calm ? 0 : 12 * areaFactor * coldShare;
  const mainRateBase = 24 * areaFactor * coldShare;
  const paleRateBase = 17 * areaFactor * coldShare;
  const cinderRateBase = 22 * areaFactor * glowShare;
  const sparkRateBase = 14 * areaFactor * glowShare;
  const hazeWispBase = !soft && hazeAmt > 0 ? 4.5 * areaFactor * Math.min(1.6, hazeAmt) : 0;

  const rawInAir = (
    farRateBase * 2 + mainRateBase * 2 + paleRateBase * 2 + cinderRateBase * 2 + sparkRateBase * 1 + hazeWispBase * 4
  ) * fx.p.density * fx.intensity;
  const k = fx.p.density * fx.intensity * Math.min(1, MOST / Math.max(1e-6, rawInAir));

  // Boundary clipping inside [-half, half] x [-top, top]: soft alpha fade in soft themes, crisp size shrink in flat
  // themes so toon and pixel never show half-transparent ghosts or checkerboard dither.
  const sideBand = Math.min(0.78, half * 0.22);
  const vertBand = Math.min(0.7, top * 0.22);
  const clipEdge = (p: Particle): void => {
    const ex = clamp01((half - Math.abs(p.x)) / sideBand);
    const ey = clamp01((top - Math.abs(p.y)) / vertBand);
    const edge = ease.smooth(ex) * ease.smooth(ey);
    if (flat) {
      p.size *= edge;
      if (edge < 0.08) p.alpha = 0;
    } else {
      p.alpha *= edge;
    }
  };

  // On stop(): no new flakes spawn; in-flight flakes thin out gently in soft themes, or shrink crisply shut in flat themes.
  const flakeClose = flat
    ? { size: keys([0, 1], [0.34, 0]) }
    : { size: keys([0, 1], [0.85, 0.28], [0.98, 0]), alpha: keys([0, 1], [0.65, 0.45], [0.95, 0]) };

  // Life curves: flat themes pop in and out by size at full alpha (zero ghosts/checkers); soft themes blend alpha + size.
  const flakeSizeOver = flat
    ? keys([0, 0], [0.12, 1], [0.84, 0.92], [1, 0])
    : keys([0, 0.42], [0.14, 1], [0.82, 0.9], [1, 0.3]);
  const flakeAlphaOver = flat ? 1 : fade(0.14, 0.26);

  // ---- 1. Faint atmospheric volcanic haze hanging over the area
  if (hazeAmt > 0) {
    if (soft) {
      const baseAlpha = fx.look.backdrop === 'light' ? 0.11 : calm ? 0.23 : 0.19;
      const hazeAlpha = Math.min(0.36, baseAlpha * hazeAmt * (0.78 + 0.22 * Math.min(1.5, fx.intensity)));
      fx.shape(ashHaze, {
        name: 'haze',
        size: [half * 1.04, top * 1.04],
        color: soot('haze'),
        color2: 'secondary',
        color3: fx.recoloured('haze') ? 'accent' : 'primary',
        alpha: (u) => hazeAlpha * (0.9 + 0.1 * pulse(1)(u)),
        glow: 0.04,
        p: {
          wind,
          drift: calm ? 0 : 1,
          scale: 2.3,
          density: 0.85,
        },
        close: { alpha: keys([0, 1], [0.85, 0]) },
      });
    } else {
      // Flat themes: thin, solid horizontal smoke wisps drifting slowly across the sky behind the flakes (no ghosts).
      const wispSize = Math.min(1.35, 0.7 + 0.3 * hazeAmt);
      fx.sprites({
        name: 'haze',
        sprite: 'puff',
        rate: hazeWispBase * k,
        life: [2.8, PERIOD],
        from: { shape: 'box', w: half * 1.6, h: top * 1.45, at: [0, top * 0.12] },
        dir: Math.atan2(-0.25, wind),
        spread: 0.22,
        speed: [0.35, 0.65],
        gravity: [wind * 0.7, -0.6],
        drag: 2.6,
        size: [0.055 * wispSize, 0.08 * wispSize],
        aspect: [3.2, 4.8],
        sizeOver: keys([0, 0], [0.16, 1], [0.82, 0.95], [1, 0]),
        rot: [-0.08, 0.08],
        spin: 0,
        color: [soot('haze'), 'secondary'],
        alpha: 1,
        alphaOver: 1,
        glow: 0,
        each: clipEdge,
        close: { size: keys([0, 1], [0.34, 0]) },
      });
    }
  }

  // ---- 2. Distant smaller charred ash flakes for depth (skipped in reduced motion to eliminate parallax)
  if (!calm) {
    fx.sprites({
      name: 'farFlakes',
      sprite: 'mote',
      rate: farRateBase * k,
      life: [1.5, 2],
      from: { shape: 'box', w: spawnW, h: spawnH, at: spawnAt },
      dir: Math.atan2(-1, wind),
      spread: 0.45,
      speed: [0.5, 1.0],
      gravity: [wind * gFar, -gFar],
      drag: DRAG,
      size: [0.06 * flakeScale * softBoost, 0.095 * flakeScale * softBoost],
      aspect: [1.3, 1.9],
      sizeOver: flakeSizeOver,
      rot: [0, TAU],
      spin: [-1.4 * flutter, 1.4 * flutter],
      wobble: flutter > 0 ? { amp: 0.22 * flutter, freq: 1.25 } : undefined,
      color: [soot('farFlakes'), 'secondary'],
      alpha: flat ? 1 : 0.72,
      alphaOver: flakeAlphaOver,
      glow: 0.16,
      each: clipEdge,
      close: flakeClose,
    });
  }

  // ---- 3. Main tumbling charred ash flakes: smouldering secondary cooling quickly into dark soot
  fx.sprites({
    name: 'flakes',
    sprite: 'shard',
    rate: mainRateBase * k,
    life: [1.5, 2],
    from: { shape: 'box', w: spawnW, h: spawnH, at: spawnAt },
    dir: Math.atan2(-1, wind),
    spread: 0.55,
    speed: [0.7, 1.35],
    gravity: [wind * gMain, -gMain],
    drag: DRAG,
    size: [0.095 * flakeScale * softBoost, 0.16 * flakeScale * softBoost],
    aspect: [1.55, 2.55],
    sizeOver: flakeSizeOver,
    rot: [0, TAU],
    spin: [-2.6 * flutter, 2.6 * flutter],
    wobble: flutter > 0 ? { amp: 0.36 * flutter, freq: 1.55 } : undefined,
    color: ['secondary', soot('flakes'), soot('flakes')],
    alpha: flat ? 1 : 0.96,
    alphaOver: flakeAlphaOver,
    glow: 0.34,
    each: clipEdge,
    close: flakeClose,
  });

  // ---- 4. Pale papery ash flakes catching the sky light: accent cooling into pale light ash
  fx.sprites({
    name: 'paleFlakes',
    sprite: 'shard',
    rate: paleRateBase * k,
    life: [1.5, 2],
    from: { shape: 'box', w: spawnW, h: spawnH, at: spawnAt },
    dir: Math.atan2(-1, wind),
    spread: 0.5,
    speed: [0.65, 1.25],
    gravity: [wind * (gMain * 0.92), -gMain * 0.92],
    drag: DRAG,
    size: [0.08 * flakeScale * softBoost, 0.135 * flakeScale * softBoost],
    aspect: [1.35, 2.15],
    sizeOver: flakeSizeOver,
    rot: [0, TAU],
    spin: [-2.2 * flutter, 2.2 * flutter],
    wobble: flutter > 0 ? { amp: 0.32 * flutter, freq: 1.4 } : undefined,
    color: ['accent', fx.recoloured('paleFlakes') ? 'core' : 'light'],
    alpha: flat ? 1 : 0.92,
    alphaOver: flakeAlphaOver,
    glow: 0.45,
    each: clipEdge,
    close: flakeClose,
  });

  // ---- 5. Glowing cooling flakes: hot ember-edged scraps + brief cooling sparks from the burning sky
  if (glowShare > 0) {
    fx.sprites({
      name: 'cinders',
      sprite: 'shard',
      rate: cinderRateBase * k,
      life: [1.4, 2],
      from: { shape: 'box', w: spawnW, h: spawnH, at: spawnAt },
      dir: Math.atan2(-1, wind),
      spread: 0.5,
      speed: [0.85, 1.55],
      gravity: [wind * gCinder, -gCinder],
      drag: DRAG,
      size: [0.085 * flakeScale * softBoost, 0.145 * flakeScale * softBoost],
      aspect: [1.45, 2.3],
      sizeOver: flat
        ? keys([0, 0], [0.1, 1], [0.78, 0.82], [1, 0])
        : keys([0, 0.5], [0.1, 1.08], [0.75, 0.85], [1, 0.25]),
      rot: [0, TAU],
      spin: [-3.0 * flutter, 3.0 * flutter],
      wobble: flutter > 0 ? { amp: 0.28 * flutter, freq: 1.8 } : undefined,
      color: ['core', 'primary', 'primary', 'secondary', soot('cinders')],
      alpha: 1,
      alphaOver: flat ? 1 : fade(0.08, 0.24),
      glow: 0.95,
      each: clipEdge,
      close: flakeClose,
    });
    fx.sprites({
      name: 'cinders',
      sprite: 'spark',
      rate: sparkRateBase * k,
      life: [0.7, 1],
      from: { shape: 'box', w: spawnW * 0.95, h: spawnH * 0.9, at: [spawnAt[0], top * 0.24] },
      dir: Math.atan2(-1, wind),
      spread: 0.55,
      speed: [0.9, 1.6],
      gravity: [wind * gCinder, -gCinder],
      drag: DRAG,
      size: [0.055 * flakeScale * softBoost, 0.09 * flakeScale * softBoost],
      aspect: [1.3, 1.9],
      sizeOver: flat
        ? keys([0, 0], [0.12, 1], [0.75, 0.7], [1, 0])
        : keys([0, 0.45], [0.12, 1], [0.72, 0.75], [1, 0.2]),
      rot: [0, TAU],
      spin: [-3.6 * flutter, 3.6 * flutter],
      wobble: flutter > 0 ? { amp: 0.24 * flutter, freq: 2.0 } : undefined,
      color: ['core', 'primary', 'accent'],
      alpha: 1,
      alphaOver: flat ? 1 : fade(0.08, 0.3),
      glow: 1,
      each: clipEdge,
      close: flakeClose,
    });
  }

  // ---- 6. Subtle warm overhead glow from the burning sky
  fx.light({
    name: 'light',
    pos: [0, top * 0.45],
    color: 'primary',
    intensity: (u) => (0.28 + 0.18 * glowShare) * (0.85 + 0.15 * pulse(2)(u)),
    radius: Math.max(half, top) * 1.4,
    close: { alpha: keys([0, 1], [0.85, 0]) },
  });

  fx.sound('rain', { loop: true, pitch: 0.48, volume: Math.min(1, 0.22 + 0.18 * fx.p.density) });
}

export default defineEffect({
  id: 'ambient.ash-fall',
  title: 'Falling ash',
  category: 'ambient',
  use: 'Volcanic or post-fire ash drifts down across an area from a burning sky; play it centred on the zone and stop it when the air clears.',
  find: {
    en: ['ash', 'ash fall', 'falling ash', 'volcanic ash', 'cinders', 'soot', 'burning sky', 'fallout', 'ruins', 'ember ash'],
    zh: ['灰烬', '飘落的灰烬', '火山灰', '余烬', '煤灰', '废墟飘灰', '焚天灰烬'],
  },
  events: ['ambient.dust'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.25,
  extent: 4,
  // At area 16, height 11, flakeSize 2: half-width 8 + haze/flake margin ~8.6.
  extentMax: 8.8,
  elemental: true,
  params: {
    density: { default: 1, min: 0.25, max: 2.5, about: 'How thickly the ash falls: 0.25 is a light drift, 1 steady ashfall, 2.5 a heavy shower.' },
    glowShare: { default: 0.35, min: 0, max: 1, about: 'Share of falling flakes still glowing at their edges and cooling as they drop; 0 for none.' },
    wind: { default: 0.35, min: -1.2, max: 1.2, about: 'Sideways drift per unit of fall: negative blows left, 0 drops straight down, positive blows right.' },
    area: { default: 7.2, min: 3, max: 16, about: 'Width of the ashfall area in units.' },
    height: { default: 6.2, min: 3, max: 11, about: 'Height of the ashfall area in units, from sky to ground.' },
    flakeSize: { default: 1, min: 0.5, max: 2, about: 'Size of the falling ash flakes and glowing cinders: 0.5 fine dust, 2 large charred scraps.' },
    flutter: { default: 1, min: 0, max: 2.2, about: 'How strongly the flakes sway and tumble on drafts; 0 lets them drop steadily without fluttering.' },
    haze: { default: 1, min: 0, max: 2, about: 'Strength of the smoky volcanic haze hanging over the area; 0 for none.' },
  },
  variants: {
    volcanic: {
      about: 'A heavy volcanic eruption: thick charred flakes, blazing orange-red cinders and dense smoky haze.',
      colors: ['#ff7b1c', '#b83214', '#ffd066'],
      glow: 1.2,
      params: { density: 2, glowShare: 0.75, wind: 0.6, flakeSize: 1.3, haze: 1.6 },
    },
    cold: {
      about: 'Dead aftermath ash: pale and charcoal soot fluttering slowly down with no glowing cinders left.',
      colors: ['#9aa8b8', '#465060', '#dce4ec'],
      glow: 0.3,
      params: { density: 0.85, glowShare: 0, wind: 0.15, flutter: 1.4, haze: 1.2 },
    },
    wildfire: {
      about: 'A wind-driven wildfire squall: strong sideways gusts carrying swirling fine ash and hot cinders across a wide span.',
      colors: ['#ff9c2a', '#d94814', '#ffe07d'],
      volume: 1.2,
      params: { density: 1.5, glowShare: 0.85, wind: 1.1, area: 12, flakeSize: 0.75, flutter: 1.8 },
    },
    sparse: {
      about: 'Large, widely spaced scraps drift through quiet ruins after the smoke has cleared.',
      params: { density: 0.4, glowShare: 0.15, wind: 0.1, flakeSize: 1.55, haze: 0 },
      parts: { farFlakes: { off: true } },
    },
    blight: {
      about: 'Eerie arcane or toxic fallout: slow violet-green ash drifting through thick glowing mist.',
      colors: ['#a8ff4a', '#5c2899', '#d6ff8a'],
      speed: 0.75,
      glow: 1.3,
      params: { density: 1.3, glowShare: 0.5, wind: -0.4, flakeSize: 1.2, haze: 1.5 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
