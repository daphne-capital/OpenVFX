import { defineEffect, ease, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { flakRing, flakStar } from '../../shapes/flak.ts';

type Params = 'size' | 'shrapnel' | 'throw' | 'smoke' | 'ring' | 'flash' | 'drift' | 'fragments';

/** Total length of the effect in seconds: sharp flash and shrapnel within 0.2 s, compact dark smoke thinning until 2 s. */
const DURATION = 2;
/** Margin around the pressure ring's quad so soft glow never clips the border. */
const RING_ROOM = 1.24;

/** Both full and reduced-motion versions share one builder so they stay in sync. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.size * Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  // Smoke puffs are large marks; keep only part of the flat themes' chunk boost so the flak ball stays compact.
  const P = R / Math.sqrt(fx.look.chunk);

  // ---- 1. Sharp star flash: an instant jagged ordnance burst that snaps open and shrinks cleanly away.
  const flashR = R * fx.p.flash;
  const flashRot = fx.rand.angle();
  fx.shape(flakStar, {
    name: 'flash', dur: calm ? 0.22 : 0.12, rot: flashRot,
    size: calm
      ? keys([0, 0.45 * flashR], [0.28, 1.15 * flashR], [0.75, 0.78 * flashR], [1, 0])
      : keys([0, 0.42 * flashR], [0.22, 1.52 * flashR], [0.68, 0.94 * flashR], [1, 0]),
    color: 'primary', color2: 'core', color3: 'accent',
    alpha: soft ? fall(0.45, ease.out) : 1,
    glow: 0.95,
    p: {
      radius: 0.78,
      rays: calm ? 5 : 6,
      sharp: calm ? 2.1 : 2.8,
      core: ramp(0.32, 0.14, ease.out),
      jitter: calm ? 0.2 : 0.4,
      bloom: soft ? 0.85 : 0,
    },
  });
  if (soft && !calm) {
    fx.shape(glow, {
      name: 'flash', dur: 0.09, size: ramp(0.85 * flashR, 1.35 * flashR, ease.outExpo),
      color: 'accent', color2: 'core', alpha: fall(0.25, ease.out), glow: 1, p: { radius: 0.88, power: 2.2 },
    });
  }

  // ---- 2. Faint mid-air pressure ring: a brief un-inked spherical concussion wave expanding past the smoke ball.
  if (fx.p.ring > 0) {
    const waveR = fx.p.ring * (0.35 + 0.65 * R);
    fx.shape(flakRing, {
      name: 'ring', at: 0.015, dur: calm ? 0.36 : soft ? 0.26 : 0.18,
      size: soft ? waveR * RING_ROOM : keys([0, waveR * RING_ROOM], [0.82, waveR * RING_ROOM], [1, 0]),
      color: 'accent', color2: 'primary',
      alpha: soft ? keys([0, 0], [0.16, calm ? 0.36 : 0.5], [1, 0]) : 1,
      glow: soft ? 0.75 : 0.15,
      p: {
        radius: ramp(0.2 / RING_ROOM, 0.82 / RING_ROOM, ease.outCubic),
        width: soft
          ? ramp(0.042 / RING_ROOM, 0.01 / RING_ROOM, ease.out)
          : ramp(0.036 / RING_ROOM, 0.014 / RING_ROOM, ease.out),
        bloom: soft ? 0.55 : 0,
      },
    });
  }

  // ---- 3. Shrapnel: 10 to 20 razor-thin straight streaks shooting out in every direction, fading within 0.2 s.
  if (fx.p.shrapnel > 0) {
    const shrapSpeed = fx.p.throw * (0.45 + 0.55 * R) * (calm ? 0.48 : 1);
    fx.sprites({
      name: 'shrapnel', sprite: 'spark', at: 0.008, count: fx.p.shrapnel * n, emit: calm ? 0.04 : 0.018,
      life: calm ? [0.18, 0.26] : [0.13, 0.21],
      from: { shape: 'ring', r: 0.18 * R },
      speed: [shrapSpeed * 0.74, shrapSpeed * 1.15], drag: calm ? 2.4 : 1.4,
      rot: 'velocity',
      size: [0.052 * (0.75 + 0.25 * R), 0.08 * (0.75 + 0.25 * R)],
      aspect: calm ? [3.5, 5.5] : [5.5, 9.5],
      sizeOver: keys([0, 0.45], [0.15, 1], [0.72, 0.78], [1, 0]),
      alphaOver: flat ? 1 : fall(0.35),
      color: ['core', 'accent', 'primary'], glow: 0.95,
    });
  }

  // ---- 4. Compact dark flak smoke ball: appears right behind the flash, keeps its compact ball shape with no
  // rising fireball, slowly widening and gently drifting in mid-air while thinning out until 2 s.
  // On soft themes puffs thin smoothly by alpha; on flat themes (solid > 0) they stay 100% opaque and thin out
  // cleanly by shrinking apart, eliminating grey ghosts in toon and checkerboards in pixel.
  const tinted = fx.recoloured('smoke');
  const smokeN = fx.p.smoke * n;
  const drift = fx.p.drift;
  const wobble = drift > 0 ? { amp: (calm ? 0.05 : 0.14) * drift * R, freq: calm ? 0.42 : 0.72 } : undefined;
  const smokeLift = -0.08 * drift;
  const smokeScale = flat
    ? keys([0, 0.36], [0.06, 0.92], [0.48, 1.16], [0.74, 0.92], [0.9, 0.44], [1, 0])
    : keys([0, 0.36], [0.06, 0.9], [0.48, 1.18], [0.84, 1.14], [1, 0.2]);
  const smokeFade = flat ? 1 : keys([0, 0.2], [0.05, 1], [0.58, 0.88], [0.84, 0.48], [1, 0]);

  // Brief flash-lit inner core: lights the inside of the smoke puff right after detonation, then cools quickly to soot.
  fx.sprites({
    name: 'smoke', sprite: 'puff', at: 0.018, count: 7 * smokeN, emit: 0.03,
    life: [0.32, 0.54],
    from: { shape: 'disc', r: 0.16 * R },
    speed: [0.5 * R, 1.3 * R], drag: 3.6, gravity: smokeLift * 0.6,
    wobble,
    size: [0.34 * P, 0.52 * P],
    sizeOver: flat ? keys([0, 0.35], [0.16, 1], [0.7, 0.85], [1, 0]) : keys([0, 0.35], [0.16, 1], [0.75, 1.05], [1, 0.2]),
    rot: [0, TAU], spin: calm ? [-0.1, 0.1] : [-0.35, 0.35],
    color: ['primary', 'secondary', tinted ? 'accent' : 'dark'],
    alpha: flat ? 1 : 0.88, alphaOver: flat ? 1 : keys([0, 0.3], [0.12, 1], [0.65, 0.6], [1, 0]), glow: 0.16,
  });

  // Main smoky flak body: deep shaded matte smoke transitioning from secondary into dark soot (recolours cleanly while staying dark).
  fx.sprites({
    name: 'smoke', sprite: 'puff', at: 0.025, count: 14 * smokeN, emit: 0.045,
    life: [1.54, 1.88],
    from: { shape: 'disc', r: 0.28 * R },
    speed: [0.9 * R, 2.2 * R], drag: 3.3, gravity: smokeLift,
    wobble,
    size: [0.46 * P, 0.72 * P], sizeOver: smokeScale,
    rot: [0, TAU], spin: calm ? [-0.14, 0.14] : [-0.42, 0.42],
    color: tinted ? ['primary', 'secondary', 'accent'] : ['secondary', 'dark'],
    alpha: flat ? 1 : 0.94, alphaOver: smokeFade, glow: 0.08,
  });

  // Rim wisps: subtle accent-tinted outer smoke curls slowly widening around the cloud before cooling into dark soot.
  fx.sprites({
    name: 'smoke', sprite: 'puff', at: 0.04, count: 7 * smokeN, emit: 0.055,
    life: [1.32, 1.76],
    from: { shape: 'ring', r: 0.34 * R },
    speed: [0.7 * R, 1.65 * R], drag: 2.8, gravity: smokeLift * 1.1,
    wobble,
    size: [0.22 * P, 0.36 * P],
    sizeOver: flat ? keys([0, 0.24], [0.12, 1], [0.68, 1.05], [0.88, 0.5], [1, 0]) : keys([0, 0.24], [0.12, 1], [0.7, 1.22], [1, 0.12]),
    rot: [0, TAU], spin: calm ? [-0.14, 0.14] : [-0.48, 0.48],
    color: ['accent', 'secondary', tinted ? 'primary' : 'dark'],
    alpha: flat ? 1 : 0.8, alphaOver: flat ? 1 : keys([0, 0], [0.09, 0.92], [0.56, 0.68], [1, 0]), glow: 0.07,
  });

  // Dark soot pockets on top: charcoal flak shadows that keep the puff unmistakably dark even in bright flat themes.
  fx.sprites({
    name: 'smoke', sprite: 'puff', at: 0.032, count: 8 * smokeN, emit: 0.05,
    life: [1.46, 1.86],
    from: { shape: 'disc', r: 0.24 * R },
    speed: [0.48 * R, 1.3 * R], drag: 3.5, gravity: smokeLift * 0.9,
    wobble,
    size: [0.35 * P, 0.56 * P],
    sizeOver: flat ? keys([0, 0.22], [0.09, 0.95], [0.52, 1.1], [0.78, 0.85], [1, 0]) : keys([0, 0.22], [0.09, 0.95], [0.52, 1.16], [1, 0.16]),
    rot: [0, TAU], spin: calm ? [-0.12, 0.12] : [-0.35, 0.35],
    color: tinted ? ['accent', 'primary', 'secondary'] : 'dark',
    each(p) {
      if (tinted) p.rgb = [p.rgb[0] * 0.58, p.rgb[1] * 0.58, p.rgb[2] * 0.58];
    },
    alpha: flat ? 1 : 0.88, alphaOver: smokeFade, glow: 0,
  });

  // ---- 5. Falling charred shell fragments: spent casing chunks dropping out beneath the cloud under real gravity.
  if (fx.p.fragments > 0) {
    fx.sprites({
      name: 'fragments', sprite: 'shard', at: 0.02, count: fx.p.fragments * n, emit: 0.04,
      life: [0.48, 0.88],
      from: { shape: 'disc', r: 0.26 * R },
      speed: calm ? [1.0 * R, 2.0 * R] : [1.8 * R, 3.7 * R], drag: 1.75, gravity: calm ? 2.6 : 5.6,
      size: [0.075 * (0.8 + 0.2 * R), 0.12 * (0.8 + 0.2 * R)], aspect: [1.2, 1.85],
      rot: [0, TAU], spin: calm ? [-2, 2] : [-10, 10],
      sizeOver: flat ? keys([0, 1], [0.68, 0.85], [1, 0]) : fall(0.55),
      alphaOver: flat ? 1 : fall(0.45),
      color: ['accent', 'primary', 'secondary'], glow: 0.42,
    });
  }

  // ---- 6. Light, camera feel & crisp mid-air ordnance sound.
  fx.light({
    name: 'light', dur: 0.26, color: 'primary', radius: 5.5 * R,
    intensity: calm ? keys([0, 0], [0.2, 1.1], [1, 0]) : keys([0, 2.3], [0.16, 1.2], [1, 0]),
  });
  fx.feel(calm ? { hitstop: 40 } : { shake: 0.34 * Math.min(1.5, fx.intensity), hitstop: 45, zoom: 0.025 });
  fx.sound('explosion', { at: 0, pitch: 1.35, volume: 0.78 });
  fx.sound('pop', { at: 0, pitch: 0.85, volume: 0.55 });
}

export default defineEffect({
  id: 'explosion.air-burst',
  title: 'Air burst',
  category: 'explosion',
  use: 'A shell, flak round, timed grenade or airborne mine detonates in mid-air with a sharp star flash, straight shrapnel streaks and a hanging ball of dark smoke; play it at the burst point.',
  find: {
    en: ['air burst', 'flak', 'shrapnel', 'timed grenade', 'airborne mine', 'anti-aircraft', 'shell burst', 'smoke puff', 'air explosion'],
    zh: ['空爆', '高射炮', '防空炮', '破片', '空爆弹', '空中爆炸', '烟团'],
  },
  events: ['explode.small'],
  timing: 'once',
  duration: DURATION,
  extent: 2.7,
  extentMax: 7.4,
  elemental: true,
  params: {
    size: { default: 1, min: 0.45, max: 2.2, about: 'Overall size of the air burst, its star flash and its compact hanging smoke ball.' },
    shrapnel: { default: 16, min: 0, max: 36, about: 'Number of thin shrapnel streaks blasted straight out in every direction; 0 for none.' },
    throw: { default: 9.5, min: 4.5, max: 16, about: 'Speed of the straight shrapnel streaks in units per second at size 1: how far they fly.' },
    smoke: { default: 1, min: 0.35, max: 2, about: 'Density and fullness of the compact dark smoke ball that hangs in the air.' },
    ring: { default: 1.8, min: 0, max: 3.2, about: 'Radius of the faint mid-air pressure ring in units at size 1; 0 for none.' },
    flash: { default: 1, min: 0.4, max: 1.8, about: 'Size and reach of the sharp initial star flash.' },
    drift: { default: 1, min: 0, max: 2.2, about: 'How much the hanging smoke ball drifts and sways in the air; 0 holds it still.' },
    fragments: { default: 10, min: 0, max: 24, about: 'Number of charred shell fragments falling out beneath the cloud under gravity; 0 for none.' },
  },
  variants: {
    flak: {
      about: 'Heavy anti-aircraft flak: dark charcoal-amber puff with dense fast shrapnel and a crisp gold detonation star.',
      colors: ['#ffb84d', '#5c4b51', '#ffe8a3'],
      params: { size: 1.25, shrapnel: 24, throw: 13, smoke: 1.5, ring: 2.2 },
    },
    frag: {
      about: 'A fragmentation grenade pop: compact smoke ball with a dense lethal fan of long shrapnel and heavy falling shards.',
      params: { size: 0.85, shrapnel: 32, throw: 15, smoke: 0.75, fragments: 20, ring: 1.4 },
    },
    smokeShell: {
      about: 'A mid-air smoke canister: thick, wide lingering cloud drifting gently with no shrapnel and a tiny ignition flash.',
      colors: ['#9fb6cc', '#465466', '#dce8f2'],
      params: { size: 1.5, smoke: 2, shrapnel: 0, fragments: 0, flash: 0.45, drift: 1.6, ring: 1.1 },
    },
    arcMine: {
      about: 'An electric airborne mine: bright cyan-violet star flash, wide pressure ring and crackling streaks with light smoke.',
      colors: ['#4ce8ff', '#5338ff', '#f08cff'],
      glow: 1.5,
      params: { shrapnel: 22, flash: 1.5, ring: 2.7, smoke: 0.45, fragments: 14 },
    },
    poisonCloud: {
      about: 'A toxic spore burst: noxious green hanging cloud with drifting spores and no shock ring.',
      colors: ['#98e82a', '#2e6b1e', '#e8ff78'],
      shapes: { shard: 'disc' },
      params: { size: 1.2, smoke: 1.6, shrapnel: 8, ring: 0, drift: 1.8 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
