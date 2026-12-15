import { bump, clamp01, defineEffect, ease, fade, keys, lerp, TAU } from '../../core/index.ts';
import type { Fx, Particle, Vec2 } from '../../core/index.ts';
import { burst, glow } from '../../shapes/basic.ts';
import { iceShard } from '../../shapes/ice-shard.ts';

type Params =
  | 'count'
  | 'fanWidth'
  | 'speed'
  | 'reach'
  | 'shardSize'
  | 'formTime'
  | 'splinters'
  | 'mist';

// Total clip length holds crystallization, straight flight and crisp arrival shatter cleanly before the end.
const DURATION = 1.1;

interface ShardPlan {
  /** Normalized fan index in -1..1 (0 = centre). */
  f: number;
  /** Origin fan slot where the shard crystallizes. */
  start: Vec2;
  /** Impact spot where the shard arrives and shatters. */
  end: Vec2;
  /** Launch angle in radians. */
  ang: number;
  /** Launch time in seconds. */
  launchAt: number;
  /** Arrival (shatter) time in seconds. */
  arriveAt: number;
  /** Initial spin phase in radians. */
  roll0: number;
  /** Spin direction (+1 or -1). */
  spinDir: number;
  /** Per-shard tiny length variation. */
  sizeMul: number;
}

