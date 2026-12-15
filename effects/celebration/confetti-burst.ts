import { bump, clamp01, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle, Role } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'count' | 'height' | 'spread' | 'size' | 'flutter' | 'streamers' | 'muzzle' | 'shimmer';

const UP = Math.PI / 2;
const DURATION = 3;
// Air drag of light paper bits: shoots up fast in a tight column in ~0.1 s, brakes into a wide airy cloud at its apex,
// then settles onto a slow fluttering descent down to the floor line by ~2.9 s.
const PAPER_DRAG = 3.6;
const STREAMER_DRAG = 3.4;

// Festive roles, all reached by whole-effect and per-part recolouring (never dark, light or ink).
const CONFETTI_ROLES: readonly { role: Role; share: number; glow: number }[] = [
  { role: 'primary', share: 0.22, glow: 0.74 },
  { role: 'accent', share: 0.22, glow: 0.78 },
  { role: 'gold', share: 0.22, glow: 0.82 },
  { role: 'good', share: 0.18, glow: 0.74 },
  { role: 'core', share: 0.1, glow: 0.86 },
  { role: 'secondary', share: 0.06, glow: 0.68 },
];

const STREAMER_ROLES: readonly Role[] = ['accent', 'gold', 'primary', 'good', 'secondary'];

/** Shared builder for normal and reduced-motion versions. `calm` keeps the colourful bloom without rapid flash or tumble. */
function make(fx: Fx<Params>, calm: boolean): void {
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const H = fx.p.height * (calm ? 0.85 : 1);
  const S = fx.p.spread;
  const sz = fx.p.size;
  const fl = fx.p.flutter * (calm ? 0.25 : 1);
  const muz = fx.p.muzzle;
  const shim = fx.p.shimmer;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  // Flat themes boost small marks via `chunk`; keep paper slips crisp and well-spaced across every art style.
  const paperScale = sz / (1 + 0.56 * (fx.look.chunk - 1));
  // Gravity scales gently with height so both low and tall bursts flutter down to the floor line by ~2.9 s.
  const paperGravity = 5.15 * (0.64 + 0.36 * H);
  // Minimum foreshortened face width during 3D edge tumble: slim glints in neon, solid readable bars in toon and pixel.
  const minFace = pixel ? 0.46 : fx.look.outline > 0 ? 0.4 : 0.3;

  // ---- 1. Cannon muzzle pop at the origin (0..0.28 s) ----
  if (muz > 0.01) {
    const mR = 0.82 * muz * k;
    if (flat) {
      fx.shape(solidRing, {
        name: 'muzzle', space: 'ground', at: 0.01, dur: 0.24, size: mR * 1.15, color: 'gold', color2: 'core', glow: 0,
        p: { radius: ramp(0.16, 0.88, ease.outCubic), width: ramp(0.2, 0, ease.out) },
      });
    } else {
      fx.shape(ring, {
        name: 'muzzle', space: 'ground', at: 0.01, dur: 0.21, size: mR * 1.15, color: 'gold', color2: 'core', glow: 0.9,
        alpha: fall(0.15, ease.out),
        p: { radius: ramp(0.14, 0.9, ease.outCubic), width: ramp(0.22, 0.04, ease.out) },
      });
    }
    if (soft) {
      fx.shape(glow, {
        name: 'muzzle', dur: 0.18, pos: [0, 0.24 * muz], size: [0.72 * mR, 1.1 * mR],
        color: 'gold', color2: 'core', glow: 1, alpha: keys([0, 0.88], [0.22, 0.58], [1, 0]), p: { power: 1.75 },
      });
    }
    if (!calm) {
      fx.shape(burst, {
        name: 'muzzle', dur: 0.13, pos: [0, 0.16 * muz], size: ramp(0.24 * mR, 0.78 * mR, ease.outExpo),
        rot: fx.rand.angle(), color: 'primary', color2: 'core', glow: 0.92,
        alpha: flat ? 1 : fall(0.25, ease.out),
        p: { spikes: 7, sharp: 1.75, inner: ramp(0.36, 0.05, ease.out), jitter: 0.45 },
      });
    }
    // Tight upward cannon air puffs right at launch.
    fx.sprites({
      name: 'muzzle', sprite: 'puff', count: Math.round((calm ? 5 : 9) * muz * k), emit: 0.04, life: [0.16, 0.28],
      from: { shape: 'disc', r: 0.08 }, dir: UP, spread: 0.52 * S, speed: [3.2 * H, 6.4 * H], drag: 5.5,
      size: [0.15 * muz, 0.26 * muz], sizeOver: ramp(0.45, 1.15, ease.outCubic), rot: [0, TAU],
      color: ['core', 'gold', 'primary'], alpha: flat ? 0.95 : 0.7, alphaOver: fade(0.05, 0.55), glow: 0.4,
    });
  }

  // ---- 2. Confetti paper bits: tight column shoot-up (0.1 s), airy wide cloud bloom, slow 3D tumbling flutter ----
  const tumble = (p: Particle): void => {
    // Ramps from 0 during the tight 0.1 s cannon shot to 1 as bits open into a wide cloud and flutter down.
    const open = ease.smooth(clamp01((p.age - 0.1) / 0.4));
    // Pendulum leaf-flutter sideways sway + gentle outward drift, perpendicular to gravity.
    const swayFreq = 3.0 + p.r[2] * 2.6;
    const swayPhase = p.age * swayFreq + p.r[1] * TAU;
    const sway = Math.sin(swayPhase) * (0.3 * fl) * open;
    const drift = (p.r[3] - 0.5) * 0.68 * S * open * Math.min(1.2, p.age * 0.55);
    p.x += sway + drift;

    if (calm) {
      // Calm gentle rocking without fast edge-flipping flicker.
      p.rot = (p.r[0] - 0.5) * 0.9 + Math.cos(swayPhase) * 0.24 * fl * open;
    } else {
      // 3D rectangle tumbling between face and edge: foreshorten width while preserving paper length (size * aspect).
      const tumbleSpeed = (6.2 + p.r[1] * 6.0) * (0.45 + 0.55 * fl);
      const face = Math.abs(Math.cos(p.age * tumbleSpeed + p.r[0] * TAU));
      const wf = minFace + (1 - minFace) * face;
      p.size *= wf;
      p.aspect /= wf;
      // Glint brighter when turning face-on in glowing themes.
      if (soft) {
        const glint = face * face;
        p.glow = Math.min(1, p.glow + 0.26 * glint * fx.look.glow);
      }
      // Rock smoothly with the pendulum sway.
      p.rot += Math.cos(swayPhase) * 0.52 * fl * open;
    }

    // Fade cleanly at the floor line (y around 0) once the bit has cleared its launch.
    if (p.age > 0.32 && p.y < 0.36) {
      const floor = clamp01((p.y + 0.12) / 0.48);
      if (flat) {
        p.size *= floor;
        if (floor < 0.12) p.alpha = 0;
      } else {
        p.alpha *= ease.smooth(floor);
      }
    }
  };

  // Emit each colour role as its own layer sharing `name: 'confetti'` so per-part and whole-effect recolouring work.
  // Wide launch speed range creates a tall tight column in the first 0.1 s that opens into a full, airy dome cloud.
  const totalBits = fx.p.count * n;
  const coneSpread = 0.94 * S;
  const launchLo = 7.6 * H;
  const launchHi = 17.4 * H;
  const paperAlpha = flat ? keys([0, 1], [0.85, 1], [1, 0]) : fade(0.02, 0.22);
  const paperSizeCurve = keys([0, 0.55], [0.05, 1], [0.88, 1], [1, flat ? 0 : 0.75]);

  for (const band of CONFETTI_ROLES) {
    const bandCount = totalBits * band.share;
    if (bandCount >= 0.5) {
      fx.sprites({
        name: 'confetti', sprite: 'square', count: bandCount, emit: calm ? 0.14 : 0.1, life: [2.15, 2.84],
        from: { shape: 'disc', r: 0.06 }, dir: UP, spread: coneSpread, speed: [launchLo, launchHi],
        drag: PAPER_DRAG, gravity: paperGravity,
        size: [0.074 * paperScale, 0.128 * paperScale], sizeOver: paperSizeCurve,
        aspect: [1.6, 2.35], rot: [0, TAU], spin: calm ? [-0.5, 0.5] : [-2.4, 2.4],
        wobble: fl > 0 ? { amp: 0.05 * fl, freq: 1.5 } : undefined,
        color: band.role, alpha: 1, alphaOver: paperAlpha, glow: band.glow, each: tumble,
      });
    }
  }

  // ---- 3. Curling paper streamers weaving through the cloud ----
  const streamerCount = Math.round(fx.p.streamers);
  const gx = fx.look.wind;
  const gy = -4.9 * (0.64 + 0.36 * H) * fx.look.gravity + fx.look.lift;
  const ribbonWidth = (soft ? 0.115 : 0.088 + 0.015 * (fx.look.chunk - 1)) * (0.6 + 0.4 * sz);
  const ribbonSegments = pixel ? 18 : 26;

  for (let i = 0; i < streamerCount; i += 1) {
    const frac = streamerCount > 1 ? (i / (streamerCount - 1)) - 0.5 : 0;
    const jitterAng = (fx.rand.next() - 0.5) * 0.14;
    const ang = UP + (frac * 0.84 + jitterAng) * S;
    // Stagger launch speeds so streamers curl both through the middle of the cloud and over its crown.
    const spd = (9.4 + fx.rand.next() * 5.2) * H;
    const vx = Math.cos(ang) * spd;
    const vy = Math.sin(ang) * spd;
    const dirX = Math.cos(ang);
    const dirY = Math.sin(ang);
    const dur = Math.min(2.55, Math.max(1.35, 1.05 + (spd / (STREAMER_DRAG * 4.2)) * 0.9 + fx.rand.next() * 0.35));
    const startAt = 0.015 + i * 0.014;
    const len = (1.05 + fx.rand.next() * 0.45) * (0.6 + 0.4 * H);
    const curls = 1.3 + fx.rand.next() * 0.7;
    const phase0 = fx.rand.angle();
    const spinDir = fx.rand.sign();
    const role = STREAMER_ROLES[i % STREAMER_ROLES.length]!;

    fx.ribbon({
      name: 'streamers', at: startAt, dur, segments: ribbonSegments,
      color: [role, 'core'],
      glow: soft ? 0.72 : 0,
      alpha: flat ? 1 : keys([0, 0], [0.05, 0.96], [0.74, 0.9], [1, 0]),
      head: keys([0, 0], [0.16, 1], [1, 1]),
      tail: keys([0, 0], [0.68, 0.05], [0.96, 1], [1, 1]),
      width: (u) => ribbonWidth * keys([0, 0.35], [0.08, 1], [0.76, 0.92], [0.96, 0])(u),
      taper: (s) => 0.45 + 0.55 * Math.sin(Math.PI * s) ** 0.45,
      path: (s, u) => {
        const t = u * dur;
        const dec = Math.exp(-STREAMER_DRAG * t);
        const dd = (1 - dec) / STREAMER_DRAG;
        const gg = (t - dd) / STREAMER_DRAG;
        // Head anchor follows real drag + gravity + wind; tail unfurls behind along launch then drapes gracefully.
        const hx = vx * dd + gx * gg;
        const hy = vy * dd + gy * gg;
        const unroll = ease.outCubic(clamp01(t / 0.3));
        const drape = ease.smooth(clamp01((t - 0.16) / 0.6));
        const back = (1 - s) * len * unroll;
        // Blend tail orientation from straight behind the cannon jet to a lazy trailing drape behind the falling tip.
        const tx = -dirX * (1 - drape * 0.65) + spinDir * 0.36 * drape;
        const ty = -dirY * (1 - drape * 0.8) + 0.58 * drape;
        const curlAmp = (0.09 + 0.09 * fl) * (0.2 + 0.8 * drape) * Math.sin(Math.PI * s) ** 0.45;
        const theta = s * curls * TAU - spinDir * t * (calm ? 1.4 : 4.2) + phase0;
        const x = hx + tx * back + Math.sin(theta) * curlAmp;
        const y = hy + ty * back + Math.cos(theta) * curlAmp * 0.28;
        return [x, y];
      },
    });
  }

  // ---- 4. Foil shimmer sparkles blooming at the top of the cloud ----
  if (shim > 0.01) {
    const sparkCount = Math.round(16 * shim * n);
    const sparkGravity = 2.8 * (0.64 + 0.36 * H);
    const sparkSize = 0.13 * (0.65 + 0.35 * sz);
    const twinkle = (p: Particle): void => {
      const pulse = calm ? 0.85 + 0.15 * Math.sin(p.age * 4 + p.r[0] * TAU)
        : 0.45 + 0.55 * Math.abs(Math.sin(p.age * (9 + p.r[1] * 8) + p.r[0] * TAU));
      p.size *= pulse;
    };
    const sparkRoles: readonly (readonly [Role, Role])[] = [
      ['core', 'gold'],
      ['core', 'accent'],
    ];
    for (const pair of sparkRoles) {
      fx.sprites({
        name: 'shimmer', at: 0.07, sprite: 'flare', count: sparkCount * 0.5, emit: 0.24, life: [0.65, 1.5],
        from: { shape: 'disc', r: 0.12 }, dir: UP, spread: 0.96 * S, speed: [9.5 * H, 16.8 * H],
        drag: 3.7, gravity: sparkGravity,
        size: [sparkSize * 0.85, sparkSize * 1.45], sizeOver: bump(0.28),
        rot: [0, TAU], spin: calm ? [-0.5, 0.5] : [-2.2, 2.2],
        color: pair, alpha: 1, alphaOver: fade(0.08, 0.45), glow: 0.95, each: twinkle,
      });
    }
  }

  // ---- 5. Light, camera feel and celebratory audio ----
  fx.light({
    name: 'light', dur: 0.48, pos: [0, 0.5], color: 'gold', radius: 4.5 * k,
    intensity: keys([0, 0], [0.08, calm ? 1.0 : 1.9], [1, 0]),
  });
  if (!calm) {
    fx.feel({ shake: 0.16 * Math.min(1.5, 0.5 + 0.5 * muz), zoom: 0.025 });
  }
  fx.sound('pop', { at: 0, volume: calm ? 0.65 : 0.95, pitch: 0.95 });
  fx.sound('sparkle', { at: 0.14, volume: 0.72, pitch: 1.08 });
}

