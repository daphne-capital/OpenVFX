import { clamp01, defineEffect, ease, fade, fall, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle, Role, SpritesSpec, Vec2 } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { rocketBody, rocketFlame } from '../../shapes/rocket.ts';

type Params = 'flight' | 'wobble' | 'smoke' | 'reach' | 'size' | 'blast' | 'backblast' | 'sparks';

/** Total clip length in seconds: ~0.6 s flight plus lingering world smoke trail and compact arrival blast. */
const DURATION = 1.25;
/** Extra quad margin for shock rings so outer bloom never clips against the quad border. */
const ROOM = 1.25;

/** Trail and blast puffs start glowing hot near the exhaust/core and cool rapidly into matte smoke. */
const coolSmoke = (p: Particle): void => {
  const cool = Math.max(0, 1 - p.u * 2.3);
  p.glow *= cool * cool;
};

/** Shared builder for full and reduced-motion rocket flight and blast. */
function make(fx: Fx<Params>, calm: boolean): void {
  const smokePaint = (part: string): readonly Role[] => fx.recoloured(part)
    ? ['primary', 'accent', 'accent', 'secondary', 'secondary']
    : ['core', 'primary', 'secondary', 'dark', 'dark'];
  const flight = fx.p.flight;
  const reach = fx.p.reach;
  const S = fx.p.size * Math.sqrt(fx.intensity);
  const blastS = fx.p.blast * Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const puffScale = S / Math.sqrt(chunk);
  const blastPuffScale = blastS / Math.sqrt(chunk);
  // Time remaining after arrival so late-flight smoke and blast layers always finish cleanly before DURATION.
  const after = Math.max(0.32, DURATION - flight - 0.04);

  // Seeded phase for the slight in-flight wobble.
  const wobblePhase = fx.rand.angle();
  const wobbleAmp = calm ? 0 : fx.p.wobble * 0.26;
  const startX = -reach * 0.5;
  const originX = (): number => (fx.target ? 0 : startX);
  const goal = (): readonly [number, number] => fx.target ?? [reach * 0.5, 0];

  /** Rocket position at age in seconds: accelerates off the rail with a gentle tapered wobble, landing on target. */
  const posAt = (age: number): readonly [number, number] => {
    const f = clamp01(age / flight);
    const k = 0.42 * ease.in(f) + 0.58 * f;
    const x0 = originX();
    const g = goal();
    const dx = g[0] - x0;
    const dy = g[1];
    const len = Math.max(0.01, Math.hypot(dx, dy));
    const px = -dy / len;
    const py = dx / len;
    const wave = wobbleAmp * Math.sin(f * TAU * 2.1 + wobblePhase) * Math.sin(Math.PI * f);
    return [lerp(x0, g[0], k) + px * wave, lerp(0, g[1], k) + py * wave];
  };

  /** Heading angle along the wobbling trajectory so the rocket nose and tail flame pitch with its weave. */
  const headingAt = (u: number): number => {
    const t = u * flight;
    const eps = 0.012;
    const a = posAt(Math.max(0, t - eps));
    const b = posAt(Math.min(flight, t + eps));
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    return Math.hypot(dx, dy) > 1e-4 ? Math.atan2(dy, dx) : 0;
  };

  // A held drawing samples the middle of its frame. Pin the first impact
  // drawing to its target even when the host is still before the hit cue.
  // Keep continuous birth positions along the smoke trail before impact.
  const fps = fx.look.theme.fps;
  fx.motion((age) => {
    const shown = fps > 0 ? (Math.floor(age * fps + 1e-6) + 0.5) / fps : age;
    return posAt(shown >= flight ? flight : age);
  });

  // Keep the artwork's trailing edge aligned with the body as it turns. Read
  // the live aim from the layer so a host can supply it after construction.
  const tail = (u: number, offset: number): Vec2 => {
    const a = headingAt(u);
    return [-Math.cos(a) * offset * S, -Math.sin(a) * offset * S];
  };
  // Emit in short intervals along the curve. The core remembers each birth
  // point in world space and applies the game's wind, lift and floor.
  const wake = (rate: number, offset: number, radius: number, spec: SpritesSpec): void => {
    const total = Math.max(1, Math.round(rate * n * flight));
    const steps = Math.min(12, total);
    const dt = flight / steps;
    for (let i = 0; i < steps; i++) {
      const u = (i + 0.5) / steps;
      const count = Math.round(total * (i + 1) / steps) - Math.round(total * i / steps);
      fx.sprites({
        ...spec, at: i * dt, count, emit: dt, world: true,
        from: { shape: 'disc', r: radius * S, get at() { return tail(u, offset); } },
        get dir() { return headingAt(u) + Math.PI; },
      });
    }
  };

  // ---- 1. Launch backblast & ignition puff (stays behind in the world at the start point).
  if (fx.p.backblast > 0) {
    const bb = fx.p.backblast;
    if (soft) {
      fx.sprites({
        name: 'backblast',
        at: 0,
        sprite: 'glow',
        count: 1,
        life: 0.16,
        from: { shape: 'point', get at() { return tail(0, 0.3); } },
        size: 0.84 * S * Math.sqrt(bb),
        sizeOver: ramp(0.55, 1.15, ease.out),
        color: ['core', 'primary'],
        alpha: 0.82,
        alphaOver: fall(0.15, ease.out),
        glow: 1,
        world: true,
      });
    }
    fx.sprites({
      name: 'backblast',
      at: 0,
      sprite: 'puff',
      count: 10 * bb * n,
      emit: 0.03,
      life: [0.26, 0.46],
      from: { shape: 'disc', r: 0.14 * S, get at() { return tail(0, 0.28); } },
      get dir() { return headingAt(0) + Math.PI; },
      spread: 1.05,
      speed: [2.2 * S, 5.4 * S],
      drag: 5.0,
      gravity: -0.95,
      size: soft ? [0.28 * S, 0.46 * S] : [0.24 * puffScale, 0.4 * puffScale],
      sizeOver: keys([0, 0.45], [0.22, 1.1], [0.75, 1.35], [1, 0.12]),
      rot: [0, TAU],
      spin: [-1.4, 1.4],
      color: smokePaint('backblast'),
      alpha: soft ? 0.78 : 0.9,
      alphaOver: keys([0, 0.9], [0.2, 0.95], [0.65, 0.6], [1, 0]),
      glow: 0.58,
      each: coolSmoke,
      world: true,
    });
    fx.sprites({
      name: 'backblast',
      at: 0,
      sprite: 'spark',
      count: 10 * bb * n,
      emit: 0.025,
      life: [0.14, 0.28],
      from: { shape: 'point', get at() { return tail(0, 0.26); } },
      get dir() { return headingAt(0) + Math.PI; },
      spread: 0.95,
      speed: [3.2 * S, 6.8 * S],
      drag: 5.2,
      gravity: 5.5,
      size: soft ? [0.06, 0.095] : [0.055, 0.082],
      aspect: soft ? [2.2, 3.8] : pixel ? [1, 1.3] : [1.5, 2.2],
      rot: 'velocity',
      sizeOver: fall(0.35),
      alphaOver: fall(0.45),
      color: ['core', 'primary', 'secondary'],
      glow: soft ? 0.95 : 0.3,
      world: true,
    });
  }

  // ---- 2. Thick billowing smoke trail: puffs start hot right at the flame and grow, cool and drift in world space.
  const smokeMaxLife = Math.min(0.64, after);
  const smokeMinLife = Math.min(0.4, smokeMaxLife * 0.65);
  wake(fx.p.smoke, 0.32, 0.14, {
    name: 'smoke',
    sprite: 'puff',
    life: [smokeMinLife, smokeMaxLife],
    spread: 1.2,
    speed: [0.35 * S, 1.25 * S],
    drag: 3.2,
    gravity: -0.95,
    wobble: { amp: 0.08, freq: 1.8 },
    size: soft ? [0.25 * S, 0.39 * S] : [0.2 * puffScale, 0.31 * puffScale],
    sizeOver: keys([0, 0.45], [0.18, 1.05], [0.72, 1.82], [1, 0.14]),
    rot: [0, TAU],
    spin: [-1.1, 1.1],
    color: smokePaint('smoke'),
    alpha: soft ? 0.76 : 0.9,
    alphaOver: keys([0, 0.88], [0.2, 0.95], [0.68, 0.68], [0.94, 0.1], [1, 0]),
    glow: 0.72,
    each: coolSmoke,
  });

  // ---- 3. Tail flame tongue, exhaust sparks, and riding light.
  const bodySize = 0.56 * S;
  const flameSize = 0.52 * S;
  if (soft) {
    fx.shape(glow, {
      name: 'flame',
      at: 0,
      dur: flight,
      pos: (u) => tail(u, 0.42),
      size: 0.84 * S,
      color: 'primary',
      color2: 'core',
      glow: 0.95,
      alpha: (u) => (calm ? 0.55 : 0.65 + 0.14 * Math.sin(u * 46)),
      p: { radius: 0.88, power: 2.0 },
    });
  }

  fx.shape(rocketFlame, {
    name: 'flame',
    at: 0,
    dur: flight,
    pos: (u) => tail(u, 0.44),
    size: [flameSize * 1.15, flameSize * 0.82],
    rot: headingAt,
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.95 : 0.35,
    alpha: 1,
    p: { flicker: calm ? 0.2 : 1 },
  });

  // Crisp exhaust sparks streaming out behind the nozzle.
  wake(32, 0.46, 0, {
    name: 'flame',
    sprite: 'spark',
    life: [0.08, 0.16],
    spread: 0.55,
    speed: [2.4 * S, 4.8 * S],
    drag: 4.5,
    gravity: 3.5,
    size: soft ? [0.052, 0.08] : [0.052, 0.075],
    aspect: soft ? [2.2, 3.6] : pixel ? [1, 1.25] : [1.4, 2.0],
    rot: 'velocity',
    sizeOver: fall(0.25),
    alphaOver: fall(0.35),
    color: ['core', 'primary', 'secondary'],
    glow: soft ? 1 : 0.35,
  });

  // ---- 4. Rocket body (drawn on top of flame and smoke so the missile silhouette stays crisp).
  fx.shape(rocketBody, {
    name: 'rocket',
    at: 0,
    dur: flight,
    size: [bodySize, bodySize * 0.86],
    rot: headingAt,
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.48 : 0.1,
    alpha: 1,
    p: { fin: 0.44 },
  });

  // ---- 5. Compact arrival blast: hot flash, crisp shock ring, and a bloom of impact smoke.
  const land = { at: flight };
  const ringR = 1.42 * blastS;
  const ringDur = Math.min(calm ? 0.3 : soft ? 0.26 : 0.2, after * 0.8);
  const burstDur = Math.min(0.14, after * 0.45);
  const blastSmokeMax = Math.min(0.58, after);
  const blastSmokeMin = Math.min(0.34, blastSmokeMax * 0.62);

  if (soft) {
    fx.shape(glow, {
      ...land,
      name: 'blast',
      dur: Math.min(0.26, after * 0.7),
      size: ramp(1.05 * blastS, 1.65 * blastS, ease.outCubic),
      color: 'primary',
      color2: 'core',
      glow: 0.9,
      alpha: calm ? keys([0, 0], [0.25, 0.55], [1, 0]) : keys([0, 0.82], [0.2, 0.65], [1, 0]),
      p: { radius: 0.9, power: 1.9 },
    });
  }

  fx.shape(burst, {
    ...land,
    name: 'blast',
    dur: burstDur,
    rot: fx.rand.angle(),
    size: (u) => (calm ? 0.9 : 1.22) * blastS * keys([0, 0.65], [0.35, 1], [1, 0])(u),
    color: 'primary',
    color2: 'core',
    glow: soft ? 0.92 : 0.25,
    alpha: soft ? fall(0.35) : 1,
    p: { spikes: 8, sharp: 1.7, inner: ramp(0.38, 0.14), jitter: 0.45 },
  });

  fx.shape(ring, {
    ...land,
    name: 'blast',
    at: flight + 0.01,
    dur: ringDur,
    size: ringR * ROOM,
    color: 'primary',
    color2: soft ? 'primary' : 'core',
    glow: soft ? 1 : 0.2,
    alpha: soft ? keys([0, 0.92], [0.3, 0.74], [1, 0]) : 1,
    p: {
      radius: ramp(0.18 / ROOM, 0.92 / ROOM, ease.outCubic),
      width: (u) => {
        if (soft) return (0.22 / ROOM) * (1 - ease.out(u));
        return (0.28 / ROOM) * keys([0, 1], [0.55, 0.72], [0.85, 0.5], [1, 0])(u);
      },
      bloom: soft ? 0.8 : 0,
    },
  });

  // Compact bloom of impact smoke swelling and cooling where the rocket detonates.
  fx.sprites({
    ...land,
    name: 'blast',
    sprite: 'puff',
    count: Math.round(12 * blastS * n),
    emit: 0.04,
    life: [blastSmokeMin, blastSmokeMax],
    from: { shape: 'disc', r: 0.26 * blastS },
    speed: calm ? [0.75 * blastS, 2.1 * blastS] : [1.3 * blastS, 3.6 * blastS],
    drag: 4.0,
    gravity: -1.1,
    size: soft ? [0.44 * blastS, 0.68 * blastS] : [0.38 * blastPuffScale, 0.58 * blastPuffScale],
    sizeOver: keys([0, 0.42], [0.22, 1.14], [0.72, 1.32], [1, 0.12]),
    rot: [0, TAU],
    spin: [-1, 1],
    color: smokePaint('blast'),
    alpha: soft ? 0.8 : 0.9,
    alphaOver: keys([0, 0.85], [0.16, 0.96], [0.62, 0.68], [0.92, 0.1], [1, 0]),
    glow: 0.78,
    each: coolSmoke,
  });

  // ---- 6. Arrival sparks thrown outward from the detonation under real gravity.
  if (fx.p.sparks > 0) {
    const sparkMaxLife = Math.min(0.44, after * 0.92);
    const sparkMinLife = Math.min(0.22, sparkMaxLife * 0.55);
    fx.sprites({
      ...land,
      name: 'sparks',
      sprite: 'spark',
      count: fx.p.sparks * n,
      emit: 0.02,
      life: [sparkMinLife, sparkMaxLife],
      from: { shape: 'disc', r: 0.14 * blastS },
      speed: calm ? [2.2 * blastS, 5.2 * blastS] : [4.0 * blastS, 9.6 * blastS],
      drag: 4.2,
      gravity: calm ? 5.5 : 10,
      size: soft ? [0.068, 0.108] : pixel ? [0.064, 0.092] : [0.074, 0.108],
      aspect: soft ? [2.4, 4.2] : pixel ? [1.25, 1.7] : [1.7, 2.6],
      rot: 'velocity',
      sizeOver: fall(0.35),
      alphaOver: fade(0.04, 0.45),
      color: ['core', 'primary', 'secondary'],
      glow: soft ? 0.95 : 0.3,
    });
  }

  // ---- Dynamic light riding with the rocket flame and flaring at impact.
  const litDur = Math.min(DURATION - 0.04, flight + 0.34);
  const fMark = clamp01(flight / litDur);
  fx.light({
    name: 'flame',
    dur: litDur,
    color: 'primary',
    radius: 3.4 * Math.max(S, blastS),
    intensity: keys([0, 1.1], [Math.max(0.05, fMark - 0.02), 1.0], [Math.min(0.95, fMark + 0.04), calm ? 1.3 : 2.1], [1, 0]),
  });

  // ---- Timed audio, camera feel, and arrival signal.
  fx.sound('shoot', { at: 0, volume: 0.55, pitch: 0.78 });
  fx.sound('whoosh', { at: 0.02, volume: 0.65, pitch: 0.9 });
  fx.sound('explosion', { at: flight, volume: 0.85 });
  if (!calm) fx.feel({ at: 0, shake: 0.1 });
  fx.feel(calm ? { at: flight, hitstop: 40 } : { at: flight, shake: 0.36, hitstop: 40 });
  fx.signal('hit', flight);
}

