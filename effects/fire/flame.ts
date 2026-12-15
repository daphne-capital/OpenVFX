import { bump, defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { fireTongue } from '../../shapes/fire-tongue.ts';

type Param = 'size' | 'height' | 'wind' | 'smoke' | 'embers' | 'flicker' | 'spread' | 'glow';

const UP = Math.PI / 2;
/** One second: a whole number of drawings in both stepped themes (15 fps toon, 12 fps pixel), so the loop never stutters. */
const PERIOD = 1;
/** Seconds the opening ignition takes before handing off seamlessly to the standing loop. */
const OPEN = 0.16;
/** Seconds the ending takes after stop(): flames sink into glowing embers and a final puff of smoke. */
const RELEASE = 0.72;

/** Shared builder for full and reduced-motion versions so both stay in sync. */
function makeFire(fx: Fx<Param>, calm: boolean): void {
  const S = fx.p.size * Math.sqrt(fx.intensity);
  const H = fx.p.height;
  const spread = fx.p.spread;
  const flk = calm ? fx.p.flicker * 0.2 : fx.p.flicker;
  // Combine the effect's wind parameter with any world wind from Styling.wind so both bend the fire together.
  const wind = Math.max(-1.35, Math.min(1.35, fx.p.wind + fx.look.wind * 0.06));
  const glowAmt = fx.p.glow;
  const phase = fx.rand.next();

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  // Shrink standing particles quickly on stop so flat themes leave no dithered checker or stray specks.
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };

  // ---- 1. Warm flickering halo behind the fire (soft themes only; flat themes stay crisp).
  if (soft && glowAmt > 0) {
    fx.shape(glow, {
      name: 'glow', pos: [wind * 0.24 * S, 0.85 * S * H],
      size: [1.35 * S * Math.sqrt(spread) * (0.72 + 0.28 * glowAmt), 1.6 * S * H * (0.72 + 0.28 * glowAmt)],
      color: 'secondary', color2: 'primary', glow: 1,
      alpha: (u) => Math.min(0.85, (0.28 + 0.22 * glowAmt) * (0.9 + 0.1 * flk * Math.sin(u * TAU))),
      p: { power: 1.75 },
      close: { size: keys([0, 1], [0.7, 0.35], [0.9, 0]), alpha: keys([0, 1], [0.75, 0]) },
    });
  }

  // ---- 2. Thin smoke drawn behind the flames, rising cleanly above the tips and leaning with the wind.
  if (fx.p.smoke > 0) {
    const smokeRate = (flat ? 4.2 : 6.0) * fx.p.smoke * fx.intensity;
    const smokeP = Math.sqrt(S) / Math.sqrt(fx.look.chunk);
    fx.sprites({
      name: 'smoke', sprite: 'puff', rate: smokeRate, life: [0.75, PERIOD],
      from: { shape: 'box', w: 0.42 * S * Math.sqrt(spread), h: 0.2 * S, at: [wind * 0.58 * S * H, 1.62 * S * H] },
      dir: UP, spread: 0.34, speed: [0.95 * S * H, 1.55 * S * H],
      gravity: [wind * 2.6 * S, -1.4 * S * H], drag: 1.05,
      size: flat ? [0.13 * smokeP, 0.22 * smokeP] : [0.2 * smokeP, 0.34 * smokeP],
      sizeOver: flat
        ? keys([0, 0.35], [0.22, 0.85], [0.66, 0.92], [0.86, 0.35], [0.92, 0], [1, 0])
        : keys([0, 0.42], [0.28, 1], [1, 1.4]),
      rot: [0, TAU], spin: [-0.7, 0.7],
      wobble: { amp: 0.1 * S, freq: 1.3 },
      color: fx.recoloured('smoke') ? ['secondary', 'primary', 'secondary'] : ['secondary', 'dark', 'dark'],
      alpha: flat ? 0.68 : 0.34,
      alphaOver: flat ? 1 : fade(0.16, 0.52),
      glow: 0.05,
      close: shrinkOut,
    });
  }

  // ---- 3. Hot glowing base bed at the origin: anchors the fire on its torch, brazier or campfire spot.
  // Passing hole: -0.5 avoids a single-pixel pinprick where r == 0 in basic.ts `disc`.
  const baseW = 0.5 * S * Math.sqrt(spread) * (0.82 + 0.18 * glowAmt);
  fx.shape(disc, {
    name: 'base', loop: false, dur: OPEN, space: 'ground', pos: [0, 0.02],
    size: [ramp(baseW * 0.4, baseW, ease.outCubic), ramp(baseW * 0.28, baseW * 0.72, ease.outCubic)],
    color: 'primary', color2: 'core', glow: 0.85,
    alpha: (u) => u >= 1 - 1e-8 ? 0 : flat ? 1 : 0.4 + (0.42 + 0.12 * Math.sin(phase * TAU)) * ease.out(u),
    p: { radius: 0.78, hole: -0.5, bloom: 0.55 * glowAmt },
  });
  fx.shape(disc, {
    name: 'base', at: OPEN, space: 'ground', pos: [0, 0.02],
    size: [baseW, baseW * 0.72],
    color: 'primary', color2: 'core', glow: 0.85,
    alpha: flat ? 1 : (u) => 0.82 + 0.12 * Math.sin(u * TAU + phase * TAU),
    p: { radius: 0.78, hole: -0.5, bloom: 0.55 * glowAmt },
    close: { size: keys([0, 1], [0.55, 0.72], [0.85, 0]) },
  });

  // ---- 4. Standing overlapping tongues of flame: rooted at y = 0, looping seamlessly every 1 s.
  // Opening intro grows up solidly from the base (no ghostly alpha fade in flat themes) and hands off at OPEN
  // where U = 1 === 0 (mod 1). The quad widens with spread and wind and shifts downwind while `anchor` pins
  // the base at x = 0, so strong wind or wide bonfires never clip against the quad edge.
  const flameHalfH = 1.28 * S * H;
  const widthRoom = 0.75 * spread + 0.45 * Math.abs(wind) + 0.35;
  const flameHalfW = 1.15 * S * widthRoom;
  const quadShiftX = wind * 0.34 * S * H;
  const uvAnchor = -quadShiftX / Math.max(flameHalfW, 0.01);
  const uvSpread = spread / widthRoom;
  const uvWind = (wind * H) / widthRoom;
  const sinkTall = keys([0, 1], [0.58, 0]);
  const sinkQuad = keys([0, 1], [0.58, 1], [0.62, 0]);
  fx.shape(fireTongue, {
    name: 'flames', loop: false, dur: OPEN, pos: [quadShiftX, flameHalfH * 0.78],
    size: [flameHalfW, flameHalfH],
    color: 'primary', color2: 'core', color3: 'secondary', glow: 0.85,
    alpha: (u) => u >= 1 - 1e-8 ? 0 : 1,
    p: { tall: ramp(0.22, 1, ease.outCubic), spread: uvSpread, wind: uvWind, anchor: uvAnchor, flicker: flk, bloom: glowAmt, phase },
  });
  fx.shape(fireTongue, {
    name: 'flames', at: OPEN, pos: [quadShiftX, flameHalfH * 0.78],
    size: [flameHalfW, flameHalfH],
    color: 'primary', color2: 'core', color3: 'secondary', glow: 0.85,
    p: { tall: 1, spread: uvSpread, wind: uvWind, anchor: uvAnchor, flicker: flk, bloom: glowAmt, phase },
    close: { p: { tall: sinkTall }, size: sinkQuad },
  });

  // Small licking wisps breaking off the very top of the flame, life 0.5 s (divides 1 s period cleanly).
  const wispRate = (calm ? 3 : 8) * fx.intensity * (0.55 + 0.45 * Math.min(1.5, S));
  fx.sprites({
    name: 'flames', sprite: 'mote', rate: wispRate, life: [0.28, 0.5],
    from: { shape: 'box', w: 0.42 * S * Math.sqrt(spread), h: 0.22 * S * H, at: [wind * 0.48 * S * H, 1.48 * S * H] },
    dir: UP, spread: 0.35, speed: [0.6 * S * H, 1.2 * S * H],
    gravity: [wind * 2.4 * S, -1.8 * S * H], drag: 1.4,
    size: flat ? [0.045 * Math.sqrt(S), 0.08 * Math.sqrt(S)] : [0.07 * Math.sqrt(S), 0.13 * Math.sqrt(S)],
    sizeOver: flat ? keys([0, 0.6], [0.2, 1], [0.7, 0.4], [0.86, 0], [1, 0]) : keys([0, 0.45], [0.18, 1], [1, 0.1]),
    alphaOver: flat ? 1 : fade(0.08, 0.45),
    color: ['core', 'primary', 'secondary'], glow: 0.92,
    close: shrinkOut,
  });

  // ---- 5. Rising glowing embers popping up above the fire and drifting upward with the wind.
  if (fx.p.embers > 0) {
    const emberRate = fx.p.embers * fx.intensity;
    fx.sprites({
      name: 'embers', sprite: 'mote', rate: emberRate, life: [0.55, PERIOD],
      from: { shape: 'box', w: 0.6 * S * Math.sqrt(spread), h: 0.35 * S, at: [wind * 0.25 * S, 0.9 * S * H] },
      dir: UP, spread: 0.62, speed: [1.35 * S, 2.25 * S],
      gravity: [wind * 2.4 * S, -2.0 * S * H], drag: 1.15,
      size: [0.042 * Math.sqrt(S), 0.072 * Math.sqrt(S)],
      sizeOver: flat ? keys([0, 0.55], [0.15, 1], [0.74, 0.55], [0.88, 0], [1, 0]) : bump(0.22),
      alphaOver: flat ? 1 : fade(0.08, 0.38),
      wobble: { amp: 0.11 * S, freq: 2.2 },
      color: ['core', 'primary', 'primary', 'secondary'], glow: 1,
      close: shrinkOut,
    });
  }

  // ---- 6. Ending on stop(): dying embers pop up from the sinking flames, followed by a puff of smoke.
  const stopEmbers = fx.p.embers > 0 ? Math.max(1, Math.round(fx.p.embers * 1.2 * fx.intensity)) : 0;
  fx.sprites({
    name: 'embers', when: 'stop', sprite: 'mote', count: stopEmbers, emit: 0.18,
    life: [0.28, 0.45], from: { shape: 'disc', r: 0.45 * S * Math.sqrt(spread), at: [0, 0.18 * S] },
    dir: UP, spread: 1.05, speed: [1.05 * S, 2.1 * S],
    gravity: [wind * 2.0 * S, -1.6 * S], drag: 1.8,
    size: [0.045 * Math.sqrt(S), 0.08 * Math.sqrt(S)],
    sizeOver: flat ? keys([0, 0.7], [0.2, 1], [0.74, 0.5], [0.9, 0], [1, 0]) : keys([0, 0.6], [0.18, 1], [1, 0.1]),
    alphaOver: flat ? 1 : fade(0.05, 0.45),
    color: ['core', 'primary', 'secondary'], glow: 1,
  });

  if (fx.p.smoke > 0) {
    const stopSmoke = Math.max(3, Math.round((3 + 2.5 * fx.p.smoke) * fx.intensity));
    const smokeP = Math.sqrt(S) / Math.sqrt(fx.look.chunk);
    fx.sprites({
      name: 'smoke', when: 'stop', at: 0.08, sprite: 'puff', count: stopSmoke, emit: 0.14,
      life: [0.3, 0.46], from: { shape: 'disc', r: 0.34 * S * Math.sqrt(spread), at: [0, 0.28 * S] },
      dir: UP, spread: 0.68, speed: [0.9 * S, 1.6 * S],
      gravity: [wind * 2.0 * S, -1.2 * S], drag: 1.4,
      size: flat ? [0.14 * smokeP, 0.24 * smokeP] : [0.2 * smokeP, 0.34 * smokeP],
      sizeOver: flat
        ? keys([0, 0.4], [0.25, 0.95], [0.7, 0.8], [0.88, 0], [1, 0])
        : keys([0, 0.5], [0.35, 1.15], [1, 1.35]),
      rot: [0, TAU], spin: [-0.8, 0.8],
      color: fx.recoloured('smoke') ? ['secondary', 'primary', 'secondary'] : ['secondary', 'dark', 'dark'],
      alpha: flat ? 0.68 : 0.36,
      alphaOver: flat ? 1 : fade(0.12, 0.5),
      glow: 0.05,
    });
  }

  // ---- 7. Warm flickering light and steady fire sound.
  fx.light({
    name: 'light', pos: [0, 0.7 * S], color: 'primary',
    intensity: (u) => (0.95 + 0.18 * flk * Math.sin(u * TAU + phase * TAU) + 0.08 * flk * Math.cos(u * TAU * 2)) * (0.65 + 0.35 * glowAmt),
    radius: 3.6 * S + 1.2,
    close: { alpha: keys([0, 1], [0.68, 0]) },
  });

  fx.sound('whoosh', { loop: true, pitch: 0.62, volume: Math.min(1, 0.35 + 0.25 * fx.p.size) });
  fx.sound('whoosh', { when: 'stop', pitch: 0.9, volume: 0.34 });
}

