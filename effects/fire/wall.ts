import { bump, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { fireCurtain, scorchLine } from '../../shapes/fire-wall.ts';
import { haze } from '../../shapes/warp.ts';

type Params = 'length' | 'height' | 'tongues' | 'flicker' | 'arch' | 'scorch' | 'embers' | 'smoke';

const UP = Math.PI / 2;
// Two seconds: exact whole number of drawings at 15 fps (toon) and 12 fps (pixel), so stepped loops never stutter.
const PERIOD = 2;
// Seconds the opening centre-out flame ripple takes.
const OPEN = 0.4;
// Seconds the closing ends-in collapse and smouldering embers take after stop().
const RELEASE = 0.75;
// Standing reveal value: ensures both ends (|x| = 1) sit at full height until close pulls reveal down from ends inward.
const FULL_REVEAL = 1.16;

/** Shared builder for normal and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const L = fx.p.length;
  const H = fx.p.height;
  const tongues = fx.p.tongues;
  const flicker = fx.p.flicker;
  const arch = fx.p.arch;
  const scorchW = fx.p.scorch;
  const emberRate = fx.p.embers;
  const smokeRate = fx.p.smoke;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const lightBg = fx.look.backdrop === 'light';
  const bloom = soft ? (lightBg ? 0.6 : 1) : 0;

  const emberColors: readonly Role[] = ['core', 'primary', 'secondary'];
  const smokeColors: readonly Role[] = ['secondary', 'dark'];

  // Quad framing: place `baseY` (uv.y = -0.89) right inside the scorch line at y = -0.03 for every wall height H.
  const wallHalfW = L * 0.56;
  const wallHalfH = H * 0.68;
  const wallPos: readonly [number, number] = [0, 0.89 * wallHalfH - 0.03];
  const scorchHalfH = Math.min(0.55, 0.24 * scorchW + 0.14);
  const scorchBand = Math.min(0.68, 0.36 * scorchW);

  // Intro phase ramps from -OPEN/PERIOD up to 0, handing off seamlessly to the standing layer at U = 0.
  const introPhase = ramp(-OPEN / PERIOD, 0);
  const introReveal = ramp(0.14, FULL_REVEAL, ease.outCubic);
  const flameCommon = { tongues, flicker, arch, calm: calm ? 1 : 0, bloom };

  // Closing curves: flames collapse from ends inward (`reveal` -> 0 by 0.65), then quad size zeroes cleanly.
  const flameClose = {
    p: { reveal: keys([0, 1], [0.64, 0]) },
    size: keys([0, 1], [0.66, 1], [0.68, 0]),
  };
  const introClose = {
    p: { reveal: keys([0, 1], [0.42, 0]) },
    size: keys([0, 1], [0.44, 1], [0.46, 0]),
  };
  // Scorch cools slightly after the flames drop, also from ends inward.
  const scorchClose = {
    p: { reveal: keys([0, 1], [0.15, 0.95], [0.8, 0]) },
    size: keys([0, 1], [0.82, 1], [0.84, 0]),
  };
  const shrinkOut = { size: keys([0, 1], [0.38, 0]) };

  // ---- 1. Glowing scorch line along the floor (opening ripple + standing pulse + ends-in cooldown).
  fx.shape(scorchLine, {
    name: 'scorch', loop: false, space: 'ground', dur: OPEN,
    pos: [0, 0], size: [wallHalfW, scorchHalfH],
    color: 'primary', color2: 'core', color3: 'secondary', glow: soft ? 0.75 : 0.1,
    p: { reveal: introReveal, width: scorchBand, loop: 0, phase: introPhase, bloom },
    close: introClose,
  });
  fx.shape(scorchLine, {
    name: 'scorch', at: OPEN, space: 'ground',
    pos: [0, 0], size: [wallHalfW, scorchHalfH],
    color: 'primary', color2: 'core', color3: 'secondary', glow: soft ? 0.75 : 0.1,
    p: { reveal: FULL_REVEAL, width: scorchBand, loop: 1, phase: 0, bloom },
    close: scorchClose,
  });

  // ---- 2. Soft radiant firelight aura behind the wall (soft themes only).
  if (soft) {
    const glowScale = lightBg ? 0.48 : 1;
    fx.shape(glow, {
      name: 'glow', loop: false, dur: OPEN,
      pos: [0, H * 0.44],
      size: [(u) => wallHalfW * (0.28 + 0.84 * ease.outCubic(u)), (u) => H * (0.35 + 0.45 * ease.outCubic(u))],
      color: 'primary', color2: 'core', glow: 0.9,
      alpha: (u) => 0.36 * glowScale * ease.out(u),
      p: { power: 2.0 },
      close: { alpha: fall(0, ease.out), size: keys([0, 1], [0.5, 0]) },
    });
    fx.shape(glow, {
      name: 'glow', at: OPEN,
      pos: [0, H * 0.44], size: [wallHalfW * 1.12, H * 0.8],
      color: 'primary', color2: 'core', glow: 0.9,
      alpha: (u) => (0.36 + (calm ? 0.02 : 0.06 * Math.sin(u * TAU * 3))) * glowScale,
      p: { power: 2.0 },
      close: { alpha: keys([0, 1], [0.68, 0]), size: keys([0, 1], [0.7, 0]) },
    });
  }

  // ---- 3. Heat shimmer band above the flames (hosts with scene-image; shares `flames` part name so turning flames off removes its heat haze).
  if (!calm) {
    fx.post(haze, {
      name: 'flames', anchored: true, at: 0.12, fallback: 'none',
      alpha: 1,
      p: {
        width: L * 0.65,
        height: H * 0.9,
        lift: H * 1.25,
        amount: 0.14 * (0.75 + 0.25 * flicker),
        grain: 0.45,
        rise: 2.0,
      },
      close: { alpha: keys([0, 1], [0.65, 0]) },
    });
  }

  // ---- 4. Rising dark wisps of smoke above the flame tips (drawn behind the main flames for depth).
  if (smokeRate > 0) {
    const smokeScale = 1 / Math.sqrt(chunk);
    fx.sprites({
      name: 'smoke', at: 0.18, sprite: 'puff',
      rate: smokeRate * fx.intensity, life: [0.65, 1.0],
      from: { shape: 'box', w: L * 0.84, h: H * 0.28, at: [0, H * 0.76] },
      dir: UP, spread: 0.42, speed: [0.35 * H, 0.75 * H], gravity: -1.1 * H, drag: 0.55,
      size: pix ? [0.11, 0.19] : [0.16 * smokeScale, 0.3 * smokeScale],
      sizeOver: pix ? keys([0, 0.35], [0.25, 1], [0.76, 0.75], [1, 0]) : keys([0, 0.35], [0.3, 1], [0.85, 1.15], [1, 0.85]),
      rot: pix ? 0 : [0, TAU], spin: calm || pix ? 0 : [-1.2, 1.2],
      alpha: pix ? 0.82 : soft ? (lightBg ? 0.24 : 0.34) : 0.62,
      alphaOver: pix ? fade(0.05, 0) : fade(0.18, 0.45),
      color: smokeColors, glow: 0,
      close: shrinkOut,
    });
  }

  // ---- 5. The tall, dense standing wall of fire (centre-out ripple intro -> seamless looping wall -> ends-in close).
  fx.shape(fireCurtain, {
    name: 'flames', loop: false, dur: OPEN,
    pos: wallPos, size: [wallHalfW, wallHalfH],
    color: 'primary', color2: 'core', color3: 'secondary', glow: soft ? 0.82 : 0.12,
    p: { ...flameCommon, reveal: introReveal, loop: 0, phase: introPhase },
    close: introClose,
  });
  fx.shape(fireCurtain, {
    name: 'flames', at: OPEN,
    pos: wallPos, size: [wallHalfW, wallHalfH],
    color: 'primary', color2: 'core', color3: 'secondary', glow: soft ? 0.82 : 0.12,
    p: { ...flameCommon, reveal: FULL_REVEAL, loop: 1, phase: 0 },
    close: flameClose,
  });

  // Opening ignition sparks popping up along the line as the ripple sweeps outward.
  if (emberRate > 0) {
    const sparkScale = 1 / Math.sqrt(chunk);
    fx.sprites({
      name: 'embers', loop: false, sprite: 'spark',
      count: Math.round(Math.min(28, 6 + emberRate * 0.5) * k), emit: OPEN * 0.82, life: [0.28, 0.5],
      from: { shape: 'line', from: [-L * 0.44, 0.08], to: [L * 0.44, 0.08] },
      dir: UP, spread: 0.55, speed: [0.8 * H, 1.8 * H], gravity: -2.4 * H, drag: 0.45,
      size: [0.055 * sparkScale, 0.095 * sparkScale], aspect: pix ? 1 : [2.0, 3.4],
      sizeOver: bump(0.24), alphaOver: pix ? fade(0.05, 0) : fade(0.06, 0.35),
      color: emberColors, glow: 1,
      close: shrinkOut,
    });

    // ---- 6. Standing stream of rising embers (max life 1.0 divides PERIOD = 2.0 cleanly).
    fx.sprites({
      name: 'embers', at: 0.1, sprite: 'mote',
      rate: emberRate * fx.intensity, life: [0.55, 1.0],
      from: { shape: 'box', w: L * 0.88, h: H * 0.45, at: [0, H * 0.48] },
      dir: UP, spread: 0.38, speed: [0.5 * H, 1.05 * H], gravity: -1.9 * H, drag: 0.35,
      size: [0.065 * sparkScale, 0.115 * sparkScale],
      sizeOver: keys([0, 0.3], [0.18, 1], [0.75, 0.75], [1, 0]),
      alphaOver: pix ? fade(0.05, 0) : fade(0.08, 0.3),
      wobble: calm ? undefined : { amp: 0.13, freq: 1.8 },
      color: emberColors, glow: 1,
      close: shrinkOut,
    });

    // ---- 7. Smouldering embers left drifting up as the wall collapses on stop.
    fx.sprites({
      name: 'embers', when: 'stop', sprite: 'mote',
      count: Math.round(Math.min(32, 8 + emberRate * 0.65) * k), emit: 0.2, life: [0.26, 0.38],
      from: { shape: 'box', w: L * 0.86, h: 0.22, at: [0, 0.14] },
      dir: UP, spread: 0.45, speed: [0.35 * H, 0.85 * H], gravity: -1.5 * H, drag: 0.4,
      size: [0.055 * sparkScale, 0.095 * sparkScale],
      sizeOver: keys([0, 0.4], [0.22, 1], [0.72, 0.7], [1, 0]),
      alphaOver: pix ? fade(0.04, 0) : fade(0.06, 0.35),
      wobble: calm ? undefined : { amp: 0.08, freq: 1.5 },
      color: emberColors, glow: 1,
    });
  }

  // ---- 8. Flickering firelight, ignition camera punch, and fire sounds.
  fx.light({
    name: 'light', pos: [0, H * 0.45], color: 'primary',
    intensity: (u) => 1.15 + (calm ? 0.05 : 0.25 * Math.sin(u * TAU * 3)),
    radius: L * 0.72 + H * 1.05,
    close: { alpha: keys([0, 1], [0.72, 0]) },
  });
  fx.feel({ at: 0.02, shake: 0.14 });
  fx.sound('whoosh', { volume: 0.85, pitch: 0.9 });
  fx.sound('rain', { loop: true, volume: 0.5, pitch: 0.55 });
  fx.sound('whoosh', { when: 'stop', volume: 0.5, pitch: 0.72 });
}

export default defineEffect({
  id: 'fire.wall',
  title: 'Fire wall',
  category: 'fire',
  use: 'A blazing line of fire blocks a passage or divides an arena; play at the wall centre along x and stop it when the flames die down.',
  find: {
    en: ['fire wall', 'wall of fire', 'flame barrier', 'flame wall', 'fire line', 'blazing wall', 'firewall', 'pyro wall'],
    zh: ['火墙', '烈焰之墙', '火焰屏障', '火线', '烈火墙', '火焰阻挡'],
  },
  events: ['fire.burn'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.08,
  extent: 2.8,
  center: [0, 1.0],
  // At max height 3.2 and length 6, rising embers and smoke reach ~4.7 units above center.y 1.0.
  extentMax: 5.0,
  elemental: true,
  needs: ['scene-image'],
  params: {
    length: { default: 3.6, min: 1.6, max: 6, about: 'Length of the fire wall along the floor in units; 3.6 blocks a wide corridor.' },
    height: { default: 1.8, min: 0.8, max: 3.2, about: 'Peak height of the standing flames at the centre, in units.' },
    tongues: { default: 7, min: 3, max: 14, about: 'Number of distinct flame tongues dancing along the wall.' },
    flicker: { default: 1, min: 0.2, max: 2, about: 'How wildly the flame tongues leap and flicker in height.' },
    arch: { default: 0.42, min: 0, max: 0.65, about: 'How much taller the middle is than the ends: 0 is a level wall, 0.65 a steep peak.' },
    scorch: { default: 1, min: 0.4, max: 2, about: 'Width of the glowing scorch line burning along the floor.' },
    embers: { default: 24, min: 0, max: 56, about: 'Glowing embers streaming upward from the flames per second.' },
    smoke: { default: 10, min: 0, max: 24, about: 'Smoke wisps drifting up above the flames per second.' },
  },
  variants: {
    inferno: {
      about: 'A towering inferno: a wider, taller curtain of roaring orange-red fire with dense embers and thick smoke.',
      colors: ['#ff7b1a', '#c41e00', '#fff2a6'],
      params: { length: 4.8, height: 2.6, tongues: 10, flicker: 1.6, embers: 44, smoke: 18 },
    },
    frost: {
      about: 'A jagged wall of freezing blue-white crystal fire with drifting diamond flakes and no smoke.',
      colors: ['#7ce6ff', '#1e6bff', '#ffffff'],
      shapes: { mote: 'diamond', spark: 'diamond' },
      params: { tongues: 11, flicker: 0.65, arch: 0.45, smoke: 0, embers: 28 },
    },
    cursed: {
      about: 'A wall of eerie green-violet eldritch flames: tall, slow-writhing tongues over a wide scorch line with heavy smoke.',
      colors: ['#5cff6b', '#5a1fb8', '#e6ff99'],
      speed: 0.72,
      params: { height: 2.3, tongues: 6, flicker: 1.5, smoke: 20, scorch: 1.4 },
    },
    lowBarrier: {
      about: 'A wide, level knee-high fire barrier for arena edges, with many compact tongues and almost no smoke.',
      params: { length: 5.2, height: 1.0, arch: 0.05, tongues: 12, smoke: 2, embers: 16 },
    },
    hearth: {
      about: 'A compact campfire-sized flame wall with steady tongues, light embers and a slim floor scorch.',
      params: { length: 1.9, height: 1.3, tongues: 5, flicker: 0.75, scorch: 0.6, embers: 14, smoke: 6 },
      volume: 0.7,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