/** Shared builder for normal and reduced-motion versions so timing, parts and palette stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const N = Math.max(3, Math.min(7, Math.round(fx.p.count)));
  const fanWidth = fx.p.fanWidth;
  const speed = fx.p.speed;
  const formTime = fx.p.formTime;
  const shardR = fx.p.shardSize;
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;

  // Aim along +x by default, or straight toward the game's target when given.
  const aimAngle = fx.target ? Math.atan2(fx.target[1], fx.target[0]) : 0;
  const dist = fx.target ? Math.max(0.8, Math.hypot(fx.target[0], fx.target[1])) : fx.p.reach;
  const aimDx = Math.cos(aimAngle);
  const aimDy = Math.sin(aimAngle);

  // Subtle V-stagger: centre shard fires first, outer pairs launch a beat later.
  const maxStagger = calm ? 0.02 : 0.05;
  const maxFlight = Math.max(0.2, fx.duration - formTime - maxStagger - 0.32);
  const baseFlight = Math.min(maxFlight, Math.max(0.16, dist / speed));
  const perpX = -aimDy;
  const perpY = aimDx;

  // Build deterministic per-shard trajectories fanned cleanly around the aim direction.
  const shards: ShardPlan[] = [];
  for (let i = 0; i < N; i += 1) {
    const f = N === 1 ? 0 : (i / (N - 1)) * 2 - 1;
    const jitterAng = fx.rand.range(-0.022, 0.022);
    const ang = aimAngle + f * (fanWidth * 0.5) + jitterAng;
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    // Fan formation sits in a crisp chevron arc ahead of the caster so every slim shard reads cleanly at 0.12 s.
    const formR = (0.58 + 0.16 * (1 - Math.abs(f))) * (0.85 + 0.25 * (shardR / 0.56));
    const lateral = f * 0.24 * Math.min(1.2, 0.45 + fanWidth * 0.85);
    const start: Vec2 = [dx * formR + perpX * lateral, dy * formR + perpY * lateral];
    const flightDist = Math.max(0.45, dist * (0.94 + 0.06 * (1 - Math.abs(f))) - formR + fx.rand.range(-0.12, 0.12));
    const end: Vec2 = [start[0] + dx * flightDist, start[1] + dy * flightDist];
    const stagger = Math.abs(f) * maxStagger;
    const launchAt = formTime + stagger;
    const arriveAt = Math.min(fx.duration - 0.3, launchAt + baseFlight * (0.96 + 0.06 * Math.abs(f)));
    shards.push({
      f,
      start,
      end,
      ang,
      launchAt,
      arriveAt,
      roll0: fx.rand.angle(),
      spinDir: i % 2 === 0 ? 1 : -1,
      sizeMul: 0.94 + 0.14 * (1 - Math.abs(f)) + fx.rand.range(-0.04, 0.04),
    });
  }

  // Sort by arrival time so emitter particle indices map smoothly to shattering shards.
  const byArrival = [...shards].sort((a, b) => a.arriveAt - b.arriveAt);
  const firstArrive = byArrival[0]?.arriveAt ?? formTime + baseFlight;
  const lastArrive = byArrival[byArrival.length - 1]?.arriveAt ?? firstArrive;
  const staggerSpan = Math.max(0.01, lastArrive - firstArrive);

  /** Position of shard `s` at global time `t` (holds at formation slot during formTime, flies straight after launch). */
  const posOf = (s: ShardPlan, t: number): Vec2 => {
    if (t <= s.launchAt) {
      // Slight crisp pull-back right before launch gives snappy telegraphing.
      const prep = clamp01(t / Math.max(0.01, s.launchAt));
      const pullback = calm ? 0 : -0.09 * ease.in(prep);
      return [s.start[0] + Math.cos(s.ang) * pullback, s.start[1] + Math.sin(s.ang) * pullback];
    }
    const u = clamp01((t - s.launchAt) / Math.max(0.01, s.arriveAt - s.launchAt));
    // Hard, fast dart acceleration out of the gate then cruising straight into impact.
    const move = calm ? u : 0.25 * ease.out(u) + 0.75 * u;
    return [lerp(s.start[0], s.end[0], move), lerp(s.start[1], s.end[1], move)];
  };

  // ---- 1. Origin crystallization glint: a crisp frosty glint behind the fan as shards form over 0.15 s.
  const originSpot: Vec2 = [aimDx * 0.26, aimDy * 0.26];
  const glintDur = formTime + 0.08;
  if (soft) {
    fx.shape(glow, {
      name: 'glint',
      at: 0,
      dur: glintDur,
      pos: originSpot,
      size: (u) => (0.45 + 0.42 * ease.outCubic(u)) * k,
      color: 'primary',
      color2: 'core',
      glow: 1,
      alpha: keys([0, 0], [0.28, 0.52], [0.65, 0.3], [1, 0]),
      p: { radius: 0.9, power: 2.2 },
    });
  }
  fx.shape(burst, {
    name: 'glint',
    at: 0,
    dur: formTime + 0.05,
    pos: originSpot,
    size: (u) => (0.56 * k) * keys([0, 0.12], [0.3, 1], [0.65, 0.55], [0.95, 0])(u),
    rot: aimAngle + fx.rand.range(-0.18, 0.18),
    color: 'primary',
    color2: 'core',
    glow: 0.95,
    alpha: 1,
    p: { spikes: 6, sharp: 3.2, inner: soft ? 0.12 : 0.2, jitter: 0.3 },
  });

  // Crisp impact glints right as each shard lands and shatters.
  fx.sprites({
    name: 'glint',
    at: firstArrive,
    emit: staggerSpan,
    sprite: 'flare',
    count: N * 2 * fx.intensity,
    life: [0.11, 0.19],
    from: { shape: 'point' },
    spread: TAU,
    speed: [0.1, 0.42],
    drag: 4,
    size: soft
      ? [0.22 * (shardR / 0.56), 0.34 * (shardR / 0.56)]
      : [0.14 * (shardR / 0.56), 0.22 * (shardR / 0.56)],
    sizeOver: keys([0, 0.35], [0.2, 1], [0.9, 0]),
    alphaOver: fade(0.04, 0.38),
    color: ['core', 'primary'],
    glow: 1,
    each(p: Particle) {
      const idx = Math.min(N - 1, Math.floor((p.i / Math.max(1, p.n)) * N));
      const target = byArrival[idx];
      if (!target) return;
      p.x += target.end[0];
      p.y += target.end[1];
    },
  });

  // ---- 2. The slim faceted crystal shards: crystallize in a fan, launch straight spinning slightly, shatter on arrival.
  for (let i = 0; i < N; i += 1) {
    const s = shards[i];
    if (s) {
      const dur = s.arriveAt;
      const formShare = clamp01(s.launchAt / Math.max(0.01, dur));
      const halfLen = shardR * s.sizeMul * k;
      const rollRate = calm ? 1.8 : 7.5;
      fx.shape(iceShard, {
        name: 'shards',
        at: 0,
        dur,
        pos: (u) => posOf(s, u * dur),
        size: (u) => {
          if (u < formShare) {
            const fu = clamp01(u / Math.max(0.01, formShare));
            return halfLen * (0.16 + 0.84 * ease.outBack(fu));
          }
          // Hold crisp full crystal size through flight, snapping cleanly at arrival shatter.
          const shrink = clamp01((u - 0.94) / 0.06);
          return halfLen * (1 - 0.35 * shrink);
        },
        rot: s.ang,
        color: 'primary',
        color2: 'core',
        color3: 'secondary',
        glow: 0.88,
        alpha: 1,
        p: {
          len: 0.85,
          width: soft ? 0.19 : 0.23,
          shoulder: 0.22,
          roll: (u) => s.roll0 + s.spinDir * rollRate * u * dur,
          glint: (u) => lerp(-1.1, 1.2, (u * 1.6 + i * 0.23) % 1),
          bloom: 0.95,
        },
      });
    }
  }

  // ---- 3. Short trail of frost motes behind each flying shard.
  const frostEmit = Math.max(0.08, lastArrive - formTime);
  const frostCount = N * (calm ? 6 : 10) * fx.intensity;
  const placeFrost = (p: Particle): void => {
    const shardIdx = p.i % N;
    const s = shards[shardIdx];
    if (!s) return;
    const frac = (p.i + 0.5) / Math.max(1, p.n);
    const birthT = formTime + frac * frostEmit;
    const clampedT = Math.min(s.arriveAt, Math.max(s.launchAt, birthT));
    const [sx, sy] = posOf(s, clampedT);
    // Slight offset just behind the shard's tail so motes trail cleanly behind each dart.
    const back = shardR * 0.52;
    p.x += sx - Math.cos(s.ang) * back;
    p.y += sy - Math.sin(s.ang) * back;
  };

  fx.sprites({
    name: 'frost',
    at: formTime,
    emit: frostEmit,
    sprite: 'mote',
    count: frostCount * 0.72,
    life: [0.15, 0.26],
    from: { shape: 'point' },
    spread: TAU,
    speed: calm ? [0.06, 0.2] : [0.08, 0.34],
    drag: 2.8,
    // Cold frost air sinks gently and responds to Styling.gravity and Styling.wind.
    gravity: 0.95,
    size: [0.055, 0.105],
    sizeOver: keys([0, 0.3], [0.18, 1], [0.8, 0.55], [0.96, 0]),
    alphaOver: fade(0.08, 0.35),
    color: ['core', 'primary', 'secondary'],
    glow: 0.95,
    each: placeFrost,
  });

  // Tiny twinkling frost diamond glints mixed into each shard's wake.
  fx.sprites({
    name: 'frost',
    at: formTime + 0.02,
    emit: frostEmit,
    sprite: 'flare',
    count: Math.max(N, frostCount * 0.28),
    life: [0.13, 0.22],
    from: { shape: 'point' },
    spread: TAU,
    speed: calm ? [0.05, 0.15] : [0.08, 0.26],
    drag: 3.0,
    gravity: 0.75,
    size: [0.075, 0.13],
    sizeOver: keys([0, 0.25], [0.22, 1], [0.82, 0.45], [0.96, 0]),
    alphaOver: fade(0.08, 0.35),
    color: ['core', 'primary'],
    glow: 1,
    each: placeFrost,
  });

  // ---- 4. Arrival shatter: tiny glittering ice splinters bursting from each shard with real gravity.
  const splinterLifeMax = Math.max(0.18, Math.min(0.36, fx.duration - lastArrive - 0.08));
  const splinterLifeMin = Math.max(0.12, splinterLifeMax * 0.55);
  fx.sprites({
    name: 'splinters',
    at: firstArrive,
    emit: staggerSpan,
    sprite: 'shard',
    count: fx.p.splinters * (calm ? 0.55 : 1) * fx.intensity,
    life: [splinterLifeMin, splinterLifeMax],
    from: { shape: 'point' },
    dir: aimAngle,
    spread: 3.1,
    speed: calm ? [1.0, 2.4] : [2.2, 5.2],
    drag: 3.4,
    // Real downward gravity so shattered ice chips arc and tumble naturally.
    gravity: 7.0,
    size: [0.062 * (shardR / 0.56), 0.115 * (shardR / 0.56)],
    aspect: [1.8, 3.2],
    sizeOver: keys([0, 0.75], [0.15, 1], [0.76, 0.65], [0.95, 0]),
    alphaOver: fade(0.04, 0.32),
    color: ['core', 'primary', 'secondary'],
    glow: 0.95,
    each(p: Particle) {
      const idx = Math.min(N - 1, Math.floor((p.i / Math.max(1, p.n)) * N));
      const target = byArrival[idx];
      if (!target) return;
      p.x += target.end[0];
      p.y += target.end[1];
    },
  });

  // ---- 5. Arrival puff of frosty mist where each shard breaks: airy on neon, delicate discrete puffs on flat themes.
  if (fx.p.mist >= 1) {
    const mistLifeMax = Math.max(0.18, Math.min(0.38, fx.duration - lastArrive - 0.08));
    const mistLifeMin = Math.max(0.12, mistLifeMax * 0.58);
    fx.sprites({
      name: 'mist',
      at: firstArrive,
      emit: staggerSpan,
      sprite: 'puff',
      count: fx.p.mist * (calm ? 0.6 : 1) * fx.intensity,
      life: [mistLifeMin, mistLifeMax],
      from: { shape: 'point' },
      spread: TAU,
      speed: calm ? [0.35, 0.85] : [0.7, 1.65],
      drag: 3.2,
      // Frost mist settles gently downward (cold heavy air), responding to gravity/wind.
      gravity: 0.7,
      size: soft
        ? [0.18 * (shardR / 0.56), 0.32 * (shardR / 0.56)]
        : [0.095 * (shardR / 0.56), 0.175 * (shardR / 0.56)],
      sizeOver: keys([0, 0.35], [0.22, 1], [0.72, 0.78], [0.95, 0]),
      alpha: soft ? 0.62 : 0.82,
      alphaOver: bump(0.22),
      color: ['core', 'primary', 'primary'],
      glow: soft ? 0.55 : 0.25,
      each(p: Particle) {
        const idx = Math.min(N - 1, Math.floor((p.i / Math.max(1, p.n)) * N));
        const target = byArrival[idx];
        if (!target) return;
        p.x += target.end[0];
        p.y += target.end[1];
      },
    });
  }

  // ---- 6. Light: frosty glow at launch and shatter.
  fx.light({
    name: 'light',
    at: 0,
    dur: formTime + 0.16,
    pos: originSpot,
    color: 'primary',
    intensity: keys([0, 0], [0.45, 1.2], [1, 0]),
    radius: 2.6,
  });
  const impactCenter = byArrival[Math.floor(N / 2)]?.end ?? [aimDx * dist, aimDy * dist];
  fx.light({
    name: 'light',
    at: firstArrive,
    dur: Math.min(0.32, fx.duration - firstArrive - 0.05),
    pos: impactCenter,
    color: 'primary',
    intensity: keys([0, 1.4], [0.3, 1.0], [1, 0]),
    radius: 3.2,
  });

  // ---- Timed sound, camera feel and hit signal.
  fx.sound('sparkle', { at: 0, volume: 0.55, pitch: 1.45 });
  fx.sound('shoot', { at: formTime, volume: 0.75, pitch: 1.35 });
  fx.sound('hit', { at: firstArrive, volume: 0.7, pitch: 1.4 });
  if (!calm) {
    fx.feel({ at: firstArrive, shake: 0.12 });
  }
  fx.signal('hit', firstArrive);
}

