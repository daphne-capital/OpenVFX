import { defineEffect, ease, fade, fall, keys, ramp, Rng, TAU } from '../../core/index.ts';
import type { Fx, Role, Sprite } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { stoneCracks } from '../../shapes/crumble.ts';

type Param = 'chunks' | 'size' | 'dust' | 'crackTime' | 'chunkSize' | 'pebbles' | 'tumble' | 'dustSpread';

const DURATION = 1.4;

interface Chunk {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  omega: number;
  size: number;
  aspect: number;
  age: number;
  life: number;
  bounces: number;
  r: number;
  sprite: Sprite;
  tone: Role;
  shade: Role;
  highlight: Role;
}

interface Pebble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  omega: number;
  size: number;
  aspect: number;
  age: number;
  life: number;
  r: number;
  tone: Role;
}

interface ChunkState { rng: Rng; items: Chunk[]; spawned: boolean }
interface PebbleState { rng: Rng; items: Pebble[]; spawned: boolean }

/**
 * Heavy stone collapse. `calm` is the reduced-motion version: cracks extend gently without snapping, chunks drop
 * cleanly with softer tumble, pebbles stay closer, dust settles smoothly, and camera shake/zoom are omitted.
 */
function crumble(fx: Fx<Param>, calm: boolean): void {
  const S = fx.p.size;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const crackDur = fx.p.crackTime;
  const breakAt = crackDur;
  const floorY = -0.52 * S;
  const blockY = 0.36 * S;
  const tumbleScale = (0.35 + 0.65 * fx.p.tumble) * (calm ? 0.65 : 1);
  const dustSpread = 0.45 + 0.55 * fx.p.dustSpread;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  // Large boulders and dust puffs already read at full scale; temper look.chunk so toon/pixel stay crisp, not bloated.
  const chunkComp = 1 / Math.pow(fx.look.chunk, 0.72);
  const puffS = S / Math.sqrt(fx.look.chunk);

  // ---- 1. Back thick dust cloud (behind the heavy chunks so the rubble always reads clearly in front).
  // Keep untinted dust neutral. Custom palettes colour the lit plume and its rolling shadow.
  const tint = fx.recoloured('dust');
  // Flat themes shrink puffs cleanly while staying solid so pixel art never dithers into a checkerboard.
  const dustAvail = Math.max(0.5, DURATION - breakAt - 0.16);
  const dustLifeMin = Math.min(0.62, dustAvail * 0.7);
  const dustLifeMax = Math.min(0.96, dustAvail * 0.95);
  const dustSizeCurve = soft
    ? keys([0, 0.45], [0.22, 1.2], [0.72, 1.32], [1, 0.15])
    : keys([0, 0.42], [0.18, 1.15], [0.68, 1.12], [0.92, 0.28], [1, 0]);
  const dustAlphaCurve = soft
    ? keys([0, 0], [0.14, 0.92], [0.62, 0.78], [1, 0])
    : keys([0, 0.65], [0.08, 1], [0.82, 1], [1, 0]);
  const rollSpeed: readonly [number, number] = [1.65 * S * dustSpread * (calm ? 0.65 : 1), 3.35 * S * dustSpread * (calm ? 0.65 : 1)];
  const softBoost = soft ? 1.18 : 1;

  if (fx.p.dust > 0) {
    const sideCount = Math.max(1, fx.p.dust * 0.34) * n;
    const centerCount = Math.max(1, fx.p.dust * 0.28) * n;

    // Hanging central shadow-and-light plume rising slowly behind the collapsing stone.
    fx.sprites({
      name: 'dust',
      sprite: 'puff',
      at: breakAt + 0.04,
      count: centerCount,
      emit: 0.16,
      life: [dustLifeMin, dustLifeMax],
      from: { shape: 'box', w: 1.05 * S, h: 0.38 * S, at: [0, floorY + 0.38 * S] },
      dir: Math.PI / 2,
      spread: 1.4,
      speed: [0.6 * S, 1.5 * S],
      drag: 2.1,
      gravity: -0.32 * S,
      size: [0.42 * puffS * softBoost, 0.68 * puffS * softBoost],
      sizeOver: dustSizeCurve,
      rot: [0, TAU],
      spin: [-0.8, 0.8],
      wobble: { amp: 0.06 * S, freq: 1.1 },
      color: tint ? ['accent', 'primary', 'secondary'] : ['light', 'core', 'dark', 'dark'],
      alpha: soft ? 0.74 : 1,
      alphaOver: dustAlphaCurve,
      glow: soft ? 0.1 : 0.02,
    });

    // Floor-rolling billows to the left and right.
    for (const side of [-1, 1] as const) {
      fx.sprites({
        name: 'dust',
        sprite: 'puff',
        at: breakAt + 0.02,
        count: sideCount,
        emit: 0.14,
        life: [dustLifeMin, dustLifeMax],
        from: { shape: 'box', w: 0.48 * S, h: 0.26 * S, at: [side * 0.24 * S, floorY + 0.22 * S] },
        dir: side > 0 ? 0.2 : Math.PI - 0.2,
        spread: 0.5,
        speed: rollSpeed,
        drag: 2.8,
        gravity: -0.36 * S,
        size: [0.36 * puffS * softBoost, 0.58 * puffS * softBoost],
        sizeOver: dustSizeCurve,
        rot: [0, TAU],
        spin: [-1.4, 1.4],
        wobble: { amp: 0.05 * S, freq: 1.4 },
        color: tint ? ['primary', 'accent', 'secondary'] : ['light', 'core', 'dark'],
        alpha: soft ? 0.78 : 1,
        alphaOver: dustAlphaCurve,
        glow: soft ? 0.12 : 0.02,
      });
    }
  }

  // ---- 2. Compact horizontal floor impact ring right where the heavy stone slams down.
  const impactDur = Math.min(0.28, DURATION - breakAt - 0.18);
  fx.shape(ring, {
    name: 'impact',
    space: 'ground',
    at: breakAt + 0.02,
    dur: impactDur,
    pos: [0, floorY],
    size: [1.5 * S * dustSpread, 0.52 * S * dustSpread],
    color: 'primary',
    color2: 'core',
    alpha: soft ? fall(0.18, ease.out) : 1,
    glow: soft ? 0.55 : 0.08,
    p: {
      radius: ramp(0.18, 0.86, ease.outCubic),
      width: ramp(0.22, 0, ease.out),
      bloom: soft ? 0.45 : 0,
    },
  });

  // ---- 3. Fracture cracks shooting across the stone block before it breaks apart.
  // Reaches quickly via outExpo so even the opening frame shows sharp jagged fissures across the stone.
  const crackLayerDur = crackDur + 0.06;
  const splitU = crackDur / crackLayerDur;
  const crackW = (0.064 + 0.016 * (fx.look.chunk - 1)) * (calm ? 0.92 : 1);
  fx.shape(stoneCracks, {
    name: 'cracks',
    at: 0,
    dur: crackLayerDur,
    pos: [0, blockY],
    size: 1.28 * S * Math.min(1.25, 0.82 + 0.18 * k),
    color: 'core',
    color2: 'primary',
    color3: 'secondary',
    alpha: soft ? keys([0, 0.95], [splitU, 1], [1, 0]) : 1,
    glow: soft ? 0.72 : 0.1,
    p: {
      reach: (u) => ease.outExpo(Math.min(1, 0.18 + 0.82 * (u / Math.max(0.05, splitU)))),
      width: keys([0, crackW * 0.65], [splitU * 0.6, crackW], [splitU, crackW * 1.2], [1, 0]),
      rays: 6,
      split: calm ? 0.25 : keys([0, 0], [splitU * 0.65, 0.25], [splitU, 1], [1, 1]),
      plate: soft ? 0.72 : 1,
      bloom: soft ? 0.7 : 0,
    },
  });

  // ---- 4. Heavy stone chunks (drawn ON TOP of back dust): drop almost straight down from the fractured block,
  // bounce once heavily, tumble only a short way, then crumble away cleanly before the effect ends.
  const chunkSeed = fx.rand.int(0x7fffffff);
  const chunkAvail = Math.max(0.55, DURATION - breakAt - 0.12);
  const chunkCount = Math.max(1, Math.round(fx.p.chunks));

  fx.sim<ChunkState>({
    name: 'chunks',
    at: Math.max(0, breakAt - 1 / 60),
    init: () => ({ rng: new Rng(chunkSeed), items: [], spawned: false }),
    step(state, dt, _t, _rng, io) {
      if (!state.spawned) {
        state.spawned = true;
        const rng = state.rng;
        const count = Math.max(1, Math.round(chunkCount * io.intensity * io.density));
        const tones: readonly Role[] = ['primary', 'secondary', 'primary', 'accent'];
        for (let i = 0; i < count; i += 1) {
          // Stratify across the stone block silhouette so chunks separate cleanly without piling into one lump.
          const frac = count > 1 ? i / (count - 1) : 0.5;
          const col = (frac - 0.5) * 2 + rng.range(-0.2, 0.2);
          const row = ((i % 3) / 2) * 0.9 + rng.range(-0.1, 0.12);
          const x = col * 0.5 * S;
          const y = blockY + (row - 0.38) * 0.92 * S;
          // Heavy chunks drop almost straight down: small outward separation proportional to their side.
          const vx = (col * rng.range(0.38, 0.85) + rng.range(-0.16, 0.16)) * S * tumbleScale;
          const vy = (rng.range(-0.2, 0.8) + row * 0.42) * S * (calm ? 0.65 : 1);
          const size = rng.range(0.23, 0.35) * S * fx.p.chunkSize * chunkComp * (soft ? 1.15 : 1);
          const life = chunkAvail * rng.range(0.75, 0.98);
          const tone = tones[i % tones.length]!;
          state.items.push({
            x,
            y,
            vx,
            vy,
            rot: rng.angle(),
            omega: (col >= 0 ? -1 : 1) * rng.range(1.5, 3.5) * (calm ? 0.45 : 1),
            size,
            aspect: rng.range(1.04, 1.38),
            age: 0,
            life,
            bounces: 0,
            r: rng.next(),
            sprite: i % 2 === 0 ? 'square' : 'shard',
            tone,
            shade: tone === 'secondary' ? 'primary' : 'secondary',
            highlight: tone === 'secondary' ? 'primary' : 'core',
          });
        }
      }

      const g = 14.5 * S * io.gravity;
      for (let i = state.items.length - 1; i >= 0; i -= 1) {
        const c = state.items[i]!;
        c.age += dt;
        if (c.age >= c.life) {
          state.items.splice(i, 1);
        } else {
          c.vx += io.wind * dt;
          c.vy -= g * dt;

          if (Math.abs(io.gravity) <= 0.05) {
            const drag = Math.max(0, 1 - 3.8 * dt);
            c.vx *= drag;
            c.vy *= drag;
            c.omega *= Math.max(0, 1 - 4.2 * dt);
          }

          c.x += c.vx * dt;
          c.y += c.vy * dt;
          c.rot += c.omega * dt;

          if (io.gravity > 0.05) {
            const restY = (io.floor?.y ?? floorY) + c.size * 0.56 * fx.look.chunk;
            if (c.y <= restY && c.vy < 0) {
              c.y = restY;
              if (c.bounces < 2 && Math.abs(c.vy) > 1.15 * S) {
                // Heavy stone bounce: low restitution, quick energy loss, short tumble.
                c.vy = -c.vy * (io.floor?.bounce ?? (calm ? 0.14 : 0.18 + 0.08 * c.r));
                c.vx *= 1 - (io.floor?.friction ?? 0.5);
                c.omega *= 0.45;
                c.bounces += 1;
              } else {
                c.vy = 0;
                c.vx *= Math.max(0, 1 - 10 * dt);
                c.omega *= Math.max(0, 1 - 12 * dt);
              }
            }
          }
        }
      }
    },
    draw(state, pen) {
      for (const c of state.items) {
        const remain = c.life - c.age;
        const shrink = remain < 0.22 ? ease.out(Math.max(0, remain / 0.22)) : 1;
        const popIn = Math.min(1, c.age / 0.04);
        const sz = c.size * shrink * (0.75 + 0.25 * popIn);
        if (sz > 0.004) {
          if (soft) {
            // Soft-light themes: opaque shadowed rock mass first so each boulder has solid angular weight,
            // layered with a lit rock face and crisp fractured top edge.
            pen.mark({
              x: c.x,
              y: c.y,
              size: sz,
              aspect: c.aspect,
              rot: c.rot,
              sprite: c.sprite,
              color: c.shade,
              alpha: 0.95,
              glow: 0.08,
              rand: c.r,
            });
            pen.mark({
              x: c.x,
              y: c.y,
              size: sz * 0.72,
              aspect: c.aspect * 0.92,
              rot: c.rot + 0.12,
              sprite: c.sprite,
              color: c.tone,
              alpha: 0.95,
              glow: 0.34,
              rand: c.r,
            });
            const off = c.size * 0.16;
            pen.mark({
              x: c.x - Math.sin(c.rot) * off,
              y: c.y + Math.cos(c.rot) * off,
              size: sz * 0.34,
              aspect: c.aspect * 0.8,
              rot: c.rot + 0.28,
              sprite: 'shard',
              color: c.highlight,
              alpha: 0.9,
              glow: 0.72,
              rand: c.r,
            });
          } else {
            // Flat themes: solid inked stone block, plus an inner chiseled facet on non-pixel themes.
            pen.mark({
              x: c.x,
              y: c.y,
              size: sz,
              aspect: c.aspect,
              rot: c.rot,
              sprite: c.sprite,
              color: c.tone,
              alpha: 1,
              glow: 0.04,
              rand: c.r,
            });
            if (!pixel && sz > 0.07) {
              const off = c.size * 0.17;
              pen.mark({
                x: c.x - Math.sin(c.rot) * off,
                y: c.y + Math.cos(c.rot) * off,
                size: sz * 0.48,
                aspect: c.aspect * 0.85,
                rot: c.rot + 0.28,
                sprite: 'shard',
                color: c.highlight,
                alpha: 1,
                glow: 0.06,
                rand: c.r,
              });
            }
          }
        }
      }
    },
  });

  // ---- 5. Small pebbles skipping visibly outward along the floor past the heavy rubble + falling grit spray.
  if (fx.p.pebbles > 0) {
    const pebbleSeed = fx.rand.int(0x7fffffff);
    const pebbleAvail = Math.max(0.45, DURATION - breakAt - 0.18);
    const simPebbles = Math.max(1, Math.round(fx.p.pebbles * 0.65));

    fx.sim<PebbleState>({
      name: 'pebbles',
      at: Math.max(0, breakAt - 1 / 60),
      init: () => ({ rng: new Rng(pebbleSeed), items: [], spawned: false }),
      step(state, dt, _t, _rng, io) {
        if (!state.spawned) {
          state.spawned = true;
          const rng = state.rng;
          const count = Math.max(1, Math.round(simPebbles * io.intensity * io.density));
          const tones: readonly Role[] = ['primary', 'secondary', 'accent', 'core'];
          for (let i = 0; i < count; i += 1) {
            const side = i % 2 === 0 ? 1 : -1;
            const x = side * rng.range(0.14, 0.54) * S;
            const y = blockY + rng.range(-0.46, 0.34) * S;
            // Pebbles skip clearly further outward than the heavy chunks.
            const vx = side * rng.range(1.5, 3.05) * S * tumbleScale;
            const vy = rng.range(0.6, 2.25) * S * (calm ? 0.6 : 1);
            state.items.push({
              x,
              y,
              vx,
              vy,
              rot: rng.angle(),
              omega: -side * rng.range(5, 11) * (calm ? 0.5 : 1),
              size: rng.range(0.07, 0.115) * S * chunkComp,
              aspect: rng.range(1.0, 1.42),
              age: 0,
              life: pebbleAvail * rng.range(0.6, 0.96),
              r: rng.next(),
              tone: tones[i % tones.length]!,
            });
          }
        }

        const g = 14.5 * S * io.gravity;
        for (let i = state.items.length - 1; i >= 0; i -= 1) {
          const p = state.items[i]!;
          p.age += dt;
          if (p.age >= p.life) {
            state.items.splice(i, 1);
          } else {
            // Light grit sheds speed in flight and loses more on each bounce.
            p.vx = (p.vx + io.wind * dt) * Math.exp(-1.35 * dt);
            p.vy -= g * dt;
            if (Math.abs(io.gravity) <= 0.05) {
              const drag = Math.max(0, 1 - 3.2 * dt);
              p.vx *= drag;
              p.vy *= drag;
              p.omega *= Math.max(0, 1 - 4 * dt);
            }
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.rot += p.omega * dt;

            if (io.gravity > 0.05) {
              const restY = (io.floor?.y ?? floorY) + p.size * 0.55 * fx.look.chunk;
              if (p.y <= restY && p.vy < 0) {
                p.y = restY;
                if (Math.abs(p.vy) > 0.7 * S) {
                  p.vy = -p.vy * (io.floor?.bounce ?? (calm ? 0.25 : 0.44 + 0.12 * p.r));
                  p.vx *= 1 - (io.floor?.friction ?? 0.24);
                  p.omega *= 0.72;
                } else {
                  p.vy = 0;
                  p.vx *= Math.max(0, 1 - 8 * dt);
                  p.omega *= Math.max(0, 1 - 10 * dt);
                }
              }
            }
          }
        }
      },
      draw(state, pen) {
        for (const p of state.items) {
          const remain = p.life - p.age;
          const shrink = remain < 0.16 ? ease.out(Math.max(0, remain / 0.16)) : 1;
          const sz = p.size * shrink;
          if (sz > 0.004) {
            pen.mark({
              x: p.x,
              y: p.y,
              size: sz,
              aspect: p.aspect,
              rot: p.rot,
              sprite: 'shard',
              color: p.tone,
              alpha: 1,
              glow: soft ? 0.42 : 0.05,
              rand: p.r,
            });
          }
        }
      },
    });

    // Fine stone grit spilling outward at the fracture moment under real gravity.
    fx.sprites({
      name: 'pebbles',
      sprite: 'shard',
      at: breakAt,
      count: Math.max(2, fx.p.pebbles * 0.65) * n,
      emit: 0.07,
      life: [0.24, Math.min(0.55, pebbleAvail)],
      from: { shape: 'box', w: 0.9 * S, h: 0.7 * S, at: [0, blockY] },
      dir: Math.PI / 2,
      spread: 2.35,
      speed: [1.2 * S * tumbleScale, 2.85 * S * tumbleScale],
      drag: 1.4,
      gravity: 11.5 * S,
      size: [0.058, 0.092],
      aspect: [1.0, 1.45],
      rot: [0, TAU],
      spin: [-6, 6],
      sizeOver: keys([0, 0.85], [0.7, 1], [1, 0]),
      alphaOver: fade(0.04, 0.28),
      color: ['core', 'primary', 'secondary'],
      glow: soft ? 0.45 : 0.08,
    });
  }

  // ---- 6. Low foreground floor-skimming dust puffs rolling past the outer edges of the rubble.
  if (fx.p.dust > 0) {
    const frontCount = Math.max(1, fx.p.dust * 0.12) * n;
    const frontSpeed: readonly [number, number] = [1.85 * S * dustSpread * (calm ? 0.65 : 1), 3.4 * S * dustSpread * (calm ? 0.65 : 1)];
    for (const side of [-1, 1] as const) {
      fx.sprites({
        name: 'dust',
        sprite: 'puff',
        at: breakAt + 0.05,
        count: frontCount,
        emit: 0.12,
        life: [dustLifeMin * 0.8, dustLifeMax * 0.88],
        from: { shape: 'box', w: 0.35 * S, h: 0.16 * S, at: [side * 0.48 * S, floorY + 0.08 * S] },
        dir: side > 0 ? 0.12 : Math.PI - 0.12,
        spread: 0.36,
        speed: frontSpeed,
        drag: 3.0,
        gravity: -0.22 * S,
        size: [0.22 * puffS * softBoost, 0.38 * puffS * softBoost],
        sizeOver: dustSizeCurve,
        rot: [0, TAU],
        spin: [-1.8, 1.8],
        color: tint ? ['accent', 'secondary'] : ['core', 'dark'],
        alpha: soft ? 0.6 : 1,
        alphaOver: dustAlphaCurve,
        glow: soft ? 0.08 : 0.02,
      });
    }
  }

  // ---- 7. Brief fracture light, firm camera shake and deep thud.
  fx.light({
    name: 'light',
    at: 0,
    dur: crackDur + 0.22,
    pos: [0, blockY],
    color: 'primary',
    intensity: keys([0, 0.35], [0.45, 1.25], [1, 0]),
    radius: 3.6 * S,
  });

  fx.feel(calm ? { at: breakAt, hitstop: 40 } : { at: breakAt, shake: 0.48, hitstop: 45, zoom: 0.025 });
  fx.sound('hit', { at: 0.01, pitch: 1.35, volume: 0.45 });
  fx.sound('heavy', { at: breakAt, pitch: 0.65, volume: 0.95 });
  fx.sound('hit', { at: Math.min(DURATION - 0.15, breakAt + 0.24), pitch: 0.72, volume: 0.42 });
}

