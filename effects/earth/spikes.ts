import { defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { groundCrack, rockSpikes } from '../../shapes/earth-spikes.ts';

type Params = 'length' | 'spikes' | 'height' | 'thickness' | 'stagger' | 'hold' | 'dust' | 'gravel';

const DURATION = 1.6;

interface DustPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  rot: number;
  spin: number;
  color: Role;
  peakAlpha: number;
}

interface GravelChunk {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  aspect: number;
  rot: number;
  spin: number;
  color: Role;
  bounced: boolean;
}

interface SpikePlan {
  x: number;
  h: number;
  tUp: number;
  tDown: number;
  isLast: boolean;
}

/** Shared builder; `calm` is reduced motion: gentler emergence, fewer particles, no shakes, same sounds. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const L = fx.p.length;
  const H = fx.p.height * (1 + 0.14 * (k - 1));
  const count = Math.max(3, Math.min(8, Math.round(fx.p.spikes)));
  const stagger = fx.p.stagger;
  const hold = fx.p.hold;
  const riseDur = calm ? 0.22 : 0.1;
  const tLand = 0.04 + (count - 1) * stagger + riseDur;
  const tSinkBase = tLand + hold;

  // Fit reverse-order sink-back cleanly inside the 1.6 s duration even at maximum count, stagger and hold.
  const avail = Math.max(0.24, 1.46 - tSinkBase);
  const sinkStep = Math.min(0.048, (avail * 0.5) / Math.max(1, count - 1));
  const sinkDur = Math.min(0.22, Math.max(0.12, avail - sinkStep * (count - 1)));
  const tAllSunk = tSinkBase + (count - 1) * sinkStep + sinkDur;

  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;

  // Build exact per-spike positions and timestamps shared by dust, gravel, shakes and sounds.
  const plan: SpikePlan[] = [];
  for (let i = 0; i < count; i += 1) {
    const frac = count > 1 ? i / (count - 1) : 1;
    const isLast = i === count - 1;
    const x = L * (0.1 + 0.84 * frac);
    const h = H * (0.42 + 0.32 * frac + (isLast ? 0.26 : 0));
    const tUp = 0.04 + i * stagger;
    const revIdx = (count - 1) - i;
    const tDown = tSinkBase + revIdx * sinkStep;
    plan.push({ x, h, tUp, tDown, isLast });
  }

  // ---- 1. Jagged ground crack racing along +x ahead of the spikes, closing cleanly as they sink back.
  const crackDur = Math.min(1.5, tAllSunk + 0.06);
  const crackHeadDone = Math.max(0.08, 0.04 + (count - 1) * stagger + 0.04);
  const crackProgress = (u: number): number => {
    const t = u * crackDur;
    return 0.14 + 0.86 * ease.outCubic(Math.min(1, t / crackHeadDone));
  };
  const crackRecede = (u: number): number => {
    const t = u * crackDur;
    if (t <= tSinkBase) return 0;
    return ease.in(Math.min(1, (t - tSinkBase) / Math.max(0.1, crackDur - tSinkBase)));
  };
  const crackOpen = (u: number): number => {
    const t = u * crackDur;
    if (t < 0.05) return 0.45 + 0.55 * ease.out(t / 0.05);
    if (t <= tSinkBase) return 1;
    const e = Math.min(1, (t - tSinkBase) / Math.max(0.1, crackDur - tSinkBase));
    return flat ? (e >= 0.88 ? 0 : 1 - ease.in(e / 0.88)) : 1 - ease.in(e);
  };
  const crackHalfH = 0.46 * (0.85 + 0.15 * fx.p.thickness);
  const crackSize = (u: number): number => {
    if (!flat) return crackHalfH;
    const t = u * crackDur;
    if (t <= tSinkBase) return crackHalfH;
    const e = Math.min(1, (t - tSinkBase) / Math.max(0.1, crackDur - tSinkBase));
    return e >= 0.88 ? 0 : crackHalfH * (1 - 0.5 * ease.in(e / 0.88));
  };
  fx.shape(groundCrack, {
    name: 'crack', space: 'ground', pos: [L * 0.5, 0], dur: crackDur,
    size: [L * 0.58, crackSize],
    color: 'secondary', color2: 'accent', color3: 'dark', glow: 0,
    alpha: flat ? 1 : keys([0, 1], [0.85, 1], [1, 0]),
    p: { progress: crackProgress, recede: crackRecede, open: crackOpen, jag: 0.24 },
  });

  // ---- 2. Billowing earthy dust clouds rising behind and around each spike base, then lingering & settling by 1.6 s.
  // Drawn behind `spikes` so the solid rock monoliths always read cleanly in toon, pixel and neon!
  const dustMult = fx.p.dust;
  // Flat themes draw solid puffs with `chunk` enlargement; scale them down so they frame the rock bases without swallowing them.
  const dustScale = flat ? 0.58 / Math.sqrt(fx.look.chunk) : 1.05;
  fx.sim({
    name: 'dust',
    init: () => ({
      puffs: [] as DustPuff[],
      upDone: plan.map(() => false),
      downDone: plan.map(() => false),
    }),
    step: (st, dt, t, rng, io) => {
      const scaleN = dustMult * io.intensity * io.density;
      for (let i = 0; i < plan.length; i += 1) {
        const sp = plan[i];
        if (sp && !st.upDone[i] && t >= sp.tUp) {
          st.upDone[i] = true;
          const n = Math.max(1, Math.round((sp.isLast ? 7 : 4) * scaleN));
          const maxLife = Math.max(0.2, 1.54 - t);
          for (let j = 0; j < n; j += 1) {
            const side = j % 2 === 0 ? 1 : -1;
            const spread = rng.range(0.25, 1.05) * (sp.isLast ? 1.35 : 0.9);
            const life = Math.min(maxLife, rng.range(0.45, 0.8));
            const big = sp.isLast ? 1.25 : 0.75 + 0.35 * (i / Math.max(1, plan.length - 1));
            st.puffs.push({
              x: sp.x + side * rng.range(0.08, 0.34) * big,
              y: rng.range(0.05, 0.22),
              vx: side * rng.range(0.55, 1.55) * spread + 0.2,
              vy: rng.range(0.45, 1.35) * big,
              age: 0, life,
              size: rng.range(0.26, 0.44) * big * dustScale,
              rot: rng.angle(),
              spin: rng.range(-1.4, 1.4),
              color: rng.next() < (flat ? 0.72 : 0.3) ? 'dark' : 'secondary',
              peakAlpha: soft ? (sp.isLast ? 0.82 : 0.7) : 1,
            });
          }
        }
        if (sp && !st.downDone[i] && t >= sp.tDown) {
          st.downDone[i] = true;
          const remain = 1.55 - t;
          if (remain > 0.16) {
            const n = Math.max(1, Math.round((sp.isLast ? 6 : 3) * scaleN));
            for (let j = 0; j < n; j += 1) {
              const side = j % 2 === 0 ? 1 : -1;
              const life = Math.min(remain, rng.range(0.32, 0.5));
              const big = sp.isLast ? 1.15 : 0.8;
              st.puffs.push({
                x: sp.x + rng.range(-0.26, 0.26) * big,
                y: rng.range(0.04, 0.16),
                vx: side * rng.range(0.35, 1.1),
                vy: rng.range(0.3, 0.85),
                age: 0, life,
                size: rng.range(0.22, 0.36) * big * dustScale,
                rot: rng.angle(),
                spin: rng.range(-1.1, 1.1),
                color: rng.next() < (flat ? 0.75 : 0.32) ? 'dark' : 'secondary',
                peakAlpha: soft ? 0.68 : 1,
              });
            }
          }
        }
      }
      const kept: DustPuff[] = [];
      for (let i = 0; i < st.puffs.length; i += 1) {
        const p = st.puffs[i];
        if (p) {
          p.age += dt;
          if (p.age < p.life) {
            p.vx += io.wind * 0.65 * dt;
            p.vy -= 0.5 * io.gravity * dt;
            const drag = Math.max(0, 1 - 2.6 * dt);
            p.vx *= drag;
            p.vy *= drag;
            p.x += p.vx * dt;
            p.y = Math.max(0, p.y + p.vy * dt);
            p.rot += p.spin * dt;
            kept.push(p);
          }
        }
      }
      st.puffs = kept;
    },
    draw: (st, pen) => {
      for (let i = 0; i < st.puffs.length; i += 1) {
        const p = st.puffs[i];
        if (p) {
          const u = p.age / Math.max(0.01, p.life);
          const grow = 0.45 + 0.9 * ease.outCubic(Math.min(1, u * 2.2));
          const shrink = flat ? (u > 0.58 ? Math.max(0, 1 - (u - 0.58) / 0.4) : 1) : 1;
          const sz = p.size * grow * shrink;
          const al = flat ? (sz > 0.03 ? 1 : 0) : p.peakAlpha * (u < 0.14 ? ease.out(u / 0.14) : 1 - ease.in(Math.min(1, (u - 0.14) / 0.86)));
          if (al > 0.01 && sz > 0.02) {
            pen.mark({ x: p.x, y: p.y, size: sz, sprite: 'puff', color: p.color, alpha: al, rot: p.rot, glow: 0 });
          }
        }
      }
    },
  });

  // ---- 3. Heavy, opaque, faceted rock spikes punching up in order, holding, and sinking back in reverse.
  const spikesDur = Math.min(1.48, tAllSunk + 0.02);
  const cx = L * 0.5 + 0.12;
  const cy = H * 0.5 + 0.04;
  const hx = L * 0.5 + 0.62;
  const hy = H * 0.5 + 0.36;
  fx.shape(rockSpikes, {
    name: 'spikes', pos: [cx, cy], dur: spikesDur,
    size: [hx, hy],
    color: 'primary', color2: 'accent', color3: 'secondary', glow: 0, alpha: 1,
    p: {
      count, len: L, height: H, thick: fx.p.thickness, stagger, hold,
      sinkStep, sinkDur, cx, cy, lean: calm ? 0.08 : 0.14, calm: calm ? 1 : 0,
    },
  });

  // ---- 4. Tumbling gravel chunks kicked up in front of each spike base, bouncing off the ground under real gravity.
  const gravelMult = fx.p.gravel;
  const gravelScale = flat ? 0.8 / Math.sqrt(fx.look.chunk) : 1.0;
  if (gravelMult > 0.01) {
    fx.sim({
      name: 'gravel',
      init: () => ({
        chunks: [] as GravelChunk[],
        upDone: plan.map(() => false),
      }),
      step: (st, dt, t, rng, io) => {
        const scaleN = gravelMult * io.intensity * io.density;
        for (let i = 0; i < plan.length; i += 1) {
          const sp = plan[i];
          if (sp && !st.upDone[i] && t >= sp.tUp) {
            st.upDone[i] = true;
            const n = Math.max(1, Math.round((sp.isLast ? 11 : 5) * scaleN));
            const maxLife = Math.max(0.24, 1.5 - t);
            for (let j = 0; j < n; j += 1) {
              const big = sp.isLast ? 1.25 : 0.74 + 0.32 * (i / Math.max(1, plan.length - 1));
              const speedY = (calm ? rng.range(2.0, 3.6) : rng.range(3.0, 5.8)) * big;
              const speedX = (calm ? rng.range(-0.9, 1.0) : rng.range(-1.4, 1.45)) * big;
              const life = Math.min(maxLife, rng.range(0.55, 0.92));
              const roll = rng.next();
              const color: Role = roll < 0.38 ? 'primary' : roll < 0.72 ? 'secondary' : 'accent';
              st.chunks.push({
                x: sp.x + rng.range(-0.22, 0.22) * big,
                y: rng.range(0.06, 0.3),
                vx: speedX,
                vy: speedY,
                age: 0, life,
                size: rng.range(0.085, 0.155) * big * gravelScale,
                aspect: rng.range(1.1, 1.7),
                rot: rng.angle(),
                spin: rng.range(-10, 10),
                color,
                bounced: false,
              });
            }
          }
        }
        const kept: GravelChunk[] = [];
        for (let i = 0; i < st.chunks.length; i += 1) {
          const g = st.chunks[i];
          if (g) {
            g.age += dt;
            if (g.age < g.life) {
              g.vx += io.wind * dt;
              g.vx *= Math.max(0, 1 - 1.5 * dt);
              g.vy -= 13.5 * io.gravity * dt;
              g.x += g.vx * dt;
              g.y += g.vy * dt;
              if (g.y < 0 && g.vy < 0) {
                g.y = 0;
                if (!g.bounced) {
                  g.vy = -g.vy * 0.34;
                  g.vx *= 0.58;
                  g.spin *= 0.5;
                  g.bounced = true;
                } else {
                  g.vy = 0;
                  g.vx *= 0.65;
                  g.spin *= 0.3;
                }
              }
              g.rot += g.spin * dt;
              kept.push(g);
            }
          }
        }
        st.chunks = kept;
      },
      draw: (st, pen) => {
        for (let i = 0; i < st.chunks.length; i += 1) {
          const g = st.chunks[i];
          if (g) {
            const u = g.age / Math.max(0.01, g.life);
            const shrink = u > 0.65 ? Math.max(0, 1 - (u - 0.65) / 0.35) : 1;
            const sz = g.size * shrink;
            const al = flat ? (sz > 0.025 ? 1 : 0) : shrink;
            if (al > 0.01 && sz > 0.015) {
              pen.mark({ x: g.x, y: g.y, size: sz, aspect: g.aspect, sprite: 'shard', color: g.color, alpha: al, rot: g.rot, glow: 0 });
            }
          }
        }
      },
    });
  }

  // ---- 5. Subtle earthy ground-bounce light along the eruption line.
  fx.light({
    name: 'light', pos: [L * 0.55, H * 0.35], dur: spikesDur, color: 'secondary', radius: L * 1.1 + 1.5,
    intensity: keys([0, 0], [0.16, 0.7], [0.55, 0.45], [1, 0]),
  });

  // ---- 6. A shake with each spike punching up (strongest on the final largest spike); calm has no shake.
  if (!calm) {
    for (let i = 0; i < plan.length; i += 1) {
      const sp = plan[i];
      if (sp) {
        const frac = count > 1 ? i / (count - 1) : 1;
        fx.feel({
          at: sp.tUp,
          shake: (0.14 + 0.22 * frac) * k,
          hitstop: sp.isLast ? 35 : 0,
        });
      }
    }
  }

  // ---- 7. Earth-rending crack, sequential heavy stone punches, and sink-back rumble.
  fx.sound('whoosh', { at: 0, pitch: 0.55, volume: 0.5 });
  fx.sound('heavy', { at: plan[0]?.tUp ?? 0.04, pitch: 0.92, volume: 0.65 });
  const mid = plan[Math.floor(count / 2)];
  if (mid && count >= 4) fx.sound('hit', { at: mid.tUp, pitch: 0.74, volume: 0.7 });
  const last = plan[count - 1];
  if (last) fx.sound('heavy', { at: last.tUp, pitch: 0.62, volume: 0.95 });
  fx.sound('whoosh', { at: tSinkBase, pitch: 0.46, volume: 0.48 });
}

export default defineEffect({
  id: 'earth.spikes',
  title: 'Rock spikes',
  category: 'earth',
  use: 'Heavy stone spikes erupt sequentially along +x from the caster, hold briefly, and sink back into the ground in reverse order.',
  find: {
    en: ['rock spikes', 'earth spikes', 'stone spikes', 'earth slam', 'impale', 'seismic spikes', 'ground spikes', 'geomancy'],
    zh: ['地刺', '岩刺', '土刺', '岩石突刺', '大地突刺', '石锥'],
  },
  events: ['spell.cast', 'attack.heavy'],
  timing: 'once',
  duration: DURATION,
  extent: 2.85,
  center: [2.0, 0.8],
  // At length 6.2 the spikes quad reaches x = 6.94 (4.94 units from center.x 2.0) and gravel stays within 5.4.
  extentMax: 5.5,
  params: {
    length: { default: 3.8, min: 2.0, max: 6.2, about: 'Length of the stone spike line along +x, in units.' },
    spikes: { default: 5, min: 3, max: 8, about: 'Number of rock spikes erupting along the line; rounded to a whole number.' },
    height: { default: 2.2, min: 1.1, max: 3.2, about: 'Height of the final largest spike in units; earlier spikes step up toward it.' },
    thickness: { default: 1.1, min: 0.65, max: 1.55, about: 'Chunkiness of the rock pillars: 0.65 jagged spears, 1.55 massive boulders.' },
    stagger: { default: 0.05, min: 0.02, max: 0.06, about: 'Delay in seconds between consecutive spikes punching up from the ground.' },
    hold: { default: 0.5, min: 0.15, max: 0.6, about: 'Seconds the spikes stand at full height before sinking back in reverse order.' },
    dust: { default: 1.0, min: 0.2, max: 2.0, about: 'Amount of dust clouds thrown at each spike base and left settling after sink-back.' },
    gravel: { default: 1.0, min: 0, max: 2.0, about: 'Amount of tumbling gravel chunks kicked up as each spike breaks through the ground; 0 for none.' },
  },
  variants: {
    basalt: {
      about: 'Tall, slender volcanic basalt spires in dark charcoal and ember-orange cracks, with light dust.',
      colors: ['#ff7a2b', '#4a3d5c', '#ffb96b'],
      params: { spikes: 6, height: 2.8, thickness: 0.72, dust: 0.65 },
    },
    sandstone: {
      about: 'Chunky desert sandstone monoliths kicking up a wide, billowing ochre dust storm.',
      colors: ['#e5ad55', '#9c5f24', '#ffe4a3'],
      params: { length: 5.0, spikes: 4, thickness: 1.45, dust: 1.9, gravel: 1.4 },
    },
    jade: {
      about: 'Swift emerald-green jade monoliths punching rapidly along a long line with brisk gravel.',
      colors: ['#45d687', '#176642', '#d2ffe2'],
      params: { length: 5.4, spikes: 7, stagger: 0.03, height: 2.4, gravel: 1.5 },
      speed: 1.15,
    },
    seismic: {
      about: 'A towering boss slam: huge heavy rock columns, deep ground shake and a thick gravel shower.',
      params: { length: 5.6, spikes: 6, height: 3.1, thickness: 1.4, hold: 0.55, dust: 1.7, gravel: 1.8 },
      shake: 1.7,
      volume: 1.3,
    },
    quick: {
      about: 'A short, snappy earth jab: three compact spikes punching up quickly with minimal dust and no floor crack.',
      params: { length: 2.3, spikes: 3, height: 1.45, stagger: 0.03, hold: 0.22, dust: 0.4 },
      parts: { crack: { off: true } },
      speed: 1.2,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
