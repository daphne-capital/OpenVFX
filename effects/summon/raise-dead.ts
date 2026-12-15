import { clamp01, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { necroticPool, skeletalClaws } from '../../shapes/raise-dead.ts';

type Params = 'radius' | 'wisps' | 'height' | 'claws' | 'mist' | 'swirl' | 'motes' | 'burst';

/** Total duration of the dark summoning: 1.8 s, with the arrival burst at 1.1 s. */
const DURATION = 1.8;
const ARRIVE = 1.1;

function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const H = fx.p.height;
  const n = fx.intensity;
  const swirl = calm ? 0.25 : fx.p.swirl;
  const burstK = fx.p.burst;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // ---- 1. Dark, sickly floor pool (ground space): spreads in 0.4 s, flares at 1.1 s, shrinks cleanly shut by 1.62 s.
  const poolQuad = R * 1.28;
  const poolSize = (u: number): number => {
    const t = u * DURATION;
    if (t < 0.4) return poolQuad * (0.14 + 0.86 * ease.outCubic(t / 0.4));
    if (t < 1.15) return poolQuad * (1 + 0.05 * Math.sin(((t - 0.4) / 0.75) * Math.PI * 2));
    if (t < 1.62) return poolQuad * (1 - ease.in((t - 1.15) / 0.47));
    return 0;
  };
  const poolFlare = (u: number): number => {
    const t = u * DURATION;
    if (t < 1.02 || t > 1.38) return 0;
    return Math.sin(((t - 1.02) / 0.36) * Math.PI);
  };
  fx.shape(necroticPool, {
    name: 'pool', space: 'ground', dur: 1.64, size: poolSize,
    color: 'bad', color2: 'secondary', color3: fx.recoloured('pool') ? 'accent' : 'dark',
    alpha: soft ? keys([0, 0], [0.06, 0.96], [0.85, 0.92], [1, 0]) : 1,
    glow: soft ? 0.58 : 0.05,
    p: { radius: 0.78, flare: poolFlare, swirl: calm ? 0 : 1 },
  });

  // Ground arrival shock ring expanding briskly over the pool at 1.1 s (short and bold so flat themes never leave hairlines).
  fx.shape(ring, {
    name: 'pool', space: 'ground', at: ARRIVE - 0.02, dur: soft ? 0.38 : 0.24, size: R * (1.2 + 0.32 * burstK),
    color: 'accent', color2: 'core', glow: soft ? 0.85 : 0.08,
    alpha: soft ? fall(0.18, ease.out) : 1,
    p: {
      radius: ramp(0.18, 0.82, ease.outCubic),
      width: (u) => (soft ? 0.14 * (1 - ease.in(u)) : Math.max(0.18, 0.11 * chunk) * (1 - u * u * u)),
      bloom: soft ? 0.85 : 0,
    },
  });

  // ---- 2. Curling ghostly wisps rising from the pool and clawing at the air.
  const ribbonCount = calm ? 1 : Math.min(3, Math.max(2, Math.round(fx.p.wisps / 10)));
  for (let i = 0; i < ribbonCount; i += 1) {
    const startAng = (i / ribbonCount) * TAU + fx.rand.next() * 0.9;
    const dirSign = i % 2 === 0 ? 1 : -1;
    const rScale = 0.42 + 0.28 * (i / Math.max(1, ribbonCount));
    const hScale = 0.8 + 0.22 * ((i * 0.618) % 1);
    const delay = 0.22 + i * 0.06;
    fx.ribbon({
      name: 'wisps', at: delay, dur: 1.02, segments: 22,
      path: (s, u) => {
        const climb = ease.outCubic(clamp01(u * 1.35));
        const ang = startAng + dirSign * (s * (1.2 + 0.35 * swirl) + u * (calm ? 0.3 : 1.4));
        const rad = R * rScale * (1 - 0.38 * s) * (0.7 + 0.3 * Math.sin(s * Math.PI));
        return [Math.cos(ang) * rad, s * H * hScale * climb];
      },
      head: keys([0, 0.05], [0.45, 1], [1, 1]),
      tail: keys([0, 0], [0.35, 0.05], [0.78, 0.45], [1, 1]),
      width: (u) => (soft ? 0.14 : 0.18) * (1 - ease.in(clamp01((u - 0.65) / 0.35))),
      taper: (s) => Math.sin(Math.PI * s) ** 0.75,
      color: ['accent', 'secondary', 'core'],
      alpha: soft ? keys([0, 0], [0.15, 0.85], [0.75, 0.7], [1, 0]) : 1,
      glow: soft ? 0.78 : 0.08,
    });
  }

  // Rising buoyant spectral wisp sparks streaming up out of the pool.
  const wispCount = Math.max(4, Math.round(fx.p.wisps * Math.sqrt(n)));
  fx.sprites({
    name: 'wisps', at: 0.2, sprite: 'spark', count: wispCount, emit: 0.9, life: [0.34, 0.5],
    from: { shape: 'ring', r: R * 0.68, at: [0, 0.08] },
    dir: Math.PI / 2, spread: 0.42, speed: [H * 0.55, H * 1.05], gravity: -1.6, drag: 1.3,
    orbit: calm ? 0 : [swirl * 0.6, swirl * 1.1],
    size: soft ? [0.055, 0.09] : pixel ? [0.048, 0.075] : [0.06, 0.09],
    aspect: [2.4, 4.2], sizeOver: keys([0, 0.3], [0.18, 1], [0.78, 0.75], [1, 0]),
    alphaOver: fade(0.12, 0.35), color: ['accent', 'core', 'secondary'], glow: soft ? 0.88 : 0.1,
  });

  // ---- 3. The rising mist sits behind the reaching hands.
  const mistColCount = Math.max(6, Math.round(fx.p.mist * 0.78 * Math.sqrt(n)));
  const mistSize = soft ? [0.32, 0.54] as const : pixel ? [0.16, 0.26] as const : [0.19, 0.31] as const;
  fx.sprites({
    name: 'mist', at: 0.16, sprite: 'puff', count: mistColCount, emit: 0.94, life: [0.4, 0.58],
    from: { shape: 'disc', r: R * 0.74, at: [0, 0.14] },
    dir: Math.PI / 2, spread: 0.4, speed: [H * 0.48, H * 0.9], gravity: -1.35, drag: 1.45,
    orbit: calm ? 0 : [swirl * 0.55, swirl * 1.0], wobble: { amp: 0.14, freq: 2.2 },
    size: mistSize, sizeOver: keys([0, 0.38], [0.25, 1.05], [0.75, 1.25], [1, 0]),
    spin: [-2, 2], alpha: soft ? 0.86 : 1, alphaOver: fade(0.12, 0.42),
    color: ['bad', 'secondary', fx.recoloured('mist') ? 'accent' : 'dark'], glow: soft ? 0.32 : 0,
  });

  // ---- 4. Keep the wrists and bent fingers in front until the arrival burst.
  const clawCount = Math.round(fx.p.claws);
  // Leave room for the outer thumbs and their halo when both hands splay.
  const pad = clawCount > 1 ? 1.34 : 1;
  // A broad low pool needs enough wrist above the mist. Ease the rise upward when the pool is wide
  // for its height, and size the hand from that rise so a single short hand keeps separate fingers.
  const rise = H + 0.9 * Math.max(0, R - H * 0.57);
  const span = Math.min(Math.max(R, rise * 0.34), rise * (clawCount === 1 ? 0.49 : 0.67));
  const clawQuadW = span * pad * (clawCount === 1 ? 1.92 : clawCount === 2 ? 1.29 : 1.15);
  const clawQuadH = rise * (clawCount === 1 ? 0.81 : 0.74);
  fx.shape(skeletalClaws, {
    name: 'claws', at: 0.2, dur: 1.14, pos: [0, clawQuadH * 0.76],
    size: [clawQuadW, clawQuadH],
    color: 'core', color2: 'accent', color3: 'bad',
    alpha: soft ? keys([0, 0], [0.1, 1], [0.84, 0.95], [1, 0]) : 1,
    glow: soft ? 0.65 : 0.05,
    p: {
      count: clawCount, pad, anchor: Math.min(1, 0.92 * R / span),
      reach: (u) => {
        if (u < 0.34) return ease.outCubic(u / 0.34);
        if (u < 0.78) return 1 + 0.05 * Math.sin(((u - 0.34) / 0.44) * TAU);
        return 1 - ease.in(clamp01((u - 0.78) / 0.22));
      },
      flex: (u) => (calm ? 0.35 : u * 1.45),
    },
  });

  // Arrival burst of mist at 1.1 s marking the undead stepping forth.
  const arriveCount = Math.max(8, Math.round(fx.p.mist * 0.65 * burstK * Math.sqrt(n)));
  fx.sprites({
    name: 'mist', at: ARRIVE - 0.02, sprite: 'puff', count: arriveCount, emit: 0.08, life: [0.36, 0.54],
    from: { shape: 'disc', r: R * 0.48, at: [0, 0.28] },
    dir: Math.PI / 2, spread: 2.2, speed: [R * (1.15 + 0.9 * burstK), R * (2.2 + 1.2 * burstK)],
    gravity: -1.15, drag: 3.0,
    size: [mistSize[0] * (0.9 + 0.32 * burstK), mistSize[1] * (0.9 + 0.32 * burstK)],
    sizeOver: keys([0, 0.35], [0.22, 1.2], [0.72, 1.15], [1, 0]),
    spin: [-2.6, 2.6], alpha: soft ? 0.92 : 1, alphaOver: fade(0.06, 0.44),
    color: ['accent', 'bad', fx.recoloured('mist') ? 'secondary' : 'dark'], glow: soft ? 0.45 : 0,
  });

  // ---- 5. Soul motes pulled downward into the summoning pool before the arrival (0.14..1.12 s).
  const moteCount = fx.p.motes * Math.sqrt(n);
  if (moteCount > 0) {
    fx.sprites({
      name: 'motes', at: 0.14, sprite: 'mote', count: moteCount, emit: 0.65, life: [0.36, 0.52],
      from: { shape: 'box', w: R * 1.9, h: H * 0.45, at: [0, H * 0.78] },
      dir: -Math.PI / 2, spread: 0.55, speed: [0.3, 0.8], gravity: 3.6, drag: 0.8,
      pull: { to: [0, 0.08], over: (u) => ease.in(u) * 0.72 },
      size: soft ? [0.072, 0.12] : [0.058, 0.092],
      sizeOver: keys([0, 0.2], [0.18, 1], [0.8, 0.75], [1, 0]),
      alphaOver: fade(0.1, 0.25), color: ['accent', 'core', 'bad'], glow: soft ? 0.95 : 0.1,
    });
  }

  // ---- 6. Eerie sickly light from the summoning pool, flaring at 1.1 s.
  fx.light({
    name: 'light', dur: 1.65, pos: [0, 0.35], color: 'bad',
    intensity: (u) => {
      const t = u * 1.65;
      if (t < 0.4) return 0.75 * ease.outCubic(t / 0.4);
      if (t < 1.05) return 0.75 + 0.15 * Math.sin(t * 7);
      if (t < 1.25) return 0.75 + 1.1 * Math.sin(((t - 1.05) / 0.2) * Math.PI);
      return 0.75 * (1 - ease.in(clamp01((t - 1.25) / 0.4)));
    },
    radius: R * 3.4,
  });

  // ---- Signal, camera feel & sound.
  fx.signal('arrive', ARRIVE);
  fx.feel({ at: ARRIVE - 0.02, shake: 0.14 * Math.min(1.5, burstK), zoom: 0.025 });
  fx.sound('charge', { at: 0.04, volume: 0.48, pitch: 0.65 });
  fx.sound('rise', { at: 0.36, volume: 0.42, pitch: 0.72 });
  fx.sound('whoosh', { at: ARRIVE - 0.02, volume: 0.6, pitch: 0.68 });
  fx.sound('heavy', { at: ARRIVE, volume: 0.48, pitch: 0.78 });
}

