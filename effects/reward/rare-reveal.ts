import { bump, defineEffect, ease, fade, fall, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { burst, disc, glow, ring, screenTint } from '../../shapes/basic.ts';
import { sunburstRays } from '../../shapes/reveal.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param = 'rarity' | 'buildUp' | 'size' | 'rays' | 'spin' | 'motes' | 'stars' | 'ring';

/** Total length in seconds (covers up to 1.6 s build-up plus reveal rays settling). */
const DURATION = 2.35;

/** Pick colour roles for the chosen rarity tier (1 uncommon, 2 rare, 3 epic, 4 legendary). */
function tierRoles(tier: number): { main: Role; sub: Role; trim: Role; scale: number } {
  if (tier <= 1) return { main: 'good', sub: 'primary', trim: 'accent', scale: 0.84 };
  if (tier === 2) return { main: 'primary', sub: 'secondary', trim: 'accent', scale: 0.94 };
  if (tier === 3) return { main: 'secondary', sub: 'primary', trim: 'accent', scale: 1.0 };
  return { main: 'gold', sub: 'primary', trim: 'accent', scale: 1.12 };
}

/** Shared builder for both normal and reduced-motion (`calm`) plays. */
function make(fx: Fx<Param>, calm: boolean): void {
  const tier = Math.max(1, Math.min(4, Math.round(fx.p.rarity)));
  const roles = tierRoles(tier);
  const buildUp = fx.p.buildUp;
  const afterDur = Math.max(0.68, Math.min(1.04, DURATION - buildUp - 0.07));
  const S = fx.p.size * roles.scale;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const rayCount = Math.round(fx.p.rays);
  const spinGain = fx.p.spin * (calm ? 0.2 : 1);
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const baseAngle = fx.rand.angle();

  // ---- 1. Build-up: thin rays turning ever faster behind the gathering point (0 .. buildUp).
  // Speed accelerates quadratically (angle ~ u^2.6) into a brief anticipation pinch right before the burst.
  const gatherTurns = (1.35 + 0.25 * tier) * spinGain;
  fx.shape(sunburstRays, {
    name: 'gatherRays',
    at: 0,
    dur: buildUp,
    size: (u) => {
      const pinch = u > 0.92 ? lerp(1, 0.72, (u - 0.92) / 0.08) : 1;
      return 1.95 * S * k * lerp(0.58, 1.08, ease.outCubic(u)) * pinch;
    },
    color: roles.main,
    color2: roles.trim,
    color3: 'core',
    alpha: flat ? 1 : keys([0, 0.18], [0.16, 0.92], [0.92, 1], [1, 0.95]),
    glow: flat ? 0 : 0.82,
    p: {
      rays: rayCount,
      spin: (u) => baseAngle + gatherTurns * TAU * (u ** 2.6),
      reach: keys([0, 0.28], [0.22, 0.76], [0.88, 0.88], [1, 0.66]),
      width: keys([0, 0.2], [0.22, 0.34], [0.88, 0.48], [1, 0.35]),
      core: keys([0, 0.06], [0.88, 0.16], [1, 0.1]),
      alt: 0.64,
      hollow: 0,
    },
  });

  // ---- 2. Post-reveal slow rays (drawn BEHIND the ring, stars and flash so the burst sparkles cleanly over them).
  const endAngle = baseAngle + gatherTurns * TAU;
  const slowTurns = (calm ? 0.06 : 0.24) * spinGain;
  fx.shape(sunburstRays, {
    name: 'revealRays',
    at: buildUp,
    dur: afterDur,
    size: 2.38 * S * k,
    color: roles.main,
    color2: roles.sub,
    color3: roles.trim,
    alpha: flat ? 1 : keys([0, 0.95], [0.64, 0.86], [1, 0]),
    glow: flat ? 0 : 0.74,
    p: {
      rays: rayCount + 2,
      spin: (u) => endAngle + slowTurns * TAU * u,
      reach: keys([0, 0.26], [0.14, 0.88], [0.66, 0.86], [0.92, 0.02], [1, 0]),
      width: keys([0, 0.68], [0.16, 0.62], [0.64, 0.52], [0.9, 0.01], [1, 0]),
      core: keys([0, 0.18], [0.2, 0.13], [0.62, 0.1], [0.84, 0], [1, 0]),
      alt: 0.68,
      hollow: flat ? 0.1 : 0.12,
    },
  });

  // ---- 3. Build-up swelling core glow (in the rarity role) + soft post-reveal backdrop glow.
  if (soft) {
    fx.shape(glow, {
      name: 'core',
      at: 0,
      dur: buildUp,
      size: (u) => 1.65 * S * k * lerp(0.34, 1.22, ease.in(u)),
      color: roles.main,
      color2: 'core',
      alpha: keys([0, 0.2], [0.55, 0.75], [0.92, 0.98], [1, 0.82]),
      glow: 1,
      p: { power: 1.7 },
    });
    fx.shape(glow, {
      name: 'core',
      at: buildUp,
      dur: afterDur,
      size: 1.55 * S * k,
      color: roles.sub,
      color2: roles.main,
      alpha: keys([0, 0.76], [0.58, 0.5], [1, 0]),
      glow: 0.9,
      p: { power: 1.8 },
    });
  }
  fx.shape(disc, {
    name: 'core',
    at: 0,
    dur: buildUp,
    size: (u) => {
      const pulseBeat = calm ? 1 : 1 + 0.06 * Math.sin(u * u * 18);
      const pinch = u > 0.92 ? lerp(1, 0.56, (u - 0.92) / 0.08) : 1;
      return 0.66 * S * k * lerp(0.24, 1.0, ease.inOut(u)) * pulseBeat * pinch;
    },
    color: roles.main,
    color2: 'core',
    alpha: flat ? 1 : keys([0, 0.5], [0.2, 1], [1, 1]),
    glow: flat ? 0 : 0.9,
    p: { radius: 0.78, hole: 0, bloom: flat ? 0 : 0.9 },
  });

  // ---- 4. Motes sucked inward toward the gathering point during build-up, plus rising glitter after reveal.
  if (fx.p.motes >= 1) {
    const drain = (u: number): number => u ** 1.65;
    const emitSpan = Math.max(0.2, buildUp - 0.22);
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      at: 0,
      count: fx.p.motes * n,
      emit: emitSpan,
      life: [0.24, 0.42],
      from: { shape: 'ring', r: 2.05 * S },
      speed: 0,
      orbit: calm ? 0 : [1.2 * spinGain, 2.8 * spinGain],
      pull: { to: [0, 0], over: drain },
      size: [0.065 * S, 0.13 * S],
      sizeOver: pix ? keys([0, 0.55], [0.2, 1], [0.78, 0.75], [1, 0]) : keys([0, 0.25], [0.2, 1], [0.8, 0.6], [1, 0]),
      alphaOver: flat ? 1 : fade(0.15, 0.22),
      color: ['core', roles.main],
      glow: flat ? 0 : 1,
    });
    // Accent sparkle streaks drawn in alongside the main rarity motes.
    fx.sprites({
      name: 'motes',
      sprite: 'spark',
      at: 0.05,
      count: Math.max(4, fx.p.motes * 0.45) * n,
      emit: Math.max(0.18, emitSpan - 0.05),
      life: [0.22, 0.36],
      from: { shape: 'ring', r: 2.2 * S },
      speed: 0,
      orbit: calm ? 0 : [1.8 * spinGain, 3.6 * spinGain],
      pull: { to: [0, 0], over: drain },
      rot: 'velocity',
      size: [0.05 * S, 0.08 * S],
      aspect: [2.0, 3.4],
      sizeOver: pix ? keys([0, 0.6], [0.2, 1], [1, 0]) : ramp(1, 0.15),
      alphaOver: flat ? 1 : fade(0.12, 0.25),
      color: roles.trim,
      glow: flat ? 0 : 1,
    });

    // Celebratory glitter motes drifting gently upward behind the revealed item (buoyant negative gravity).
    const driftMax = Math.max(0.32, Math.min(0.6, afterDur - 0.18));
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      at: buildUp + 0.08,
      count: Math.max(4, fx.p.motes * 0.4) * n,
      emit: Math.min(0.3, afterDur * 0.34),
      life: [driftMax * 0.6, driftMax],
      from: { shape: 'disc', r: 1.2 * S },
      dir: Math.PI / 2,
      spread: 1.4,
      speed: [0.45 * S, 1.35 * S],
      gravity: -1.8,
      drag: 1.4,
      size: [0.055 * S, 0.1 * S],
      sizeOver: flat ? keys([0, 0.4], [0.2, 1], [0.7, 0.8], [1, 0]) : bump(0.25),
      alphaOver: flat ? 1 : fade(0.12, 0.4),
      color: ['core', roles.sub],
      glow: flat ? 0 : 0.95,
    });
  }

  // ---- 5. Expanding reveal rings (primary + accent double pulse) drawn over the rays.
  const ringR = 2.4 * S * fx.p.ring * k;
  const ringDur = Math.min(0.42, afterDur * 0.55);
  if (flat) {
    fx.shape(solidRing, {
      name: 'ring',
      at: buildUp,
      dur: ringDur,
      size: ringR,
      color: roles.main,
      color2: 'core',
      alpha: 1,
      glow: 0,
      p: { radius: ramp(0.14, 0.92, ease.outCubic), width: ramp(0.18, 0, ease.out) },
    });
    fx.shape(solidRing, {
      name: 'ring',
      at: buildUp + 0.05,
      dur: ringDur * 0.88,
      size: ringR * 0.82,
      color: roles.trim,
      color2: roles.trim,
      alpha: 1,
      glow: 0,
      p: { radius: ramp(0.12, 0.9, ease.outCubic), width: ramp(0.18, 0, ease.out) },
    });
  } else {
    fx.shape(ring, {
      name: 'ring',
      at: buildUp,
      dur: ringDur,
      size: ringR,
      color: roles.main,
      color2: 'core',
      alpha: fall(0.22, ease.out),
      glow: 0.95,
      p: { radius: ramp(0.14, 0.92, ease.outCubic), width: ramp(0.2, 0.025, ease.out) },
    });
    fx.shape(ring, {
      name: 'ring',
      at: buildUp + 0.06,
      dur: ringDur * 0.85,
      size: ringR * 0.78,
      color: roles.trim,
      color2: roles.sub,
      alpha: fall(0.25, ease.out),
      glow: 0.85,
      p: { radius: ramp(0.12, 0.9, ease.outCubic), width: ramp(0.14, 0.02, ease.out) },
    });
  }

  // ---- 6. Spray of spinning stars and sharp sparkles bursting wide over the reveal rays.
  const starLifeMax = Math.max(0.38, Math.min(0.76, afterDur - 0.12));
  fx.sprites({
    name: 'stars',
    sprite: 'flare',
    at: buildUp,
    count: fx.p.stars * n,
    emit: 0.04,
    life: [starLifeMax * 0.58, starLifeMax],
    from: { shape: 'disc', r: 0.32 * S },
    speed: calm ? [1.9 * S, 3.8 * S] : [3.4 * S, 7.2 * S],
    drag: 2.0,
    gravity: calm ? 2.0 : 3.8,
    size: [0.2 * S, 0.36 * S],
    sizeOver: flat ? keys([0, 0.65], [0.14, 1.08], [0.66, 0.9], [1, 0]) : bump(0.2),
    rot: [0, TAU],
    spin: calm ? [-1.5, 1.5] : [-5, 5],
    color: ['core', roles.main],
    alphaOver: flat ? 1 : fade(0.06, 0.42),
    glow: flat ? 0 : 0.95,
  });

  // Secondary spray of sharp accent stars and diamond sparkles bursting slightly wider.
  fx.sprites({
    name: 'stars',
    sprite: 'shard',
    at: buildUp + 0.02,
    count: Math.max(6, fx.p.stars * 0.75) * n,
    emit: 0.05,
    life: [starLifeMax * 0.56, starLifeMax * 0.92],
    from: { shape: 'disc', r: 0.24 * S },
    speed: calm ? [2.1 * S, 4.0 * S] : [3.8 * S, 7.6 * S],
    drag: 2.2,
    gravity: calm ? 1.8 : 3.4,
    size: [0.14 * S, 0.24 * S],
    aspect: [1.2, 1.9],
    sizeOver: keys([0, 0.85], [0.64, 1], [1, 0]),
    rot: [0, TAU],
    spin: [-7, 7],
    color: roles.trim,
    alphaOver: flat ? 1 : fall(0.5),
    glow: flat ? 0 : 0.92,
  });

  // ---- 7. Reveal burst flash ON TOP: one bright screen wash (flash: true) + central reveal starburst.
  if (!calm && fx.look.backdrop !== 'light') {
    fx.post(screenTint, {
      name: 'flash',
      at: buildUp,
      dur: 0.16,
      flash: true,
      color: 'core',
      alpha: keys([0, 0.42], [0.22, 0.28], [1, 0]),
    });
  }
  fx.shape(burst, {
    name: 'flash',
    at: buildUp,
    dur: calm ? 0.24 : (pix ? 0.19 : 0.18),
    size: flat
      ? keys([0, 1.0 * S * k], [0.38, 1.9 * S * k], [1, 0])
      : ramp(0.85 * S * k, (calm ? 1.6 : 2.05) * S * k, ease.outExpo),
    rot: endAngle,
    color: roles.main,
    color2: 'core',
    alpha: flat ? 1 : (calm ? keys([0, 0], [0.25, 0.7], [1, 0]) : fall(0.32)),
    glow: flat ? 0 : 0.95,
    p: { spikes: calm ? 6 : 10, sharp: 2.0, inner: ramp(0.42, 0.12), jitter: 0.35 },
  });
  if (soft) {
    fx.shape(glow, {
      name: 'flash',
      at: buildUp,
      dur: 0.3,
      size: ramp(1.15 * S * k, 2.45 * S * k, ease.outExpo),
      color: roles.main,
      color2: 'core',
      alpha: calm ? keys([0, 0], [0.2, 0.55], [1, 0]) : fall(0.15, ease.out),
      glow: 1,
      p: { power: 1.6 },
    });
  }

  // ---- 8. Timed lighting, camera feel, sounds and the "reveal" signal.
  fx.light({
    name: 'revealRays',
    at: 0,
    dur: buildUp,
    color: roles.main,
    intensity: keys([0, 0.3], [0.7, 1.1], [1, 1.8]),
    radius: 4.5 * S,
  });
  fx.light({
    name: 'revealRays',
    at: buildUp,
    dur: afterDur,
    color: roles.main,
    intensity: calm ? keys([0, 1.5], [0.3, 1.1], [1, 0]) : keys([0, 2.8], [0.22, 1.6], [1, 0]),
    radius: 6.2 * S,
  });

  if (calm) {
    fx.feel({ at: buildUp, hitstop: 45 });
  } else {
    fx.feel({ at: buildUp, shake: 0.38, hitstop: 55, zoom: 0.05 });
  }

  fx.sound('charge', { at: 0, volume: 0.72, pitch: 0.85 + 0.08 * tier });
  fx.sound('rise', { at: Math.max(0.05, buildUp * 0.42), volume: 0.78, pitch: 0.92 + 0.08 * tier });
  fx.sound('sparkle', { at: buildUp, volume: 0.95, pitch: 0.9 + 0.08 * tier });
  fx.sound('coin', { at: buildUp + 0.03, volume: 0.82, pitch: 0.88 + 0.09 * tier });
  fx.signal('reveal', buildUp);
}

