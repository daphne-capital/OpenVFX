import { defineEffect, ease, fade, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Pen, Role, SimIo } from '../../core/index.ts';
import { quakeCracks, quakeWave } from '../../shapes/quake.ts';

type Params = 'radius' | 'cracks' | 'crackWidth' | 'jagged' | 'strength' | 'pebbles' | 'hop' | 'dust';

// Two seconds: 3 rolling tremor pulses per period (every 0.667 s) and a whole number of drawings in toon (30) and pixel (24).
const PERIOD = 2;
const OPEN = 1;
const RELEASE = 1;
// Extra quad room around the crack network and tremor ripples so soft glows never clip into flat sides.
const ROOM = 1.18;

interface Pebble {
  x: number;
  y: number;
  h: number;
  vx: number;
  vy: number;
  vh: number;
  distFrac: number;
  phase: number;
  size: number;
  rot: number;
  spin: number;
  role: Role;
  r: number;
  active: number;
}

interface PebbleState {
  ready: boolean;
  pebbles: Pebble[];
}

function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const nCracks = Math.round(fx.p.cracks);
  const wScale = fx.p.crackWidth;
  const jagged = fx.p.jagged;
  const strength = fx.p.strength * (calm ? 0.45 : 1);
  const hop = fx.p.hop * (calm ? 0.38 : 1);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const puffScale = 1 / Math.sqrt(chunk);

  const quad = R * ROOM;
  // Keep cracks and slab lips crisp and tectonic (never bloated blobs on flat themes).
  const pxFloor = pixel ? 1.2 : 1;
  const baseW = (0.032 * wScale * pxFloor) / ROOM;
  const baseSlab = (0.025 * (0.68 + 0.32 * wScale) * pxFloor) / ROOM;
  // Three rolling tremor beats per 2 s period (every 0.667 s); 0 at u = 0 and u = 1 for a seamless loop.
  const rollBeat = pulse(3);

  // On stop: cracks narrow and settle cleanly to 0 by 0.80 of the 1 s release (zero ghosting in toon/pixel).
  const closeCrack = keys([0, 1], [0.15, 0.9], [0.8, 0]);
  const closeAlpha = soft ? keys([0, 1], [0.3, 0.85], [0.86, 0]) : keys([0, 1], [0.8, 1], [0.82, 0]);
  const closeParticles = { size: keys([0, 1], [0.35, 0]) };

  // ---- 1. Ground cracks (space: 'ground'): tear open over 0..1 s, pulse/widen with each tremor, close over 1 s
  fx.shape(quakeCracks, {
    name: 'cracks', space: 'ground', loop: false, at: 0, dur: OPEN, size: quad,
    color: 'primary', color2: 'accent', color3: 'secondary', glow: soft ? 0.72 : 0.08,
    alpha: 1,
    p: {
      cracks: nCracks,
      reach: ramp(0.22, 0.88, ease.outCubic),
      width: ramp(baseW * 0.55, baseW, ease.out),
      jagged,
      slab: ramp(baseSlab * 0.5, baseSlab, ease.out),
      pulse: calm ? 0.22 : (u) => 0.38 * strength * Math.sin(Math.PI * u),
      bloom: soft ? 0.9 : 0,
    },
    close: { p: { width: closeCrack, slab: closeCrack, bloom: closeCrack }, alpha: closeAlpha },
  });
  fx.shape(quakeCracks, {
    name: 'cracks', space: 'ground', at: OPEN, size: quad,
    color: 'primary', color2: 'accent', color3: 'secondary', glow: soft ? 0.75 : 0.08,
    p: {
      cracks: nCracks,
      reach: 0.88,
      width: calm ? baseW : (u) => baseW * (1 + 0.25 * strength * rollBeat(u)),
      jagged,
      slab: calm ? baseSlab : (u) => baseSlab * (1 + 0.38 * strength * rollBeat(u)),
      pulse: calm ? 0.25 : (u) => (0.35 + 0.65 * rollBeat(u)) * Math.min(1.4, strength),
      bloom: soft ? 0.95 : 0,
    },
    close: { p: { width: closeCrack, slab: closeCrack, bloom: closeCrack }, alpha: closeAlpha },
  });

  // ---- 2. Rolling jagged seismic ripples pulsing outward every 0.667 s (slow single wave in calm mode)
  fx.shape(quakeWave, {
    name: 'tremor', space: 'ground', at: 0, dur: calm ? PERIOD : PERIOD / 3, size: quad,
    color: 'primary', color2: 'core', glow: soft ? 0.65 : 0.05,
    alpha: soft ? keys([0, 0], [0.16, (calm ? 0.3 : 0.55) * Math.min(1.3, strength)], [0.85, 0]) : keys([0, 1], [0.75, 1], [0.78, 0]),
    p: {
      radius: ramp(0.18 / ROOM, 0.93 / ROOM, ease.outCubic),
      width: ramp((0.068 * Math.sqrt(strength) * pxFloor) / ROOM, 0, ease.out),
      jagged,
      bloom: soft ? 0.85 : 0,
    },
    close: { size: keys([0, 1], [0.35, 0]), alpha: keys([0, 1], [0.36, 0]) },
  });

  // ---- 3. Fractured slabs lifting slightly and settling along the crack edges
  const slabRate = (7 + 6 * strength) * n;
  fx.sprites({
    name: 'slabs', sprite: 'shard', at: 0.12, rate: slabRate, life: [0.34, 0.5],
    from: { shape: 'disc', r: R * 0.74 },
    dir: Math.PI / 2, spread: 0.32, speed: [1.05 * hop, 1.95 * hop], gravity: 16, drag: 0.5,
    size: [0.105 * puffScale, 0.185 * puffScale], aspect: [1.8, 2.5],
    sizeOver: keys([0, 0.35], [0.18, 1], [0.76, 0.9], [1, 0]),
    alphaOver: soft ? fade(0.1, 0.32) : keys([0, 1], [0.85, 1], [1, 0]),
    rot: [-0.22, 0.22], spin: calm ? [-0.35, 0.35] : [-1.2, 1.2],
    color: ['core', 'primary', 'secondary'], glow: soft ? 0.52 : 0.05,
    close: closeParticles,
  });

  // ---- 4. Dust streams sifting down into the cracks (real gravity) + low floor dust rising off the quake
  const dustRate = fx.p.dust * n;
  // Initial rupture puff at the epicentre so the opening frame reads immediately.
  fx.sprites({
    name: 'dust', sprite: 'puff', loop: false, at: 0, emit: 0.08, count: Math.round((calm ? 4 : 8) * n),
    life: [0.24, 0.38], from: { shape: 'disc', r: R * 0.24 },
    speed: [0.4, 1.2], spread: TAU, drag: 3.5, gravity: -1.4,
    size: [0.16 * puffScale, 0.28 * puffScale],
    sizeOver: keys([0, 0.5], [0.24, 1.08], [0.7, 0.85], [1, 0]),
    alphaOver: fade(0.08, 0.42),
    rot: [0, TAU], spin: [-1.5, 1.5],
    color: ['core', 'primary', 'secondary'], glow: soft ? 0.45 : 0.05,
    close: closeParticles,
  });
  // Falling dust streams sifting downward into the open fissures under real gravity.
  fx.sprites({
    name: 'dust', sprite: 'mote', at: 0.08, rate: dustRate * 0.95, life: [0.32, 0.5],
    from: { shape: 'disc', r: R * 0.82, at: [0, 0.36] },
    speed: [0.06, 0.28], spread: TAU, gravity: 9.5, drag: 1.0,
    size: [0.055, 0.095], aspect: [1.5, 2.3], rot: 'velocity',
    sizeOver: keys([0, 0.35], [0.2, 1], [0.75, 0.85], [1, 0]),
    alphaOver: fade(0.12, 0.35),
    color: ['core', 'primary', 'secondary'], glow: soft ? 0.62 : 0.05,
    close: closeParticles,
  });
  // Low billowing dust tufts lifting off the shaking fissures (real buoyant negative gravity).
  fx.sprites({
    name: 'dust', sprite: 'puff', at: 0.08, rate: dustRate * 0.6, life: [0.36, 0.5],
    from: { shape: 'disc', r: R * 0.86 },
    speed: [0.18, 0.52], spread: TAU, drag: 2.6, gravity: -1.8,
    size: [0.16 * puffScale, 0.3 * puffScale],
    sizeOver: keys([0, 0.28], [0.24, 1.08], [0.72, 0.84], [1, 0]),
    alphaOver: fade(0.15, 0.42),
    rot: [0, TAU], spin: [-1.8, 1.8],
    color: ['primary', 'secondary', 'secondary'], glow: soft ? 0.38 : 0.05,
    close: closeParticles,
  });

  // ---- 5. Continuous hopping pebbles and debris across the shaking area; hopping ends on stop
  if (fx.p.pebbles >= 1) {
    const pebbleGoal = fx.p.pebbles;
    fx.sim<PebbleState>({
      name: 'pebbles',
      at: 0,
      init(): PebbleState {
        return { ready: false, pebbles: [] };
      },
      step(s, dt, t, rng, io: SimIo) {
        if (!s.ready) {
          s.ready = true;
          const count = Math.max(1, Math.round(pebbleGoal * io.intensity * io.density));
          for (let i = 0; i < count; i += 1) {
            const ang = rng.angle();
            const distFrac = Math.sqrt(rng.next());
            const dist = R * 0.9 * distFrac;
            const pickRole = rng.next();
            const role: Role = pickRole < 0.48 ? 'secondary' : pickRole < 0.84 ? 'primary' : 'core';
            s.pebbles.push({
              x: Math.cos(ang) * dist,
              y: Math.sin(ang) * dist * 0.72,
              h: 0,
              vx: 0,
              vy: 0,
              vh: 0,
              distFrac,
              phase: rng.next() * (PERIOD / 3),
              size: rng.range(0.065, 0.11),
              rot: rng.angle(),
              spin: rng.range(-13, 13),
              role,
              r: rng.next(),
              active: 0,
            });
          }
        }
        const g = 22 * io.gravity;
        const beatDur = calm ? PERIOD : PERIOD / 3;
        for (const p of s.pebbles) {
          // Activate pebbles progressively as the opening cracks reach their radius over the first second.
          const unlockT = p.distFrac * 0.72;
          if (t >= unlockT) {
            const beatIdx = Math.floor((t + p.phase) / beatDur);
            const beatFrac = ((t + p.phase) % beatDur) / beatDur;
            if (!io.stopped && p.h <= 0.02 && (p.active === 0 || beatFrac < 0.15) && p.vh <= 0.15) {
              const kick = (2.4 + 2.3 * ((beatIdx * 0.37 + p.r) % 1)) * hop * (0.72 + 0.28 * strength);
              p.vh = kick;
              p.vx = (rng.next() - 0.5) * 1.5 * hop;
              p.vy = (rng.next() - 0.5) * 0.9 * hop;
              p.spin = rng.range(-14, 14);
              p.active = 1;
            }
            if (p.active > 0) {
              p.vx += io.wind * dt;
              p.vh -= g * dt;
              p.x += p.vx * dt;
              p.y += p.vy * dt;
              p.h += p.vh * dt;
              p.rot += p.spin * dt;

              const dCenter = Math.hypot(p.x, p.y);
              if (dCenter > R * 0.95) {
                const pull = (R * 0.95) / dCenter;
                p.x *= pull;
                p.y *= pull;
                p.vx *= -0.4;
                p.vy *= -0.4;
              }
              if (io.gravity > 0 && p.h < 0) {
                p.h = 0;
                if (p.vh < -0.9) {
                  p.vh = -p.vh * 0.44;
                  p.vx *= 0.65;
                  p.vy *= 0.65;
                  p.spin *= 0.6;
                } else {
                  p.vh = 0;
                  p.vx *= 0.5;
                  p.vy *= 0.5;
                  p.spin *= 0.4;
                }
              } else if (io.gravity <= 0 && p.h > R * 0.65) {
                p.h = 0;
                p.vh = io.stopped ? 0 : rng.range(1.4, 2.6) * hop;
              }
              if (io.stopped && p.h <= 0.01) {
                p.active = Math.max(0, p.active - dt * 3.5);
              }
            }
          }
        }
      },
      draw(s, pen: Pen, _t, io: SimIo) {
        const stopFade = io.stopped ? Math.max(0, 1 - io.sinceStop / 0.45) : 1;
        if (stopFade > 0.01) {
          for (const p of s.pebbles) {
            const sc = p.active * stopFade;
            if (sc > 0.02) {
              pen.mark({
                x: p.x, y: p.y + p.h, size: p.size * sc, aspect: 1.15, rot: p.rot,
                sprite: 'shard', color: p.role,
                alpha: soft ? Math.min(1, sc * 1.2) : 1,
                glow: soft ? 0.58 : 0, rand: p.r,
              });
            }
          }
        }
      },
    });
  }

  // ---- 6. Pulsing seismic light, rolling shake feel, and rumble sounds
  fx.light({
    name: 'light', color: 'primary', radius: R * 2.6 + 1,
    intensity: calm ? 0.5 * Math.min(1.5, strength) : (u) => (0.45 + 0.55 * rollBeat(u)) * Math.min(1.5, strength),
    close: { alpha: keys([0, 1], [0.82, 0]) },
  });

  // Steady rolling shake pulses every 0.667 s (scheduled train; FeelSpec has no loop flag).
  if (!calm) {
    const shakeAmp = Math.min(0.45, 0.16 * strength);
    for (let k = 0; k < 9; k += 1) {
      fx.feel({ at: k * (PERIOD / 3), shake: shakeAmp });
    }
  }

  fx.sound('heavy', { at: 0, pitch: 0.58, volume: 0.7 });
  fx.sound('thunder', { loop: true, pitch: 0.55, volume: 0.58 });
  fx.sound('pop', { when: 'stop', at: 0.12, pitch: 0.48, volume: 0.35 });
}

