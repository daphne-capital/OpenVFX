import { bump, defineEffect, ease, fade, fall, keys, lerp, ramp, Rng } from '../../core/index.ts';
import type { Fx, Pen, Role, SimIo } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param =
  | 'pebbleCount'
  | 'kickHeight'
  | 'kickReach'
  | 'bounce'
  | 'puffCount'
  | 'puffSize'
  | 'skidLength'
  | 'sparkCount';

/** Total play length in seconds: pebbles arc, bounce once, roll to a stop in a ring, then clear cleanly. */
const DURATION = 1;
/** Downward acceleration on kicked pebbles, in units per second squared, scaled by the game's gravity option. */
const GRAVITY = 28;
/** Fixed simulation step in seconds, matching the core's sim clock. */
const STEP = 1 / 60;
/** Time by which every pebble and bounce pop has finished shrinking away, leaving a clean final frame in all themes. */
const CLEAR = 0.9;

interface Pebble {
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  roadY: number;
  size: number;
  aspect: number;
  rot: number;
  spin: number;
  /** 0 = initial kick arc, 1 = single rebound hop, 2 = rolling to a stop on the road. */
  phase: number;
  bounceAge: number;
  delay: number;
  endAt: number;
  r: number;
}

interface BouncePop {
  x: number;
  y: number;
  age: number;
  life: number;
  size: number;
  r: number;
}

interface PebbleState {
  rng: Rng;
  spawned: boolean;
  pebbles: Pebble[];
  pops: BouncePop[];
  t: number;
}

