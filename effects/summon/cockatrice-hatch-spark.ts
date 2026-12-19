import { bump, defineEffect, ease, fade, fall, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { broodBed, eggCracks, hatchEgg, heatShimmer } from '../../shapes/summon-cockatrice-hatch-spark.ts';
import { haze } from '../../shapes/warp.ts';

type Params =
  | 'heatHaze'
  | 'steamRate'
  | 'heapGlow'
  | 'heapWidth'
  | 'crackCount'
  | 'sparkRate'
  | 'sparkLift'
  | 'hatchBurst'
  | 'rocking';

const UP = Math.PI / 2;
// Two seconds: an exact whole number of frames in stepped themes (30 at 15 fps, 24 at 12 fps) and divisible by 1 s
// particle lives, so the brooding loop closes without a hitch.
const PERIOD = 2;
const OPEN = 0.34;
const RELEASE = 0.65;

/** The shell swells at rupture, then the broken cup collapses into the bed. */
function closePop(e: number): number {
  if (e < 0.15) return 1 + 0.16 * ease.out(e / 0.15);
  const t = Math.min(1, (e - 0.15) / 0.38);
  return 1.16 * (1 - ease.inCubic(t));
}

/** Shared builder for full and reduced-motion (`calm`) plays so both stay in lockstep. */
function make(fx: Fx<Params>, calm: boolean): void {
  const W = fx.p.heapWidth;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const hazeAmt = fx.p.heatHaze;
  const steamAmt = fx.p.steamRate;
  const glowAmt = fx.p.heapGlow;
  const cracks = Math.round(fx.p.crackCount);
  const lift = fx.p.sparkLift;
  const rock = calm ? 0 : fx.p.rocking;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // One smooth brood breath per 2 s period (0 at ends, 1 at midpoint), plus a crisp double-nudge shudder for rocking.
  const breath = pulse(1);
  const eggBaseY = 0.36 * W;
  const eggQuad = 0.84 * W;
  const bedW = 1.32 * W;
  const bedH = 0.94 * W;

  const eggRock = (u: number): number => {
    if (rock <= 0) return 0;
    // Two brisk shell-nudges per 2 s cycle, returning cleanly to 0 at u=0 and u=1.
    const w1 = Math.sin(u * TAU * 2) * Math.pow(Math.sin(u * Math.PI), 1.4);
    const w2 = Math.sin(u * TAU * 4) * 0.35 * Math.sin(u * Math.PI);
    return (w1 + w2) * 0.2 * rock;
  };
  const eggPos = (u: number): readonly [number, number] => {
    if (rock <= 0) return [0, eggBaseY];
    const hop = Math.abs(Math.sin(u * TAU * 2)) * Math.sin(u * Math.PI) * 0.06 * W * rock;
    return [Math.sin(u * TAU * 2) * 0.028 * W * rock, eggBaseY + hop];
  };

  // Opening growth curves meeting the standing loop smoothly at t = OPEN.
  const openGrow = (u: number): number => 0.2 + 0.8 * ease.outBack(u);
  const openAlpha = flat ? 1 : fade(0.14, 0);
  const shrinkOut = { size: keys([0, 1], [0.32, 0]) };
  const closeEgg = {
    size: (e: number) => {
      const size = closePop(e);
      return flat && size < 0.22 ? 0 : size;
    },
    p: { crown: keys([0, 1], [0.07, 1], [0.19, 0]) },
  };
  const closeCracks = {
    size: closeEgg.size,
    p: { ...closeEgg.p, width: keys([0, 1], [0.15, 2.2], [0.5, 0.2]), pulse: keys([0, 1], [0.15, 2.2], [0.5, 0]) },
  };
  const closeBedRaw = (e: number): number =>
    e < 0.18 ? 1 + 0.07 * ease.out(e / 0.18) : 1.07 * (1 - ease.in(Math.min(1, (e - 0.18) / 0.45)));
  const closeBed = flat
    ? { size: (e: number) => (closeBedRaw(e) < 0.22 ? 0 : closeBedRaw(e)) }
    : { size: closeBedRaw };
  const crackWidth = (0.078 + 0.022 * glowAmt) * Math.sqrt(chunk);

  // ---- 1. Brooding heap bed (ground plane) ----
  const bedParams = { radius: 0.78, pit: 0.48, glow: glowAmt, tufts: 7 };
  fx.shape(broodBed, {
    name: 'heap', loop: false, dur: OPEN, space: 'ground', pos: [0, -0.18 * W],
    size: [(u) => bedW * openGrow(u), (u) => bedH * openGrow(u)],
    color: 'secondary', color2: 'primary', color3: 'core',
    glow: 0.3, alpha: openAlpha, p: { ...bedParams, breath: ramp(0, 0.2) },
  });
  fx.shape(broodBed, {
    name: 'heap', at: OPEN, space: 'ground', pos: [0, -0.18 * W],
    size: [bedW, bedH], color: 'secondary', color2: 'primary', color3: 'core',
    glow: 0.3, p: { ...bedParams, breath }, close: closeBed,
  });
  if (soft) {
    fx.shape(glow, {
      name: 'heap', at: OPEN, pos: [0, 0.08 * W], size: [1.18 * W, 0.62 * W],
      color: 'primary', color2: 'core', glow: 1,
      alpha: (u) => Math.min(0.46, (0.14 + 0.11 * breath(u)) * glowAmt),
      p: { power: 1.9 }, close: { alpha: keys([0, 1], [0.15, 1.25], [0.5, 0]) },
    });
  }

  // ---- 2. Rising heat shimmer (drawn vertical mirage waves + scene-image haze warp) ----
  if (hazeAmt > 0) {
    const shimH = (0.76 + 0.38 * hazeAmt) * W * (0.75 + 0.25 * lift);
    const shimW = (1.02 + 0.24 * hazeAmt) * W;
    const shimY = eggBaseY + 0.56 * W + 0.36 * shimH;
    const cycles = calm ? 1 : 2;
    const shimParams = {
      columns: hazeAmt > 1.35 ? 4 : 3,
      cycles,
      strength: hazeAmt * (0.74 + 0.26 * glowAmt),
      thickness: (pix ? 0.07 : 0.085) + 0.015 * chunk,
    };
    // Shimmer lifts out of the nest once the brooding bed warms up, avoiding detached marks at t = 0.
    fx.shape(heatShimmer, {
      name: 'shimmer', loop: false, at: 0.14, dur: OPEN - 0.14,
      pos: (u) => [0, eggBaseY + 0.35 * W + (shimY - (eggBaseY + 0.35 * W)) * ease.out(u)],
      size: [(u) => shimW * (0.2 + 0.8 * ease.out(u)), (u) => shimH * ease.out(u)],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: soft ? 0.68 : 0.12,
      alpha: flat ? 1 : ramp(0, 0.88, ease.out),
      p: { ...shimParams, cycles: 1 },
    });
    fx.shape(heatShimmer, {
      name: 'shimmer', at: OPEN, pos: [0, shimY], size: [shimW, shimH],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: soft ? 0.68 : 0.12,
      alpha: flat ? 1 : (u) => 0.78 + 0.2 * breath(u),
      p: shimParams,
      close: { size: keys([0, 1], [0.38, 0]), alpha: flat ? 1 : keys([0, 1], [0.38, 0]) },
    });
    if (!calm) {
      fx.post(haze, {
        name: 'shimmer', anchored: true, at: OPEN, fallback: 'none',
        alpha: keys([0, 0.9], [0.5, 1], [1, 0.9]),
        close: { alpha: keys([0, 1], [0.38, 0]) },
        p: {
          width: shimW * 1.05,
          height: shimH * 1.05,
          lift: shimY * 0.82,
          amount: 0.065 * hazeAmt,
          grain: 0.38,
          rise: 1.45 * lift,
        },
      });
    }
  }

  // ---- 3. Curling steam threads (graceful sinuous ribbons + buoyant rising puffs) ----
  if (steamAmt > 0) {
    const steamScale = Math.min(1.55, 0.5 + steamAmt / 13);
    const threadH = (1.2 + 0.88 * lift) * (0.76 + 0.24 * W);
    const ribW = (0.08 + 0.036 * steamScale) * Math.sqrt(chunk);
    const windDrift = (0.35 + 0.24 * lift) * W;
    // Two offset curling steam wisps that rise from opposite shoulders of the brooding heap and curl upward.
    for (let sIdx = 0; sIdx < 2; sIdx += 1) {
      const side = sIdx === 0 ? -1 : 1;
      const baseX = side * 0.52 * W;
      const baseY = 0.08 * W;
      const phaseShift = sIdx * 0.5;
      fx.ribbon({
        name: 'steam', at: OPEN,
        path: (s, u) => {
          const t = (u + phaseShift) % 1;
          const swayPhase = s * 4.2 - t * TAU;
          const curl = Math.sin(swayPhase) * (0.16 + 0.22 * s) * W * (calm ? 0.35 : 1);
          const bend = s * s * windDrift * (0.65 + 0.3 * side * 0.35);
          return [baseX + curl + bend, baseY + s * threadH];
        },
        head: (u) => {
          const t = (u + phaseShift) % 1;
          return Math.min(1, ease.outCubic(Math.min(1, t * 1.5)));
        },
        tail: (u) => {
          const t = (u + phaseShift) % 1;
          return t < 0.24 ? 0 : ease.in(Math.min(1, (t - 0.24) / 0.76));
        },
        width: (u) => {
          const t = (u + phaseShift) % 1;
          return ribW * Math.sin(t * Math.PI);
        },
        taper: (s) => Math.sin(s * Math.PI),
        color: ['secondary', 'primary'],
        alpha: flat ? 1 : 0.76,
        glow: soft ? 0.35 : 0,
        segments: 18,
        close: { size: keys([0, 1], [0.35, 0]), alpha: keys([0, 1], [0.35, 0]) },
      });
    }

    // Buoyant curling steam puffs rising off the heap with negative gravity so game gravity/wind bend them.
    const puffSize = (pix ? 0.15 : 0.2) * Math.sqrt(W) / Math.sqrt(chunk);
    fx.sprites({
      name: 'steam', sprite: 'puff', rate: steamAmt * n, life: [0.65, 1],
      from: { shape: 'box', w: 1.4 * W, h: 0.24 * W, at: [0, 0.06 * W] },
      dir: UP - 0.16, spread: 0.55, speed: [0.5 * lift, 1.0 * lift],
      gravity: -1.45 * lift, drag: 0.55,
      wobble: { amp: calm ? 0.08 : 0.24, freq: calm ? 0.8 : 1.9 },
      size: [puffSize * 0.78, puffSize * 1.3],
      sizeOver: pix ? keys([0, 0.35], [0.22, 1], [0.75, 0.95], [1, 0]) : keys([0, 0.42], [0.3, 1.18], [1, 0.32]),
      alpha: flat ? 1 : 0.56,
      alphaOver: pix ? undefined : fade(0.16, 0.42),
      rot: [0, TAU], spin: calm ? 0 : [-1.2, 1.2],
      color: ['secondary', 'primary'], glow: soft ? 0.24 : 0,
      close: shrinkOut,
    });
  }

  // ---- 4. Nestled cockatrice egg shell ----
  const eggParams = { rx: 0.58, ry: 0.78, crown: 1, glow: glowAmt };
  fx.shape(hatchEgg, {
    name: 'egg', loop: false, dur: OPEN, pos: [0, eggBaseY],
    size: (u) => eggQuad * openGrow(u), color: 'primary', color2: 'secondary', color3: 'accent',
    glow: 0, alpha: openAlpha, p: { ...eggParams, breath: ramp(0, 0.1) }, close: closeEgg,
  });
  fx.shape(hatchEgg, {
    name: 'egg', at: OPEN, pos: eggPos, size: eggQuad, rot: eggRock,
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    p: { ...eggParams, breath },
    close: closeEgg,
  });

  // ---- 5. Branching glowing egg cracks ----
  const crackParams = { rx: 0.58, ry: 0.78, crown: 1, count: cracks, width: crackWidth, reach: 0.96 };
  fx.shape(eggCracks, {
    name: 'cracks', loop: false, dur: OPEN, pos: [0, eggBaseY],
    size: (u) => eggQuad * openGrow(u), color: 'accent', color2: 'core', color3: 'primary',
    glow: 0.95, alpha: openAlpha, p: { ...crackParams, reach: ramp(0.3, 0.96, ease.outCubic), pulse: ramp(0.5, glowAmt) },
    close: closeCracks,
  });
  fx.shape(eggCracks, {
    name: 'cracks', at: OPEN, pos: eggPos, size: eggQuad, rot: eggRock,
    color: 'accent', color2: 'core', color3: 'primary', glow: 0.95,
    p: { ...crackParams, pulse: (u) => (0.76 + 0.58 * breath(u)) * glowAmt },
    close: closeCracks,
  });

  // ---- 6. Bright hatching sparks (opening sputter, sustained crack fountain, stop hatch eruption) ----
  const burstCount = fx.p.hatchBurst;
  if (burstCount > 0) {
    // Opening crack sputter.
    fx.sprites({
      name: 'sparks', loop: false, at: 0.08, sprite: 'spark', count: Math.max(3, burstCount * 0.4) * k, emit: 0.12,
      life: [0.24, 0.44], from: { shape: 'disc', r: 0.3 * W, at: [0, eggBaseY + 0.26 * W] },
      dir: UP, spread: 1.25, speed: [2.0 * lift, 3.8 * lift], gravity: 4.2, drag: 1.3,
      size: [0.07, 0.115], aspect: [2.3, 4.0], sizeOver: fall(0.3),
      alphaOver: pix ? undefined : fall(0.45), color: ['core', 'accent', 'primary'], glow: 1,
    });
  }

  if (fx.p.sparkRate > 0) {
    // Sustained hatching sparks sputtering up from the upper cracking shell and arcing back down under gravity.
    fx.sprites({
      name: 'sparks', sprite: 'spark', rate: fx.p.sparkRate * n, life: [0.45, 1],
      from: { shape: 'disc', r: 0.36 * W, at: [0, eggBaseY + 0.28 * W] },
      dir: UP, spread: 1.15, speed: [2.3 * lift, 4.1 * lift], gravity: 4.5, drag: 1.0,
      size: [0.075, 0.12], aspect: [2.3, 4.0],
      sizeOver: pix ? keys([0, 0.5], [0.14, 1], [0.75, 0.72], [1, 0]) : keys([0, 0.4], [0.14, 1], [0.8, 0.68], [1, 0.18]),
      alphaOver: pix ? undefined : fade(0.05, 0.3),
      color: ['core', 'accent', 'primary'], glow: 1, close: shrinkOut,
    });
    // Bright crack-glint flares dancing around the upper shell rim so the glowing cracks stay crisp underneath.
    fx.sprites({
      name: 'sparks', sprite: 'flare', rate: Math.max(2, fx.p.sparkRate * 0.42) * n, life: [0.3, 0.5],
      from: { shape: 'ring', r: 0.42 * W, at: [0, eggBaseY + 0.22 * W] },
      dir: UP, spread: 1.4, speed: [0.45 * lift, 1.0 * lift], gravity: -0.6 * lift, drag: 1.8,
      size: [0.095, 0.155], sizeOver: bump(0.35), spin: calm ? 0 : [-2.5, 2.5],
      alphaOver: pix ? undefined : bump(0.35), color: ['core', 'accent'], glow: 1, close: shrinkOut,
    });
  }

  // Stop-time hatch eruption: cracking shock ring, crisp flash, bright spark fountain, and tumbling eggshell chips.
  // Every stop-time layer finishes cleanly by 0.48 s (well before RELEASE = 0.65 s), leaving zero lingering specks.
  if (flat) {
    fx.shape(solidRing, {
      name: 'sparks', when: 'stop', at: 0.03, dur: 0.34, pos: [0, eggBaseY],
      size: 1.32 * W, color: 'accent', color2: 'core', glow: 0,
      p: { radius: ramp(0.24, 0.92, ease.outCubic), width: ramp(0.16, 0) },
    });
  } else {
    fx.shape(glow, {
      name: 'sparks', when: 'stop', at: 0.02, dur: 0.2, pos: [0, eggBaseY],
      size: 0.92 * W, color: 'accent', color2: 'core', glow: 1,
      alpha: keys([0, 0.25], [0.25, 0.65], [1, 0]), p: { power: 1.5 },
    });
    fx.shape(ring, {
      name: 'sparks', when: 'stop', at: 0.03, dur: 0.34, pos: [0, eggBaseY],
      size: 1.36 * W, color: 'accent', color2: 'core', glow: 0.95,
      alpha: keys([0, 0.85], [0.25, 0.95], [1, 0]),
      p: { radius: ramp(0.2, 0.9, ease.outCubic), width: ramp(0.15, 0.03, ease.out) },
    });
  }
  if (burstCount > 0) {
    fx.sprites({
      name: 'sparks', when: 'stop', at: 0.03, sprite: 'spark', count: burstCount * k, emit: 0.05,
      life: [0.24, 0.4], from: { shape: 'ring', r: 0.3 * W, at: [0, eggBaseY + 0.08 * W] },
      dir: UP, spread: 2.1, speed: [2.5 * lift, 4.5 * lift], gravity: 5.5, drag: 1.8,
      size: [0.075, 0.125], aspect: [2.4, 4.2], sizeOver: fall(0.35),
      alphaOver: pix ? undefined : fall(0.45), color: ['core', 'accent', 'primary'], glow: 1,
    });
    // Tumbling shell shards popping free on hatch.
    fx.sprites({
      name: 'sparks', when: 'stop', at: 0.05, sprite: 'shard', count: Math.max(4, burstCount * 0.48) * k, emit: 0.04,
      life: [0.22, 0.38], from: { shape: 'ring', r: 0.36 * W, at: [0, eggBaseY] },
      dir: UP, spread: 2.2, speed: [1.7 * lift, 3.3 * lift], gravity: 6.5, drag: 1.6,
      size: pix ? [0.075, 0.115] : [0.09, 0.15], aspect: pix ? [1, 1.3] : [1.2, 1.9],
      rot: pix ? 0 : [0, TAU], spin: calm || pix ? 0 : [-8, 8],
      sizeOver: fall(0.45), ...(flat ? {} : { alphaOver: fall(0.55) }),
      color: ['primary', 'secondary'], glow: 0.35,
    });
  }

  // ---- 7. Brooding light ----
  fx.light({
    name: 'light', loop: false, dur: OPEN, pos: [0, eggBaseY], color: 'primary',
    intensity: ramp(0.2, 0.9 * glowAmt, ease.out), radius: 2.8 * W,
  });
  fx.light({
    name: 'light', at: OPEN, pos: [0, eggBaseY], color: 'primary',
    intensity: (u) => (0.75 + 0.35 * breath(u)) * glowAmt, radius: 3.2 * W,
    close: { alpha: keys([0, 1], [0.14, 1.6], [0.6, 0]) },
  });

  // ---- Sound & camera feel ----
  fx.sound('charge', { pitch: 0.9, volume: 0.5 });
  fx.sound('sparkle', { at: 0.12, pitch: 1.25, volume: 0.45 });
  fx.sound('portal', { loop: true, pitch: 0.72, volume: 0.35 });
  fx.sound('pop', { when: 'stop', pitch: 1.1, volume: 0.75 });
  fx.sound('sparkle', { when: 'stop', at: 0.05, pitch: 1.35, volume: 0.6 });
  if (!calm) {
    fx.feel({ shake: 0.04, zoom: 0.01 });
    fx.feel({ when: 'stop', shake: 0.14, zoom: 0.025, hitstop: 25 });
  }
}

export default defineEffect({
  id: 'summon.cockatrice-hatch-spark',
  title: 'Cockatrice Hatch Spark',
  category: 'summon',
  kind: 'shimmer',
  objects: ['heap', 'egg'],
  source: 'cockatrice-hatch-spark/cockatrice-dunghill-heat-shimmer',
  use: 'A mythic creature egg broods in a warm nest mound, sending up heat shimmer, curling steam and hatching sparks until stopped to crack open.',
  find: {
    en: ['cockatrice hatch', 'brooding egg', 'heat shimmer', 'hatching sparks', 'monster egg', 'summon nest', 'steam mound', 'cracking egg'],
    zh: ['鸡蛇兽孵化', '孵蛋火花', '热浪蒸气', '蛋壳裂纹', '召唤孵化'],
  },
  events: ['spawn.portal', 'charge.gather'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.25,
  extent: 2.5,
  center: [0, 0.85],
  extentMax: 5.5,
  elemental: true,
  needs: ['scene-image'],
  params: {
    heatHaze: { default: 1, min: 0, max: 2, about: 'Strength and height of the rising heat shimmer waves above the heap; 0 for none.' },
    steamRate: { default: 10, min: 0, max: 24, about: 'Curling steam wisps rising per second from the brooding heap; 0 for none.' },
    heapGlow: { default: 1, min: 0.3, max: 2, about: 'Brightness and pulse depth of the warm brooding bed and glowing egg cracks.' },
    heapWidth: { default: 1.15, min: 0.65, max: 1.8, about: 'Width of the brooding nest heap and the egg cradled inside it, in units.' },
    crackCount: { default: 4, min: 2, max: 7, about: 'Branching glowing fracture lines across the cockatrice egg; rounded to a whole number.' },
    sparkRate: { default: 10, min: 0, max: 28, about: 'Bright hatching sparks sputtering upward from the egg per second; 0 for none.' },
    sparkLift: { default: 1, min: 0.5, max: 1.7, about: 'How high the hatching sparks leap and steam threads rise above the nest.' },
    hatchBurst: { default: 18, min: 0, max: 36, about: 'Sparks and shell chips thrown out in the opening crack and final hatch burst; 0 for none.' },
    rocking: { default: 1, min: 0, max: 2, about: 'How strongly the egg rocks and shudders inside the nest; 0 holds it still.' },
  },
  variants: {
    venom: {
      about: 'A caustic green cockatrice brood with six jagged cracks, lively acid sparks and dense shimmering haze.',
      colors: ['#88ff33', '#2a7a1e', '#e9ff4d'],
      params: { crackCount: 6, sparkRate: 18, heatHaze: 1.5, heapGlow: 1.4 },
      pitch: 1.2,
    },
    ember: {
      about: 'A volcanic cinder nest glowing crimson and gold with heavy billowing steam and a fierce hatch eruption.',
      colors: ['#ff5e1a', '#8c1d0a', '#ffd94a'],
      params: { heapGlow: 1.8, steamRate: 18, hatchBurst: 30, heatHaze: 1.6 },
      shake: 1.5,
      pitch: 0.85,
    },
    quiet: {
      about: 'A dormant incubating clutch with slow gentle steam, calm stillness and no heat shimmer or stray sparks.',
      params: { heatHaze: 0, steamRate: 4, sparkRate: 0, rocking: 0.25, heapGlow: 0.55 },
      parts: { shimmer: { off: true } },
      speed: 0.7,
      volume: 0.5,
      shake: 0,
    },
    mini: {
      about: 'A small nest clutch with a compact heap, brisk low sparks and light steam.',
      params: { heapWidth: 0.7, sparkLift: 0.75, steamRate: 6, sparkRate: 8, hatchBurst: 10 },
      speed: 1.25,
      volume: 0.7,
    },
    greenHeartbeat: {
      about: 'An emerald egg gives a small double twitch as green light pulses through its shell like a heartbeat.',
      colors: ['#079641', '#01271c', '#68ff79'],
      speed: 2.2,
      glow: 1.1,
      params: { heatHaze: 0, steamRate: 0, sparkRate: 0, hatchBurst: 0, heapWidth: 1.6, heapGlow: 1.25, crackCount: 3, rocking: 0.8 },
      parts: { heap: { off: true }, sparks: { off: true } },
      volume: 0,
      shake: 0,
    },
    wispySteam: {
      about: 'Thin wisps of pale steam curl upward through a gentle heat shimmer.',
      colors: ['#bfd0d9', '#91a5ae', '#f6e9d6'],
      speed: 0.72,
      glow: 0.16,
      params: { heapWidth: 0.74, steamRate: 9, sparkLift: 1.18, heatHaze: 0.85, crackCount: 2, heapGlow: 0.4, rocking: 0 },
      parts: {
        steam: { size: 1.1 }, shimmer: { size: 1.24 }, cracks: { size: 0.55 },
        heap: { off: true }, egg: { off: true },
        sparks: { off: true }, light: { off: true },
      },
      volume: 0,
      shake: 0,
    },
    colossus: {
      about: 'A giant smouldering brood mound with violent egg rocking, seven blazing cracks and soaring sparks.',
      params: { heapWidth: 1.7, crackCount: 7, rocking: 1.8, sparkRate: 24, sparkLift: 1.45, heapGlow: 1.6 },
      shake: 1.8,
      pitch: 0.75,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
