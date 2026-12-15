import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst, disc, glow, ring } from '../../shapes/basic.ts';
import { implosionRim, implosionWell } from '../../shapes/implosion.ts';
import { solidRing } from '../../shapes/solid.ts';
import { ripple } from '../../shapes/warp.ts';

type Params = 'radius' | 'debris' | 'streaks' | 'coreSize' | 'twist' | 'pop' | 'popSparks' | 'smoke';

/** Collapse moment in seconds: everything rushes in from 0 to COLLAPSE, then snaps into a short pop. */
const COLLAPSE = 0.35;
/** Total one-shot duration in seconds. */
const DURATION = 0.8;
/** Quad margin for rings so soft outer glow fades to zero before the quad edge. */
const ROOM = 1.24;

/**
 * Shared builder for normal and reduced-motion playback. `calm` removes the scene warp, starburst and camera
 * shake, slows the swirl and softens the inward pull while keeping the collapse-then-pop silhouette clear.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const kR = R / 2;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const chunk = fx.look.chunk;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const twist = calm ? 0 : fx.p.twist;
  const popScale = fx.p.pop;
  // Smoke puffs are already wide marks; damp the flat-theme chunk boost so they stay a subtle wisp.
  const puffScale = Math.sqrt(kR) / Math.sqrt(chunk);

  // ---- 1. Contracting suction ring (+ inward scene warp on hosts that pass the scene picture)
  const pullCurve = calm ? (u: number): number => u ** 1.6 : (u: number): number => u ** 2.15;
  const pullQuad = R * ROOM;
  if (flat) {
    fx.shape(solidRing, {
      name: 'pullRing', dur: COLLAPSE, size: pullQuad, color: 'primary', color2: 'core', glow: 0,
      p: {
        radius: ramp(0.92 / ROOM, 0.04 / ROOM, pullCurve),
        width: keys([0, 0.055 / ROOM], [0.55, 0.095 / ROOM], [0.9, 0.08 / ROOM], [1, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'pullRing', dur: COLLAPSE, size: pullQuad, color: 'primary', color2: 'core', glow: 0.85,
      alpha: keys([0, 0.25], [0.16, 0.9], [0.9, 1], [1, 0]),
      p: {
        radius: ramp(0.92 / ROOM, 0.05 / ROOM, pullCurve),
        width: keys([0, 0.035 / ROOM], [0.65, 0.085 / ROOM], [0.95, 0.11 / ROOM], [1, 0]),
        bloom: 0.9,
      },
    });
  }
  if (!calm) {
    fx.post(ripple, {
      name: 'pullRing', anchored: true, dur: COLLAPSE + 0.03,
      alpha: keys([0, 0], [0.18, 0.85], [0.88, 1], [1, 0]), fallback: 'none',
      p: {
        radius: ramp(R * 1.02, 0.14, pullCurve),
        width: ramp(0.45 * kR, 0.22 * kR),
        strength: -0.14 * Math.sqrt(kR),
      },
    });
  }

  // ---- 2. Ring of streaks and debris sucked into the centre in 0.35 s, accelerating as they go
  // Spread the starting ring into a rushing band while keeping every particle converging cleanly to (0, 0),
  // and point streaks head-first inward toward the collapsing core (tilted subtly along any swirl twist).
  const inwardStreak = (p: { x: number; y: number; rot: number; u: number; r: readonly [number, number, number, number] }): void => {
    const spread = 0.72 + 0.36 * p.r[0];
    p.x *= spread;
    p.y *= spread;
    const swirlTilt = calm ? 0 : Math.atan2(twist * 0.25 * (1 - p.u), 1);
    p.rot = Math.atan2(-p.y, -p.x) + swirlTilt;
  };
  const inwardDebris = (p: { x: number; y: number; r: readonly [number, number, number, number] }): void => {
    const spread = 0.72 + 0.36 * p.r[0];
    p.x *= spread;
    p.y *= spread;
  };
  fx.sprites({
    name: 'streaks', sprite: 'spark', count: Math.round(fx.p.streaks * n), emit: 0.06,
    life: [0.26, 0.31], from: { shape: 'ring', r: R }, speed: 0,
    pull: { to: [0, 0], over: pullCurve }, orbit: calm ? 0 : [twist * 0.8, twist * 1.2], rot: 'radial',
    size: [0.056 * Math.sqrt(kR), 0.092 * Math.sqrt(kR)], aspect: [3, 5.4],
    sizeOver: keys([0, 0.45], [0.2, 1], [0.84, 0.95], [1, 0]),
    alphaOver: fade(0.08, 0.06), color: ['secondary', 'primary', 'core'], glow: 1,
    each: inwardStreak,
  });
  if (fx.p.debris >= 1) {
    fx.sprites({
      name: 'debris', sprite: 'shard', count: Math.round(fx.p.debris * n), emit: 0.06,
      life: [0.25, 0.3], from: { shape: 'ring', r: R * 0.96 }, speed: [0.15, 0.45],
      pull: { to: [0, 0], over: pullCurve }, orbit: calm ? 0 : [twist * 0.9, twist * 1.4],
      rot: [0, TAU], spin: calm ? 0 : [-9, 9],
      size: [0.074 * Math.sqrt(kR), 0.128 * Math.sqrt(kR)], aspect: [1.1, 1.85],
      sizeOver: keys([0, 0.4], [0.18, 1], [0.84, 0.88], [1, 0]),
      alphaOver: fade(0.08, 0.06), color: ['secondary', 'primary', 'core'], glow: 0.7,
      each: inwardDebris,
    });
  }

  // ---- 3. Shrinking dark core with a tightening bright rim around it (0 -> 0.35 s)
  const coreQuad = fx.p.coreSize * 1.38;
  const coreRadius = (u: number): number => {
    const start = 0.74;
    if (u < 0.12) return start * (0.72 + 0.28 * ease.out(u / 0.12));
    const t = (u - 0.12) / 0.88;
    return start * Math.max(0, 1 - ease.inCubic(t));
  };
  const rimWidth = (u: number): number => {
    const base = (flat ? 0.11 * Math.sqrt(chunk) : 0.085) * (0.78 + 0.45 * ease.in(u));
    return u > 0.94 ? base * Math.max(0, (1 - u) / 0.06) : base;
  };
  fx.shape(implosionWell, {
    name: 'core', dur: COLLAPSE, size: coreQuad,
    color: 'secondary', color2: 'primary', color3: 'dark', glow: 0,
    alpha: keys([0, 0.85], [0.12, 1], [0.95, 1], [1, 0]),
    p: { radius: coreRadius, twist },
  });
  fx.shape(implosionRim, {
    name: 'core', dur: COLLAPSE, size: coreQuad,
    color: 'primary', color2: 'core', color3: 'secondary', glow: 0.95,
    alpha: keys([0, 0.85], [0.12, 1], [0.95, 1], [1, 0]),
    p: {
      radius: coreRadius, width: rimWidth, hot: ramp(0.25, 1, ease.in),
      halo: 0.22, glow: 0.95,
    },
  });

  // ---- 4. Tiny pinprick of hot core and a short pop (0.33 -> 0.56 s)
  const pinSize = 0.24 * popScale * Math.sqrt(kR) * (flat ? Math.sqrt(chunk) : 1);
  fx.shape(disc, {
    name: 'pop', at: COLLAPSE - 0.02, dur: 0.11,
    size: keys([0, pinSize * 0.4], [0.22, pinSize * 1.15], [0.72, pinSize * 0.85], [1, 0]),
    color: 'core', color2: 'core', glow: 1,
    alpha: keys([0, 1], [0.7, 1], [1, 0]),
    p: { radius: 0.78, bloom: 0.9 },
  });
  if (!calm) {
    fx.shape(burst, {
      name: 'pop', at: COLLAPSE - 0.01, dur: 0.11, rot: fx.rand.angle(),
      size: keys([0, pinSize * 0.6], [0.28, pinSize * 2.1], [0.78, pinSize * 1.5], [1, 0]),
      color: 'primary', color2: 'core', glow: 1,
      alpha: keys([0, 1], [0.68, 0.95], [1, 0]),
      p: { spikes: 4, sharp: 3, inner: 0.18, jitter: 0.2 },
    });
  }
  if (soft) {
    fx.shape(glow, {
      name: 'pop', at: COLLAPSE - 0.01, dur: 0.16,
      size: ramp(pinSize * 1.4, pinSize * 2.6, ease.outExpo),
      color: 'primary', color2: 'core', glow: 1, alpha: keys([0, 0.9], [0.25, 0.7], [1, 0]), p: { power: 1.8 },
    });
  }

  // Small rebound pop ring, much tighter than the outer implosion radius.
  const popRingQuad = 0.84 * popScale * Math.sqrt(kR) * ROOM;
  if (flat) {
    fx.shape(solidRing, {
      name: 'pop', at: COLLAPSE, dur: 0.22, size: popRingQuad, color: 'primary', color2: 'core', glow: 0,
      p: { radius: ramp(0.14 / ROOM, 0.88 / ROOM, ease.outCubic), width: ramp(0.22 / ROOM, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'pop', at: COLLAPSE, dur: 0.24, size: popRingQuad, color: 'primary', color2: 'core', glow: 0.95,
      alpha: fall(0.25, ease.out),
      p: {
        radius: ramp(0.12 / ROOM, 0.88 / ROOM, ease.outCubic),
        width: ramp(0.22 / ROOM, 0.03 / ROOM, ease.out),
        bloom: 0.95,
      },
    });
  }

  // ---- 5. A few sparks fly out from the pop under real gravity
  if (fx.p.popSparks >= 1) {
    fx.sprites({
      name: 'sparks', at: COLLAPSE, sprite: 'spark', count: Math.round(fx.p.popSparks * k), emit: 0.02,
      life: [0.2, 0.36], from: { shape: 'point' },
      speed: [2.2 * Math.sqrt(kR) * Math.sqrt(popScale), 4.6 * Math.sqrt(kR) * Math.sqrt(popScale)],
      drag: 4.2, gravity: 7 * kR,
      size: [0.058, 0.092], aspect: [2.3, 4],
      sizeOver: keys([0, 1], [0.7, 0.8], [1, 0]), alphaOver: fall(0.45),
      color: ['core', 'primary', 'secondary'], glow: 1,
    });
  }

  // ---- 6. Faint wisp of smoke left behind after the pop ring clears, rising gently and gone before 0.8 s
  if (fx.p.smoke >= 1) {
    fx.sprites({
      name: 'smoke', at: COLLAPSE + 0.04, sprite: 'puff', count: Math.round(fx.p.smoke * n), emit: 0.04,
      life: [0.24, 0.34], from: { shape: 'disc', r: 0.14 * Math.sqrt(kR) },
      dir: Math.PI / 2, spread: 1.4, speed: [0.55 * Math.sqrt(kR), 1.2 * Math.sqrt(kR)],
      gravity: -1.35 * kR, drag: 2,
      size: [0.2 * puffScale, 0.31 * puffScale],
      sizeOver: keys([0, 0.32], [0.22, 1], [0.66, 0.94], [1, 0]),
      rot: [0, TAU], spin: calm ? 0 : [-1.2, 1.2],
      alpha: flat ? 0.72 : 0.62, alphaOver: flat ? fade(0.12, 0.1) : keys([0, 0], [0.18, 1], [0.6, 0.7], [1, 0]),
      color: ['secondary', 'dark', 'dark'], glow: 0.14,
    });
  }

  // ---- Dynamic light, camera feel, and sound
  fx.light({
    name: 'pop', dur: 0.62, color: 'primary', radius: 2.6 * R,
    intensity: keys([0, 0.35], [0.45, 0.9], [0.56, 2.2], [0.72, 0.9], [1, 0]),
  });
  if (!calm) {
    fx.feel({ at: COLLAPSE, shake: 0.22, zoom: 0.035, hitstop: 40 });
  } else {
    fx.feel({ at: COLLAPSE, hitstop: 40 });
  }
  fx.sound('whoosh', { at: 0, pitch: 1.35, volume: 0.75 });
  fx.sound('pop', { at: COLLAPSE - 0.01, pitch: 1.15, volume: 0.9 });
  fx.sound('sparkle', { at: COLLAPSE + 0.01, pitch: 0.85, volume: 0.4 });
}

export default defineEffect({
  id: 'explosion.implosion',
  title: 'Implosion',
  category: 'explosion',
  use: 'Something collapses inward and vanishes with a crisp pop: an enemy defeat, void blast or released charge. Play it at the centre of the collapse.',
  find: {
    en: ['implosion', 'collapse', 'suck in', 'vacuum blast', 'void collapse', 'pinch', 'gravity pop', 'reverse explosion', 'vanish'],
    zh: ['内爆', '坍缩', '向内吸扯', '引力坍缩', '虚空内爆', '收缩爆炸'],
  },
  events: ['death.enemy', 'charge.release'],
  timing: 'once',
  duration: DURATION,
  extent: 2.5,
  extentMax: 4.5,
  elemental: true,
  needs: ['scene-image'],
  params: {
    radius: {
      default: 2, min: 0.9, max: 3.6,
      about: 'Starting radius in units where the ring of streaks and debris appears before rushing inward.',
    },
    debris: {
      default: 16, min: 0, max: 44,
      about: 'Number of debris shards sucked inward from the outer ring.',
    },
    streaks: {
      default: 22, min: 4, max: 52,
      about: 'Number of radial suction streaks rushing into the centre.',
    },
    coreSize: {
      default: 0.75, min: 0.35, max: 1.35,
      about: 'Starting radius of the shrinking dark core, in units.',
    },
    twist: {
      default: 0.8, min: -4, max: 4,
      about: 'How strongly the inrushing streaks and debris swirl as they collapse; 0 pulls straight in.',
    },
    pop: {
      default: 1, min: 0.4, max: 2,
      about: 'Size of the hot pinprick flash and small rebound ring when the core vanishes.',
    },
    popSparks: {
      default: 9, min: 0, max: 28,
      about: 'Number of sparks thrown outward by the short final pop.',
    },
    smoke: {
      default: 5, min: 0, max: 16,
      about: 'Number of faint smoke wisps left behind after the pop.',
    },
  },
  variants: {
    void: {
      about: 'A deep purple gravity collapse: swirling spiral pull, a huge dark core and no smoke.',
      colors: ['#9d4dff', '#311066', '#e6c8ff'],
      params: { coreSize: 1.2, twist: 3.2, smoke: 0, pop: 0.7 },
      parts: { smoke: { off: true } }, pitch: 0.8,
    },
    singularity: {
      about: 'A massive slow-motion collapse: wide suction radius, dense streaks and debris, and a heavy pop.',
      speed: 0.75,
      params: { radius: 3.2, streaks: 44, debris: 36, coreSize: 1.15, pop: 1.7, popSparks: 22 },
      shake: 1.8, pitch: 0.7,
    },
    snappy: {
      about: 'A quick compact vanish for a small enemy: tight radius, crisp pop and almost no debris.',
      speed: 1.35,
      params: { radius: 1.1, coreSize: 0.45, debris: 4, streaks: 12, pop: 0.75, popSparks: 5, smoke: 2 },
      volume: 0.7, pitch: 1.3,
    },
    solar: {
      about: 'A blazing golden star collapse: swirling fire-gold streaks erupting into a bright ring and hot sparks.',
      colors: ['#ffb82e', '#d93d00', '#fff4c2'],
      params: { twist: -2.2, pop: 1.65, popSparks: 20, smoke: 3 }, glow: 1.3,
    },
    frost: {
      about: 'A crisp crystalline collapse: pale ice shards rushing straight in and popping into sharp diamonds.',
      colors: ['#7ae4ff', '#2475d9', '#f0fcff'],
      shapes: { spark: 'diamond', shard: 'diamond' },
      params: { twist: 0, debris: 28, streaks: 14, popSparks: 16, smoke: 0 },
      parts: { smoke: { off: true } }, pitch: 1.35,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