export default defineEffect({
  id: 'ice.shard-volley',
  title: 'Ice shards',
  category: 'ice',
  use: 'A volley of slim crystal ice shards forms in a fan at the caster, streaks straight forward with frosty trails and shatters into splinters and mist on impact.',
  find: {
    en: ['ice shards', 'frost volley', 'ice dart', 'crystal barrage', 'ice lance', 'frost spell', 'icicle shot'],
    zh: ['冰锥齐射', '寒冰碎片', '冰晶弹幕', '冰箭', '霜冻飞刃'],
  },
  events: ['projectile.fire', 'spell.cast'],
  timing: 'once',
  duration: DURATION,
  center: [2.1, 0],
  extent: 2.8,
  // At max reach (7.2), fanWidth (1.25) and shardSize (0.82), shards and shatter splinters stay within 6.4 units of center.
  extentMax: 6.4,
  elemental: true,
  params: {
    count: { default: 5, min: 3, max: 7, about: 'Number of slim crystal shards in the volley; rounded to a whole number.' },
    fanWidth: {
      default: 0.52, min: 0.1, max: 1.25,
      about: 'Angular spread of the shard fan in radians: 0.1 is a tight lance cluster, 1.25 a wide fan.',
    },
    speed: { default: 10.5, min: 5.5, max: 18, about: 'Flight speed of the shards in units per second; faster volleys arrive sooner.' },
    reach: { default: 4.2, min: 2.0, max: 7.2, about: 'Distance the volley flies along +x when the game passes no target, in units.' },
    shardSize: { default: 0.56, min: 0.3, max: 0.88, about: 'Half-length of each slim crystal shard in units.' },
    formTime: { default: 0.15, min: 0.06, max: 0.3, about: 'Seconds the shards take to crystallize in a fan at the origin before launching.' },
    splinters: { default: 32, min: 6, max: 64, about: 'Tiny ice splinters bursting from the shattering shards on arrival.' },
    mist: { default: 16, min: 0, max: 40, about: 'Frosty mist puffs blooming where the shards shatter; 0 leaves a sharp splinter-only break.' },
  },
  variants: {
    barrage: {
      about: 'A wide seven-shard frost barrage: broad fan, larger crystal lances and heavy shattering splinters.',
      colors: ['#7ce8ff', '#2178e8', '#e6fbff', '#ffffff'],
      params: { count: 7, fanWidth: 1.1, shardSize: 0.68, splinters: 54, mist: 28 },
    },
    lance: {
      about: 'A tight piercing ice lance: three long, fast shards clustered tightly forward with minimal mist.',
      colors: ['#b5f3ff', '#1652c7', '#ffffff', '#ffffff'],
      params: { count: 3, fanWidth: 0.12, speed: 16.5, reach: 6.0, shardSize: 0.78, mist: 6 },
    },
    glacial: {
      about: 'A heavy glacial volley: deep sapphire crystals forming slowly and bursting into thick frosty mist.',
      colors: ['#4da6ff', '#14328c', '#b8e4ff', '#eef9ff'],
      params: { count: 5, speed: 7, formTime: 0.28, shardSize: 0.72, mist: 36 },
    },
    amethyst: {
      about: 'Arcane crystal darts: razor-thin violet shards flying fast with sharp splinters and no frost mist.',
      colors: ['#d47aff', '#6b1cd9', '#ffe0ff', '#ffffff'],
      params: { count: 6, fanWidth: 0.75, speed: 15, shardSize: 0.48, splinters: 44, mist: 0 },
      parts: { mist: { off: true } },
    },
    hailBurst: {
      about: 'A close-range scatter of seven small, snappy shards that shatter early in a dense frosty cloud.',
      params: { count: 7, fanWidth: 1.2, reach: 2.5, formTime: 0.08, shardSize: 0.38, splinters: 48, mist: 30 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
