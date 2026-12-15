import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { armorBreakRing, armorCrack, armorPlate } from '../../shapes/armor-break.ts';
import { glow } from '../../shapes/basic.ts';

type Params = 'plateCount' | 'plateSize' | 'throwSpeed' | 'bounce' | 'ringSize' | 'crackSize' | 'sparks' | 'chips';

const DURATION = 1.0;
const GRAVITY = 17.5;
const DEFAULT_FLOOR = -0.92;
const SAMPLES = 60;

interface PlatePath {
  xs: number[];
  ys: number[];
  rots: number[];
  bounceT: number | null;
  bounceX: number;
  bounceY: number;
}

/**
 * Deterministic ballistic trajectory for one heavy armor plate: pops off the body, spins through the air under real
 * gravity and wind, and clanks and bounces on the floor line (or the game's Styling.floor when set).
 */
function simulatePlate(
  x0: number,
  y0: number,
  vx0: number,
  vy0: number,
  rot0: number,
  omega0: number,
  dur: number,
  grav: number,
  wind: number,
  floorY: number,
  restitution: number,
  friction: number,
): PlatePath {
  const dt = dur / SAMPLES;
  const xs: number[] = new Array(SAMPLES + 1);
  const ys: number[] = new Array(SAMPLES + 1);
  const rots: number[] = new Array(SAMPLES + 1);
  let x = x0;
  let y = Math.max(y0, floorY);
  let vx = vx0;
  let vy = vy0;
  let rot = rot0;
  let omega = omega0;
  let bounceT: number | null = null;
  let bounceX = x0;
  let bounceY = floorY;

  for (let i = 0; i < SAMPLES; i += 1) {
    xs[i] = x;
    ys[i] = y;
    rots[i] = rot;
    vx += wind * dt;
    vy -= grav * dt;
    // Slight air drag so heavy plates keep momentum without flying off-frame.
    vx *= 1 - 0.45 * dt;
    x += vx * dt;
    y += vy * dt;
    rot += omega * dt;

    if (y < floorY) {
      y = floorY;
      if (vy < -0.55) {
        if (bounceT === null) {
          bounceT = (i + 0.5) * dt;
          bounceX = x;
          bounceY = floorY;
        }
        vy = -vy * restitution;
        vx *= 1 - friction;
        omega = -omega * 0.52 + vx * 1.8;
      } else {
        vy = 0;
        vx *= 1 - Math.min(0.95, (2.2 + friction * 6) * dt);
        omega *= 1 - Math.min(0.95, 7 * dt);
      }
    }
  }
  xs[SAMPLES] = x;
  ys[SAMPLES] = y;
  rots[SAMPLES] = rot;
  return { xs, ys, rots, bounceT, bounceX, bounceY };
}

function samplePath(arr: readonly number[], u: number): number {
  const f = Math.max(0, Math.min(1, u)) * SAMPLES;
  const i = Math.min(SAMPLES - 1, Math.floor(f));
  const t = f - i;
  return (arr[i] ?? 0) + ((arr[i + 1] ?? 0) - (arr[i] ?? 0)) * t;
}