export default defineEffect({
  id: 'summon.raise-dead',
  title: 'Raise dead',
  category: 'summon',
  use: 'Undead are called up from the ground: play it where the creature will appear and spawn the enemy on the "arrive" signal at 1.1 s.',
  find: {
    en: ['raise dead', 'necromancy', 'undead summon', 'skeleton spawn', 'grave rise', 'dark summon', 'reanimate', 'zombie spawn'],
    zh: ['亡灵召唤', '死灵复活', '骷髅召出', '破土复生', '暗黑召唤', '起尸'],
  },
  events: ['spawn.enemy', 'spawn'],
  timing: 'once',
  duration: DURATION,
  extent: 2.35,
  center: [0, 0.85],
  extentMax: 4.5,
  elemental: true,
  params: {
    radius: { default: 1.15, min: 0.55, max: 2.2, about: 'Radius of the dark summoning pool on the floor, in units.' },
    wisps: { default: 16, min: 4, max: 36, about: 'Spectral wisps curling and rising up out of the pool.' },
    height: { default: 2.1, min: 1.1, max: 3.4, about: 'Height of the wisps and mist in units. The hands follow it, reaching above the rim of a wide, shallow pool.' },
    claws: { default: 3, min: 1, max: 5, about: 'Number of bony hand-like spike clusters clawing out of the pool; rounded to a whole number.' },
    mist: { default: 24, min: 6, max: 52, about: 'Dark mist puffs swirling in the rising column and bursting at the 1.1 s arrival.' },
    swirl: { default: 1.8, min: 0.2, max: 3.8, about: 'Speed the mist column and wisps spiral around the summoning spot, in radians per second.' },
    motes: { default: 16, min: 0, max: 38, about: 'Soul motes pulled downward into the pool before the arrival; 0 for none.' },
    burst: { default: 1, min: 0.25, max: 2, about: 'Strength and spread of the mist burst marking the arrival at 1.1 s.' },
  },
  variants: {
    plague: {
      about: 'A pestilent green resurrection: toxic neon-green pool, thick swirling miasma and dense rising wisps.',
      colors: ['#63e64c', '#2b5e1e', '#d6ff82'],
      params: { mist: 42, wisps: 28, burst: 1.45 },
    },
    lich: {
      about: 'A grand necromancer summoning: wide violet pit, tall reaching claws and a heavy shower of drawn soul motes.',
      colors: ['#9b5cff', '#3c1e78', '#b8f2ff'],
      params: { radius: 1.75, height: 2.9, claws: 5, motes: 32, swirl: 2.8 },
    },
    blood: {
      about: 'A crimson blood-rite: blazing red pool with violent upward claws, rapid swirl and a heavy arrival blast.',
      colors: ['#ff2e4c', '#6e0918', '#ff9ea8'], glow: 1.3,
      params: { claws: 4, swirl: 3.4, burst: 1.75, mist: 34 },
    },
    grave: {
      about: 'A small quiet rising: narrow pool with a single reaching claw, sparse mist and no descending motes.',
      speed: 0.85,
      params: { radius: 0.72, height: 1.4, claws: 1, wisps: 6, mist: 10, motes: 0, burst: 0.5 },
      parts: { motes: { off: true } },
    },
    spectral: {
      about: 'A ghostly phantom call: ethereal pale-cyan wisps and tall swirling mist with no solid bony claws.',
      colors: ['#5ce6ff', '#214c78', '#e6fbff'],
      params: { wisps: 32, height: 2.7, mist: 32, motes: 26 },
      parts: { claws: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
