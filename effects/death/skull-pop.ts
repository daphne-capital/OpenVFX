import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst, ring } from '../../shapes/basic.ts';
import { skullMark } from '../../shapes/skull.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'size' | 'rise' | 'bounce' | 'shake' | 'eyes' | 'jaw' | 'dust' | 'stars' | 'spread';

const UP = Math.PI / 2;
/** Skull silhouette spans about 0.62 of its quad half-size, leaving room for ink outline and halo. */
const SKULL_FIT = 0.62;

/**
 * Shared builder for normal and reduced motion.
 * In reduced motion the skull rises smoothly without a head-shake or squash-and-stretch.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const skullR = fx.p.size * k;
  const quadR = skullR / SKULL_FIT;
  const riseH = fx.p.rise;
  const bounce = calm ? 0 : fx.p.bounce;
  const shakeAmt = calm ? 0 : fx.p.shake;
  const spread = fx.p.spread;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const shakeDir = fx.rand.sign();

  // ---- 1. Opening comic pop starburst where the skull springs out of the body.
  const popSize = flat
    ? keys([0, 0.3], [0.38, 1], [0.80, 0.48], [0.95, 0], [1, 0])
    : keys([0, 0.25], [0.35, 1], [1, 0.92]);
  fx.shape(burst, {
    name: 'pop', dur: 0.17, pos: [0, 0.1],
    size: (u) => (0.48 + skullR * 0.54) * popSize(u),
    rot: fx.rand.angle(),
    color: 'accent', color2: 'core',
    alpha: flat ? 1 : fall(0.25, ease.outCubic),
    glow: flat ? 0 : 0.95,
    p: { spikes: 8, sharp: 1.8, inner: ramp(0.48, 0.30), jitter: 0.32 },
  });

  // ---- 2. Floor shock/dust ring expanding on the ground.
  const floorR = 1.1 * spread * k;
  if (flat) {
    fx.shape(solidRing, {
      name: 'ring', space: 'ground', dur: 0.30, size: floorR,
      color: 'accent', color2: 'secondary', glow: 0,
      p: { radius: ramp(0.16, 0.88, ease.outCubic), width: ramp(0.22, 0, ease.in) },
    });
  } else {
    fx.shape(ring, {
      name: 'ring', space: 'ground', dur: 0.32, size: floorR,
      color: 'accent', color2: 'secondary', alpha: fall(0.24, ease.out), glow: 0.82,
      p: { radius: ramp(0.16, 0.88, ease.outCubic), width: ramp(0.18, 0.03, ease.out) },
    });
  }

  // ---- 3. Ring of cartoon dust puffs bursting out along the floor.
  if (fx.p.dust >= 1) {
    const dustScale = soft ? 1.38 : 1;
    fx.sprites({
      name: 'dust', space: 'ground', sprite: 'puff',
      count: fx.p.dust * fx.intensity, emit: 0.04, life: [0.34, 0.58],
      from: { shape: 'ring', r: 0.28 * spread },
      speed: [1.5 * spread, 2.9 * spread], drag: 3.5,
      size: [0.16 * dustScale, 0.28 * dustScale],
      sizeOver: flat
        ? keys([0, 0.4], [0.16, 1], [0.68, 0.84], [0.95, 0], [1, 0])
        : keys([0, 0.35], [0.18, 1], [1, 0.28]),
      alphaOver: flat ? undefined : fade(0.06, 0.42),
      rot: [0, TAU], spin: [-2.4, 2.4],
      color: ['secondary', 'primary'],
      glow: flat ? 0 : 0.78,
    });
  }

  // ---- 4. Cartoon defeat stars popping out in a bouncy arc with real gravity.
  if (fx.p.stars >= 1) {
    fx.sprites({
      name: 'stars', sprite: 'flare', at: 0.02,
      count: fx.p.stars * fx.intensity, emit: 0.05, life: [0.42, 0.72],
      from: { shape: 'disc', r: 0.18, at: [0, 0.18] },
      dir: UP, spread: 2.35,
      speed: [1.8 + 0.55 * riseH, 3.2 + 0.85 * riseH],
      gravity: 5.2, drag: 1.5,
      size: [0.14, 0.24],
      sizeOver: flat
        ? keys([0, 0.4], [0.16, 1], [0.72, 0.84], [0.94, 0], [1, 0])
        : keys([0, 0.25], [0.18, 1], [0.78, 0.8], [1, 0]),
      alphaOver: flat ? undefined : fade(0.05, 0.32),
      rot: [0, TAU], spin: [-5.5, 5.5],
      color: 'accent',
      glow: flat ? 0 : 0.92,
    });
  }

  // ---- 5. The cartoon skull: pops up with bounce, shakes side to side once, then exits cleanly before 1 s.
  // Ends at 0.93 s (and snaps to 0 by u = 0.92 in flat themes) so stepped themes never hold a stray speck at the end.
  const skullRise = (u: number): number => {
    const climb = ease.outCubic(Math.min(1, u / 0.32));
    // Overshoot bounce right as it reaches the peak of its rise.
    const over = bounce * 0.18 * Math.sin(Math.min(1, u / 0.46) * Math.PI) * (1 - Math.min(1, u / 0.46));
    // Subtle cushion bob before settling into the shake.
    const bob = bounce * 0.05 * Math.sin(Math.max(0, Math.min(1, (u - 0.32) / 0.20)) * Math.PI);
    // Gentle drift upward as it departs.
    const drift = 0.10 * ease.in(Math.max(0, (u - 0.70) / 0.30));
    return 0.08 + riseH * (climb + over - bob + drift);
  };

  // Single crisp side-to-side head shake in the middle of the hold (u = 0.34..0.68).
  const shakeWave = (u: number): number => {
    if (shakeAmt <= 0 || u <= 0.34 || u >= 0.68) return 0;
    const s = (u - 0.34) / 0.34;
    return shakeDir * shakeAmt * Math.sin(s * TAU) * Math.sin(s * Math.PI);
  };

  // Squash-and-stretch on launch, then steady hold, then crisp shrink-pop in flat themes.
  const scaleCurve = flat
    ? keys([0, 0.25], [0.12, 1.12], [0.24, 1], [0.72, 1], [0.79, 1.08], [0.90, 0.26], [0.92, 0], [1, 0])
    : keys([0, 0.2], [0.12, 1.12], [0.24, 1], [0.78, 1], [1, 0.88]);
  const squashX = (u: number): number => {
    if (bounce <= 0 || u >= 0.32) return 1;
    const s = u / 0.32;
    return 1 - 0.14 * Math.min(bounce, 1.5) * Math.sin(s * Math.PI * 2) * (1 - s);
  };
  const squashY = (u: number): number => {
    if (bounce <= 0 || u >= 0.32) return 1;
    const s = u / 0.32;
    return 1 + 0.16 * Math.min(bounce, 1.5) * Math.sin(s * Math.PI * 2) * (1 - s);
  };

  fx.shape(skullMark, {
    name: 'skull', at: 0.02, dur: 0.91,
    pos: (u) => [shakeWave(u) * (0.14 + 0.08 * skullR), skullRise(u)],
    size: [
      (u) => quadR * scaleCurve(u) * squashX(u),
      (u) => quadR * scaleCurve(u) * squashY(u),
    ],
    rot: (u) => -shakeWave(u) * 0.34,
    color: 'primary', color2: 'secondary', color3: 'accent',
    alpha: flat ? 1 : keys([0, 0], [0.06, 1], [0.74, 1], [0.96, 0], [1, 0]),
    glow: flat ? 0 : 0.28,
    p: { eyes: fx.p.eyes, jaw: fx.p.jaw, bloom: soft ? 1 : 0 },
  });

  // ---- 6. Light, feel and sound.
  fx.light({
    name: 'light', dur: 0.62, pos: [0, 0.35], color: 'primary',
    intensity: keys([0, 0], [0.1, 1.25], [0.55, 0.55], [1, 0]),
    radius: 2.5 * k,
  });
  fx.feel({ shake: 0.14, hitstop: 35, zoom: 0.025 });
  fx.sound('pop', { volume: 0.9, pitch: 1.05 });
  fx.sound('sparkle', { at: 0.12, volume: 0.35, pitch: 0.92 });
}

export default defineEffect({
  id: 'death.skull-pop',
  title: 'Skull pop',
  category: 'death',
  use: 'An enemy is defeated with cartoonish humour: play at its body to pop a bouncing skull and a ring of floor dust.',
  find: {
    en: ['skull pop', 'enemy death', 'cartoon death', 'defeat marker', 'ko skull', 'funny death', 'puff of smoke'],
    zh: ['骷髅弹出', '敌人死亡', '卡通死亡', '击败标记', '搞笑死亡', '烟雾骷髅'],
  },
  events: ['death.enemy'],
  timing: 'once',
  duration: 1.0,
  extent: 1.75,
  center: [0, 0.38],
  extentMax: 3.2,
  elemental: true,
  params: {
    size: { default: 0.62, min: 0.32, max: 1.0, about: 'Half-size of the skull in units; 0.62 is a punchy defeat icon, 1 a giant cartoon skull.' },
    rise: { default: 0.8, min: 0.35, max: 1.6, about: 'How high the skull rises above the body, in units.' },
    bounce: { default: 1, min: 0, max: 2, about: 'How lively the bounce overshoot and squash-and-stretch are; 0 rises smoothly.' },
    shake: { default: 1, min: 0, max: 2.2, about: 'How far the skull shakes and tilts side to side at the top of its rise; 0 holds it still.' },
    eyes: { default: 1, min: 0.6, max: 1.35, about: 'Size of the skull eye sockets; 0.6 is beady, 1.35 is wide-eyed and startled.' },
    jaw: { default: 1, min: 0.7, max: 1.35, about: 'Width of the skull jaw and grin; 0.7 is narrow, 1.35 is broad and blocky.' },
    dust: { default: 10, min: 0, max: 24, about: 'How many dust puffs burst out in a ring on the floor; 0 for none.' },
    stars: { default: 8, min: 0, max: 18, about: 'How many cartoon defeat stars pop out around the skull; 0 for none.' },
    spread: { default: 1, min: 0.5, max: 1.8, about: 'How wide the floor ring and dust burst spread out, as a share of the default width.' },
  },
  variants: {
    bone: {
      about: 'A classic ivory cartoon skull with smoky purple-grey shading and warm gold defeat stars.',
      colors: ['#f5f1e6', '#8d8299', '#ffd23f'],
      params: { jaw: 1.15, eyes: 1.1 },
    },
    toxic: {
      about: 'A poisonous acid-green skull rising slowly out of a wide cloud of sickly floor dust.',
      colors: ['#8cff3a', '#2c8a2e', '#d9ff66'],
      speed: 0.75,
      params: { dust: 18, spread: 1.4, stars: 4, eyes: 1.25 },
    },
    mini: {
      about: 'A small, quick defeat pop with a light hop and little dust for swarm enemies.',
      scale: 0.65, speed: 1.25, volume: 0.6,
      params: { size: 0.4, rise: 0.5, dust: 5, stars: 3 },
    },
    boss: {
      about: 'A huge, crimson-and-gold wide-jawed skull that leaps high with a dramatic shake and star shower.',
      colors: ['#ff4d5e', '#7a1238', '#ffd54a'],
      shake: 2, volume: 1.25,
      params: { size: 0.9, rise: 1.35, bounce: 1.6, shake: 1.8, jaw: 1.3, stars: 16, dust: 18, spread: 1.5 },
    },
    ghostly: {
      about: 'A pale spectral skull drifting calmly upward with no floor ring or cartoon stars.',
      colors: ['#a8f0ff', '#5878ff', '#e8fbff'],
      speed: 0.7,
      params: { bounce: 0, shake: 0.3, rise: 1.3, stars: 0, dust: 8 },
      parts: { ring: { off: true }, pop: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
