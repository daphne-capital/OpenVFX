import { bump, clamp01, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';
import { eruptDustRing, groundCracks } from '../../shapes/ground-eruption.ts';

type Params = 'radius' | 'debris' | 'height' | 'cracks' | 'dust' | 'rockSize' | 'spread' | 'bulge';

const UP = Math.PI / 2;
/** Total length in seconds: ~0.3 s bulge telegraph + ~0.85 s eruption and dust settle + clean margin. */
const DURATION = 1.25;

/** Shared builder for normal and reduced-motion ground eruption. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const H = fx.p.height;
  const rockSz = fx.p.rockSize;
  const spread = fx.p.spread;
  const bulgeDur = fx.p.bulge;
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const soft = fx.look.edge > 0.2;
  const coarse = fx.look.theme.pixel > 0;
  const solid = fx.look.solid;

  // Keep flying clods and rocks cleanly clamped at the floor line as they fall back down.
  const floorClip = (p: Particle): void => {
    const f = ease.smooth(clamp01((p.y + 0.24) / 0.24));
    if (solid > 0) {
      if (f <= 0.12) p.alpha = 0;
      else p.size *= f ** 0.55;
    } else {
      p.alpha *= f;
    }
  };

  // ---- 1. Floor bulge & ring of jagged cracks (0 .. bulgeDur -> stays torn through eruption, closes cleanly).
  const crackCount = Math.round(fx.p.cracks);
  const crackDur = Math.min(DURATION - 0.1, bulgeDur + 0.78);
  const bulgeFrac = bulgeDur / crackDur;
  fx.shape(groundCracks, {
    name: 'cracks',
    space: 'ground',
    at: 0,
    dur: crackDur,
    pos: [0, 0],
    size: [R * 1.28, R * 1.05],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.65 : 0.08,
    alpha: solid > 0 ? 1 : fade(0.05, 0.24),
    p: {
      radius: 0.74,
      cracks: crackCount,
      open: (u) => {
        if (u < bulgeFrac) return 0.14 + 0.86 * ease.outCubic(u / Math.max(0.01, bulgeFrac));
        const after = (u - bulgeFrac) / Math.max(0.01, 1 - bulgeFrac);
        return after < 0.42 ? 1 : Math.max(0, 1 - ease.in((after - 0.42) / 0.46));
      },
      bulge: (u) => (u < bulgeFrac ? 0.45 + 0.55 * ease.inOut(u / Math.max(0.01, bulgeFrac)) : Math.max(0, 1 - (u - bulgeFrac) * 4)),
      crater: (u) => (u < bulgeFrac ? 0 : Math.min(1, (u - bulgeFrac) * 6) * (1 - ease.in(clamp01((u - bulgeFrac - 0.35) / 0.5)))),
    },
  });

  // ---- 2. Pebbles jittering and hopping sharply on the bulging floor during the telegraph.
  const pebbleCount = Math.round(fx.p.debris * (calm ? 0.25 : 0.45) * k);
  if (pebbleCount > 0) {
    fx.sprites({
      name: 'pebbles',
      at: 0.02,
      sprite: 'shard',
      count: pebbleCount,
      emit: Math.max(0.08, bulgeDur - 0.06),
      life: [0.16, 0.24],
      from: { shape: 'disc', r: R * 0.72, at: [0, 0.04] },
      dir: UP,
      spread: 0.9,
      speed: [1.2 * Math.sqrt(H), 2.6 * Math.sqrt(H)],
      gravity: 14,
      drag: 0.6,
      size: [0.07 * rockSz, 0.115 * rockSz],
      aspect: [1.0, 1.45],
      sizeOver: solid > 0 ? keys([0, 0], [0.16, 1], [0.78, 0.9], [1, 0]) : keys([0, 0.4], [0.18, 1], [0.78, 0.9], [1, 0]),
      rot: [0, TAU],
      spin: calm ? [-2, 2] : [-7, 7],
      color: ['accent', 'primary', 'secondary'],
      alpha: 1,
      alphaOver: solid > 0 ? () => 1 : fade(0.06, 0.25),
      glow: soft ? 0.42 : 0.06,
      each: floorClip,
    });
  }

  // ---- 3. Expanding dust ring rolling outward and settling across the floor.
  const remain = Math.max(0.55, DURATION - bulgeDur - 0.06);
  const clodLifeMax = Math.min(0.78, remain);
  const clodLifeMin = clodLifeMax * 0.7;
  const ringDur = Math.min(0.72, DURATION - bulgeDur - 0.1);
  const dustSprite = soft ? 'disc' : 'puff';
  const dustScale = coarse ? 0.62 : soft ? 1.22 : 0.84;

  fx.shape(eruptDustRing, {
    name: 'dustRing',
    space: 'ground',
    at: bulgeDur + 0.02,
    dur: ringDur,
    pos: [0, 0],
    size: [R * 1.46, R * 1.16],
    color: 'primary',
    color2: 'secondary',
    glow: soft ? 0.35 : 0.05,
    alpha: solid > 0 ? 1 : keys([0, 0.25], [0.16, 0.76], [0.62, 0.42], [0.9, 0]),
    p: {
      radius: ramp(0.24, 0.82, ease.outCubic),
      width: solid > 0 ? keys([0, 0.03], [0.22, 0.2], [0.78, 0.03], [0.84, 0]) : keys([0, 0.14], [0.22, 0.22], [0.9, 0.04]),
    },
  });

  const ringPuffs = Math.round(fx.p.dust * (calm ? 0.45 : 0.72) * k);
  fx.sprites({
    name: 'dustRing',
    space: 'ground',
    at: bulgeDur + 0.04,
    sprite: dustSprite,
    count: ringPuffs,
    emit: 0.08,
    life: [ringDur * 0.65, ringDur * 0.92],
    from: { shape: 'ring', r: R * 0.5, at: [0, 0] },
    spread: 0.28,
    speed: [1.5 * R, 2.7 * R],
    drag: 3.4,
    size: [0.18 * (0.7 + 0.3 * R) * dustScale, 0.31 * (0.7 + 0.3 * R) * dustScale],
    sizeOver: solid > 0 ? keys([0, 0], [0.18, 1], [0.72, 1.05], [1, 0]) : keys([0, 0.3], [0.2, 1], [0.72, 1.05], [1, 0]),
    rot: [0, TAU],
    spin: [-1.4, 1.4],
    color: ['primary', 'secondary'],
    alpha: solid > 0 ? 1 : 0.4,
    alphaOver: solid > 0 ? () => 1 : fade(0.1, 0.45),
    glow: soft ? 0.24 : 0.04,
  });

  // ---- 4. Rising column of dust drawn behind the flying clods so rocks stay crisp in every theme.
  const dustColCount = Math.round(fx.p.dust * (calm ? 0.65 : 1.0) * k);
  fx.sprites({
    name: 'dust',
    at: bulgeDur - 0.01,
    sprite: dustSprite,
    count: dustColCount,
    emit: 0.14,
    life: [clodLifeMin * 0.85, clodLifeMax * 0.96],
    from: { shape: 'ring', r: R * 0.54, at: [0, 0.12] },
    dir: UP,
    spread: 0.56 * spread,
    speed: [3.2 * H, 5.8 * H],
    gravity: 2.8,
    drag: 2.5,
    size: [0.22 * (0.7 + 0.3 * R) * dustScale, 0.4 * (0.7 + 0.3 * R) * dustScale],
    sizeOver: solid > 0 ? keys([0, 0], [0.2, 1], [0.7, 1.1], [1, 0]) : keys([0, 0.35], [0.22, 1], [0.7, 1.1], [1, 0]),
    rot: [0, TAU],
    spin: calm ? [-0.5, 0.5] : [-1.8, 1.8],
    color: ['accent', 'primary', 'secondary'],
    alpha: solid > 0 ? 1 : 0.44,
    alphaOver: solid > 0 ? () => 1 : fade(0.08, 0.42),
    glow: soft ? 0.28 : 0.04,
    each: floorClip,
  });

  // ---- 5. Brief upward rupture flash right when the earth bursts open at bulgeDur.
  fx.shape(burst, {
    name: 'burst',
    at: bulgeDur,
    dur: 0.22,
    pos: [0, 0.24 * H],
    size: [R * 0.85, R * 0.68 * H],
    color: 'accent',
    color2: 'core',
    glow: soft ? 0.9 : 0.15,
    alpha: solid > 0 ? (u) => (u < 0.8 ? 1 : 0) : fall(0.15, ease.out),
    p: {
      radius: solid > 0 ? keys([0, 0.35], [0.3, 0.9], [0.78, 0.08], [0.8, 0]) : ramp(0.28, 0.92, ease.outCubic),
      spikes: 9,
      sharp: 1.5,
      inner: 0.28,
      jitter: 0.45,
    },
  });

  // ---- 6. Earth clods and angular rocks bursting upward in front of the dust column and falling back over ~0.8 s.
  const rockCount = Math.round(fx.p.debris * (calm ? 0.55 : 0.72) * n);
  const chunkCount = Math.round(fx.p.debris * (calm ? 0.3 : 0.48) * n);
  const vUp = 6.1 * Math.sqrt(H);
  const gFall = 15.2;

  // Angular stone shards arcing outward around the hollow rising centre.
  fx.sprites({
    name: 'clods',
    at: bulgeDur,
    sprite: 'shard',
    count: rockCount,
    emit: 0.07,
    life: [clodLifeMin, clodLifeMax],
    from: { shape: 'ring', r: R * 0.54, at: [0, 0.08] },
    dir: UP,
    spread: 1.12 * spread,
    speed: [vUp * 0.68, vUp * 1.2],
    gravity: gFall,
    drag: 0.45,
    size: [0.1 * rockSz * (soft ? 1.24 : 1), 0.18 * rockSz * (soft ? 1.24 : 1)],
    aspect: [1.1, 1.7],
    sizeOver: solid > 0 ? keys([0, 0], [0.12, 1], [0.76, 0.92], [1, 0]) : keys([0, 0.55], [0.12, 1], [0.76, 0.92], [1, 0]),
    rot: [0, TAU],
    spin: calm ? [-2.2, 2.2] : [-6.5, 6.5],
    color: ['accent', 'accent', 'primary'],
    alpha: 1,
    alphaOver: solid > 0 ? () => 1 : fade(0.04, 0.24),
    glow: soft ? 0.48 : 0.08,
    each: floorClip,
  });

  // Heavy earth clods tumbling in tighter inner arcs.
  fx.sprites({
    name: 'clods',
    at: bulgeDur + 0.02,
    sprite: 'square',
    count: chunkCount,
    emit: 0.09,
    life: [clodLifeMin * 0.92, clodLifeMax * 0.95],
    from: { shape: 'ring', r: R * 0.44, at: [0, 0.06] },
    dir: UP,
    spread: 0.88 * spread,
    speed: [vUp * 0.56, vUp * 1.0],
    gravity: gFall * 1.06,
    drag: 0.5,
    size: [0.105 * rockSz * (soft ? 1.2 : 1), 0.165 * rockSz * (soft ? 1.2 : 1)],
    aspect: [1.05, 1.5],
    sizeOver: solid > 0 ? keys([0, 0], [0.12, 1], [0.74, 0.88], [1, 0]) : keys([0, 0.5], [0.12, 1], [0.74, 0.88], [1, 0]),
    rot: [0, TAU],
    spin: calm ? [-1.8, 1.8] : [-5.5, 5.5],
    color: ['primary', 'secondary'],
    alpha: 1,
    alphaOver: solid > 0 ? () => 1 : fade(0.04, 0.26),
    glow: soft ? 0.34 : 0.05,
    each: floorClip,
  });

  // ---- 7. Upward underlight at eruption.
  fx.light({
    name: 'light',
    at: bulgeDur,
    dur: 0.5,
    pos: [0, 0.35],
    color: 'accent',
    intensity: bump(0.2),
    radius: R * 2.8,
  });

  // ---- Signal, camera feel (medium shake) and earthy eruption sounds.
  fx.signal('erupt', bulgeDur);
  fx.feel({ at: 0.04, shake: 0.14 });
  fx.feel({ at: bulgeDur, shake: 0.42, zoom: 0.035, hitstop: 35 });
  fx.sound('rise', { at: 0, volume: 0.52, pitch: 0.68 });
  fx.sound('heavy', { at: bulgeDur, volume: 0.85, pitch: 0.78 });
  fx.sound('whoosh', { at: bulgeDur + 0.04, volume: 0.55, pitch: 0.72 });
}

export default defineEffect({
  id: 'spawn.rise-from-ground',
  title: 'Rise from ground',
  category: 'spawn',
  kind: 'spray',
  objects: [],
  use: 'A monster pushes up out of the earth: play it at the creature\'s feet on the ground and raise the creature through the burst on the "erupt" signal.',
  find: {
    en: ['rise from ground', 'emerge', 'burrow out', 'unburrow', 'ground spawn', 'earth burst', 'monster spawn', 'erupt from earth'],
    zh: ['破土而出', '钻出地面', '地下出现', '怪物破土', '破土生成', '地面喷发'],
  },
  events: ['spawn.enemy'],
  timing: 'once',
  duration: DURATION,
  extent: 2.3,
  // Centred above the ground origin to hold both the cracked floor ring and the upward column of clods and dust.
  center: [0, 0.9],
  // At radius 2.4, height 1.65 and spread 1.6, the dust ring and arcing clods reach ~4.4 units from (0, 0.9).
  extentMax: 4.8,
  params: {
    radius: { default: 1.25, min: 0.65, max: 2.4, about: 'Radius of the cracked earth ring and settling dust ring on the floor, in units.' },
    debris: { default: 26, min: 8, max: 56, about: 'Number of earth clods, rocks and jittering pebbles thrown upward by the eruption.' },
    height: { default: 1, min: 0.55, max: 1.65, about: 'How high the clods and dust column erupt upward, as a share of the usual rise.' },
    cracks: { default: 7, min: 4, max: 12, about: 'Number of jagged fracture lines opening around the bulging floor ring; rounded to a whole number.' },
    dust: { default: 18, min: 4, max: 38, about: 'Number of dust puffs billowing up around the rising creature and rolling across the floor.' },
    rockSize: { default: 1, min: 0.55, max: 1.75, about: 'Size of the flying earth clods, rocks and jittering pebbles.' },
    spread: { default: 1, min: 0.5, max: 1.6, about: 'How widely the rocks and clods fan outward as they burst from the floor.' },
    bulge: { default: 0.3, min: 0.15, max: 0.45, about: 'Seconds the floor cracks and pebbles jitter before the earth bursts upward.' },
  },
  variants: {
    boss: {
      about: 'A towering boss emergence: wide shattered crater, massive flying boulders, thick dust column and heavy shake.',
      shake: 1.6,
      volume: 1.3,
      params: { radius: 2.1, debris: 48, height: 1.5, rockSize: 1.45, dust: 32 },
    },
    mud: {
      about: 'A heavy bog-earth eruption: dark olive-brown clods lobbed low and wide with thick muck and no rupture flash.',
      colors: ['#7a6a38', '#3d3318', '#b8a862', '#e0d6a8'],
      params: { height: 0.72, spread: 1.4, rockSize: 1.3, dust: 24 },
      parts: { burst: { off: true } },
    },
    magma: {
      about: 'A volcanic lava-crust breakthrough: fiery orange-gold fissures glowing bright as molten rock erupts upward.',
      colors: ['#ff6a1a', '#8c1d00', '#ffd24a', '#fff6cc'],
      glow: 1.5,
      params: { cracks: 10, height: 1.35, debris: 36 },
    },
    sand: {
      about: 'A quick desert-sand ambush: pale ochre dust billowing fast with fine grit and a short telegraph.',
      colors: ['#e0b872', '#9c7238', '#f5dfa8', '#fff7e0'],
      params: { bulge: 0.18, dust: 34, debris: 14, rockSize: 0.7, spread: 1.35 },
    },
    imp: {
      about: 'A small, snappy minor-enemy pop-up: tight floor crack, quick telegraph and a light handful of pebbles.',
      speed: 1.2,
      params: { radius: 0.72, debris: 12, height: 0.68, dust: 8, bulge: 0.2 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