export default defineEffect({
  id: 'earth.quake',
  title: 'Earthquake',
  category: 'earth',
  kind: 'jolt',
  objects: [],
  use: 'The ground shakes continuously over an area during a quake or boss tremor. Play it at the centre of the shaking ground and call stop() when the quake ends.',
  find: {
    en: ['earthquake', 'quake', 'tremor', 'ground shake', 'fissures', 'cracking ground', 'seismic', 'rumble', 'boss quake'],
    zh: ['地震', '震动', '地裂', '地面裂缝', '余震', '大地震颤'],
  },
  events: ['world.quake'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.25,
  extent: 2.4,
  center: [0, 0.2],
  extentMax: 4.8,
  elemental: true,
  params: {
    radius: { default: 1.8, min: 0.9, max: 3.4, about: 'Radius of the shaking ground area and crack network, in units.' },
    cracks: { default: 6, min: 3, max: 8, about: 'Number of main jagged fault lines tearing out from the centre; rounded to a whole number.' },
    crackWidth: { default: 1, min: 0.45, max: 1.8, about: 'Width of the open floor fissures and their heaved rock lips.' },
    jagged: { default: 1, min: 0.2, max: 1.8, about: 'How sharply the fault lines kink and zig-zag across the ground.' },
    strength: { default: 1, min: 0.4, max: 1.8, about: 'Strength of the rolling seismic tremor waves, slab heave and camera shake.' },
    pebbles: { default: 22, min: 0, max: 44, about: 'How many pebbles and stone chips hop continuously across the shaking area; 0 for none.' },
    hop: { default: 1, min: 0.4, max: 1.8, about: 'How high the pebbles and fractured slabs bounce off the quaking ground.' },
    dust: { default: 18, min: 4, max: 36, about: 'Streams of fine dust sifting through the cracks and billowing off the floor per second.' },
  },
  variants: {
    volcanic: {
      about: 'A molten magma quake: glowing lava-orange fissures with wide cracks, strong pulsing glow and rising ash.',
      colors: ['#ff5a1f', '#8c1500', '#ffd84a'],
      glow: 1.5,
      params: { crackWidth: 1.55, strength: 1.4, dust: 26 },
    },
    tremor: {
      about: 'A light distant tremor: a smaller area with four thin cracks, gentle low hops and no shock rings.',
      shake: 0.4,
      params: { radius: 1.25, cracks: 4, crackWidth: 0.6, strength: 0.55, pebbles: 10, hop: 0.55 },
      parts: { tremor: { off: true } },
    },
    cataclysm: {
      about: 'A violent boss-arena quake: a wide eight-fault shatter with high-bouncing rubble, thick dust and heavy shake.',
      shake: 2,
      params: { radius: 3.0, cracks: 8, crackWidth: 1.6, jagged: 1.6, strength: 1.6, pebbles: 40, hop: 1.6, dust: 32 },
    },
    glacier: {
      about: 'A fracturing ice sheet: crisp cyan-white jagged cracks throwing hopping ice shards, with no dust clouds.',
      colors: ['#7fe7ff', '#1c5cd6', '#ffffff'],
      params: { crackWidth: 0.65, jagged: 1.7, pebbles: 28 },
      parts: { dust: { off: true } },
    },
    sandstone: {
      about: 'A dry desert quake: warm ochre earth fissures shrouded in billowing sand clouds and no glowing shock rings.',
      colors: ['#d69c5c', '#7a4a24', '#f7dfb8'],
      params: { dust: 34, crackWidth: 0.95, pebbles: 16 },
      parts: { tremor: { off: true } },
    },
  },
  source: 'boss-fights/quaking-ground',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