export default defineEffect({
  id: 'celebration.confetti-burst',
  title: 'Confetti burst',
  category: 'celebration',
  use: 'A cannon blasts a tight column of colourful paper confetti and curling streamers into the air that blooms into a fluttering cloud; play it at the floor or character origin on victory, level completion or achievement.',
  find: {
    en: ['confetti', 'confetti burst', 'confetti cannon', 'celebration', 'victory', 'achievement', 'party', 'level complete', 'streamers'],
    zh: ['彩带', '五彩纸屑', '礼炮', '庆祝', '胜利', '成就', '通关'],
  },
  events: ['victory', 'achievement', 'level.complete'],
  timing: 'once',
  duration: DURATION,
  extent: 2.6,
  // The burst shoots upward from the floor origin (0, 0) to about 3.6 units high before fluttering back down.
  center: [0, 1.85],
  // At combined extremes (height 1.5, spread 1.5, flutter 2, size 1.6, muzzle 1.8).
  extentMax: 4.9,
  params: {
    count: { default: 96, min: 20, max: 160, about: 'How many tumbling paper confetti bits blast from the cannon.' },
    height: { default: 1, min: 0.5, max: 1.5, about: 'How high the confetti column shoots before blooming into a cloud; 1 reaches about 3.5 units.' },
    spread: { default: 1, min: 0.35, max: 1.5, about: 'How wide the confetti cloud opens at its top; 0.35 is a narrow fountain, 1.5 a broad canopy.' },
    size: { default: 1, min: 0.55, max: 1.6, about: 'Size of the confetti rectangles, streamers and sparkles.' },
    flutter: { default: 1, min: 0, max: 2, about: 'How much the falling confetti sways side to side and tumbles; 0 drops steadily, 2 dances wide.' },
    streamers: { default: 5, min: 0, max: 10, about: 'Number of curling paper streamers launched through the cloud; 0 leaves confetti bits only.' },
    muzzle: { default: 1, min: 0, max: 1.8, about: 'Size and punch of the cannon pop and air puff at the origin; 0 skips the cannon blast.' },
    shimmer: { default: 1, min: 0, max: 2, about: 'Amount of foil sparkles twinkling in the upper cloud; 0 leaves matte paper only.' },
  },
  variants: {
    gold: {
      about: 'A golden victory burst: rich gold and champagne paper bits with extra foil sparkles for a trophy or jackpot.',
      colors: ['#ffd54a', '#ff9b1a', '#fff4b8'], params: { count: 112, shimmer: 1.8, streamers: 6 },
    },
    mini: {
      about: 'A small, quick celebration pop: fewer, smaller confetti bits in a compact burst for frequent achievements.',
      params: { count: 32, height: 0.6, spread: 0.55, size: 0.72, streamers: 2, muzzle: 0.65 }, volume: 0.7,
    },
    grand: {
      about: 'A huge stage finale: a tall, wide cloud packed with confetti, curling streamers and a punchy cannon pop.',
      params: { count: 150, height: 1.4, spread: 1.4, streamers: 9, shimmer: 1.7, muzzle: 1.5 }, shake: 1.5, volume: 1.25,
    },
    pastel: {
      about: 'Slow-drifting pastel confetti in a wide, dreamy flutter with no cannon flash.',
      colors: ['#ff9ed2', '#8ee6ff', '#fff099'], speed: 0.75, gravity: 0.65,
      params: { flutter: 1.7, muzzle: 0, streamers: 4 },
    },
    paperOnly: {
      about: 'Clean tumbling paper confetti alone with no streamers, foil sparkles or muzzle blast.',
      params: { count: 108, flutter: 1.35 },
      parts: { streamers: { off: true }, shimmer: { off: true }, muzzle: { off: true } },
    },
  },
  source: 'festivity/confetti-column-bloom',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
