import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { gatehouseArch, orbitBeads, orbitGuide } from '../../shapes/ui-matchmaking-orbit-ring.ts';

type Param = 'orbitRadius' | 'dotCount' | 'orbitSpeed' | 'dotSize' | 'trailLength' | 'archSize' | 'pulseStrength' | 'moteRate';

// Two seconds: exact integer drawings in stepped themes (30 at 15 fps toon, 24 at 12 fps pixel).
const PERIOD = 2;
const RELEASE = 0.65;
const GONE = 0.78;

/**
 * Coloured dots with fading curved trails circle a rounded gatehouse arch while a matchmaking search runs,
 * and the twin gatehouse doors swing open with a celebratory ring burst when stop() is called.
 * `calm` is the reduced-motion version: dots hold calm around the arch and gently pulse without spinning.
 */
function matchmakingOrbit(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const R = fx.p.orbitRadius * k;
  const dots = Math.round(fx.p.dotCount);
  const turns = calm ? 0 : Math.round(fx.p.orbitSpeed);
  const dotS = fx.p.dotSize;
  const trail = fx.p.trailLength;
  const archS = fx.p.archSize * k;
  const pulseStr = fx.p.pulseStrength;
  const phase = fx.rand.next();

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // Quad radius mapping: place the orbiting dots cleanly at radius R inside uv = 0.72 so halos never touch the quad border.
  const RING_UV = 0.72;
  const orbitQuad = R / RING_UV;
  const archQuad = archS / 0.72;

  // Release curves: on stop(), the gatehouse doors swing wide open (`shut: 1 -> 0`) before shrinking cleanly out of sight.
  const gateOpenClose = {
    size: keys([0, 1], [0.3, 1.12], [GONE, 0]),
    alpha: flat ? undefined : keys([0, 1], [0.5, 1], [GONE, 0]),
    p: { shut: keys([0, 1], [0.36, 0.02], [GONE, 0]) },
  };
  const orbitClose = {
    size: keys([0, 1], [0.2, 1.1], [GONE - 0.06, 0]),
    alpha: flat ? undefined : keys([0, 1], [0.42, 0.9], [GONE - 0.06, 0]),
  };

  // 1. Subtle circular orbit guide track with compass ticks around the gatehouse.
  fx.shape(orbitGuide, {
    name: 'orbitTrack',
    size: orbitQuad,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: flat ? 0.9 : 0.78,
    glow: 0.35,
    p: {
      radius: RING_UV,
      width: 0.026 * (0.85 + 0.15 * dotS),
      ticks: dots * 2,
      pulse: (u) => 0.5 + 0.5 * Math.cos(u * TAU * 2),
    },
    close: orbitClose,
  });

  // 2. Central rounded gatehouse arch with twin inner doors that stay closed while searching and swing open on stop().
  fx.shape(gatehouseArch, {
    name: 'gatehouse',
    size: archQuad,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: 1,
    glow: 0.45,
    p: {
      scale: 0.72,
      shut: 1,
      pulse: (u) => 0.5 + 0.5 * Math.cos(u * TAU * 2),
    },
    close: gateOpenClose,
  });

  // Warm arch light synced to the gatehouse pulse and flaring briefly as the gate swings open.
  fx.light({
    name: 'gatehouse',
    color: 'accent',
    intensity: (u) => 0.75 + 0.25 * Math.cos(u * TAU * 2),
    radius: R * 2.4,
    close: { alpha: keys([0, 1], [0.22, 1.6], [GONE, 0]) },
  });

  // Celebratory match-found ring sweeping out when the gate swings open on stop(), sharing the `gatehouse` part name.
  if (flat) {
    fx.shape(solidRing, {
      name: 'gatehouse',
      when: 'stop',
      at: 0.04,
      dur: RELEASE * 0.65,
      size: R * 1.15,
      color: 'accent',
      color2: 'core',
      glow: 0,
      p: { radius: ramp(0.2, 0.85, ease.outCubic), width: ramp(0.14, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'gatehouse',
      when: 'stop',
      at: 0.04,
      dur: RELEASE * 0.65,
      size: R * 1.15,
      color: 'accent',
      color2: 'core',
      alpha: fall(0.15, ease.out),
      glow: 0.9,
      p: { radius: ramp(0.2, 0.85, ease.outCubic), width: ramp(0.14, 0.02, ease.out) },
    });
  }

  // 3. Rhythmic search-ping ring radiating softly from the gatehouse arch (twice per 2 s period, seamless).
  if (pulseStr > 0.01) {
    const pulseDur = 1;
    const pulseSize = Math.min(R * 1.18, (archS + 0.45 * R) * (0.72 + 0.28 * pulseStr));
    if (flat) {
      fx.shape(solidRing, {
        name: 'archPulse',
        dur: pulseDur,
        size: pulseSize,
        color: 'accent',
        color2: 'primary',
        glow: 0,
        p: {
          radius: ramp(0.32, 0.82, ease.outCubic),
          width: keys([0, 0.02], [0.16, 0.075 * Math.min(1.5, pulseStr)], [0.82, 0.015], [1, 0]),
        },
        close: { size: keys([0, 1], [0.45, 0]) },
      });
    } else {
      fx.shape(ring, {
        name: 'archPulse',
        dur: pulseDur,
        size: pulseSize,
        color: 'accent',
        color2: 'primary',
        alpha: keys([0, 0], [0.15, Math.min(0.85, 0.45 * pulseStr)], [0.85, 0.08], [1, 0]),
        glow: 0.72,
        p: {
          radius: ramp(0.32, 0.82, ease.outCubic),
          width: ramp(0.08 * Math.min(1.5, pulseStr), 0.02, ease.out),
        },
        close: { size: keys([0, 1], [0.45, 0]), alpha: keys([0, 1], [0.45, 0]) },
      });
    }
  }

  // 4. Hero circling coloured dots with smooth curved tapered fading trails.
  const scaledDot = Math.max(0.044, Math.min(0.135, 0.078 * dotS * (1.35 / Math.max(0.85, fx.p.orbitRadius))));
  fx.shape(orbitBeads, {
    name: 'orbitDots',
    size: orbitQuad,
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    alpha: 1,
    glow: 0.82,
    p: {
      radius: RING_UV,
      dots,
      dotSize: scaledDot,
      trail: calm ? trail * 0.45 : trail,
      turns,
      phase,
      pulse: (u) => 0.5 + 0.5 * Math.cos(u * TAU * 2),
    },
    close: orbitClose,
  });

  // 5. Queue motes gently lifting off the orbiting ring (longest life 0.5 s divides PERIOD 2 s cleanly for exact loops).
  if (fx.p.moteRate >= 1) {
    fx.sprites({
      name: 'queueMotes',
      sprite: 'mote',
      rate: fx.p.moteRate * fx.intensity,
      life: [0.35, 0.5],
      from: { shape: 'ring', r: R },
      dir: Math.PI / 2,
      spread: 2.2,
      speed: [0.18, 0.55],
      drag: 1.8,
      // Buoyant upward drift so motes respond clearly to gravity: 0 and wind.
      gravity: -1.4,
      size: [0.055 * (0.75 + 0.25 * dotS), 0.092 * (0.75 + 0.25 * dotS)],
      sizeOver: pix ? keys([0, 0.4], [0.18, 1], [0.72, 0.72], [1, 0]) : keys([0, 0.15], [0.2, 1], [0.75, 0.75], [1, 0]),
      alphaOver: pix ? undefined : fade(0.1, 0.35),
      color: ['core', 'accent', 'primary', 'secondary'],
      glow: 0.85,
      close: { size: keys([0, 1], [0.35, 0]) },
    });

    // Celebratory burst of sparks fanning out when the match is found and the gate swings open on stop().
    fx.sprites({
      name: 'queueMotes',
      when: 'stop',
      sprite: 'spark',
      count: Math.max(4, fx.p.moteRate * 0.8 * k),
      emit: 0.05,
      life: [0.24, 0.42],
      from: { shape: 'ring', r: archS * 0.65 },
      speed: [1.6, 3.4],
      drag: 3.5,
      gravity: 4.5,
      size: [0.05, 0.085],
      aspect: [2.2, 3.8],
      rot: 'velocity',
      sizeOver: fall(0.3),
      color: ['core', 'accent', 'primary'],
      glow: 0.9,
    });
  }

  fx.sound('charge', { loop: true, pitch: 1.12, volume: 0.28 });
  fx.sound('sparkle', { when: 'stop', pitch: 1.2, volume: 0.65 });
}

export default defineEffect({
  id: 'ui.matchmaking-orbit-ring',
  title: 'Matchmaking orbit ring',
  category: 'ui',
  use: 'Coloured dots with fading trails circle a rounded gatehouse arch while a lobby search runs, until stop() swings the gate open. Play centred on the status badge or lobby gate.',
  find: {
    en: ['matchmaking', 'orbit ring', 'lobby spinner', 'loading ring', 'queue search', 'gatehouse arch', 'orbiting dots'],
    zh: ['匹配环', '匹配加载', '旋转等待环', '组队队列', '门楼光环'],
  },
  events: ['ui.target'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.18,
  extent: 2.1,
  // At max orbitRadius 2.1, dotSize 1.7 and pulseStrength 1.8, the orbit ring, release burst and motes stay inside 3.35 units.
  extentMax: 3.4,
  center: [0, 0],
  elemental: true,
  source: 'matchmaking-orbit-ring/gatehouse-dot-orbit',
  params: {
    orbitRadius: { default: 1.35, min: 0.85, max: 2.1, about: 'Radius in units of the coloured dot ring circling around the gatehouse arch.' },
    dotCount: { default: 6, min: 3, max: 8, about: 'Number of coloured dots circling the arch; rounded to a whole number.' },
    orbitSpeed: { default: 2, min: 1, max: 3, about: 'Full turns the dot ring makes every 2 s loop; rounded to a whole number for a seamless cycle.' },
    dotSize: { default: 1, min: 0.55, max: 1.7, about: 'Size of each circling dot bead and the width of its curved trail.' },
    trailLength: { default: 0.65, min: 0.2, max: 1, about: 'Length of the fading comet trail behind each dot, as a share of the gap to the next dot.' },
    archSize: { default: 0.88, min: 0.55, max: 1.35, about: 'Scale of the central rounded gatehouse arch and its twin doors.' },
    pulseStrength: { default: 1, min: 0, max: 1.8, about: 'Visibility and size of the rhythmic search-ping ring radiating from the arch; 0 for none.' },
    moteRate: { default: 10, min: 0, max: 26, about: 'Queue motes per second lifting off the orbiting ring; 0 for none.' },
  },
  variants: {
    rankedGold: {
      about: 'Competitive gold-and-cyan lobby ring: brisk triple-turn orbit of eight dots around a bold gilded gatehouse.',
      colors: ['#ffd24c', '#b86c14', '#5be4ff', '#ffffff'],
      params: { dotCount: 8, orbitSpeed: 3, archSize: 1.12, trailLength: 0.85 },
    },
    quietSearch: {
      about: 'Calm midnight queue spinner: slow four-dot orbit with short trails and no pulse ring or drifting motes.',
      colors: ['#5daeff', '#264d8f', '#b2f0ff', '#ffffff'],
      params: { dotCount: 4, orbitSpeed: 1, trailLength: 0.35, pulseStrength: 0, moteRate: 0 },
    },
    partyLobby: {
      about: 'Lively squad lobby in vivid coral, violet and mint: wide orbit with oversized glowing beads and rich drifting motes.',
      colors: ['#ff5789', '#7d4dff', '#52ffc4', '#ffffff'],
      params: { orbitRadius: 1.75, dotCount: 6, dotSize: 1.45, moteRate: 22, pulseStrength: 1.45 },
    },
    compactBadge: {
      about: 'A tight corner-HUD matchmaking spinner: compact gatehouse and fast five-dot ring scaled down for a status bar.',
      scale: 0.68,
      params: { orbitRadius: 0.95, archSize: 0.72, dotCount: 5, orbitSpeed: 2, moteRate: 6 },
    },
  },
  build(fx) {
    matchmakingOrbit(fx, false);
  },
  reduced(fx) {
    matchmakingOrbit(fx, true);
  },
});