export default defineEffect({
  id: 'reward.rare-reveal',
  title: 'Rare reveal',
  category: 'reward',
  use: 'A prize draw, card reveal or loot box builds suspense before bursting open to showcase the item. Play it centred on the reward and swap in the revealed item on the "reveal" signal.',
  find: {
    en: ['rare reveal', 'loot reveal', 'gacha pull', 'card reveal', 'prize draw', 'legendary drop', 'jackpot burst', 'chest reveal'],
    zh: ['稀有揭晓', '抽卡', '宝箱开启', '稀有奖励', '传说掉落', '奖品展示'],
  },
  events: ['chest.open', 'reward.big'],
  timing: 'once',
  duration: DURATION,
  extent: 3.1,
  // At rarity 4, size 1.55, ring 1.6 and stars 38 together.
  extentMax: 6.8,
  elemental: true,
  params: {
    rarity: { default: 3, min: 1, max: 4, about: 'Rarity tier from 1 (uncommon) to 4 (legendary); picks the main colour role and grows the grandeur.' },
    buildUp: { default: 1.2, min: 0.6, max: 1.6, about: 'Seconds of suspenseful light-gathering before the reveal burst.' },
    size: { default: 1, min: 0.55, max: 1.55, about: 'Overall scale of the rays, swelling glow, ring and star spray.' },
    rays: { default: 10, min: 6, max: 16, about: 'Number of turning light rays behind the gathering point; rounded to a whole number.' },
    spin: { default: 1, min: 0.35, max: 2, about: 'How fast the rays accelerate during build-up and turn after the reveal.' },
    motes: { default: 28, min: 0, max: 60, about: 'Motes sucked inward during the build-up and floating after reveal; 0 for none.' },
    stars: { default: 18, min: 4, max: 38, about: 'Spinning stars and sparkles sprayed outward at the reveal burst.' },
    ring: { default: 1, min: 0.5, max: 1.6, about: 'Reach of the expanding shockwave ring at the burst, relative to normal size.' },
  },
  variants: {
    common: {
      about: 'A quick, modest uncommon drop: emerald light, shorter build-up, six rays and a light spray of stars.',
      params: { rarity: 1, buildUp: 0.72, size: 0.82, rays: 6, motes: 12, stars: 8, ring: 0.78 },
      shake: 0.5,
    },
    legendary: {
      about: 'A grand golden jackpot reveal: long dramatic build-up, blazing gold rays, dense motes and a huge burst of stars.',
      colors: ['#ffd84a', '#ff7b1c', '#fff6b8'],
      params: { rarity: 4, buildUp: 1.48, size: 1.32, rays: 14, motes: 48, stars: 32, ring: 1.32 },
      shake: 1.5,
    },
    mythic: {
      about: 'A radiant violet-and-cyan mythic reveal: rapid spinning rays, vivid star burst and a wide sweeping ring.',
      colors: ['#c05cff', '#4828ff', '#5ef2ff'],
      params: { rarity: 3, size: 1.22, rays: 16, spin: 1.7, stars: 30, ring: 1.4 },
    },
    quick: {
      about: 'A snappy card flip reveal: brief build-up with crisp rays and stars, and no full-screen flash.',
      params: { buildUp: 0.65, spin: 1.5, stars: 14 },
      parts: { flash: { off: true } },
    },
    cursed: {
      about: 'An ominous crimson-and-violet cursed reveal: slow heavy build-up, broad dark rays and sparse sparkles.',
      colors: ['#ff3b6b', '#5a0e4a', '#ff9ae0'],
      params: { rarity: 3, buildUp: 1.42, spin: 0.5, motes: 14, stars: 12 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