/** Shared builder for full motion and reduced motion (`calm`). */
function make(fx: Fx<Param>, calm: boolean): void {
  const { pebbleCount, kickHeight, kickReach, bounce, puffCount, puffSize, skidLength, sparkCount } = fx.p;
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const onLight = fx.look.backdrop === 'light';

  // Hot highlight role helper: if a game recolours a specific part with its own colour, or over a light backdrop where
  // `core` turns dark ink-like, use the part's main role instead of `core` so the requested colour reads cleanly.
  const hotFor = (part: string, fallback: Role = 'primary'): Role =>
    fx.recoloured(part, true) || onLight ? fallback : 'core';

  // ---- 1. Twin heel-dig skid marks dragging along the road behind the planted heels.
  // Each ribbon zips forward rapidly as the heels bite in with a lively rubber chatter, holds briefly while the
  // smoke billows above, then thins to zero width so flat themes show zero grey streaks or pixel checkerboards.
  const skidDur = 0.6;
  const skidW = (flat ? 0.17 : 0.16) * k;
  const skidHead = ramp(0, 1, ease.outCubic);
  const skidTail = keys([0, 0], [0.54, 0], [1, 1]);
  const skidWidth = keys([0, skidW * 0.9], [0.46, skidW], [0.92, 0]);
  const skidTaper = (s: number): number => 0.3 + 0.7 * Math.sin(Math.min(1, s) * Math.PI * 0.8);
  const trackY = [0.06, -0.22] as const;
  const trackBias = [0.07, -0.05] as const;
  trackY.forEach((ty, idx) => {
    const wig = (idx === 0 ? 1 : -1) * (calm ? 0.015 : 0.055);
    const frontX = 0.28 + trackBias[idx]!;
    const backX = -skidLength + trackBias[idx]!;
    fx.ribbon({
      name: 'skidMarks',
      dur: skidDur,
      path: (s, u) => {
        const x = lerp(backX, frontX, s);
        const chatter = Math.sin(s * Math.PI * 4.5 + idx * 1.5) * wig * (1 - 0.45 * u);
        // Little upturned rubber skid-bite hook right where the heel stops.
        const bite = s > 0.8 ? 0.05 * ((s - 0.8) / 0.2) ** 2 : 0;
        return [x, ty + chatter + bite];
      },
      head: skidHead,
      tail: skidTail,
      width: skidWidth,
      taper: skidTaper,
      color: soft ? ['secondary', 'secondary', 'primary'] : 'secondary',
      alpha: flat ? 1 : fall(0.72),
      glow: soft ? 0.65 : 0,
      segments: 24,
    });
  });

  // ---- 2. Heel-plant bite pop: snappy comic starburst + oval ground-hugging squeak shock ring under the heels.
  const heelPos: readonly [number, number] = [0.22, -0.08];
  const popHot = hotFor('heelPop', 'primary');
  if (!calm) {
    fx.shape(burst, {
      name: 'heelPop',
      dur: 0.16,
      pos: heelPos,
      size: [ramp(0.26 * k, 0.78 * k, ease.outExpo), ramp(0.22 * k, 0.64 * k, ease.outExpo)],
      rot: fx.rand.range(-0.3, 0.3),
      color: 'primary',
      color2: popHot,
      alpha: flat ? 1 : fall(0.35),
      glow: 0.9,
      p: { spikes: 7, sharp: 1.9, inner: ramp(0.36, 0.12), jitter: 0.45 },
    });
  }
  if (soft) {
    fx.shape(glow, {
      name: 'heelPop',
      dur: calm ? 0.28 : 0.2,
      pos: heelPos,
      size: [ramp(0.45 * k, 1.0 * k, ease.outCubic), ramp(0.35 * k, 0.72 * k, ease.outCubic)],
      color: 'primary',
      color2: popHot,
      alpha: keys([0, calm ? 0.35 : 0], [0.15, calm ? 0.6 : 0.78], [1, 0]),
      glow: 0.9,
      p: { power: 1.7 },
    });
  }
  // Ground-hugging oval shockwave so it reads as a road skid ring even before a host applies side-view squash.
  if (flat) {
    fx.shape(solidRing, {
      name: 'heelPop',
      at: calm ? 0 : 0.02,
      dur: calm ? 0.34 : 0.26,
      space: 'ground',
      pos: [0.2, -0.1],
      size: [0.95 * k, 0.56 * k],
      color: 'primary',
      color2: popHot,
      glow: 0,
      p: { radius: ramp(0.22, 0.92, ease.outCubic), width: ramp(0.2 * Math.min(chunk, 1.35), 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'heelPop',
      at: calm ? 0 : 0.02,
      dur: calm ? 0.36 : 0.28,
      space: 'ground',
      pos: [0.2, -0.1],
      size: [1.05 * k, 0.62 * k],
      color: 'primary',
      color2: popHot,
      alpha: fall(0.24, ease.out),
      glow: 0.8,
      p: { radius: ramp(0.2, 0.92, ease.outCubic), width: ramp(0.18, 0.03, ease.out) },
    });
  }

  // ---- 3. Bouncy cartoon skid-stop smoke puffs: lush billowy clouds rising and bobbing off the braking heels.
  // Soft themes get slightly larger puffs so soft-edged clouds match flat themes' silhouette weight; pixel art keeps
  // puffs distinct and separated so overlapping discs do not merge into one blob. Flat puffs pop cleanly off at 62%
  // scale so no tiny ink crumbs or pixel specks remain.
  const themePuff = pixel ? 0.72 : soft ? 1.18 : 0.95;
  const pScale = (puffSize / Math.sqrt(chunk)) * themePuff * Math.sqrt(k);
  const puffOver = flat
    ? keys([0, 0.34], [0.16, 1.2], [0.34, 0.96], [0.62, 1.06], [0.8, 0.62], [0.805, 0])
    : keys([0, 0.28], [0.16, 1.22], [0.34, 0.96], [0.64, 1.12], [1, 0.36]);
  const puffAlpha = flat ? fade(0, 0) : keys([0, 0], [0.09, 0.96], [0.62, 0.86], [1, 0]);
  const puffHot = hotFor('smokePuffs', 'primary');
  const frontPuffs = Math.max(2, Math.round(puffCount * 0.6));
  const trailPuffs = Math.max(1, Math.round(puffCount * 0.4));
  // Soft-light puffs add up when dense or large; temper per-puff glow gently so heavy clouds keep rich colour.
  const puffGlow = soft ? 0.54 * Math.min(1, Math.sqrt(10 / Math.max(1, puffCount * puffSize))) : 0;

  // Front bouncy billow springing high and forward off the planted heels; finishes cleanly by ~0.68 s so the
  // settled pebble ring gets the final comic beat all to itself.
  fx.sprites({
    name: 'smokePuffs',
    sprite: 'puff',
    at: 0.02,
    count: frontPuffs * n,
    emit: calm ? 0.12 : 0.1,
    life: [0.42, 0.56],
    from: { shape: 'box', w: pixel ? 0.85 : 0.68, h: pixel ? 0.36 : 0.28, at: [0.18, 0.06] },
    dir: 0.88,
    spread: 1.5,
    speed: calm ? [0.7, 1.6] : pixel ? [2.1, 4.0] : [1.7, 3.7],
    drag: calm ? 2.4 : 3.3,
    gravity: calm ? -1.4 : -3.1,
    size: [0.32 * pScale, 0.52 * pScale],
    sizeOver: puffOver,
    rot: pixel ? 0 : [0, 6.28],
    spin: pixel ? 0 : [-1.4, 1.4],
    wobble: calm ? undefined : { amp: 0.06, freq: 2.3 },
    color: flat ? 'primary' : [puffHot, 'primary', 'primary'],
    alpha: flat ? 1 : 0.95,
    alphaOver: puffAlpha,
    glow: puffGlow,
  });

  // Trailing skid puffs rolling up along the twin heel tracks, painted in `secondary` for two-tone cartoon clouds.
  fx.sprites({
    name: 'smokePuffs',
    sprite: 'puff',
    at: 0.01,
    count: trailPuffs * n,
    emit: 0.11,
    life: [0.36, 0.5],
    from: { shape: 'line', from: [-skidLength * 0.8, -0.08], to: [0.14, -0.04] },
    dir: 1.6,
    spread: 1.2,
    speed: calm ? [0.5, 1.2] : pixel ? [1.3, 2.8] : [1.1, 2.5],
    drag: 3.0,
    gravity: calm ? -1.1 : -2.4,
    size: [0.24 * pScale, 0.4 * pScale],
    sizeOver: puffOver,
    rot: pixel ? 0 : [0, 6.28],
    spin: pixel ? 0 : [-1.1, 1.1],
    color: flat ? 'secondary' : ['primary', 'secondary', 'secondary'],
    alpha: flat ? 1 : 0.92,
    alphaOver: puffAlpha,
    glow: puffGlow * 0.8,
  });

  // ---- 4. Flung pebbles (fx.sim): toes kick up a fan of pebbles that arc outward, bounce ONCE on the road,
  // pop a tiny dust puff on landing, and roll to a stop in a neat oval little ring before popping cleanly away.
  const simSeed = fx.rand.int(0x7fffffff);
  const pebbleColor: Role = 'accent';
  const popColor: Role = fx.recoloured('pebbles', true) ? 'primary' : 'secondary';
  const pebbleHot = hotFor('pebbles', 'accent');
  const peakBase = (calm ? 0.36 : 0.64) * kickHeight;
  const pebbleBaseSize = (pixel ? 0.09 : flat ? 0.095 : 0.125) * Math.sqrt(k);

  const init = (): PebbleState => ({ rng: new Rng(simSeed), spawned: false, pebbles: [], pops: [], t: 0 });

  const step = (s: PebbleState, dt: number, t: number, _rng: unknown, io: SimIo): void => {
    s.t = t + dt;
    const rng = s.rng;
    const floor = io.floor;

    if (!s.spawned) {
      s.spawned = true;
      const total = Math.max(1, Math.round(pebbleCount * io.intensity * io.density));
      // Arrange target resting points around a charming oval ring centred just ahead of the toes (`cx = 0.26`),
      // spanning a wide horseshoe-to-ring arc so the settled pebbles genuinely read as a little ring on the road.
      const ringCenterX = 0.26;
      const ringCenterY = -0.12;
      const ringRx = kickReach * 0.92;
      const ringRy = kickReach * 0.44;
      for (let i = 0; i < total; i += 1) {
        const frac = (i + 0.5) / total;
        const ang = lerp(-2.65, 2.65, frac) + (rng.next() - 0.5) * (4.2 / Math.max(4, total));
        const radScale = rng.range(0.84, 1.12);
        const goalX = ringCenterX + Math.cos(ang) * ringRx * radScale;
        const roadY = ringCenterY + Math.sin(ang) * ringRy * radScale;

        // Start right around the planted toes.
        const startX = 0.16 + rng.range(-0.08, 0.12);
        let startY = roadY + 0.05;
        if (floor && startY < floor.y) startY = floor.y + 0.02;

        // Exact apex height scales linearly with `kickHeight`, keeping the single bounce cleanly inside the play.
        const h = peakBase * rng.range(0.74, 1.16);
        const vy = Math.sqrt(2 * GRAVITY * h);
        const firstFlight = (2 * vy) / GRAVITY;
        const hopFlight = firstFlight * bounce;
        // Horizontal velocity carries the pebble from the toes through its arc, single bounce, and roll onto `goalX`.
        const travelFactor = firstFlight + hopFlight * 0.72 + 0.14;
        const vx = (goalX - startX) / Math.max(0.28, travelFactor);

        const size = pebbleBaseSize * rng.range(0.8, 1.24);
        const aspect = pixel ? 1 : rng.range(1.12, 1.42);
        const delay = rng.range(0, 0.045);
        const endAt = CLEAR - 0.06 * rng.next();
        s.pebbles.push({
          x: startX,
          y: startY,
          px: startX,
          py: startY,
          vx,
          vy,
          roadY,
          size,
          aspect,
          rot: pixel ? 0 : rng.angle(),
          spin: pixel ? 0 : (vx >= 0 ? -1 : 1) * rng.range(8, 16),
          phase: 0,
          bounceAge: -1,
          delay,
          endAt,
          r: rng.next(),
        });
      }
    }

    const g = GRAVITY * io.gravity;
    for (const p of s.pebbles) {
      if (t >= p.delay) {
        p.px = p.x;
        p.py = p.y;
        if (p.bounceAge >= 0) p.bounceAge += dt;

        // Upside-down gravity lifts rolling pebbles back off the road.
        if (g < 0 && p.phase === 2) p.phase = 1;

        if (p.phase < 2) {
          p.vx += io.wind * dt;
          p.vy -= g * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (!pixel) p.rot += p.spin * dt;

          const surface = floor ? Math.max(p.roadY, floor.y) : p.roadY;
          const hitFloor = floor !== null && surface === floor.y;
          if (p.y <= surface && p.vy < 0) {
            p.y = surface;
            if (p.phase === 0) {
              // Single cartoon bounce on the road!
              p.phase = 1;
              p.bounceAge = 0;
              const reb = hitFloor ? floor.bounce : bounce;
              const fric = hitFloor ? floor.friction : 0.28;
              p.vy = Math.abs(p.vy) * reb;
              p.vx *= 1 - fric;
              p.spin *= 0.65;
              if (s.pops.length < 48) {
                s.pops.push({
                  x: p.x,
                  y: surface,
                  age: 0,
                  life: 0.17 + 0.05 * p.r,
                  size: (0.11 + 0.09 * bounce) * Math.sqrt(k),
                  r: p.r,
                });
              }
            } else {
              // Second touchdown: settle into rolling to a stop in the ring.
              p.phase = 2;
              p.vy = 0;
              p.vx *= 0.62;
            }
          }
        } else {
          // Rolling on the road to a crisp stop.
          p.vx += io.wind * dt * 0.25;
          p.vx *= Math.exp(-7 * dt);
          p.x += p.vx * dt;
          if (!pixel) p.rot -= (p.vx / Math.max(0.06, p.size)) * dt;
          if (floor && p.y < floor.y) p.y = floor.y;
        }
      }
    }

    for (let i = s.pops.length - 1; i >= 0; i -= 1) {
      const pop = s.pops[i]!;
      pop.age += dt;
      if (pop.age >= pop.life) s.pops.splice(i, 1);
    }
  };

  const draw = (s: PebbleState, pen: Pen, lt: number, io: SimIo): void => {
    const since = Math.max(0, Math.min(STEP, lt - s.t));
    const floorY = io.floor ? io.floor.y : -Infinity;

    // Tiny bounce dust pops right where each pebble rebounds off the road.
    for (const pop of s.pops) {
      if (lt < CLEAR) {
        const u = Math.min(1, (pop.age + since) / pop.life);
        const grow = u >= 1
          ? 0
          : flat
            ? (u < 0.7 ? 0.6 + 0.55 * ease.out(u / 0.7) : 0)
            : 0.45 + 0.8 * ease.out(u);
        if (grow > 0) {
          const a = flat ? 1 : 0.78 * (1 - u);
          const y = Math.max(floorY, pop.y);
          pen.mark({
            x: pop.x,
            y,
            size: pop.size * grow,
            sprite: 'puff',
            color: popColor,
            alpha: a,
            glow: soft ? 0.4 : 0,
            rand: pop.r,
          });
        }
      }
    }

    // Pebbles: chunky tumbling shards with brief airborne hop trails and a squash pop on bounce.
    // In flat themes they pop cleanly off above 62% scale so no tiny ink crumbs linger at the end.
    for (const p of s.pebbles) {
      if (lt >= p.delay && lt < p.endAt) {
        const age = lt - p.delay;
        const shrinkStart = p.endAt - 0.1;
        let lifeScale = 1;
        if (lt > shrinkStart) {
          const e = (lt - shrinkStart) / 0.1;
          lifeScale = flat ? (e < 0.45 ? 1 - 0.35 * (e / 0.45) : 0) : 1 - ease.in(e);
        }
        if (lifeScale > 0) {
          const x = p.x + p.vx * since;
          const y = Math.max(floorY, p.phase < 2 ? p.y + p.vy * since : p.y);
          const enter = Math.min(1, 0.35 + 0.65 * (age / 0.04));
          // Cute cartoon squash right on the single road bounce.
          const squash = p.bounceAge >= 0 && p.bounceAge < 0.075 ? 1 - p.bounceAge / 0.075 : 0;
          const sz = p.size * enter * lifeScale * (1 + 0.24 * squash);
          const asp = pixel ? 1 : p.aspect * (1 + 0.28 * squash);
          const rot = pixel ? 0 : squash > 0.35 ? 0 : p.rot;
          const a = flat ? 1 : Math.min(1, lifeScale * 1.15);

          // Brief airborne motion breadcrumb on the opening arc so the flung fan reads even in still frames.
          if (!pixel && !calm && p.phase === 0 && age > 0.025 && age < 0.4) {
            const tx = lerp(p.px, x, 0.2);
            const ty = Math.max(floorY, lerp(p.py, y, 0.2));
            pen.mark({
              x: tx,
              y: ty,
              size: sz * 0.5,
              sprite: 'mote',
              color: pebbleColor,
              alpha: flat ? 1 : 0.5,
              glow: soft ? 0.72 : 0,
              rand: p.r,
            });
          }

          if (soft) {
            pen.mark({
              x,
              y,
              size: sz * 1.95,
              sprite: 'glow',
              color: pebbleColor,
              alpha: 0.38 * a,
              rand: p.r,
            });
          }
          pen.mark({
            x,
            y,
            size: sz,
            aspect: asp,
            rot,
            sprite: 'shard',
            color: pebbleColor,
            alpha: a,
            glow: soft ? 0.85 : 0,
            rand: p.r,
          });
          if (soft && p.phase < 2) {
            pen.mark({
              x,
              y,
              size: sz * 0.45,
              sprite: 'mote',
              color: pebbleHot,
              alpha: 0.85 * a,
              glow: 1,
              rand: p.r,
            });
          }
        }
      }
    }
  };

  fx.sim<PebbleState>({ name: 'pebbles', init, step, draw });

  // ---- 5. Heel-bite friction sparks: lively comic speed ticks popping off the braking soles.
  if (sparkCount >= 1) {
    const sparkHot = hotFor('kickSparks', 'accent');
    const sparkSize = flat
      ? keys([0, 0.5], [0.2, 1], [0.68, 0.62], [0.685, 0])
      : bump(0.2);
    fx.sprites({
      name: 'kickSparks',
      sprite: 'spark',
      at: 0.01,
      count: sparkCount * n,
      emit: 0.12,
      life: [0.16, 0.34],
      from: { shape: 'line', from: [-skidLength * 0.38, -0.1], to: [0.24, 0.02] },
      dir: Math.PI * 0.58,
      spread: 1.9,
      speed: calm ? [1.3, 2.8] : [2.6, 5.8],
      drag: 4.4,
      gravity: 9.5,
      size: pixel ? [0.05, 0.075] : [0.06, 0.095],
      aspect: pixel ? 1 : [1.9, 3.5],
      sizeOver: sparkSize,
      alphaOver: flat ? fade(0, 0) : fall(0.42),
      color: flat ? ['accent', 'primary'] : [sparkHot, 'accent', 'primary'],
      glow: soft ? 0.95 : 0,
    });
  }

  // ---- 6. Ground light, comic tactile jolt, and skid/pop sounds.
  fx.light({
    name: 'light',
    dur: 0.38,
    pos: [0.18, -0.05],
    color: 'primary',
    intensity: keys([0, 0], [0.12, calm ? 0.8 : 1.35], [1, 0]),
    radius: 3.1 * k,
  });

  fx.feel(calm ? { hitstop: 25 } : { shake: 0.16, hitstop: 30, zoom: 0.025 });
  fx.sound('whoosh', { pitch: 1.25, volume: 0.75 });
  fx.sound('pop', { at: 0.08, pitch: 1.15, volume: 0.65 });
}

export default defineEffect({
  id: 'impact.cartoon-skid-stop-smoke',
  title: 'Cartoon Skid Stop Smoke',
  category: 'impact',
  use: 'A cartoon runner plants both heels to brake hard: twin skid marks bite the road while bouncy smoke puffs and a fan of pebbles kick up, bounce once and roll into a little ring. Place at the character\'s feet facing their direction of travel.',
  find: {
    en: [
      'cartoon skid stop',
      'skid smoke',
      'heel dig',
      'pebble kick',
      'brake dust',
      'cartoon brake',
      'skid marks',
      'dust puff',
      'sudden stop',
      'comic skid',
    ],
    zh: ['卡通急停烟雾', '急刹车灰尘', '脚跟急刹', '踢飞碎石', '刹车痕', '急停特效'],
  },
  events: ['dash', 'land', 'footstep'],
  timing: 'once',
  duration: DURATION,
  extent: 2.0,
  center: [0.05, 0.2],
  // At skidLength 2.5 and kickReach 2.4 + kickHeight 1.8 + puffSize 1.65, everything stays inside 3.8 units of center.
  extentMax: 3.8,
  elemental: true,
  params: {
    pebbleCount: {
      default: 10,
      min: 3,
      max: 24,
      about: 'How many pebbles the toes fling up into the arcing fan before they bounce and roll into a ring; rounded to a whole number.',
    },
    kickHeight: {
      default: 1,
      min: 0.4,
      max: 1.8,
      about: 'How high the kicked pebbles arc before their single bounce on the road, as a multiple of the default hop.',
    },
    kickReach: {
      default: 1.4,
      min: 0.6,
      max: 2.4,
      about: 'How far outward the kicked pebbles fly and roll into their little ring on the road, in units.',
    },
    bounce: {
      default: 0.45,
      min: 0.15,
      max: 0.72,
      about: 'How bouncily each pebble rebounds off the road on its single bounce before rolling to a stop.',
    },
    puffCount: {
      default: 10,
      min: 3,
      max: 24,
      about: 'How many bouncy cartoon skid-stop smoke puffs billow up from the braking heels.',
    },
    puffSize: {
      default: 1,
      min: 0.55,
      max: 1.65,
      about: 'Size of the bouncy skid-stop smoke puffs: 0.55 small wisps, 1.65 chunky cartoon clouds.',
    },
    skidLength: {
      default: 1.45,
      min: 0.5,
      max: 2.5,
      about: 'Length of the twin heel-dig skid marks dragged along the road behind the stop, in units.',
    },
    sparkCount: {
      default: 10,
      min: 0,
      max: 24,
      about: 'How many heel-friction sparks kick off the road as the soles bite; 0 for none.',
    },
  },
  variants: {
    gravelSlide: {
      about: 'A dramatic gravel skid: a big fan of high-bouncing pebbles flung wide along long twin skid marks.',
      params: { pebbleCount: 22, kickHeight: 1.5, kickReach: 2.2, bounce: 0.65, skidLength: 2.2, puffCount: 14 },
      shake: 1.6,
    },
    squeakStop: {
      about: 'A tiny, snappy comic halt: quick golden puffs and a tight hop of pebbles with no friction sparks.',
      colors: ['#ffe047', '#ff8c2b', '#47d4ff'],
      speed: 1.35,
      scale: 0.78,
      params: { pebbleCount: 6, kickHeight: 0.7, kickReach: 0.9, puffCount: 7, puffSize: 0.75, skidLength: 0.8, sparkCount: 0 },
      parts: { kickSparks: { off: true } },
    },
    burnout: {
      about: 'A hot rubber burnout stop: thick fiery smoke billows, intense friction sparks and long glowing skid tracks.',
      colors: ['#ff6a2b', '#c92a42', '#ffd84a'],
      speed: 0.85,
      params: { puffCount: 22, puffSize: 1.45, sparkCount: 22, skidLength: 2.0, pebbleCount: 8 },
    },
    icySkid: {
      about: 'A slippery frost slide: cool cyan frost puffs, long slick skid tracks and wide low-bouncing ice chips.',
      colors: ['#7fe7ff', '#3a7bff', '#e0fbff'],
      params: { skidLength: 2.4, kickHeight: 0.6, kickReach: 2.0, bounce: 0.3, puffSize: 0.85, sparkCount: 14 },
    },
  },
  source: 'cartoon-skid-stop-smoke/heel-dig-pebble-kick',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
