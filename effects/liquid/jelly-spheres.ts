import { defineEffect, ease, fall, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { jellyAura, jellySphere } from '../../shapes/liquid-jelly-sphere.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'count'
  | 'radius'
  | 'spread'
  | 'bobHeight'
  | 'bobRate'
  | 'pulseDepth'
  | 'pulseRate'
  | 'wobble'
  | 'droplets';

// 3 s divides cleanly at 12 fps (36 steps) and 15 fps (45 steps); integer bob/pulse cycles close the loop seamlessly.
const PERIOD = 3;
// Base sphere radius inside its quad; leaves generous margin for squash, surface wobble and soft glow.
const SPHERE_FIT = 0.52;
const GOLDEN = 2.399963;

interface OrbLayout {
  bx: number;
  by: number;
  r: number;
  bobPhase: number;
  pulsePhase: number;
  seed: number;
  sat: boolean;
}

/** Shared builder for normal and reduced-motion plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const total = Math.max(3, Math.min(7, Math.round(fx.p.count)));
  const R = fx.p.radius;
  const spread = fx.p.spread;
  const bobH = calm ? fx.p.bobHeight * 0.25 : fx.p.bobHeight;
  const bobCycles = Math.max(1, Math.min(3, Math.round(fx.p.bobRate)));
  const pulseCycles = Math.max(1, Math.min(4, Math.round(fx.p.pulseRate)));
  const pulseDepth = calm ? fx.p.pulseDepth * 0.45 : fx.p.pulseDepth;
  const wobble = calm ? fx.p.wobble * 0.2 : fx.p.wobble;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const k = Math.sqrt(fx.intensity);
  const rot0 = fx.rand.next() * TAU;

  // Split cluster so both `spheres` (main) and `satellites` (accent) always draw at every valid count (3..7).
  const satCount = total <= 3 ? 1 : total <= 5 ? 2 : 3;
  const mainCount = total - satCount;

  // Build deterministic, seed-varied organic cluster layout: one hero centre orb + ringed main/satellite orbs.
  const orbs: OrbLayout[] = [];
  const heroJitterX = (fx.rand.next() - 0.5) * 0.14 * spread;
  const heroJitterY = (fx.rand.next() - 0.5) * 0.12 * spread;
  orbs.push({
    bx: heroJitterX,
    by: heroJitterY,
    r: R,
    bobPhase: fx.rand.next() * TAU,
    pulsePhase: 0,
    seed: fx.rand.next(),
    sat: false,
  });

  const outerCount = total - 1;
  for (let i = 0; i < outerCount; i += 1) {
    const isSat = i >= mainCount - 1;
    const baseAngle = rot0 + (i / outerCount) * TAU + (fx.rand.next() - 0.5) * 0.28;
    const radialFactor = isSat ? 0.88 + 0.14 * fx.rand.next() : 0.72 + 0.16 * fx.rand.next();
    const dist = spread * radialFactor;
    const sizeScale = isSat ? 0.58 + 0.14 * fx.rand.next() : 0.7 + 0.15 * fx.rand.next();
    orbs.push({
      bx: Math.cos(baseAngle) * dist,
      by: Math.sin(baseAngle) * dist * 0.76,
      r: R * sizeScale,
      bobPhase: (i + 1) * GOLDEN,
      pulsePhase: ((i + 1) / total) * TAU * 0.7,
      seed: fx.rand.next(),
      sat: isSat,
    });
  }

  // ---- aura: soft pulsing cushion behind the cluster in soft themes, organic wobbling shimmer arcs in flat themes
  const auraPulse = pulse(pulseCycles);
  const auraRadius = spread * 0.9 + R * 0.72;
  if (flat) {
    const room = 1.24;
    fx.shape(jellyAura, {
      name: 'aura',
      size: auraRadius * room,
      color: 'accent',
      color2: 'secondary',
      glow: 0,
      p: {
        radius: (u) => (auraRadius * (0.92 + 0.06 * pulseDepth * auraPulse(u))) / (auraRadius * room),
        // Kept cleanly above pixel thickness floor so arcs stay crisp in pixel art.
        width: (u) => (0.062 + 0.024 * auraPulse(u)) * chunk,
        wobble,
        phase: ramp(0, 1),
      },
      close: { size: keys([0, 1], [0.28, 0]) },
    });
  } else {
    fx.shape(glow, {
      name: 'aura',
      size: (u) => auraRadius * (1.28 + 0.18 * pulseDepth * auraPulse(u)),
      color: 'accent',
      color2: 'secondary',
      glow: 0.9,
      alpha: (u) => 0.22 + 0.2 * pulseDepth * auraPulse(u),
      p: { power: 1.7 },
      close: { alpha: keys([0, 1], [0.45, 0]) },
    });
  }
  fx.light({
    name: 'aura',
    color: 'primary',
    intensity: (u) => 0.55 + 0.42 * pulseDepth * auraPulse(u),
    radius: auraRadius * 2.2,
  });

  // ---- jelly spheres: main orbs (`spheres`) and accent orbs (`satellites`), bobbing and pulsing in depth order
  // Shrink both the quad and inner radius as the orb pops shut so the quad stays wider than its antialiased edge.
  const closeOrb = {
    size: keys([0, 1], [0.16, 1.14], [0.44, 0.35], [0.48, 0]),
    p: { radius: keys([0, 1], [0.16, 1], [0.44, 0.06], [0.48, 0]) },
  };
  const drawOrb = (orb: OrbLayout, idx: number): void => {
    const phase = ramp(0, 1);
    const pulseWave = (u: number): number => 0.5 - 0.5 * Math.cos(TAU * pulseCycles * u + orb.pulsePhase);
    const bobWave = (u: number): number => Math.sin(TAU * bobCycles * u + orb.bobPhase);
    const bobSlope = (u: number): number => Math.cos(TAU * bobCycles * u + orb.bobPhase);
    const amp = orb.sat ? bobH * 1.12 : bobH * (idx === 0 ? 0.85 : 0.98);

    fx.shape(jellySphere, {
      name: orb.sat ? 'satellites' : 'spheres',
      pos: (u) => [
        orb.bx + 0.22 * amp * bobSlope(u),
        orb.by + amp * bobWave(u),
      ],
      size: (u) => {
        const swell = 1 + 0.21 * pulseDepth * (pulseWave(u) - 0.38);
        return (orb.r / SPHERE_FIT) * swell;
      },
      color: orb.sat ? 'accent' : 'primary',
      color2: 'core',
      color3: 'secondary',
      glow: flat ? 0 : 0.45,
      p: {
        radius: SPHERE_FIT,
        squash: (u) => {
          // Squash at the bottom of the bob (-bobWave), stretch on the upward lift, amplified by wobble.
          const sq = (-0.15 * bobWave(u) + 0.06 * Math.sin(TAU * pulseCycles * u + orb.pulsePhase)) * wobble;
          return Math.max(-0.26, Math.min(0.26, sq));
        },
        wobble,
        phase,
        pulse: (u) => Math.max(0.06, Math.min(1, 0.14 + 0.82 * pulseDepth * pulseWave(u))),
        seed: orb.seed,
        solid: flat ? 1 : 0,
      },
      close: closeOrb,
    });
  };

  // Draw alternating back orbs, then hero sphere, then front orbs for natural depth overlap.
  const backOrbs = orbs.slice(1).filter((_, idx) => idx % 2 === 0);
  const frontOrbs = orbs.slice(1).filter((_, idx) => idx % 2 === 1);
  for (let i = 0; i < backOrbs.length; i += 1) {
    const o = backOrbs[i];
    if (o) drawOrb(o, i + 1);
  }
  const hero = orbs[0];
  if (hero) drawOrb(hero, 0);
  for (let i = 0; i < frontOrbs.length; i += 1) {
    const o = frontOrbs[i];
    if (o) drawOrb(o, i + 1);
  }

  // ---- pulses: rhythmic concentric jelly rings expanding from the orbs on each pulse beat
  const ringCount = calm ? Math.min(pulseCycles, 2) : pulseCycles;
  const ringDur = Math.min(0.82, (PERIOD / ringCount) * 0.74);
  const ringU = ringDur / PERIOD;
  const ringReach = (R * 1.18 + spread * 0.24) * (0.88 + 0.1 * pulseDepth);
  for (let i = 0; i < ringCount; i += 1) {
    const at = ((i + 0.5) / ringCount) * PERIOD;
    const hostOrb = orbs[i % orbs.length] ?? hero;
    const hx = hostOrb ? hostOrb.bx : 0;
    const hy = hostOrb ? hostOrb.by : 0;
    const hAmp = hostOrb ? (hostOrb.sat ? bobH * 1.12 : bobH * 0.9) : bobH;
    const hPhase = hostOrb ? hostOrb.bobPhase : 0;
    const ringPos = (u: number): [number, number] => {
      const worldU = (u + at / PERIOD) % 1;
      return [
        hx + 0.22 * hAmp * Math.cos(TAU * bobCycles * worldU + hPhase),
        hy + hAmp * Math.sin(TAU * bobCycles * worldU + hPhase),
      ];
    };
    const localU = (u: number): number => Math.min(1, u / ringU);

    if (flat) {
      fx.shape(solidRing, {
        name: 'pulses',
        at,
        pos: ringPos,
        size: (u) => (u > ringU ? 0 : ringReach),
        color: 'accent',
        color2: 'core',
        glow: 0,
        p: {
          radius: (u) => ramp(0.28, 0.9, ease.outCubic)(localU(u)),
          width: (u) => (u > ringU ? 0 : ramp(0.11 * chunk, 0, ease.out)(localU(u))),
        },
        close: { size: keys([0, 1], [0.25, 0]) },
      });
    } else {
      fx.shape(ring, {
        name: 'pulses',
        at,
        pos: ringPos,
        size: (u) => (u > ringU ? 0 : ringReach),
        color: 'accent',
        color2: 'core',
        glow: 0.85,
        alpha: (u) => (u > ringU ? 0 : keys([0, 0.72 * Math.min(1.2, pulseDepth)], [0.35, 0.55], [1, 0])(localU(u))),
        p: {
          radius: (u) => ramp(0.28, 0.92, ease.outCubic)(localU(u)),
          width: (u) => ramp(0.11, 0.025, ease.out)(localU(u)),
        },
        close: { size: keys([0, 1], [0.25, 0]) },
      });
    }
    fx.sound('pop', { at, volume: 0.16, pitch: 1.25 + 0.12 * (i % 3) });
  }

  // ---- droplets: buoyant tiny jelly beads drifting upward through real negative gravity
  if (fx.p.droplets > 0) {
    const rate = (calm ? fx.p.droplets * 0.45 : fx.p.droplets) * fx.intensity;
    fx.sprites({
      name: 'droplets',
      sprite: 'mote',
      rate,
      // Max life 1.0 s divides PERIOD (3 s) evenly so the stream loops seamlessly.
      life: [0.55, 1.0],
      from: { shape: 'disc', r: spread * 0.82 },
      speed: [0.15, 0.45],
      gravity: -1.6,
      drag: 1.3,
      wobble: { amp: calm ? 0.12 : 0.35, freq: 3.4 },
      size: [0.055, 0.115],
      sizeOver: keys([0, 0.25], [0.2, 1], [0.75, 0.9], [1, 0]),
      color: ['accent', 'primary', 'secondary'],
      glow: 0.55,
      alphaOver: flat ? undefined : keys([0, 0.9], [0.75, 0.85], [1, 0]),
      close: { size: keys([0, 1], [0.26, 0]) },
    });
  }

  // ---- stop ending: spheres swell and pop with a clean closing ring and scattering jelly beads
  const stopReach = spread + R * 1.05;
  if (flat) {
    fx.shape(solidRing, {
      name: 'pulses',
      when: 'stop',
      dur: 0.26,
      size: stopReach,
      color: 'primary',
      color2: 'core',
      glow: 0,
      p: { radius: ramp(0.4, 0.92, ease.outCubic), width: ramp(0.11 * chunk, 0, ease.out) },
    });
  } else {
    fx.shape(ring, {
      name: 'pulses',
      when: 'stop',
      dur: 0.3,
      size: stopReach,
      color: 'core',
      color2: 'accent',
      glow: 0.9,
      alpha: keys([0, 0.85], [1, 0]),
      p: { radius: ramp(0.4, 0.94, ease.outCubic), width: ramp(0.12, 0.02, ease.outCubic) },
    });
  }
  if (fx.p.droplets > 0) {
    fx.sprites({
      name: 'droplets',
      when: 'stop',
      at: 0.02,
      sprite: 'mote',
      count: (8 + fx.p.droplets * 1.4) * k,
      life: [0.18, 0.32],
      from: { shape: 'disc', r: spread * 0.72 },
      speed: [0.7, 1.85],
      gravity: 2.8,
      drag: 2.6,
      size: [0.06, 0.115],
      sizeOver: fall(0.15),
      color: ['core', 'accent', 'primary'],
      glow: 0.65,
      alphaOver: flat ? undefined : fall(0.3),
    });
  }

  fx.sound('rise', { volume: 0.34, pitch: 1.05 });
  fx.sound('pop', { when: 'stop', volume: 0.55, pitch: 0.95 });
}

export default defineEffect({
  id: 'liquid.jelly-spheres',
  title: 'Bobbing jelly spheres',
  category: 'liquid',
  use: 'A buoyant cluster of glossy, translucent jelly spheres bobs up and down while pulsing softly from within. Play it over a slime pool, alien bloom or magical floating jelly cluster and stop it to pop them.',
  find: {
    en: [
      'bobbing jelly spheres pulsing',
      'jelly spheres',
      'bobbing jelly',
      'pulsing jelly',
      'floating jelly orbs',
      'bouncing gelatin spheres',
      'slime bubbles pulsing',
      'squishy orbs',
      'gelatinous spheres',
      'wobbly orbs',
      'bioluminescent jelly',
    ],
    zh: ['弹动果冻球', '脉冲果冻球', '悬浮果冻球', '软弹光球', '史莱姆泡泡', '果冻气泡'],
  },
  events: ['ambient.fireflies', 'ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  attack: 0.25,
  release: 0.55,
  extent: 2.4,
  // At max spread (1.55), bobHeight (0.68), radius (0.86), pulseDepth (1.3): outer spheres and rings stay within 3.5.
  extentMax: 3.5,
  kind: 'bubbles',
  objects: [],
  params: {
    count: {
      default: 5,
      min: 3,
      max: 7,
      about: 'Total jelly spheres in the cluster, split between main and satellite orbs; rounded to a whole number.',
    },
    radius: {
      default: 0.62,
      min: 0.38,
      max: 0.86,
      about: 'Radius of the central jelly sphere in units; outer spheres scale in proportion.',
    },
    spread: {
      default: 1.12,
      min: 0.65,
      max: 1.55,
      about: 'How far the outer jelly spheres float from the centre of the cluster, in units.',
    },
    bobHeight: {
      default: 0.42,
      min: 0.12,
      max: 0.68,
      about: 'Vertical distance each jelly sphere bobs up and down, in units.',
    },
    bobRate: {
      default: 2,
      min: 1,
      max: 3,
      about: 'Full bobbing cycles every three seconds; rounded to a whole number so the loop closes cleanly.',
    },
    pulseDepth: {
      default: 0.78,
      min: 0.25,
      max: 1.3,
      about: 'Strength of the rhythmic swelling, inner core brightening and pulse rings on each sphere.',
    },
    pulseRate: {
      default: 2,
      min: 1,
      max: 4,
      about: 'Pulse beats every three seconds; rounded to a whole number so the loop closes cleanly.',
    },
    wobble: {
      default: 0.95,
      min: 0.15,
      max: 1.8,
      about: 'Gelatinous squash, stretch and surface jiggle as the spheres bob and pulse.',
    },
    droplets: {
      default: 7,
      min: 0,
      max: 18,
      about: 'Buoyant tiny jelly beads drifting up from the spheres per second; 0 for none.',
    },
  },
  variants: {
    slime: {
      about: 'Acid-green gelatin cluster with heavy squash-and-stretch wobble and abundant rising beads.',
      colors: ['#5cf26a', '#1b8538', '#d6ff5c', '#f2ffe0'],
      params: { wobble: 1.65, bobHeight: 0.56, droplets: 15, pulseDepth: 1.05 },
    },
    biolum: {
      about: 'Deep-sea cyan and magenta glowing jelly orbs with rapid heartbeat pulses and wide slow bobbing.',
      colors: ['#2be4ff', '#4b2aff', '#ff57e3', '#eefdff'],
      params: { pulseDepth: 1.25, pulseRate: 3, bobRate: 1, spread: 1.38, count: 6 },
    },
    berry: {
      about: 'Plump ruby-pink jelly spheres packed tightly together with a gentle shiver and no loose droplets.',
      colors: ['#ff3878', '#8c1046', '#ff9cc2', '#fff0f6'],
      params: { radius: 0.76, spread: 0.78, wobble: 0.45, droplets: 0 },
    },
    mini: {
      about: 'Small, quick-bobbing jelly beads in a tight cluster for compact props or pickups.',
      params: { count: 4, radius: 0.4, spread: 0.68, bobRate: 3, pulseRate: 4, droplets: 3 },
      speed: 1.15,
    },
    rimPulse: {
      about: 'A mint rim pulses around a blue jelly bubble as it swells and wobbles.',
      colors: ['#074c81', '#60ffed', '#04e5bf', '#2a53bb'],
      glow: 1.85,
      intensity: 1.6,
      params: {
        count: 3, radius: 0.86, spread: 0.65, bobHeight: 0.12, bobRate: 1,
        pulseDepth: 1.3, pulseRate: 3, wobble: 1.1, droplets: 0,
      },
      parts: { spheres: { off: true }, satellites: { size: 1.9 }, aura: { off: true }, pulses: { off: true } },
    },
    gelButton: {
      about: 'A glossy red gel button bounces in place, squashing and springing back on each beat.',
      colors: ['#ff6252', '#550323', '#f81723', '#fff8ed'],
      glow: 0.16,
      intensity: 1.35,
      params: {
        count: 3, radius: 0.86, spread: 0.65, bobHeight: 0.34, bobRate: 3,
        pulseDepth: 0.45, pulseRate: 3, wobble: 0.62, droplets: 0,
      },
      parts: { spheres: { off: true }, satellites: { size: 2 }, aura: { off: true }, pulses: { off: true } },
    },
    calm: {
      about: 'Three large, slow-breathing jelly spheres without pulse rings, for a quiet floating ambience.',
      params: { count: 3, radius: 0.78, bobHeight: 0.18, bobRate: 1, pulseRate: 1, wobble: 0.32, droplets: 2 },
      parts: { pulses: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