export default defineEffect({
  id: 'fire.flame',
  title: 'Fire',
  category: 'fire',
  use: 'A steady fire burning in one spot such as a torch, brazier, campfire or burning barrel. Place it at the base of the flame and stop it to extinguish.',
  find: {
    en: ['fire', 'flame', 'torch', 'campfire', 'brazier', 'bonfire', 'candle', 'burning', 'hearth', 'fire loop'],
    zh: ['火焰', '火把', '篝火', '火盆', '火堆', '蜡烛', '燃烧'],
  },
  events: ['fire.burn'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0,
  extent: 2.4,
  center: [0, 1.35],
  // At combined max parameters (size 2, height 1.5, wind 1, spread 1.6, smoke 2.5, embers 28) the outer quad reaches 7.34 units.
  extentMax: 7.5,
  elemental: true,
  params: {
    size: { default: 1, min: 0.35, max: 2, about: 'Overall size of the fire: 0.35 is a candle flame, 1 a torch or brazier, 2 a roaring bonfire.' },
    height: { default: 1, min: 0.6, max: 1.5, about: 'How tall the flame tongues stretch relative to their width.' },
    wind: { default: 0.15, min: -1, max: 1, about: 'Sideways lean of the flames, embers and smoke; negative blows left, positive blows right.' },
    smoke: { default: 1, min: 0, max: 2.5, about: 'Amount of thin smoke rising above the flame and puffing on stop; 0 leaves clean fire.' },
    embers: { default: 10, min: 0, max: 28, about: 'Glowing embers popping up from the fire per second, 0 for none.' },
    flicker: { default: 1, min: 0, max: 2, about: 'How lively the tongues lick and sway; 0 holds a calm steady flame.' },
    spread: { default: 1, min: 0.45, max: 1.6, about: 'Width of the burning base and how far apart the flanking flame tongues sit.' },
    glow: { default: 1, min: 0, max: 2, about: 'Strength of the warm halo and base bed glow around the fire; 0 removes the halo.' },
  },
  variants: {
    candle: {
      about: 'A small, slender candle flame: tall and calm with no smoke, no base bed and no embers.',
      params: { size: 0.62, height: 1.45, spread: 0.62, flicker: 0.4, smoke: 0, embers: 0, wind: 0.05 },
      parts: { base: { off: true } }, volume: 0.3,
    },
    bonfire: {
      about: 'A roaring bonfire: huge, wide-spread blazing orange tongues sending up thick smoke and a shower of embers.',
      colors: ['#ff881a', '#d92800', '#ffe67a'],
      params: { size: 1.9, spread: 1.5, flicker: 1.6, embers: 26, smoke: 2.2, glow: 1.6 }, volume: 1.4,
    },
    witchfire: {
      about: 'Eerie emerald witchfire: tall, restless green tongues with bright diamond embers and no smoke.',
      colors: ['#4dff88', '#0a8f5a', '#d4ff7a'], shapes: { mote: 'diamond' },
      params: { size: 1.15, height: 1.45, flicker: 1.7, smoke: 0, embers: 18 },
    },
    blueFlame: {
      about: 'A fierce sapphire-white gas or arcane flame burning cleanly with no smoke and few sparks.',
      colors: ['#38b6ff', '#1b3bff', '#e8fbff'],
      params: { size: 0.95, height: 1.3, spread: 0.85, smoke: 0, embers: 6, glow: 1.4 },
    },
    windswept: {
      about: 'A torch caught in a strong gale: flames, embers and heavy smoke streaming hard to one side.',
      params: { size: 1.1, wind: 0.95, flicker: 1.8, embers: 20, smoke: 1.8 },
    },
  },
  build(fx) {
    makeFire(fx, false);
  },
  reduced(fx) {
    makeFire(fx, true);
  },
});