export default defineEffect({
  id: 'projectile.rocket',
  title: 'Rocket',
  category: 'projectile',
  use: 'A rocket with a winding smoke trail and a burst on arrival. Play at the start with target, or at the midpoint of the default +x flight. Emits hit on arrival.',
  find: {
    en: ['rocket', 'missile', 'bazooka', 'rpg', 'warhead', 'smoke trail rocket', 'projectile rocket', 'explosive shot'],
    zh: ['火箭弹', '导弹', '火箭筒', '烟雾尾迹', '飞弹', '爆炸弹道'],
  },
  events: ['projectile.fire', 'attack.shoot'],
  timing: 'once',
  duration: DURATION,
  extent: 4.4,
  // Covers reach up to 14 and blast up to 1.8 with shock-ring quad margins included.
  extentMax: 10.2,
  elemental: true,
  params: {
    flight: { default: 0.6, min: 0.25, max: 0.85, about: 'Seconds the rocket takes to reach the target.' },
    wobble: { default: 1, min: 0, max: 2.5, about: 'Sideways weave of the rocket in flight: 0 flies straight, 2.5 weaves hard.' },
    smoke: { default: 64, min: 16, max: 110, about: 'Smoke puffs shed per second along the rocket trail.' },
    reach: { default: 5.2, min: 2, max: 14, about: 'Distance flown along +x when the game passes no target, in units.' },
    size: { default: 1, min: 0.55, max: 1.7, about: 'Scale of the rocket body, tail flame and smoke puffs.' },
    blast: { default: 1, min: 0.5, max: 1.8, about: 'Size of the compact arrival explosion, shock ring and smoke bloom.' },
    backblast: { default: 1, min: 0, max: 2, about: 'Strength of the launch puff and backblast sparks kicked backward at ignition; 0 launches clean.' },
    sparks: { default: 12, min: 0, max: 28, about: 'Hot sparks bursting where the rocket lands. Use 0 for none.' },
  },
  variants: {
    bazooka: {
      about: 'A heavy antitank rocket: a large, slower warhead trailing a thick billowing plume into a wide blast.',
      colors: ['#ff8a24', '#c93818', '#ffe478'],
      params: { size: 1.35, smoke: 96, blast: 1.5, backblast: 1.7, flight: 0.78 },
      shake: 1.5,
    },
    micro: {
      about: 'A fast micro-missile: tiny, zippy and darting with a thin wisp of smoke and a crisp little pop.',
      params: { size: 0.6, flight: 0.35, smoke: 24, blast: 0.6, wobble: 1.8 },
      pitch: 1.35,
      volume: 0.7,
    },
    drunk: {
      about: 'A wild, sputtering firework missile weaving hard across the sky with heavy arrival sparks.',
      colors: ['#ff4fd8', '#7a5cff', '#fff066'],
      params: { wobble: 2.4, sparks: 26, smoke: 76 },
    },
    stealth: {
      about: 'A cold high-speed dart: ruler-straight flight with a sleek cyan glow and no smoke trail or backblast.',
      colors: ['#3cf0ff', '#2b5cff', '#e6fdff'],
      params: { wobble: 0, flight: 0.38, backblast: 0 },
      parts: { smoke: { off: true }, backblast: { off: true } },
    },
    phosphor: {
      about: 'An incendiary phosphor rocket: glowing lime exhaust trailing bright smoke into a sparky burst.',
      colors: ['#8dff3a', '#2b9928', '#f0ff8a'],
      params: { smoke: 84, sparks: 24, blast: 1.25 },
      glow: 1.3,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