/** Shared builder for normal and reduced-motion (`calm`) playback. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;

  // ---- 1. Bright crack star opening sharply on the body ----
  const crackR = fx.p.crackSize * (0.85 + 0.15 * k);
  const crackPhase = fx.rand.angle();
  if (soft && !calm) {
    fx.shape(glow, {
      name: 'crackStar',
      dur: 0.14,
      size: ramp(crackR * 0.45, crackR * 0.95, ease.outExpo),
      color: 'primary',
      color2: 'core',
      alpha: ramp(0.72, 0, ease.out),
      glow: 1,
      p: { power: 1.8 },
    });
  }
  fx.shape(armorCrack, {
    name: 'crackStar',
    dur: 0.27,
    size: flat
      ? keys([0, crackR * 0.65], [0.16, crackR * 1.04], [0.68, crackR * 0.94], [1, 0])
      : ramp(crackR * 0.58, crackR * 1.08, ease.outExpo),
    color: 'core',
    color2: 'primary',
    color3: 'accent',
    alpha: flat ? 1 : keys([0, 1], [0.58, 0.96], [1, 0]),
    glow: flat ? 0 : 0.85,
    p: {
      radius: 0.92,
      rays: 6,
      width: keys([0, 0.065], [0.16, 0.105], [0.62, 0.065], [1, 0]),
      hub: keys([0, 0.15], [0.18, 0.25], [0.7, 0.12], [1, 0]),
      phase: crackPhase,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2. Contracting bad-role vulnerability ring closing onto the staggered body ----
  const ringQuad = fx.p.ringSize * 1.12 * (0.88 + 0.12 * k);
  const ringStart = 0.04;
  const ringDur = 0.46;
  const ringSpin0 = fx.rand.angle();
  const ringSpinDelta = calm ? 0 : 0.6;
  fx.shape(armorBreakRing, {
    name: 'breakRing',
    at: ringStart,
    dur: ringDur,
    size: flat
      ? keys([0, ringQuad], [0.8, ringQuad], [1, ringQuad * 0.35])
      : ringQuad,
    color: 'bad',
    color2: 'accent',
    color3: 'core',
    alpha: flat ? 1 : keys([0, 0.2], [0.12, 0.96], [0.74, 0.96], [1, 0]),
    glow: flat ? 0 : 0.65,
    p: {
      // Contracts inward from wide perimeter onto the torso as the enemy staggers, with a tight lock beat near u=0.72.
      radius: keys([0, 0.88], [0.66, 0.3], [0.78, 0.25], [1, 0.14]),
      width: flat
        ? keys([0, 0.088], [0.14, 0.105], [0.76, 0.095], [0.87, 0.048], [0.88, 0], [1, 0])
        : keys([0, 0.05], [0.14, 0.09], [0.74, 0.095], [1, 0]),
      notches: 4,
      notchLen: flat
        ? keys([0, 0.15], [0.2, 0.22], [0.75, 0.17], [0.87, 0.08], [0.88, 0], [1, 0])
        : keys([0, 0.14], [0.2, 0.22], [0.74, 0.17], [0.95, 0], [1, 0]),
      spin: ramp(ringSpin0, ringSpin0 + ringSpinDelta, ease.outCubic),
      solid: flat ? 1 : 0,
    },
  });

  // ---- 3. Four to six (3..8) heavy opaque armor plates popping off, spinning, falling and bouncing on the floor ----
  const plateCount = Math.round(fx.p.plateCount);
  const throwScale = fx.p.throwSpeed * (calm ? 0.58 : 1);
  const bounceRest = fx.look.floor ? fx.look.floor.bounce : fx.p.bounce * (calm ? 0.25 : 1);
  const floorFriction = fx.look.floor ? fx.look.floor.friction : 0.42;
  const grav = GRAVITY * fx.look.gravity;
  const wind = fx.look.wind;
  const baseFloor = fx.look.floor ? fx.look.floor.y : DEFAULT_FLOOR;
  const plateStart = 0.02;

  // Spread horizontal launch slots cleanly from far-left to far-right so heavy plates separate cleanly on the floor.
  const bounceTimes: number[] = [];
  const slotJitter = fx.rand.range(-0.07, 0.07);

  for (let i = 0; i < plateCount; i += 1) {
    // Evenly distribute plates across left and right halves so no two land on top of each other.
    const slot = plateCount > 1 ? (i / (plateCount - 1)) * 2 - 1 : 0;
    const lane = slot + slotJitter * (i % 2 === 0 ? 1 : -1);
    const kind = (i % 3) * 0.5;
    const pScale = fx.p.plateSize * fx.rand.range(0.88, 1.12) * (0.9 + 0.1 * k);
    const halfSize = 0.34 * pScale * (flat ? 1.05 : 1);
    const x0 = lane * 0.22 + fx.rand.range(-0.04, 0.04);
    const y0 = 0.14 + (1 - Math.abs(slot)) * 0.22 + fx.rand.range(-0.05, 0.07);
    // Outward push keeps the side pauldrons wide and the upper chest plates arching cleanly higher.
    const vx0 = (lane * 1.98 + (lane >= 0 ? 0.2 : -0.2) + fx.rand.range(-0.18, 0.18)) * throwScale;
    const vy0 = (1.65 + (1 - Math.abs(slot)) * 1.45 + fx.rand.range(-0.22, 0.4)) * throwScale;
    const rot0 = fx.rand.angle();
    const spinDir = vx0 >= 0 ? -1 : 1;
    const omega0 = (calm ? 1.4 : fx.rand.range(7.0, 12.0)) * spinDir;
    const plateDur = fx.rand.range(0.8, 0.85);
    // Keep plate bottom resting cleanly on the floor line (and strictly above Styling.floor when set).
    const contactY = baseFloor + halfSize * (fx.look.floor ? 1.0 : 0.42);

    const path = simulatePlate(
      x0,
      y0,
      vx0,
      vy0,
      rot0,
      omega0,
      plateDur,
      grav,
      wind,
      contactY,
      bounceRest,
      floorFriction,
    );

    const glintSeed = fx.rand.next();
    const glintRate = calm ? 0.5 : fx.rand.range(1.5, 2.3);

    fx.shape(armorPlate, {
      name: 'plates',
      at: plateStart,
      dur: plateDur,
      pos: (u): Vec2 => [samplePath(path.xs, u), samplePath(path.ys, u)],
      size: flat
        ? keys([0, halfSize * 0.48], [0.05, halfSize], [0.8, halfSize], [0.91, halfSize * 0.34], [0.92, 0])
        : keys([0, halfSize * 0.48], [0.05, halfSize], [0.83, halfSize], [0.97, 0]),
      rot: (u) => samplePath(path.rots, u),
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      alpha: flat ? 1 : keys([0, 1], [0.85, 1], [0.97, 0]),
      // Heavy opaque metal: zero glow on flat themes, low sheen glow on soft themes so plates read as solid armor.
      glow: flat ? 0 : 0.22,
      p: {
        kind,
        glint: (u) => glintSeed + u * glintRate,
        bevel: 0.22,
        solid: flat ? 1 : 0,
      },
    });

    // Floor clank sparks right where this plate hits the floor line!
    if (path.bounceT !== null && fx.p.sparks >= 1) {
      const hitAt = plateStart + path.bounceT;
      if (hitAt < 0.72) {
        bounceTimes.push(hitAt);
        const clankCount = Math.max(3, Math.round((fx.p.sparks / plateCount) * 0.95 * fx.intensity));
        fx.sprites({
          name: 'sparks',
          at: hitAt,
          sprite: 'spark',
          count: clankCount,
          life: [0.15, 0.25],
          from: { shape: 'point', at: [path.bounceX, baseFloor + 0.04] },
          dir: Math.PI / 2,
          spread: 2.2,
          speed: calm ? [1.0, 2.0] : [2.1, 4.1],
          drag: 4.0,
          gravity: 12,
          size: flat ? [0.048, 0.072] : [0.055, 0.088],
          aspect: flat ? [1.5, 2.3] : [2.4, 4.0],
          sizeOver: flat ? keys([0, 0.65], [0.2, 1], [0.78, 0.72], [1, 0]) : fall(0.35),
          alphaOver: flat ? undefined : fall(0.45),
          color: ['core', 'accent', 'primary'],
          glow: flat ? 0 : 1,
        });
      }
    }
  }

  // ---- 4. Metallic impact sparks thrown from the crack ----
  if (fx.p.sparks >= 1) {
    fx.sprites({
      name: 'sparks',
      at: 0.01,
      sprite: 'spark',
      count: fx.p.sparks * 0.75 * fx.intensity,
      emit: 0.03,
      life: [0.18, 0.34],
      from: { shape: 'disc', r: 0.2 },
      speed: calm ? [1.2, 2.6] : [3.2, 5.8],
      drag: 4.5,
      gravity: 10,
      size: flat ? [0.048, 0.072] : [0.05, 0.085],
      aspect: flat ? [1.6, 2.4] : [2.4, 4.2],
      sizeOver: flat ? keys([0, 0.55], [0.18, 1], [0.78, 0.72], [1, 0]) : fall(0.3),
      alphaOver: flat ? undefined : fade(0.05, 0.45),
      color: ['core', 'accent', 'primary'],
      glow: flat ? 0 : 1,
    });
  }

  // ---- 5. Small solid metal rivets and splinters scattered under gravity ----
  if (fx.p.chips >= 1) {
    fx.sprites({
      name: 'chips',
      at: 0.02,
      sprite: 'shard',
      count: fx.p.chips * fx.intensity,
      emit: 0.04,
      life: [0.32, 0.56],
      from: { shape: 'disc', r: 0.28 },
      dir: Math.PI / 2,
      spread: 3.4,
      speed: calm ? [0.9, 1.8] : [2.0, 4.2],
      drag: 1.8,
      gravity: 13.5,
      size: [0.065, 0.11],
      aspect: [1.15, 1.7],
      rot: [0, TAU],
      spin: calm ? [-2, 2] : [-10, 10],
      sizeOver: pix ? keys([0, 0.7], [0.15, 1], [0.8, 0.85], [1, 0]) : keys([0, 0.8], [0.15, 1], [0.8, 0.9], [1, 0]),
      alphaOver: flat ? undefined : fall(0.7),
      color: ['primary', 'secondary', 'accent'],
      glow: flat ? 0 : 0.35,
    });
  }

  // ---- 6. Light, camera feel and dull metal crash + floor clank sounds ----
  fx.light({
    name: 'light',
    dur: 0.35,
    color: 'primary',
    intensity: keys([0, 1.8], [0.2, 1.1], [1, 0]),
    radius: 3.6,
  });
  fx.light({
    name: 'light',
    at: 0.16,
    dur: 0.35,
    color: 'bad',
    intensity: keys([0, 0], [0.45, 0.9], [1, 0]),
    radius: 2.8,
  });

  fx.feel(calm ? { hitstop: 40 } : { shake: 0.28, hitstop: 55, zoom: 0.03 });
  // Dull heavy metal crash on break, followed by metallic clanks as plates bounce on the floor line.
  fx.sound('heavy', { pitch: 0.82, volume: 0.95 });
  fx.sound('shield', { at: 0.02, pitch: 0.68, volume: 0.45 });
  bounceTimes.sort((a, b) => a - b);
  if (bounceTimes[0] !== undefined) {
    fx.sound('hit', { at: bounceTimes[0], pitch: 1.42, volume: 0.55 });
  }
  const secondClank = bounceTimes.find((t) => bounceTimes[0] !== undefined && t - bounceTimes[0] >= 0.06);
  if (secondClank !== undefined) {
    fx.sound('hit', { at: secondClank, pitch: 1.68, volume: 0.38 });
  }
}

export default defineEffect({
  id: 'shield.armor-break',
  title: 'Armor break',
  category: 'shield',
  use: 'An enemy\'s armor or posture breaks and leaves it vulnerable: play on the body so heavy plates pop off and bounce on the floor as a warning ring contracts.',
  find: {
    en: ['armor break', 'armour break', 'guard break', 'posture break', 'stagger', 'pauldron pop', 'shatter armor', 'vulnerable', 'defense break'],
    zh: ['破甲', '护甲破碎', '架势崩溃', '破防', '硬直', '护肩崩落', '脆弱'],
  },
  events: ['shield.break'],
  timing: 'once',
  duration: DURATION,
  extent: 1.85,
  // At max throwSpeed (1.55), plateSize (1.55), bounce (0.78), and ringSize (2.1), plates reach about 3.1 units.
  extentMax: 3.25,
  elemental: true,
  params: {
    plateCount: { default: 5, min: 3, max: 8, about: 'Number of heavy armor plates that pop off the body; rounded to a whole number.' },
    plateSize: { default: 1, min: 0.6, max: 1.55, about: 'Size of the armor plates as a share of normal: 0.6 light pauldrons, 1.55 bulky heavy plates.' },
    throwSpeed: { default: 1, min: 0.55, max: 1.55, about: 'How fast the plates pop off the body: 0.55 drops near the feet, 1.55 flings them wide.' },
    bounce: { default: 0.44, min: 0.1, max: 0.78, about: 'How lively the plates bounce off the floor line: 0.1 a dull thud, 0.78 a high metallic clatter.' },
    ringSize: { default: 1.35, min: 0.75, max: 2.1, about: 'Starting radius in units of the bad-role vulnerability ring that contracts onto the body.' },
    crackSize: { default: 1.15, min: 0.55, max: 1.85, about: 'Radius in units of the bright jagged crack star that opens on the body.' },
    sparks: { default: 12, min: 0, max: 28, about: 'Metallic sparks thrown from the initial crack and floor clanks; 0 for none.' },
    chips: { default: 8, min: 0, max: 20, about: 'Small jagged metal rivets and splinters scattered with the plates; 0 for none.' },
  },
  variants: {
    guardBreak: {
      about: 'A heavy boss stagger: eight oversized bronze-gold plates flung wide with a huge warning ring and heavier impact shake.',
      colors: ['#f5b942', '#7a3b14', '#ffe88a'],
      params: { plateCount: 8, plateSize: 1.35, throwSpeed: 1.3, ringSize: 1.85, crackSize: 1.5, sparks: 22 },
      shake: 1.8,
      pitch: 0.8,
    },
    brittle: {
      about: 'Brittle frost-steel armor shattering fast into lively bouncing pale-blue plates and dense jagged splinters.',
      colors: ['#7fe7ff', '#2856a8', '#e6fbff'],
      params: { plateCount: 7, plateSize: 0.8, bounce: 0.72, chips: 18, sparks: 18 },
      speed: 1.2,
      pitch: 1.35,
    },
    corroded: {
      about: 'Acid-eaten armor giving way in dull toxic-green slabs that drop with a dead thud and no metallic sparks.',
      colors: ['#8ce038', '#335c1e', '#d6ff70'],
      params: { plateCount: 4, throwSpeed: 0.7, bounce: 0.14, sparks: 0, chips: 12 },
      speed: 0.85,
      pitch: 0.75,
    },
    posture: {
      about: 'A tight martial posture break: a bold crimson-amber crack star and wide contracting ring with compact light plates.',
      colors: ['#ff5c38', '#7d1522', '#ffd166'],
      params: { plateCount: 3, plateSize: 0.72, crackSize: 1.75, ringSize: 1.95 },
      parts: { chips: { off: true } },
    },
    light: {
      about: 'A quick light-armor break for minor enemies: three small plates popping off with a compact crack and ring.',
      scale: 0.72,
      params: { plateCount: 3, plateSize: 0.8, ringSize: 0.95, crackSize: 0.8, sparks: 6, chips: 4 },
      volume: 0.7,
      shake: 0.5,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
