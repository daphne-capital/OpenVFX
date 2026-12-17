import { defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { dawnLightFan, sunriseEggShell } from '../../shapes/light-sunrise-egg-cracking.ts';

type Params =
  | 'crackLength'
  | 'lightLeak'
  | 'crackSpeed'
  | 'eggSize'
  | 'rayCount'
  | 'shellSplit'
  | 'shards'
  | 'motes';

/** Total play duration in seconds. */
const DURATION = 2.0;

/**
 * Shared builder for both normal and reduced-motion plays.
 * In `calm` (reduced-motion) mode: steadier dawn rays without rotation spin and gentler shard bounce while
 * preserving the travelling hairline crack, widening yolk-gold light leak, shell split, and dawn audio.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const crackLen = fx.p.crackLength;
  const leak = fx.p.lightLeak;
  const crackSpd = fx.p.crackSpeed;
  const eggR = fx.p.eggSize;
  const rays = Math.round(fx.p.rayCount);
  const split = fx.p.shellSplit;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const hot: Role = 'core';

  // How quickly the hairline crack completes its left-to-right journey across the sky-egg
  const crackEndFrac = Math.min(0.68, Math.max(0.24, 0.46 / crackSpd));
  const shellSize = eggR * (flat ? Math.sqrt(chunk) : 1);

  // ---- 1. Radiant Dawn Sunbeams (`dawnRays`): golden shafts of yolk light spilling out behind the widening crack.
  const rayAt = Math.min(0.28, crackEndFrac * 0.42);
  const rayDur = DURATION - rayAt - 0.06;
  const rayScale = eggR * (1.26 + 0.14 * leak) * (flat ? Math.sqrt(chunk) : 1);
  fx.shape(dawnLightFan, {
    name: 'dawnRays',
    at: rayAt,
    dur: rayDur,
    pos: [0, -0.02],
    size: rayScale,
    color: 'primary',
    color2: hot,
    color3: 'accent',
    glow: soft ? 0.68 : 0,
    alpha: flat ? (u) => (u < 0.94 ? 1 : 0) : keys([0, 0], [0.22, 0.88], [0.7, 0.72], [1, 0]),
    p: {
      rays,
      leak,
      spin: calm ? 0 : (u) => u * 0.26,
      scale: (u) => {
        if (u < 0.24) return 0.25 + 0.75 * ease.out(u / 0.24);
        if (u > 0.72) {
          const s = 1 - ease.in((u - 0.72) / 0.28);
          return flat && s < 0.28 ? 0 : s;
        }
        return 1;
      },
    },
  });

  // ---- 2. Giant Sky-Egg Shell (`skyShell`): twilight egg dome cracking open along a jagged horizon seam.
  fx.shape(sunriseEggShell, {
    name: 'skyShell',
    at: 0,
    dur: DURATION - 0.04,
    pos: [0, 0],
    size: shellSize,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.45 + 0.16 * leak : 0,
    alpha: flat ? (u) => (u < 0.96 ? 1 : 0) : keys([0, 0], [0.08, 0.98], [0.74, 0.92], [1, 0]),
    p: {
      progress: (u) => ease.inOut(Math.min(1, u / crackEndFrac)),
      crackLen,
      leak,
      split,
      close: (u) => {
        if (u < 0.74) return 0;
        const c = ease.in((u - 0.74) / 0.26);
        return flat && c > 0.76 ? 1 : c;
      },
    },
  });

  // ---- 3. Hairline Horizon Crack Thread (`crackThread`): bright silver-gold thread racing from one hill to the next.
  const threadHalfX = shellSize * 0.65 * Math.min(1.2, crackLen);
  const threadBaseW = (0.045 + 0.042 * leak) * k * (flat ? Math.sqrt(chunk) : 1);
  fx.ribbon({
    name: 'crackThread',
    at: 0.04,
    dur: DURATION * 0.84,
    segments: 22,
    path: (s) => {
      const qx = (-1 + 2 * s) * 0.65 * Math.min(1.2, crackLen);
      const x = qx * shellSize;
      // Match the jagged hairline horizon fracture curve in sunriseEggShell!
      const jy = -0.04 + 0.065 * Math.sin(qx * 11.5 + 0.6) + 0.032 * Math.sin(qx * 26.0 - 1.1);
      return [x, jy * shellSize];
    },
    head: (u) => ease.inOut(Math.min(1, u / Math.max(0.22, crackEndFrac * 1.1))),
    tail: (u) => (u > 0.74 ? ease.in((u - 0.74) / 0.26) : 0),
    width: (u) => {
      const w = threadBaseW * keys([0, 0.25], [0.35, 1], [0.74, 0.92], [1, 0])(u);
      return flat && w < threadBaseW * 0.28 ? 0 : w;
    },
    taper: (s) => 0.3 + 0.7 * Math.sin(Math.min(1, Math.max(0, s)) * Math.PI),
    color: ['accent', hot, 'primary'],
    alpha: flat ? keys([0, 1], [0.85, 1], [0.94, 0]) : keys([0, 0], [0.1, 0.98], [0.74, 0.9], [1, 0]),
    glow: soft ? 0.96 : 0,
  });

  // ---- 4. Widening Horizon Light Leak Glow (`horizonGlow`): warm dawn aura & scene light pouring across the horizon seam.
  if (soft) {
    fx.shape(glow, {
      name: 'horizonGlow',
      at: 0.08,
      dur: DURATION - 0.12,
      pos: [0, -0.03],
      size: [threadHalfX * 1.55 + 0.35, eggR * (0.45 + 0.22 * leak)],
      color: 'accent',
      color2: hot,
      glow: 0.85,
      alpha: keys([0, 0], [0.32, 0.26 + 0.14 * leak], [0.72, 0.22], [1, 0]),
      p: { power: 1.65 },
    });
  } else {
    // On flat themes, draw a crisp expanding sunrise burst halo ring behind the shell when the crack snaps open!
    fx.shape(ring, {
      name: 'horizonGlow',
      at: crackEndFrac * 0.6,
      dur: DURATION * 0.44,
      pos: [0, -0.02],
      size: (u) => eggR * (0.85 + 0.55 * ease.out(u)) * Math.sqrt(chunk),
      color: 'accent',
      color2: hot,
      alpha: (u) => (u < 0.84 ? 1 : 0),
      p: {
        radius: 0.6,
        width: (u) => {
          const w = (0.12 + 0.04 * leak) * (1 - 0.85 * ease.out(u));
          return u > 0.8 ? 0 : w;
        },
      },
    });
  }

  fx.light({
    name: 'horizonGlow',
    at: 0,
    dur: DURATION,
    pos: [0, -0.02],
    color: 'accent',
    intensity: keys([0, 0], [crackEndFrac * 0.9, 1.05 + 0.35 * leak], [0.76, 0.85], [1, 0]),
    radius: eggR * 1.85 + 1.5,
  });

  // ---- 5. Broken Eggshell Shards (`shellShards`): curved sky-shell fragments snapping off the crack and falling down.
  const shardCount = Math.round(fx.p.shards * fx.intensity);
  if (shardCount > 0) {
    fx.sprites({
      name: 'shellShards',
      sprite: 'shard',
      at: 0.12,
      dur: Math.max(0.35, crackEndFrac * 1.15),
      count: shardCount,
      life: [0.45, 0.88],
      from: { shape: 'line', from: [-threadHalfX * 0.88, -0.04], to: [threadHalfX * 0.88, -0.04] },
      dir: Math.PI / 2,
      spread: Math.PI * 1.15,
      speed: calm ? [0.45, 0.95] : [0.75, 1.65],
      // Real downward gravity so broken shell chips arc and fall (forces-kept & floor-kept).
      gravity: 4.6,
      drag: 1.15,
      spin: calm ? [-2, 2] : [-6.5, 6.5],
      size: flat ? [0.052, 0.088] : [0.06, 0.105],
      aspect: [1.3, 2.0],
      sizeOver: pix ? keys([0, 0.55], [0.16, 1], [0.76, 0.82], [1, 0]) : keys([0, 0.4], [0.16, 1], [0.76, 0.78], [1, 0.1]),
      alphaOver: pix ? undefined : fade(0.06, 0.32),
      color: ['secondary', 'primary', 'accent'],
      glow: 0.55,
    });
  }

  // ---- 6. Golden Morning Haze Motes (`morningMotes`): warm yolk-light motes drifting softly upward from the opened shell.
  const moteCount = Math.round(fx.p.motes * fx.intensity);
  if (moteCount > 0) {
    fx.sprites({
      name: 'morningMotes',
      sprite: 'mote',
      at: 0.18,
      dur: 0.76,
      count: moteCount,
      life: [0.48, 0.88],
      from: { shape: 'box', w: threadHalfX * 1.6, h: eggR * 0.45, at: [0, 0.02] },
      dir: Math.PI / 2,
      spread: 0.95,
      speed: calm ? [0.22, 0.52] : [0.35, 0.85],
      gravity: -1.75,
      drag: 1.6,
      wobble: calm ? undefined : { amp: 0.08, freq: 2.0 },
      size: flat ? [0.038, 0.062] : [0.052, 0.095],
      sizeOver: pix ? keys([0, 0.45], [0.2, 1], [0.74, 0.8], [1, 0]) : keys([0, 0.25], [0.2, 1], [0.74, 0.78], [1, 0.1]),
      alphaOver: pix ? undefined : fade(0.14, 0.36),
      color: [hot, 'accent', 'primary'],
      glow: 0.92,
    });
  }

  // Crisp eggshell hairline snaps + warm sunrise rush + morning shimmer
  fx.sound('pop', { at: 0.06, volume: 0.42, pitch: 1.45 });
  fx.sound('hit', { at: crackEndFrac * 0.55, volume: 0.52, pitch: 1.35 });
  fx.sound('whoosh', { at: crackEndFrac * 0.85, volume: 0.5, pitch: 0.9 });
  fx.sound('sparkle', { at: crackEndFrac + 0.12, volume: 0.38, pitch: 1.2 });
  if (!calm) {
    fx.feel({ at: crackEndFrac * 0.65, shake: 0.18, zoom: 0.022 });
  }
}

export default defineEffect({
  id: 'light.sunrise-egg-cracking',
  title: 'Sunrise Egg Cracking',
  category: 'light',
  kind: 'lightcast',
  objects: ['skyShell'],
  use: 'A giant sky-egg shell splits along a hairline horizon fracture, spilling golden dawn rays, broken shell shards and warm morning haze.',
  find: {
    en: [
      'sunrise egg',
      'egg cracking',
      'horizon crack',
      'dawn light leak',
      'sky shell break',
      'sunbeams',
      'morning break',
      'yolk light',
    ],
    zh: ['破晓天蛋', '日出裂壳', '地平线光缝', '晨光溢出', '蛋壳碎裂', '旭日初升'],
  },
  events: ['level.start', 'victory', 'checkpoint'],
  timing: 'once',
  duration: DURATION,
  extent: 2.45,
  center: [0, 0.02],
  // At eggSize 2.15, lightLeak 1.8, shellSplit 1.8, shards 52, motes 44: shell, rays & falling shards stay inside 4.15 units.
  extentMax: 4.15,
  elemental: true,
  params: {
    crackLength: {
      default: 1.0,
      min: 0.45,
      max: 1.4,
      about: 'How far the hairline horizon fracture runs across the sky-egg shell, as a share of the full diameter.',
    },
    lightLeak: {
      default: 1.0,
      min: 0.25,
      max: 1.8,
      about: 'Width and brilliance of the golden dawn light thread spilling through the widening fracture.',
    },
    crackSpeed: {
      default: 1.0,
      min: 0.55,
      max: 1.85,
      about: 'How rapidly the hairline crack races across the shell from left to right; higher values split open sooner.',
    },
    eggSize: {
      default: 1.55,
      min: 0.95,
      max: 2.15,
      about: 'Radius of the giant sky-egg shell cracking open over the horizon, in units.',
    },
    rayCount: {
      default: 9,
      min: 4,
      max: 14,
      about: 'Number of sunlit dawn rays fanning out from the widening crack; rounded to a whole number.',
    },
    shellSplit: {
      default: 1.0,
      min: 0.25,
      max: 1.8,
      about: 'How wide the upper shell dome lifts away from the lower half as morning light pours out.',
    },
    shards: {
      default: 22,
      min: 0,
      max: 52,
      about: 'Broken eggshell fragments popping off the fracture line and tumbling down; 0 for none.',
    },
    motes: {
      default: 18,
      min: 0,
      max: 44,
      about: 'Golden morning haze motes rising softly out of the warm cracked shell; 0 for none.',
    },
  },
  variants: {
    goldenYolk: {
      about: 'A sumptuous warm dawn break with rich amber-gold yolk light pouring through a wide midnight-blue shell split.',
      colors: ['#ffb833', '#232859', '#fff2a6'],
      params: { lightLeak: 1.65, shellSplit: 1.5, rayCount: 12, motes: 36 },
    },
    frostDawn: {
      about: 'A crisp pale-silver winter horizon snap with rapid ice-blue fracture rays and tumbling frost shell shards.',
      colors: ['#7ce2ff', '#1e3a5f', '#e8fcff'],
      params: { crackSpeed: 1.7, crackLength: 1.35, rayCount: 11, shards: 46, motes: 12 },
    },
    roseHorizon: {
      about: 'A slow peach-and-coral sunrise split with gentle long light leak, wide egg dome and soft rising mist.',
      colors: ['#ff7b9c', '#4a2142', '#ffd699'],
      speed: 0.78,
      params: { crackSpeed: 0.62, eggSize: 1.95, lightLeak: 1.35, shards: 8, motes: 38 },
    },
    hairlineWhisper: {
      about: 'A quiet slender first-light hairline thread across a compact egg shell with soft rays and no falling shards.',
      params: { eggSize: 1.15, crackLength: 0.72, lightLeak: 0.5, shellSplit: 0.45, shards: 0, motes: 10 },
    },
    hairlinePulse: {
      about: 'A single pulse of warm light leaks through a hairline seam and fades at both ends.',
      colors: [
        { at: 0, color: '#df6326' },
        { at: 0.4, color: '#fff2a8' },
        { at: 0.6, color: '#fffce0' },
        { at: 1, color: '#ff933b' },
      ],
      speed: 1.8,
      glow: 1.8,
      scale: 1.35,
      params: { crackSpeed: 1.8, crackLength: 1.15, eggSize: 1.85, lightLeak: 0.75, shards: 0, motes: 0 },
      parts: {
        skyShell: { off: true },
        dawnRays: { off: true },
        horizonGlow: { colors: ['#ff6724', '#ffbd55', '#eb5614'], stretch: [1.2, 0.58], speed: 1.18, blend: 'normal' },
      },
    },
  },
  source: 'sunrise-egg-cracking/hairline-horizon-crack-thread',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
