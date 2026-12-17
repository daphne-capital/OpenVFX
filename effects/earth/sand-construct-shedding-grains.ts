import { defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { duneFootCone, sandShoulder } from '../../shapes/earth-sand-construct-shedding-grains.ts';

type Params =
  | 'grainCount'
  | 'slideAngle'
  | 'shoulderWidth'
  | 'grainSize'
  | 'streamWidth'
  | 'bounceHeight'
  | 'duneDepth'
  | 'dustAmount';

interface Grain {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  bounces: number;
  role: Role;
  rand: number;
  rot: number;
  spin: number;
}

interface SimState {
  grains: Grain[];
  carry: number;
}

const PERIOD = 2;
const RELEASE = 0.42;
const TAU = Math.PI * 2;
const DOWN = -Math.PI / 2;

/** Shared builder for both normal and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const rate = fx.p.grainCount;
  const angle = fx.p.slideAngle;
  const span = fx.p.shoulderWidth;
  const gScale = fx.p.grainSize;
  const strW = fx.p.streamWidth;
  const bounce = fx.p.bounceHeight;
  const dDepth = fx.p.duneDepth;
  const k = Math.sqrt(fx.intensity);
  const chunk = fx.look.chunk;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  const constructPos: readonly [number, number] = [-0.14 * span, 0.04 * span];
  const duneY = -0.62 * span;
  // Top ridge of the raised right shoulder where dry sand grains loosen and cascade off.
  const lipX = constructPos[0] + 0.30 * span;
  const lipY = constructPos[1] + 0.32 * span;
  const landX = lipX + Math.sin(angle) * 0.86 * span;

  // ---- 1. Sculpted standing sand-construct torso, head & raised shoulder (`constructShoulder`) ----
  const shW = span * 1.06;
  const shH = span * 1.06;
  fx.shape(sandShoulder, {
    name: 'constructShoulder', dur: PERIOD, loop: true,
    pos: constructPos,
    size: [shW, shH],
    color: 'secondary', color2: 'primary', color3: 'accent', glow: soft ? 0.45 : 0,
    alpha: flat ? 1 : 0.96,
    p: {
      tilt: (u) => {
        const act = Math.max(0, Math.min(1, fx.input('motion', 0.6)));
        return calm ? 0.08 : 0.04 + (0.06 + 0.11 * act) * Math.sin(u * TAU);
      },
      shift: (u) => {
        const act = Math.max(0, Math.min(1, fx.input('motion', 0.6)));
        return calm ? 0 : (0.5 + 0.7 * act) * Math.sin(u * TAU);
      },
      thin: 1,
      scale: 1,
    },
    close: {
      p: { thin: keys([0, 1], [0.76, 0], [1, 0]) },
      size: keys([0, 1], [0.78, 1], [0.82, 0], [1, 0]),
      alpha: flat ? keys([0, 1], [0.8, 1], [0.84, 0]) : ramp(1, 0, ease.in),
    },
  });

  // ---- 2. Low wind-rippled desert sand dune cone collecting shed grains (`duneBase`) ----
  const duneW = span * 1.24;
  const duneH = span * 0.62 * (0.75 + 0.25 * dDepth);
  fx.shape(duneFootCone, {
    name: 'duneBase', dur: PERIOD, loop: true,
    pos: [0.06 * span, duneY + 0.14 * span],
    size: [duneW, duneH],
    color: 'secondary', color2: 'primary', color3: 'accent', glow: soft ? 0.38 : 0,
    alpha: flat ? 1 : 0.94,
    p: {
      swell: (u) => 0.5 + 0.5 * Math.sin(u * TAU),
      depth: dDepth,
      thin: 1,
      scale: 1,
    },
    close: {
      p: { thin: keys([0, 1], [0.76, 0], [1, 0]) },
      size: keys([0, 1], [0.78, 1], [0.82, 0], [1, 0]),
      alpha: flat ? keys([0, 1], [0.8, 1], [0.84, 0]) : ramp(1, 0, ease.in),
    },
  });

  // ---- 3. Continuous slender sand rivulets streaming off the sloped shoulder ridge (`slideStreams`) ----
  const ribBase = Math.max(0.072 * strW * (flat ? Math.sqrt(chunk) : 1), pix ? 0.10 : 0);
  const streamSpecs: readonly { xOff: number; yOff: number; reach: number; phase: number; accent: boolean }[] = [
    { xOff: -0.04, yOff: 0.04, reach: 1.0, phase: 0, accent: false },
    { xOff: 0.08, yOff: -0.04, reach: 0.88, phase: 0.5, accent: true },
  ];
  for (let i = 0; i < streamSpecs.length; i += 1) {
    const st = streamSpecs[i]!;
    fx.ribbon({
      name: 'slideStreams', dur: PERIOD, loop: true, segments: 16,
      path: (s) => {
        // Parabolic sand trickle cascading off the raised shoulder lip down onto the dune crest.
        const sx = lipX + st.xOff * span + (landX - lipX) * st.reach * s;
        const sy = lipY + st.yOff * span - (lipY - duneY) * (s * s) * 0.96;
        return [sx, sy];
      },
      width: (u) => {
        const act = Math.max(0, Math.min(1, fx.input('motion', 0.6)));
        return ribBase * (0.65 + 0.55 * act) * (0.78 + 0.22 * Math.sin((u + st.phase) * TAU));
      },
      taper: (s) => Math.sin(s * Math.PI) ** 0.5 * (1 - 0.35 * s),
      color: st.accent ? ['accent', 'core'] : ['primary', 'secondary', 'core'],
      alpha: flat ? 1 : (u) => 0.72 + 0.2 * Math.sin((u + st.phase) * TAU),
      glow: soft ? 0.74 : 0,
      close: {
        size: keys([0, 1], [0.74, 0], [1, 0]),
        alpha: flat ? keys([0, 1], [0.76, 1], [0.79, 0]) : ramp(1, 0, ease.in),
      },
    });
  }

  // ---- 4. Sunlit crest highlight & desert light on the shedding shoulder (`shoulderGlow`) ----
  if (soft) {
    fx.shape(glow, {
      name: 'shoulderGlow', dur: PERIOD, loop: true,
      pos: [lipX, lipY],
      size: span * 0.82,
      color: 'primary', color2: 'core', glow: 0.85,
      alpha: (u) => 0.34 + 0.16 * Math.sin(u * TAU),
      p: { power: 1.8 },
      close: { alpha: ramp(1, 0, ease.in) },
    });
  } else {
    fx.shape(solidRing, {
      name: 'shoulderGlow', dur: PERIOD, loop: true,
      pos: [landX, duneY + 0.08 * span],
      size: [span * 0.42, span * 0.18],
      color: 'accent', color2: 'core', glow: 0,
      p: {
        radius: (u) => 0.28 + 0.52 * u,
        width: (u) => Math.max(0.11 * Math.sqrt(chunk), pix ? 0.145 : 0) * Math.sin(u * Math.PI),
      },
      close: {
        size: keys([0, 1], [0.84, 0], [1, 0]),
        alpha: keys([0, 1], [0.86, 1], [0.9, 0]),
      },
    });
  }
  fx.light({
    name: 'shoulderGlow', dur: PERIOD, loop: true,
    pos: [lipX, lipY - 0.1 * span],
    color: 'primary', radius: span * 2.2,
    intensity: (u) => 0.55 + 0.22 * Math.sin(u * TAU),
    close: { alpha: ramp(1, 0, ease.in) },
  });

  // ---- 5. Reactive physics sim: individual sand grains sliding off the shoulder & bouncing once on the dune (`shedGrains`) ----
  // Directly responds to live `motion` input (0..1), real io.gravity, io.wind, and io.floor.
  const roles: readonly Role[] = ['primary', 'secondary', 'accent', 'core'];
  fx.sim<SimState>({
    name: 'shedGrains',
    init: (rng) => {
      // Seed a small initial cascade so t = 0.01s already shows live falling grains cleanly.
      const grains: Grain[] = [];
      const initCount = Math.max(4, Math.round(rate * 0.22));
      for (let i = 0; i < initCount; i += 1) {
        const f = i / initCount;
        grains.push({
          x: lipX + (landX - lipX) * f * 0.65 + rng.range(-0.08, 0.08) * span,
          y: lipY - (lipY - duneY) * f * f * 0.72,
          vx: Math.sin(angle) * rng.range(0.55, 1.1) * span,
          vy: -rng.range(0.4, 1.1) * span * f,
          age: rng.range(0.04, 0.28),
          life: rng.range(0.52, 0.85),
          size: rng.range(0.068, 0.115) * gScale,
          bounces: 0,
          role: roles[i % roles.length]!,
          rand: rng.next(),
          rot: rng.angle(),
          spin: rng.range(-5, 5),
        });
      }
      return { grains, carry: 0 };
    },
    step: (st, dt, t, rng, io) => {
      const act = Math.max(0, Math.min(1, io.input('motion', 0.6)));
      const floorY = io.floor ? io.floor.y : duneY;
      const floorBounce = io.floor ? io.floor.bounce : 0.34 * bounce;
      const floorFric = io.floor ? io.floor.friction : 0.58;

      if (!io.stopped) {
        // Motion 0 -> gentle sparse idle trickle; motion 1 -> dense energetic shoulder slide cascade.
        const surge = 0.3 + 1.75 * act;
        const pulse = 0.82 + 0.18 * Math.sin((t / PERIOD) * TAU);
        st.carry += rate * surge * pulse * k * io.density * dt;
        const spawnN = Math.min(10, Math.floor(st.carry));
        st.carry -= spawnN;
        for (let i = 0; i < spawnN; i += 1) {
          const slideSpeed = (0.45 + 0.95 * act) * rng.range(0.7, 1.3) * span;
          const ox = lipX + rng.range(-0.24, 0.12) * span;
          const oy = lipY + rng.range(-0.04, 0.10) * span;
          const pick = rng.next();
          const role: Role = pick < 0.36 ? 'primary' : pick < 0.68 ? 'secondary' : pick < 0.9 ? 'accent' : 'core';
          st.grains.push({
            x: ox,
            y: oy,
            vx: Math.sin(angle) * slideSpeed + rng.range(-0.18, 0.22) * span,
            vy: -Math.cos(angle) * slideSpeed * 0.25 + rng.range(-0.12, 0.16) * span,
            age: 0,
            life: rng.range(0.55, 0.92),
            size: rng.range(0.068, 0.12) * gScale * (0.85 + 0.3 * act),
            bounces: 0,
            role,
            rand: rng.next(),
            rot: rng.angle(),
            spin: calm ? 0 : rng.range(-7, 7),
          });
        }
      }

      const gAcc = 4.2 * io.gravity;
      const alive: Grain[] = [];
      for (let i = 0; i < st.grains.length; i += 1) {
        const g = st.grains[i]!;
        g.age += dt;
        if (g.age < g.life && (!io.stopped || io.sinceStop < RELEASE)) {
          g.vx += io.wind * dt;
          g.vy -= gAcc * dt;
          g.x += g.vx * dt;
          g.y += g.vy * dt;
          g.rot += g.spin * dt;
          // Bounce once crisply on the dune (or game floor) before settling on the surface.
          if (g.y <= floorY && g.vy < 0) {
            g.y = floorY;
            if (g.bounces === 0) {
              g.bounces = 1;
              g.vy = Math.min(2.1, Math.abs(g.vy) * Math.max(0.18, floorBounce));
              g.vx = g.vx * floorFric + rng.range(-0.32, 0.42) * bounce;
            } else {
              g.vy = 0;
              g.vx *= 0.65;
            }
          }
          alive.push(g);
        }
      }
      st.grains = alive;
    },
    draw: (st, pen, _t, io) => {
      const rel = io.stopped ? Math.max(0, 1 - io.sinceStop / RELEASE) : 1;
      if (rel <= 0.001) return;
      const minSz = pix ? 0.075 : flat ? 0.055 : 0.045;
      for (let i = 0; i < st.grains.length; i += 1) {
        const g = st.grains[i]!;
        const u = Math.min(1, g.age / g.life);
        const env = flat
          ? (u > 0.84 ? 0 : Math.min(1, u / 0.12) * (1 - Math.max(0, (u - 0.65) / 0.19)))
          : Math.min(1, u / 0.1) * (1 - Math.max(0, (u - 0.62) / 0.38));
        const sz = g.size * (flat ? env * rel : (0.75 + 0.25 * env) * (0.4 + 0.6 * rel));
        if (sz > minSz * 0.25) {
          pen.mark({
            x: g.x,
            y: g.y,
            size: Math.max(sz, flat ? 0 : minSz * 0.4),
            sprite: 'mote',
            color: g.bounces > 0 && g.rand > 0.62 ? 'core' : g.role,
            alpha: flat ? (env * rel > 0.05 ? 1 : 0) : env * rel * 0.94,
            rot: pix ? 0 : g.rot,
            aspect: pix ? 1.1 : g.bounces > 0 ? 1.0 : 1.25,
            glow: soft ? (g.bounces > 0 ? 0.85 : 0.55) : 0,
            rand: g.rand,
          });
        }
      }
    },
  });

  // ---- 6. Fine dry sand-dust puffs lifting from the sliding lip and dune bounce (`dustVeil`) ----
  const dustCount = Math.round(fx.p.dustAmount * PERIOD * k);
  const dustSizeOver = pix
    ? keys([0, 0.6], [0.22, 1], [0.7, 0.8], [0.82, 0], [1, 0])
    : flat
      ? keys([0, 0.5], [0.22, 1], [0.72, 0.74], [0.84, 0], [1, 0])
      : keys([0, 0.4], [0.24, 1], [0.78, 1.1], [1, 0.22]);
  fx.sprites({
    name: 'dustVeil', dur: PERIOD, loop: true, sprite: 'puff', count: dustCount, emit: PERIOD,
    life: [0.42, 0.72],
    from: { shape: 'line', from: [lipX, lipY - 0.1 * span], to: [landX, duneY + 0.1 * span] },
    dir: DOWN + angle * 0.7, spread: calm ? 0.5 : 1.25,
    speed: calm ? [0.16, 0.36] : [0.28, 0.68], gravity: 0.55, drag: 1.65,
    size: pix ? [0.11, 0.17] : [0.12, 0.20],
    sizeOver: dustSizeOver, alphaOver: flat ? undefined : fade(0.14, 0.42),
    wobble: calm ? undefined : { amp: 0.07, freq: 1.6 },
    color: ['secondary', 'primary', 'core'], glow: soft ? 0.45 : 0,
    close: {
      size: ramp(1, 0, ease.in),
      alpha: flat ? keys([0, 1], [0.86, 1], [0.9, 0]) : ramp(1, 0, ease.in),
    },
  });

  // ---- Dry granular sand audio ----
  fx.sound('rain', { at: 0, pitch: 0.76, volume: 0.48, loop: true });
  fx.sound('whoosh', { at: 0.05, pitch: 0.68, volume: 0.36 });
  fx.sound('whoosh', { when: 'stop', at: 0, pitch: 0.58, volume: 0.42 });
}

export default defineEffect({
  id: 'earth.sand-construct-shedding-grains',
  title: 'Sand Construct Shedding Grains',
  category: 'earth',
  kind: 'grains',
  objects: ['constructShoulder', 'duneBase'],
  use: 'A sculpted sand-construct shoulder sheds continuous streams of dry grains that cascade down along the flank and bounce once on a wind-rippled dune before settling; scales live with the motion input.',
  find: {
    en: ['sand construct', 'shedding grains', 'sand golem', 'shoulder trickle', 'dune bounce', 'sand cascade', 'crumbling sand', 'desert construct'],
    zh: ['沙构体落沙', '沙傀儡掉沙', '肩部沙流', '沙粒弹跳', '沙丘积锥'],
  },
  events: ['debuff.petrify', 'ambient.dust', 'world.quake'],
  timing: 'reactive',
  duration: PERIOD,
  attack: 0.14,
  release: RELEASE,
  extent: 1.9,
  // At max shoulderWidth (2.05) and slideAngle (0.85), shoulder + dune + bouncing grains remain comfortably inside 3.6 units.
  extentMax: 3.6,
  elemental: true,
  source: 'sand-construct-shedding-grains/sand-construct-shoulder-grain-slide',
  params: {
    grainCount: {
      default: 26, min: 6, max: 52,
      about: 'Shed sand grains trickling off the construct shoulder per second, scaled live by the motion input.',
    },
    slideAngle: {
      default: 0.45, min: 0.15, max: 0.85,
      about: 'Outward slope angle of the shedding sand cascade in radians: 0.15 drops steeply along the flank, 0.85 streams wide.',
    },
    shoulderWidth: {
      default: 1.35, min: 0.85, max: 2.05,
      about: 'Breadth of the sculpted sand-construct shoulder and lower dune catch-cone in units.',
    },
    grainSize: {
      default: 1, min: 0.55, max: 1.75,
      about: 'Scale of the individual shedding sand grains and pebbles bouncing on the dune.',
    },
    streamWidth: {
      default: 1, min: 0.35, max: 1.8,
      about: 'Thickness of the continuous sand-rivulet streams sliding off the shoulder ridge.',
    },
    bounceHeight: {
      default: 1, min: 0.3, max: 1.85,
      about: 'Liveliness of the single grain bounce off the dune crest before settling.',
    },
    duneDepth: {
      default: 1, min: 0.5, max: 1.7,
      about: 'Height and fullness of the wind-rippled sand dune cone collecting beneath the construct.',
    },
    dustAmount: {
      default: 10, min: 0, max: 26,
      about: 'Fine dry sand-dust puffs lifting from the sliding shoulder and dune bounce per second; 0 for none.',
    },
  },
  variants: {
    saharaGold: {
      about: 'Sun-baked desert golem: warm golden ochre sandstone shoulder, bright amber grains and wide lively cascades.',
      colors: ['#f59e0b', '#92400e', '#fef3c7'],
      params: { grainCount: 38, slideAngle: 0.65, bounceHeight: 1.4 },
    },
    obsidianAsh: {
      about: 'Volcanic cinder construct: dark basalt shoulder shedding glowing ember grains with thick smoky ash puffs.',
      colors: ['#fb7185', '#334155', '#fde68a'],
      params: { dustAmount: 22, grainSize: 1.35, streamWidth: 1.45 },
    },
    quietIdle: {
      about: 'Still sentinel posture: compact narrow shoulder, steep quiet grain trickle and subtle low dune.',
      params: { shoulderWidth: 0.95, grainCount: 12, slideAngle: 0.22, dustAmount: 4 },
      speed: 0.8,
    },
    colossusStride: {
      about: 'Towering dune titan: broad heavy sandstone shoulder pouring thick rivulets and large bouncing gravel into a deep dune.',
      params: { shoulderWidth: 1.95, grainCount: 46, grainSize: 1.5, streamWidth: 1.65, duneDepth: 1.55 },
    },
    dryGrains: {
      about: 'Crisp hourglass trickle: sculpted shoulder, bold sand streams and bouncing grains with no airborne dust puffs.',
      params: { dustAmount: 0, grainCount: 34, bounceHeight: 1.5, streamWidth: 1.3 },
    },
    looseSoilRoll: {
      about: 'Rich dark topsoil grains and small dirt clods rolling down a diagonal slope with light earth dust.',
      colors: ['#8b5a2b', '#4d3118', '#b88958', '#d2ab7e'],
      glow: 0,
      scale: 1.15,
      speed: 0.85,
      params: { grainCount: 48, slideAngle: 0.85, shoulderWidth: 1.55, grainSize: 1.4, bounceHeight: 0.35, dustAmount: 10 },
      parts: {
        constructShoulder: { off: true },
        duneBase: { off: true },
        slideStreams: { off: true },
        shoulderGlow: { off: true },
        shedGrains: { offset: [-0.52, 0.14] },
        dustVeil: { offset: [-0.52, 0.14] },
      },
    },
    tinySandShake: {
      about: 'Small tremor shaking loose a fine localized sprinkle of dry golden-tan sand grains and soft airborne dust.',
      colors: ['#c9964a', '#7c5828', '#e8c47a', '#f2dcb0'],
      glow: 0,
      scale: 0.92,
      speed: 1.45,
      intensity: 1,
      params: { grainCount: 38, slideAngle: 0.34, shoulderWidth: 1.2, grainSize: 0.92, bounceHeight: 0.65, dustAmount: 24 },
      parts: {
        constructShoulder: { off: true },
        duneBase: { off: true },
        slideStreams: { off: true },
        shoulderGlow: { off: true },
        shedGrains: { offset: [-0.3, 0.14] },
        dustVeil: { offset: [-0.3, 0.14], stretch: [1.45, 0.95] },
      },
    },
    crumblyFoam: {
      about: 'Pale foam sheds soft clumps that break away and bounce lightly among smaller crumbs.',
      colors: ['#e4f7f6', '#91bfca', '#c3e7ed', '#ffffff'],
      glow: 0,
      speed: 0.76,
      scale: 1.35,
      density: 1.5,
      params: { grainCount: 13, grainSize: 1.75, shoulderWidth: 1.16, slideAngle: 0.33, bounceHeight: 0.55, dustAmount: 26 },
      parts: {
        constructShoulder: { off: true },
        duneBase: { off: true },
        slideStreams: { off: true },
        shoulderGlow: { off: true },
        shedGrains: { offset: [-0.39, 0.08], size: 1.25, stretch: [1.4, 1.15] },
        dustVeil: { offset: [-0.35, 0.22], size: 1.95, rotation: 1.24 },
      },
    },
    thinSandSheet: {
      about: 'A thin curtain of fine golden sand pours straight down with loose grains along its edges.',
      colors: ['#d9aa65', '#af7940', '#e6bd80', '#ffe3ac'],
      glow: 0,
      density: 3.5,
      scale: 1.3,
      params: { grainCount: 52, slideAngle: 0.15, shoulderWidth: 0.95, grainSize: 0.55, streamWidth: 1.8, bounceHeight: 0.3, dustAmount: 22 },
      parts: {
        constructShoulder: { off: true },
        duneBase: { off: true },
        shoulderGlow: { off: true },
        slideStreams: { offset: [-0.22, 0.17], rotation: -0.075, size: 2.2, stretch: [1, 1.65] },
        shedGrains: { offset: [-0.15, 0.17], rotation: -0.06, stretch: [0.95, 1.65] },
        dustVeil: { offset: [-0.21, 0.17], rotation: -0.08, stretch: [1, 1.4] },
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