export default defineEffect({
  id: 'destruction.stone-crumble',
  title: 'Stone crumble',
  category: 'destruction',
  use: 'A stone block, pillar or statue cracks apart and collapses into heavy rubble and floor-rolling dust. Play it at the centre of the breaking stone.',
  find: {
    en: ['stone crumble', 'rock break', 'stone break', 'pillar collapse', 'statue shatter', 'rubble', 'masonry break', 'boulder crumble', 'wall crumble'],
    zh: ['石块崩塌', '岩石破碎', '碎石', '石柱坍塌', '雕像碎裂', '瓦砾'],
  },
  events: ['break.stone'],
  timing: 'once',
  duration: DURATION,
  extent: 2.4,
  center: [0, 0.02],
  // Allow for the longest skips when size and tumble are raised together.
  extentMax: 7.6,
  elemental: true,
  params: {
    chunks: { default: 7, min: 3, max: 16, about: 'How many heavy stone chunks the block breaks into.' },
    size: { default: 1, min: 0.5, max: 2, about: 'Scale of the stone block, chunks and collapse area; 1 suits a character-sized block.' },
    dust: { default: 16, min: 0, max: 36, about: 'How many puffs make the floor-rolling dust cloud; 0 leaves dry rubble.' },
    crackTime: { default: 0.1, min: 0.06, max: 0.28, about: 'Seconds the cracks shoot across the stone before it breaks apart.' },
    chunkSize: { default: 1, min: 0.5, max: 1.7, about: 'Relative heft of each falling stone chunk: 0.5 small masonry blocks, 1.7 massive boulders.' },
    pebbles: { default: 14, min: 0, max: 32, about: 'How many small pebbles and grit chips spill and skip outward along the floor, 0 for none.' },
    tumble: { default: 1, min: 0.2, max: 2.2, about: 'How far the chunks and pebbles bounce and roll outward: 0.2 drops almost straight down, 2.2 scatters wider.' },
    dustSpread: { default: 1, min: 0.4, max: 2, about: 'How far the thick dust cloud rolls outward along the floor.' },
  },
  variants: {
    sandstone: {
      about: 'A crumbling desert sandstone pillar: warm ochre chunks engulfed in a wide, billowing dust cloud and heavy grit.',
      colors: ['#e0a96d', '#8c5a2b', '#f7dfb8', '#fff5e0'],
      params: { dust: 30, dustSpread: 1.6, pebbles: 24, tumble: 1.2 },
    },
    obsidian: {
      about: 'A fractured volcanic glass monolith: slower glowing fissures shattering into many sharp violet chunks with faint dust.',
      colors: ['#6b4ce6', '#261447', '#b89eff', '#efe8ff'],
      params: { crackTime: 0.22, chunks: 12, chunkSize: 0.75, dust: 4, tumble: 1.7 },
      parts: { dust: { opacity: 0.45 } },
    },
    boulder: {
      about: 'A massive temple block collapsing straight down: fewer, huge boulders with a deep thud and heavy camera shake.',
      params: { size: 1.5, chunks: 5, chunkSize: 1.55, tumble: 0.45, dust: 24 },
      shake: 1.6,
      pitch: 0.75,
    },
    ruin: {
      about: 'Ancient mossy temple stone giving way slowly: jade-tinted rubble with light dust and no ground impact ring.',
      colors: ['#67b87a', '#2c5c3e', '#c6f0b4', '#eefce6'],
      speed: 0.8,
      params: { chunks: 9, dust: 10, pebbles: 20 },
      parts: { impact: { off: true } },
    },
  },
  build(fx) {
    crumble(fx, false);
  },
  reduced(fx) {
    crumble(fx, true);
  },
});
