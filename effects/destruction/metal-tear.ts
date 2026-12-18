import { bump, defineEffect, ease, fall, keys, Rng } from '../../core/index.ts';
import type { Fx, Pen, Role, SimIo } from '../../core/index.ts';
import { metalHeat, metalPeel, metalSplit } from '../../shapes/metal-tear.ts';

type Params = 'tearLength' | 'tearWidth' | 'jagged' | 'sparks' | 'sparkSpeed' | 'rivets' | 'heat' | 'shavings';

const DURATION = 0.8;

interface Rivet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  spin: number;
  size: number;
  delay: number;
  life: number;
  age: number;
  bounces: number;
  flash: number;
  pingX: number;
  pingY: number;
  r: number;
}

interface RivetState {
  rivets: Rivet[];
}

/** Shared builder for full and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const len = fx.p.tearLength;
  const halfLen = len * 0.5;
  const w = Math.min(fx.p.tearWidth, len * 0.66);
  const jag = fx.p.jagged;
  const heat = fx.p.heat;
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  // One shared per-play seed aligns split, peel and hotEdge along the exact same jagged rip.
  const tearSeed = fx.rand.next();

  // Quad dimensions in effect units, with room for the jagged rip, outward-curling foil flaps and soft halo.
  const quadH = halfLen * 1.15 * k;
  const quadW = Math.max(1.05, w * 1.75 + 0.14 * jag) * k;
  const lenUv = (halfLen * k) / Math.max(quadH, 0.1);
  const openUv = Math.min(0.28, (w * 0.3 * k) / Math.max(quadW, 0.1));
  const curlUv = Math.min(0.56, (w * 0.72 * k) / Math.max(quadW, 0.1));

  // Rip snaps open along y (starting narrow at 0.01 s so the opening reads dynamically), curls back like peeled foil,
  // cools to dark, then cleanly closes before 0.8 s. Flat themes keep alpha at 1 and collapse geometrically.
  const bodyDur = flat ? 0.69 : 0.75;
  const lenCurve = (u: number): number => {
    if (u < 0.16) return lenUv * (0.28 + 0.72 * ease.outCubic(u / 0.16));
    if (flat && u > 0.75) return lenUv * Math.max(0, 1 - ease.in((u - 0.75) / 0.21));
    return lenUv;
  };
  const openCurve = (u: number): number => {
    if (u < 0.2) return openUv * (0.08 + 0.92 * ease.outCubic(u / 0.2));
    if (u < 0.71) return openUv;
    return openUv * Math.max(0, 1 - ease.in((u - 0.71) / 0.24));
  };
  const curlCurve = (u: number): number => {
    if (u < 0.24) return curlUv * (0.1 + 0.9 * (calm ? ease.outCubic(u / 0.24) : ease.outBack(u / 0.24) * 0.96));
    if (u < 0.71) return curlUv * 0.96;
    return curlUv * 0.96 * Math.max(0, 1 - ease.in((u - 0.71) / 0.24));
  };
  const bodyAlpha = flat ? 1 : keys([0, 0.85], [0.06, 1], [0.74, 0.95], [0.96, 0]);
  const baseParams = { len: lenCurve, open: openCurve, curl: curlCurve, jag, seed: tearSeed };

  // 1. The dark jagged opening ripped through the metal sheet.
  fx.shape(metalSplit, {
    name: 'split', dur: bodyDur, size: [quadW, quadH],
    color: 'secondary', color2: 'ink', color3: 'primary',
    alpha: bodyAlpha, glow: 0, p: baseParams,
  });

  // 2. The two jagged peeling, curling foil edges rolling back on left and right.
  const sheenCurve = keys([0, 1], [0.35, 0.98], [0.75, 0.68], [1, 0.35]);
  fx.shape(metalPeel, {
    name: 'peel', dur: bodyDur, size: [quadW, quadH],
    color: 'primary', color2: 'secondary', color3: 'accent',
    alpha: bodyAlpha, glow: flat ? 0 : 0.7,
    p: { ...baseParams, sheen: sheenCurve },
  });

  // 3. The hot sheared rim: glows brightly along the jagged tear, then cools to dark well before the end.
  const heatDur = 0.48;
  const heatWidthUv = Math.min(0.14, (0.036 + 0.034 * heat) * (flat ? 1.15 : 1));
  const heatRatio = heatDur / bodyDur;
  fx.shape(metalHeat, {
    name: 'hotEdge', dur: heatDur, size: [quadW, quadH],
    color: 'accent', color2: 'core', color3: 'secondary',
    alpha: flat ? 1 : keys([0, 0.9], [0.1, 1], [0.52, 0.7], [0.95, 0]),
    glow: flat ? 0 : 0.95,
    p: {
      len: (u: number): number => lenCurve(u * heatRatio),
      open: (u: number): number => openCurve(u * heatRatio),
      curl: (u: number): number => curlCurve(u * heatRatio),
      jag,
      seed: tearSeed,
      width: (u: number): number => {
        if (u < 0.14) return heatWidthUv * (0.45 + 0.55 * ease.outCubic(u / 0.14));
        return heatWidthUv * Math.max(0, 1 - ease.out((u - 0.14) / 0.82));
      },
      heat: keys([0, 1], [0.22, 1], [0.6, 0.35], [0.92, 0]),
    },
  });

  // 4. Fierce spray of bright sparks bursting outward from both sides of the jagged vertical tear.
  if (fx.p.sparks >= 1) {
    const sparkTotal = Math.round(fx.p.sparks * fx.intensity);
    const leftCount = Math.ceil(sparkTotal * 0.5);
    const rightCount = Math.floor(sparkTotal * 0.5);
    const topSpeed = fx.p.sparkSpeed * (calm ? 0.52 : 1);
    const lowSpeed = topSpeed * 0.42;
    const sparkLine = { shape: 'line' as const, from: [0, -halfLen * 0.84] as const, to: [0, halfLen * 0.84] as const };
    const sparkCommon = {
      name: 'sparks', sprite: 'spark' as const, at: 0.015, emit: calm ? 0.1 : 0.075, life: [0.22, 0.48] as const,
      from: sparkLine, spread: calm ? 1.05 : 1.45, speed: [lowSpeed, topSpeed] as const,
      drag: calm ? 4.2 : 3.2, gravity: calm ? 6 : 11,
      size: [0.06, 0.095] as const, aspect: pix ? [1.7, 2.8] as const : [2.8, 5.2] as const,
      sizeOver: pix ? keys([0, 0.9], [0.68, 0.9], [1, 0]) : fall(0.35),
      alphaOver: pix ? undefined : fall(0.45),
      color: ['core', 'accent', 'primary', 'secondary'] as readonly Role[],
      glow: flat ? 0 : 1,
    };
    if (rightCount > 0) fx.sprites({ ...sparkCommon, count: rightCount, dir: 0.28 });
    if (leftCount > 0) fx.sprites({ ...sparkCommon, count: leftCount, dir: Math.PI - 0.28 });
  }

  // 5. Jagged metal shavings sheared off along the tear, tumbling under real gravity.
  if (fx.p.shavings >= 1) {
    const shaveCount = Math.round(fx.p.shavings * fx.intensity);
    fx.sprites({
      name: 'shavings', sprite: 'shard', at: 0.02, count: shaveCount, emit: 0.06, life: [0.28, 0.54],
      from: { shape: 'line', from: [0, -halfLen * 0.78], to: [0, halfLen * 0.78] },
      spread: 6.28, speed: calm ? [1.2, 2.6] : [2.2, 4.8], drag: 2.0, gravity: calm ? 6.5 : 12,
      size: [0.072, 0.12], aspect: [1.3, 2.2], rot: [0, 6.28], spin: calm ? [-3, 3] : [-11, 11],
      sizeOver: pix ? keys([0, 1], [0.72, 0.85], [1, 0]) : keys([0, 0.95], [0.68, 0.95], [1, 0]),
      alphaOver: pix ? undefined : fall(0.6),
      color: ['primary', 'secondary'], glow: 0,
    });
  }

  // 6. Three or four bolts and rivets pop off from the torn edges and bounce visibly on the floor.
  if (fx.p.rivets >= 1) {
    const simSeed = fx.rand.int(0x7fffffff);
    const defaultFloorY = -halfLen * k * 0.92 - 0.14;
    const rivetGravity = calm ? 13 : 27;
    const init = (): RivetState => ({ rivets: [] });

    const ensureInit = (s: RivetState, io: SimIo): void => {
      if (s.rivets.length > 0) return;
      const rng = new Rng(simSeed);
      const count = Math.max(1, Math.round(fx.p.rivets * io.intensity * io.density));
      const floorY = io.floor ? io.floor.y : defaultFloorY;
      for (let i = 0; i < count; i += 1) {
        const side = i % 2 === 0 ? 1 : -1;
        const frac = (i + 0.5) / count;
        const rawY = (-0.52 + 1.04 * frac) * halfLen * k + rng.range(-0.07, 0.07);
        const y = Math.max(floorY + 0.2, rawY);
        const x = side * (w * 0.45 * k + rng.range(0.05, 0.15));
        const vx = side * rng.range(calm ? 1.2 : 1.9, calm ? 2.2 : 3.3);
        const vy = rng.range(calm ? 1.5 : 2.3, calm ? 2.6 : 3.9);
        s.rivets.push({
          x, y, vx, vy,
          rot: rng.angle(),
          spin: side * rng.range(calm ? 5 : 10, calm ? 9 : 18),
          size: rng.range(0.095, 0.125),
          delay: rng.range(0.005, 0.04),
          life: rng.range(0.58, 0.65),
          age: 0,
          bounces: 0,
          flash: 0,
          pingX: x,
          pingY: floorY,
          r: rng.next(),
        });
      }
    };

    const step = (s: RivetState, dt: number, io: SimIo): void => {
      ensureInit(s, io);
      const floorY = io.floor ? io.floor.y : defaultFloorY;
      const bounce = io.floor ? io.floor.bounce : 0.58;
      const friction = io.floor ? io.floor.friction : 0.18;
      const grav = rivetGravity * io.gravity;

      for (let i = 0; i < s.rivets.length; i += 1) {
        const rv = s.rivets[i]!;
        rv.age += dt;
        if (rv.age > rv.delay && rv.age < rv.delay + rv.life) {
          rv.vx += io.wind * dt;
          rv.vy -= grav * dt;
          rv.vx *= 1 - 0.32 * dt;
          rv.x += rv.vx * dt;
          rv.y += rv.vy * dt;
          rv.rot += rv.spin * dt;
          if (rv.flash > 0) rv.flash = Math.max(0, rv.flash - dt);

          // Bounce on floor when falling downward (only when gravity pulls downward or game gave an explicit floor).
          if ((io.floor || io.gravity > 0.05) && rv.y < floorY) {
            rv.y = floorY;
            if (rv.vy < -0.5) {
              rv.vy = -rv.vy * bounce;
              rv.vx *= 1 - friction;
              rv.spin *= 0.65;
              rv.bounces += 1;
              rv.flash = 0.09;
              rv.pingX = rv.x;
              rv.pingY = floorY;
            } else {
              rv.vy = 0;
              rv.vx *= 1 - Math.min(0.85, 6 * dt);
              rv.spin *= 1 - Math.min(0.85, 8 * dt);
            }
          }
        }
      }
    };

    const draw = (s: RivetState, pen: Pen, _t: number, io: SimIo): void => {
      const floorY = io.floor ? io.floor.y : -Infinity;
      for (let i = 0; i < s.rivets.length; i += 1) {
        const rv = s.rivets[i]!;
        const local = rv.age - rv.delay;
        if (local > 0 && local < rv.life) {
          const u = local / rv.life;
          const shrink = u < 0.72 ? 1 : Math.max(0, 1 - (u - 0.72) / 0.28);
          const alpha = flat ? 1 : u < 0.72 ? 1 : Math.max(0, 1 - (u - 0.72) / 0.28);
          const sz = rv.size * shrink;
          const drawY = Math.max(floorY, rv.y);
          if (sz > 0.018) {
            // Chunky square bolt/rivet head with a centered metallic cap glint (reads as a bolt, not a triangle shard).
            pen.mark({
              x: rv.x, y: drawY, size: sz, aspect: 1.15, rot: rv.rot,
              sprite: 'square', color: 'secondary', alpha, glow: soft ? 0.55 : 0, rand: rv.r,
            });
            if (!pix) {
              pen.mark({
                x: rv.x, y: drawY, size: sz * 0.44, rot: rv.rot,
                sprite: 'disc', color: rv.bounces === 0 ? 'core' : 'primary', alpha, glow: soft ? 0.75 : 0, rand: rv.r,
              });
            }
            // Crisp metallic clink spark right where the rivet hits and bounces on the floor.
            if (rv.flash > 0) {
              const fu = rv.flash / 0.09;
              const pingY = Math.max(floorY, rv.pingY);
              pen.mark({
                x: rv.pingX, y: pingY, size: sz * (1.35 + 0.65 * (1 - fu)) * (flat ? fu : 1),
                sprite: 'flare', color: 'accent', alpha: flat ? 1 : fu, glow: flat ? 0 : 1, rand: rv.r,
              });
            }
          }
        }
      }
    };

    fx.sim<RivetState>({
      name: 'rivets',
      init,
      step: (s, dt, _t, _rng, io) => step(s, dt, io),
      draw: (s, pen, t, io) => draw(s, pen, t, io),
    });
  }

  // 7. Short burst of light from the hot torn edge.
  fx.light({
    name: 'light', dur: 0.36, color: 'accent',
    intensity: calm ? bump(0.25) : keys([0, 0.5], [0.08, 2.1], [0.45, 0.8], [1, 0]),
    radius: (len + w) * 2.1,
  });

  // Camera crunch feel & metallic tear audio.
  fx.feel(calm ? { hitstop: 40 } : { shake: 0.32, hitstop: 45, zoom: 0.025 });
  fx.sound('heavy', { at: 0, volume: 0.9, pitch: 0.85 });
  fx.sound('slash', { at: 0.03, volume: 0.55, pitch: 0.72 });
  if (fx.p.rivets >= 1) {
    fx.sound('pop', { at: 0.07, volume: 0.45, pitch: 1.25 });
    fx.sound('hit', { at: 0.34, volume: 0.32, pitch: 1.55 });
  }
}

export default defineEffect({
  id: 'destruction.metal-tear',
  title: 'Metal tear',
  category: 'destruction',
  kind: 'peel', objects: [],
  use: 'Sheet metal, a ship hull or a steel door is ripped open. Place it on the seam where the metal tears along y.',
  find: {
    en: ['metal tear', 'rip metal', 'hull breach', 'sheet metal', 'steel door', 'torn metal', 'peeled metal', 'rivets', 'shred metal'],
    zh: ['金属撕裂', '钢板撕裂', '船体破损', '铁门破开', '铆钉弹飞', '撕裂金属'],
  },
  events: [],
  timing: 'once',
  duration: DURATION,
  extent: 2.5,
  // At tearLength 3.6, tearWidth 1.35 and sparkSpeed 17 the sparks reach about 3.8 units.
  extentMax: 4.2,
  elemental: true,
  params: {
    tearLength: { default: 2.3, min: 1.3, max: 3.6, about: 'Length of the jagged vertical tear along y, in units.' },
    tearWidth: { default: 0.96, min: 0.45, max: 1.35, about: 'How wide the split opens and how far its two foil edges curl back, in units.' },
    jagged: { default: 1.05, min: 0.25, max: 1.8, about: 'How sharp and ragged the sawtooth rip and peeled strips are.' },
    sparks: { default: 28, min: 0, max: 60, about: 'Number of bright sparks bursting from both sides of the tear; 0 for none.' },
    sparkSpeed: { default: 10.5, min: 4.5, max: 17, about: 'Top speed of the spark spray in units per second; faster sparks arc further.' },
    rivets: { default: 4, min: 0, max: 10, about: 'Number of bolts and rivets that pop off the torn edges and bounce on the floor; 0 for none.' },
    heat: { default: 1, min: 0.2, max: 1.8, about: 'Strength and thickness of the freshly sheared edge glow before it cools to dark.' },
    shavings: { default: 9, min: 0, max: 22, about: 'Number of jagged metal chips sheared off the rip; 0 for none.' },
  },
  variants: {
    breach: {
      about: 'A heavy hull breach: a long, wide rip with thick peeling edges, flying rivets and a dense spray of fast sparks.',
      params: { tearLength: 3.1, tearWidth: 1.32, sparks: 48, sparkSpeed: 14, rivets: 8, shavings: 15 }, shake: 1.6,
    },
    coldRip: {
      about: 'A cold structural rip: jagged steel torn open in cool blue-silver with flaking chips and no hot shear glow.',
      colors: ['#8ab4d6', '#33485e', '#d6ecff'], params: { heat: 0.25, sparks: 8, shavings: 16 }, parts: { hotEdge: { off: true } },
    },
    plasmaCut: {
      about: 'A superheated plasma tear: searing magenta-cyan molten edges with intense glow and heavy sparks, without rivets.',
      colors: ['#ff4fd8', '#6a1bff', '#7af4ff'], params: { heat: 1.7, jagged: 0.45, sparks: 48, rivets: 0 }, parts: { rivets: { off: true } },
    },
    puncture: {
      about: 'A compact rivet-popping puncture: a short, tight split with bouncing bolts and a light spark burst.',
      scale: 0.72, params: { tearLength: 1.35, tearWidth: 0.55, sparks: 10, rivets: 6 },
    },
    corroded: {
      about: 'Rusted iron ripping apart: ragged sawtooth edges in burnt rust and amber with heavy flaking chips and slower sparks.',
      colors: ['#d97536', '#5e2c1c', '#ffd166'], speed: 0.85, params: { jagged: 1.7, shavings: 18, sparks: 12, sparkSpeed: 6.5 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
