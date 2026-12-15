import { bump, defineEffect, ease, fade, fall, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'pops' | 'area' | 'spacing' | 'march' | 'popSize' | 'sparks' | 'smoke' | 'drift';

const DURATION = 2.0;
// Extra margin around ground shock rings so their soft glow never clips against the quad edge.
const ROOM = 1.28;
// Alternating size multipliers so every consecutive pop has a visibly distinct size from the last.
const SIZE_PATTERN = [0.74, 1.18, 0.8, 1.28, 0.68, 1.12, 0.86, 1.22, 0.76] as const;

interface Pop {
  at: number;
  x: number;
  y: number;
  sizeMul: number;
  r: number;
  P: number;
  rot: number;
  spikes: number;
}

/** Hot fireball puffs glow while burning and cool into opaque smoke as they age. */
const cooling = (p: Particle): void => {
  p.glow *= (1 - p.u) * (1 - p.u);
};

/** Both normal and reduced-motion versions share one builder. */
function make(fx: Fx<Params>, calm: boolean): void {
  const count = Math.round(fx.p.pops);
  const area = fx.p.area;
  const spacing = fx.p.spacing;
  const march = fx.p.march;
  const basePop = fx.p.popSize;
  const sparkCount = fx.p.sparks;
  const smokeCount = fx.p.smoke;
  const drift = fx.p.drift;
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const chunk = fx.look.chunk;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const puffScale = 1 / Math.sqrt(chunk);

  // Golden-angle scatter keeps consecutive pops well separated across the area while feeling organic.
  const baseAng = fx.rand.angle();
  const golden = 2.39996323;
  const pops: Pop[] = [];

  for (let i = 0; i < count; i += 1) {
    const ang = baseAng + i * golden + (fx.rand.next() - 0.5) * 0.42;
    const rad = area * (0.2 + 0.8 * Math.sqrt((i + 0.45) / count)) * (0.84 + 0.22 * fx.rand.next());
    const sx = Math.cos(ang) * Math.min(area, rad);
    const sy = Math.sin(ang) * Math.min(area, rad) * 0.72;

    const frac = count > 1 ? i / (count - 1) : 0.5;
    const mx = lerp(-area * 0.9, area * 0.9, frac) + (fx.rand.next() - 0.5) * area * 0.14;
    const my = (fx.rand.next() - 0.5) * area * 0.28;

    const pat = SIZE_PATTERN[i % SIZE_PATTERN.length] ?? 1;
    const sizeMul = pat * (0.92 + 0.16 * fx.rand.next());
    const r = basePop * sizeMul * k;
    pops.push({
      at: i * spacing,
      x: lerp(sx, mx, march),
      y: lerp(sy, my, march),
      sizeMul,
      r,
      P: r * puffScale,
      rot: fx.rand.angle(),
      spikes: 7 + (i % 4),
    });
  }

  // ---- 1. Ground shock rings (drawn under smoke and fireballs).
  for (const pop of pops) {
    const ringSize = pop.r * 1.5 * ROOM;
    if (flat) {
      fx.shape(solidRing, {
        name: 'rings', space: 'ground', at: calm ? pop.at : pop.at + 0.015, dur: calm ? 0.28 : 0.2, pos: [pop.x, pop.y],
        size: ringSize, color: 'primary', color2: 'core', glow: 0,
        p: { radius: ramp(0.2 / ROOM, 0.85 / ROOM, ease.outCubic), width: ramp(0.14 / ROOM, 0) },
      });
    } else {
      fx.shape(ring, {
        name: 'rings', space: 'ground', at: calm ? pop.at : pop.at + 0.015, dur: calm ? 0.3 : 0.22, pos: [pop.x, pop.y],
        size: ringSize, color: 'primary', color2: 'core', glow: 0.84,
        alpha: calm ? keys([0, 0.2], [0.22, 0.62], [1, 0]) : fall(0.24, ease.out),
        p: { radius: ramp(0.16 / ROOM, 0.84 / ROOM, ease.outCubic), width: ramp(0.16 / ROOM, 0.025 / ROOM, ease.out) },
      });
    }
  }

  // ---- 2. Low drifting smoke bank (behind active fireballs & sparks so blasts pop cleanly on top).
  // Each pop feeds smoke puffs, and a low central bank stitches them into one drifting cloud that
  // thins evenly to empty before DURATION (2 s). Flat themes use high constant alpha so `solid`
  // shrinks puffs cleanly with zero checkerboard dithering.
  for (const pop of pops) {
    const smokeStart = pop.at + 0.14;
    const smokeWindow = Math.max(0.45, DURATION - 0.14 - smokeStart);
    const smokeMin = Math.min(smokeWindow * 0.72, 0.95);
    const smokeMax = Math.min(smokeWindow, 1.38);
    fx.sprites({
      name: 'smoke', sprite: 'puff', at: smokeStart, count: Math.max(1, Math.round(smokeCount * 0.75 * pop.sizeMul * n)),
      emit: 0.1, life: [smokeMin, smokeMax],
      from: { shape: 'disc', r: pop.r * 0.72, at: [pop.x, pop.y + pop.r * 0.05] },
      dir: 0.12, spread: 0.45,
      speed: [drift * 0.72 + 0.12, drift * 1.2 + 0.3],
      drag: 0.85, gravity: -0.25,
      size: [0.5 * pop.P, 0.76 * pop.P],
      sizeOver: keys([0, 0.55], [0.24, 1.22], [0.68, 1.18], [1, 0]),
      rot: [0, TAU], spin: [-0.35, 0.35],
      wobble: { amp: 0.09, freq: 1.0 },
      color: fx.recoloured('smoke') ? ['secondary', 'accent', 'primary'] : ['secondary', 'secondary', 'dark', 'dark'],
      alpha: flat ? 0.92 : 0.48,
      alphaOver: keys([0, 0], [0.16, 1], [0.52, 0.85], [1, 0]),
      glow: 0.06,
    });
  }

  // Cohesive low bank merging across the blast footprint as the chain builds up.
  const bankStart = Math.min(0.42, (count - 1) * spacing * 0.5);
  const bankEmit = Math.min(0.48, (count - 1) * spacing * 0.75);
  const bankLifeMax = Math.max(0.45, DURATION - 0.14 - bankStart - bankEmit);
  const bankP = basePop * k * puffScale;
  fx.sprites({
    name: 'smoke', sprite: 'puff', at: bankStart, count: Math.max(4, Math.round(smokeCount * 1.8 * n)),
    emit: bankEmit, life: [bankLifeMax * 0.68, bankLifeMax],
    from: { shape: 'box', w: area * 1.55, h: area * lerp(0.85, 0.35, march), at: [0, -0.05] },
    dir: 0.1, spread: 0.38,
    speed: [drift * 0.75 + 0.12, drift * 1.2 + 0.28],
    drag: 0.85, gravity: -0.22,
    size: [0.54 * bankP, 0.82 * bankP],
    sizeOver: keys([0, 0.45], [0.26, 1.25], [0.68, 1.15], [1, 0]),
    rot: [0, TAU], spin: [-0.3, 0.3],
    wobble: { amp: 0.1, freq: 0.95 },
    color: fx.recoloured('smoke') ? ['primary', 'secondary', 'accent'] : ['secondary', 'dark', 'dark'],
    alpha: flat ? 0.92 : 0.44,
    alphaOver: keys([0, 0], [0.18, 1], [0.52, 0.82], [1, 0]),
    glow: 0.05,
  });

  // ---- 3. Little fireballs: compact hot puffs bursting locally at each pop and cooling to smoke.
  for (const pop of pops) {
    fx.sprites({
      name: 'fireballs', sprite: 'puff', at: calm ? pop.at : pop.at + 0.01, count: Math.max(5, Math.round(8 * pop.sizeMul * n)),
      emit: calm ? 0.05 : 0.025, life: [0.26, 0.44],
      from: { shape: 'disc', r: pop.r * 0.26, at: [pop.x, pop.y] },
      speed: calm ? [0.65 * pop.r, 1.55 * pop.r] : [1.3 * pop.r, 2.9 * pop.r], drag: 5.0, gravity: -0.65,
      size: [0.44 * pop.P, 0.7 * pop.P],
      sizeOver: calm ? keys([0, 0.5], [0.32, 1.15], [0.82, 0.85], [1, 0.1]) : keys([0, 0.4], [0.22, 1.2], [0.76, 0.88], [1, 0.08]),
      rot: [0, TAU], color: ['core', 'core', 'primary', 'secondary', fx.recoloured('fireballs') ? 'accent' : 'dark'],
      alphaOver: calm ? keys([0, 0.35], [0.22, 0.95], [0.58, 0.8], [1, 0]) : keys([0, 1], [0.55, 0.85], [1, 0]),
      glow: 0.95, each: cooling,
    });
  }

  // ---- 4. Compact pop flashes (dropped in reduced motion to avoid rapid bright flashes).
  if (!calm) {
    for (const pop of pops) {
      fx.shape(burst, {
        name: 'flash', at: pop.at, dur: 0.09, pos: [pop.x, pop.y],
        size: ramp(pop.r * 0.48, pop.r * 1.18, ease.outExpo), rot: pop.rot,
        color: 'primary', color2: 'core', alpha: fall(0.35), glow: 0.94,
        p: { spikes: pop.spikes, sharp: 1.85, inner: ramp(0.42, 0.14), jitter: 0.5 },
      });
      if (soft) {
        fx.shape(glow, {
          name: 'flash', at: pop.at, dur: 0.085, pos: [pop.x, pop.y],
          size: ramp(pop.r * 0.8, pop.r * 1.32, ease.outExpo),
          color: 'primary', color2: 'core', alpha: fall(0.22), glow: 1,
          p: { power: 1.65 },
        });
      }
    }
  }

  // ---- 5. Rings of sparks and rising embers on top of the smoke and fireballs.
  for (const pop of pops) {
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: pop.at + 0.01, count: Math.max(3, Math.round(sparkCount * pop.sizeMul * n)),
      emit: calm ? 0.05 : 0.02, life: [0.22, 0.44],
      from: { shape: 'ring', r: pop.r * 0.4, at: [pop.x, pop.y] },
      spread: 0.32, speed: calm ? [1.7 * pop.r, 3.1 * pop.r] : [3.4 * pop.r, 6.4 * pop.r],
      drag: 4.5, gravity: calm ? 2.4 : 5.2,
      size: [0.05, 0.082], aspect: calm ? [2.0, 3.2] : [2.6, 4.6],
      sizeOver: fall(0.35), alphaOver: fall(0.45),
      color: ['core', 'primary', 'accent'], glow: 1,
    });

    fx.sprites({
      name: 'sparks', sprite: 'mote', at: pop.at + 0.06, count: Math.max(2, Math.round(sparkCount * 0.3 * n)),
      emit: 0.07, life: [0.42, 0.78],
      from: { shape: 'disc', r: pop.r * 0.48, at: [pop.x, pop.y] },
      dir: Math.PI / 2, spread: 1.5, speed: [0.45, 1.35], drag: 1.8, gravity: -0.75,
      size: [0.05, 0.085], sizeOver: bump(0.22), alphaOver: fade(0.08, 0.4),
      color: ['core', 'primary', 'secondary'], glow: 0.95,
    });
  }

  // ---- 6. Per-pop light pulse, small rattle shake, and staggered audio.
  for (let i = 0; i < pops.length; i += 1) {
    const pop = pops[i]!;
    fx.light({
      name: 'light', at: pop.at, dur: 0.24, pos: [pop.x, pop.y], color: 'primary',
      intensity: calm ? keys([0, 0], [0.25, 0.8 * pop.sizeMul], [1, 0]) : keys([0, 1.6 * pop.sizeMul], [0.25, 0.95 * pop.sizeMul], [1, 0]),
      radius: 3.5 * pop.r + 0.8,
    });

    if (!calm) {
      fx.feel({ at: pop.at, shake: 0.07 + 0.07 * pop.sizeMul, hitstop: i === 0 ? 20 : 0 });
    }
    const isBig = pop.sizeMul >= 1.05;
    fx.sound(isBig ? 'explosion' : 'pop', {
      at: pop.at,
      volume: isBig ? 0.55 : 0.45,
      pitch: Math.max(0.7, Math.min(1.6, 1.35 - 0.35 * pop.sizeMul + (i % 3) * 0.06)),
    });
  }
}

