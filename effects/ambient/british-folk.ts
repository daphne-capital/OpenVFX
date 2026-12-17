import { defineEffect, keys, lerp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { burst, disc, glow, ring } from '../../shapes/basic.ts';

type Param = 'radius' | 'arms' | 'spin' | 'streak' | 'sparks' | 'throw' | 'smoke' | 'flare';

/** 2 s is a whole number of steps in 12 fps (pixel) and 15 fps (toon), and a multiple of every particle's max life. */
const PERIOD = 2;
const RELEASE = 0.6;

/**
 * Spinning Catherine wheel firework nailed to a post.
 * `calm` is the reduced-motion version: holds the wheel and pinwheel arcs steady with a gentle pulse and slow embers.
 */
function wheel(fx: Fx<Param>, calm: boolean): void {
  // Always draw the per-play phase first so restyle-live keeps the exact same RNG sequence across themes.
  const startAngle = fx.rand.angle();
  const k = Math.sqrt(fx.intensity);
  const R = fx.p.radius;
  const arms = Math.round(fx.p.arms);
  const turns = calm ? 0 : Math.round(fx.p.spin);
  const streak = fx.p.streak;
  const throwSpeed = fx.p.throw;
  const flare = fx.p.flare;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const chunk = Math.sqrt(fx.look.chunk);
  const hot: Role = fx.look.backdrop === 'light' ? 'primary' : 'core';

  const shrink = keys([0, 1], [0.45, 0]);
  const closeSize = { size: shrink };
  const closeBoth = { size: shrink, alpha: shrink };

  // ---- warm halo behind the wheel (soft styles) + dynamic scene light (under flare part)
  if (soft) {
    fx.shape(glow, {
      name: 'flare',
      size: R * (1.75 + 0.35 * flare),
      color: 'accent',
      color2: 'primary',
      alpha: (u) => (calm ? 0.38 : 0.34 + 0.14 * Math.sin(TAU * u * Math.max(1, turns) * 2)) * Math.min(1.25, 0.72 + 0.32 * flare),
      glow: 1,
      p: { radius: 1, power: 1.8 },
      close: closeBoth,
    });
  }

  // ---- firework smoke rising buoyantly above the wheel so the spinning face stays crisp
  if (fx.p.smoke > 0) {
    fx.sprites({
      name: 'smoke',
      sprite: 'puff',
      rate: fx.p.smoke * fx.intensity * (calm ? 0.55 : 1),
      life: [0.6, 1.0],
      from: { shape: 'box', w: R * 1.0, h: R * 0.32, at: [0, R * 0.62] },
      dir: Math.PI / 2,
      spread: 0.85,
      speed: calm ? [0.22, 0.45] : [0.38, 0.78],
      gravity: -1.1,
      drag: 0.85,
      size: flat ? [0.12, 0.21] : [0.22, 0.38],
      sizeOver: keys([0, 0.3], [0.28, 1], [0.75, 0.82], [1, 0]),
      alpha: flat ? 0.85 : 0.52,
      alphaOver: flat ? undefined : keys([0, 0], [0.18, 1], [0.65, 0.82], [1, 0]),
      color: ['secondary', 'primary'],
      glow: 0.35,
      wobble: calm ? undefined : { amp: 0.14, freq: 0.8 },
      close: { size: keys([0, 1], [0.35, 0]) },
    });
  }

  // ---- the pinned wooden/cardboard wheel hub (object part: removable with objects: false)
  // Rotating wheel spokes behind the center pin so the turning frame reads clearly in flat and pixel styles.
  const spokeCount = Math.min(4, Math.max(2, Math.round(arms / 2) + 1));
  for (let i = 0; i < spokeCount; i += 1) {
    const base = startAngle + (i / spokeCount) * Math.PI;
    fx.ribbon({
      name: 'hub',
      path: (s, u) => {
        const a = base + TAU * u * turns;
        const r = lerp(-R * 0.9, R * 0.9, s);
        return [Math.cos(a) * r, Math.sin(a) * r];
      },
      width: 0.08 * chunk * Math.sqrt(R),
      taper: () => 1,
      color: ['secondary', 'primary', 'secondary'],
      alpha: 1,
      glow: 0.2,
      segments: 8,
      close: closeBoth,
    });
  }
  fx.shape(ring, {
    name: 'hub',
    size: R * 1.18,
    color: 'secondary',
    color2: 'primary',
    glow: 0.35,
    p: { radius: 0.78, width: 0.13, bloom: 0.35 },
    close: closeSize,
  });
  fx.shape(disc, {
    name: 'hub',
    size: R * 0.54,
    color: 'secondary',
    color2: 'accent',
    glow: 0.25,
    p: { radius: 0.62, hole: -0.1, bloom: 0.25 },
    close: closeSize,
  });

  // ---- curling fire-streak ribbons trailing from each rim jet
  const arcSpan = Math.min(2.85, (0.85 + 0.56 * streak + 0.14 * Math.max(1, turns)) * (3 / Math.sqrt(arms * 3)));
  const outerReach = 0.3 + 0.38 * streak;
  const ribbonW = (0.17 + 0.12 * streak) * chunk * Math.sqrt(R) * Math.min(1.25, 0.85 + 0.2 * k);
  for (let i = 0; i < arms; i += 1) {
    const offset = startAngle + (i / arms) * TAU;
    const phase = i / arms;
    fx.ribbon({
      name: 'streaks',
      path: (s, u) => {
        // s = 0 is the curling outer tail, s = 1 is the hot jet nozzle on the rim.
        const headA = offset + TAU * u * turns;
        const trail = 1 - s;
        const angle = headA - trail * arcSpan;
        const rad = R * (0.94 + outerReach * trail * trail);
        const flutter = calm ? 0 : 0.045 * R * trail * Math.sin(TAU * (u * Math.max(1, turns) * 2 + phase + trail));
        return [Math.cos(angle) * (rad + flutter), Math.sin(angle) * (rad + flutter)];
      },
      width: (u) => ribbonW * (calm ? 0.94 : 0.84 + 0.24 * Math.sin(TAU * (u * Math.max(1, turns) * 2 + phase))),
      taper: (s) => 0.12 + 0.88 * Math.pow(s, 0.7),
      color: ['secondary', 'primary', 'accent', hot],
      alpha: flat ? 1 : 0.94,
      glow: 0.95,
      segments: 22,
      close: closeBoth,
    });
  }

  // ---- central starburst flare + orbiting bright jet nozzles
  fx.shape(burst, {
    name: 'flare',
    size: (u) => R * (0.48 + 0.32 * flare) * (calm ? 0.92 + 0.08 * Math.sin(TAU * u) : 0.86 + 0.22 * Math.sin(TAU * u * Math.max(1, turns) * 2)),
    rot: (u) => startAngle + (calm ? 0.25 : TAU * u * turns),
    color: 'accent',
    color2: hot,
    glow: 1,
    p: { radius: 0.82, spikes: Math.max(5, arms * 2), sharp: 1.5 + 0.3 * flare, inner: 0.26, jitter: 0.35 },
    close: closeSize,
  });
  for (let i = 0; i < arms; i += 1) {
    const offset = startAngle + (i / arms) * TAU;
    const phase = i / arms;
    fx.shape(disc, {
      name: 'flare',
      pos: (u) => {
        const a = offset + TAU * u * turns;
        return [Math.cos(a) * R * 0.94, Math.sin(a) * R * 0.94];
      },
      size: (u) => (0.22 + 0.15 * flare) * chunk * (calm ? 0.95 : 0.82 + 0.26 * Math.sin(TAU * (u * Math.max(1, turns) * 2 + phase))),
      color: 'primary',
      color2: hot,
      glow: 1,
      p: { radius: 0.5, hole: -0.1, bloom: 0.9 },
      close: closeSize,
    });
  }
  fx.light({
    name: 'flare',
    pos: [0, 0],
    color: 'accent',
    intensity: (u) => (0.55 + 0.35 * flare) * (calm ? 0.85 : 0.82 + 0.18 * Math.sin(TAU * u * Math.max(1, turns) * 2)),
    radius: R * 2.6 + 1.2,
    close: { alpha: shrink },
  });

  // ---- ballistic sparks flung tangentially off the rim and arcing down under gravity
  fx.sprites({
    name: 'sparks',
    sprite: 'spark',
    rate: fx.p.sparks * fx.intensity * (calm ? 0.45 : 1),
    life: [0.34, 0.5],
    from: { shape: 'ring', r: R * 0.95 },
    speed: calm ? [throwSpeed * 0.3, throwSpeed * 0.52] : [throwSpeed * 0.72, throwSpeed * 1.18],
    orbit: calm ? [0.2, 0.4] : [1.5 + turns * 0.9, 2.4 + turns * 1.2],
    gravity: 3.4,
    drag: 1.6,
    size: [0.06, 0.115],
    aspect: calm ? [1.5, 2.3] : [2.8, 5.0],
    rot: 'velocity',
    sizeOver: keys([0, 0.6], [0.14, 1], [0.7, 0.8], [1, 0]),
    alphaOver: flat ? undefined : keys([0, 1], [0.58, 0.92], [1, 0]),
    color: [hot, 'accent', 'primary', 'secondary'],
    glow: 0.95,
    close: { size: keys([0, 1], [0.35, 0]) },
  });

  fx.sound('whoosh', { volume: calm ? 0.15 : 0.28, pitch: lerp(0.85, 1.35, (Math.max(1, turns) - 1) / 3), loop: true });
  fx.sound('sparkle', { volume: 0.3, pitch: 1.05, loop: true });
}

export default defineEffect({
  id: 'ambient.british-folk',
  title: 'Catherine wheel',
  category: 'ambient',
  kind: 'orbit',
  objects: ['hub'],
  source: 'british-folk/catherine-wheel-spin',
  use: 'A bonfire-night firework wheel nailed to a post: place it on a fence, tavern wall or festival stage so it spins on its pin and throws curling arcs of light and falling sparks until stopped.',
  find: {
    en: [
      'catherine wheel', 'pinwheel firework', 'bonfire night', 'guy fawkes', 'spinning firework',
      'spark wheel', 'british folk', 'festival firework', 'firework spinner', 'spiral sparks',
    ],
    zh: ['风火轮烟花', '旋转烟花', '篝火之夜', '英国民俗', '火花轮', '节日烟花', '旋转火花'],
  },
  events: ['fire.burn', 'ambient.fireflies'],
  timing: 'loop',
  duration: PERIOD,
  attack: 0.12,
  release: RELEASE,
  extent: 2.1,
  extentMax: 3.4,
  params: {
    radius: { default: 0.85, min: 0.45, max: 1.35, about: 'Radius of the spinning firework wheel, in units.' },
    arms: { default: 3, min: 2, max: 6, about: 'Firing jets around the wheel rim, rounded to a whole number.' },
    spin: { default: 2, min: 1, max: 4, about: 'Full turns the wheel makes every 2 seconds, rounded to a whole number for a seamless loop.' },
    streak: { default: 1, min: 0.45, max: 1.7, about: 'Length and boldness of the curling light ribbons trailing from each jet.' },
    sparks: { default: 36, min: 8, max: 60, about: 'Sparks flung off the rim each second.' },
    throw: { default: 2.4, min: 1.0, max: 3.4, about: 'How fast sparks fling outward from the rim, in units per second.' },
    smoke: { default: 6, min: 0, max: 18, about: 'Billows of warm firework smoke drifting up from the wheel each second; 0 for none.' },
    flare: { default: 1, min: 0.35, max: 1.8, about: 'Size and punch of the bright starburst flare pulsing at the pin and jets.' },
  },
  variants: {
    bonfire: {
      about: 'Classic November bonfire wheel: fierce golden-orange jets, heavy smoke and long sparks.',
      colors: ['#ff8c14', '#a82908', '#ffcf33', '#fff8d6'],
      params: { arms: 4, sparks: 46, smoke: 14, throw: 2.8 },
    },
    silver: {
      about: 'Crisp blue-white magnesium spinner: fast six-arm spin with tight bright arcs and no smoke.',
      colors: ['#4cc4ff', '#1f45a8', '#c8eeff', '#ffffff'],
      params: { arms: 6, spin: 4, smoke: 0, flare: 1.5, streak: 1.3 },
    },
    emerald: {
      about: 'Copper-green festival wheel: wide emerald spirals and slow-falling bright sparks.',
      colors: ['#1ed96a', '#0c5c3e', '#9ae622', '#ecffe8'],
      params: { radius: 1.15, streak: 1.5, spin: 1, throw: 1.5 },
    },
    mini: {
      about: 'Compact tabletop spinner: a small two-jet wheel with modest sparks and soft flare.',
      scale: 0.62,
      params: { arms: 2, radius: 0.6, sparks: 14, flare: 0.65, smoke: 2 },
    },
    pulleySparks: {
      about: 'Spinning iron pulley wheel throwing bright friction sparks off its rim with light industrial smoke.',
      colors: ['#f59a23', '#6b7785', '#ffd24c', '#fff7d6'],
      params: { arms: 4, spin: 3, streak: 0.45, sparks: 56, throw: 3.0, smoke: 3, flare: 0.45, radius: 0.92 },
      parts: {
        streaks: { off: true },
        flare: { size: 0.65 },
        hub: { colors: ['#9aa6b5', '#586473', '#c8d2de', '#eef2f7'] },
      },
    },
  },
  build(fx) {
    wheel(fx, false);
  },
  reduced(fx) {
    wheel(fx, true);
  },
});