export default defineEffect({
  id: 'explosion.cluster',
  title: 'Chain explosion',
  category: 'explosion',
  use: 'A rapid string of small blasts pops across an area or marches forward along +x, leaving a low drifting smoke bank. Play it at the centre of the cluster or barrage.',
  find: {
    en: ['chain explosion', 'cluster bomb', 'firecracker', 'secondary explosions', 'barrage', 'popping blasts', 'multi explosion', 'fuse chain', 'carpet bomb'],
    zh: ['连环爆炸', '集束炸弹', '鞭炮', '连续爆破', '弹幕轰炸', '殉爆'],
  },
  events: ['explode.small', 'explode.large', 'barrel.explode'],
  timing: 'once',
  duration: DURATION,
  extent: 2.8,
  extentMax: 5.8,
  elemental: true,
  source: 'explosions/firecracker-fuse-chain',
  params: {
    pops: { default: 7, min: 5, max: 9, about: 'Number of compact blasts in the chain; rounded to a whole number.' },
    area: { default: 1.65, min: 0.6, max: 2.8, about: 'Radius of the scatter area (or half-length of the forward march) in units.' },
    spacing: { default: 0.09, min: 0.06, max: 0.12, about: 'Seconds between consecutive pops in the string.' },
    march: { default: 0, min: 0, max: 1, about: 'How strongly the pops march along +x: 0 scatters across the area, 1 marches in a line from -x to +x.' },
    popSize: { default: 0.66, min: 0.38, max: 0.95, about: 'Average radius of each compact blast in units; individual pops vary around this.' },
    sparks: { default: 11, min: 4, max: 20, about: 'Sparks thrown out in the ring of each pop.' },
    smoke: { default: 7, min: 2, max: 12, about: 'Smoke puffs each pop contributes to the low drifting bank.' },
    drift: { default: 0.55, min: 0, max: 1.4, about: 'Sideways drift speed of the merged smoke bank along +x, in units per second.' },
  },
  variants: {
    firecracker: {
      about: 'A brisk red-and-gold string of nine tiny firecracker pops marching along +x with crisp sparks and light smoke.',
      colors: ['#ff3b2f', '#ff9f1c', '#fff0a6'],
      params: { pops: 9, spacing: 0.06, march: 1, popSize: 0.4, sparks: 14, smoke: 2 },
      pitch: 1.45,
      shake: 0.6,
    },
    barrage: {
      about: 'A heavy carpet-bombing run marching across a wide strip with big overlapping fireballs and thick drifting smoke.',
      colors: ['#ff7b1c', '#8c2200', '#ffe49e'],
      params: { pops: 7, area: 2.5, spacing: 0.11, march: 0.9, popSize: 0.88, smoke: 10, drift: 1.1 },
      shake: 1.7,
      pitch: 0.78,
    },
    plasmaCluster: {
      about: 'A violet-and-cyan cluster warhead: scattered energy pops with dense spark rings and no smoke bank.',
      colors: ['#a855ff', '#3b28cc', '#7dfcff'],
      params: { pops: 8, area: 1.8, spacing: 0.075, sparks: 18 },
      parts: { smoke: { off: true } },
    },
    toxicPods: {
      about: 'Bursting acid spore pods: slower green pops without shock rings that merge into a thick lingering cloud.',
      colors: ['#96ff33', '#2d8a1e', '#eeff99'],
      params: { pops: 6, spacing: 0.12, popSize: 0.54, sparks: 4, smoke: 12, drift: 0.35 },
      parts: { rings: { off: true } },
      speed: 0.85,
    },
    shipwreck: {
      about: 'Secondary hull explosions along a burning wreck: heavy irregular blasts scattered tightly with slow rising smoke.',
      colors: ['#ff922b', '#b83200', '#fff4cc'],
      params: { pops: 6, area: 1.1, spacing: 0.12, popSize: 0.86, smoke: 9, drift: 0.8 },
      shake: 1.4,
      pitch: 0.72,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
