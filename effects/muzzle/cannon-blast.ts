import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { cannonFlame, smokeRing } from '../../shapes/cannon.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'size' | 'smoke' | 'flameLength' | 'ringTravel' | 'ringSize' | 'sparks' | 'embers' | 'groundDust';

const UP = Math.PI / 2;

/**
 * Shared builder for normal and reduced motion.
 * In reduced motion the harsh muzzle strobe is softened, side clouds billow gently and there is no camera kick.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.size * Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  // Large smoke puffs already carry strong weight; temper theme chunking so flat themes stay well-proportioned.
  const P = S / Math.sqrt(fx.look.chunk);

  // ---- 1. Long tongue of muzzle flame stabbing out along +x (~3 units at defaults) for ~0.1 s.
  // Runs to 0.14 s (snapping shut by 0.12 s in flat themes) so 12/15 fps stepped themes catch a crisp blast frame.
  const flameL = fx.p.flameLength * S;
  const flameW = 1.02 * S;
  const flameScaleX = flat
    ? keys([0, 0.6], [0.22, 1], [0.70, 0.92], [0.88, 0], [1, 0])
    : keys([0, 0.45], [0.25, 1], [1, 0.85]);
  const flameScaleY = flat
    ? keys([0, 0.72], [0.22, 1], [0.70, 0.72], [0.88, 0], [1, 0])
    : keys([0, 0.65], [0.25, 1], [1, 0.45]);
  fx.shape(cannonFlame, {
    name: 'flame', dur: 0.14,
    pos: (u) => [flameL * 0.5 * flameScaleX(u), 0],
    size: [
      (u) => (flameL / 1.56) * flameScaleX(u),
      (u) => flameW * flameScaleY(u),
    ],
    color: 'primary', color2: 'core', color3: 'secondary',
    alpha: flat ? 1 : (calm ? keys([0, 0.2], [0.25, 0.85], [1, 0]) : fall(0.32, ease.out)),
    glow: flat ? 0 : 1,
    p: { flare: calm ? 0.88 : 1.12, bloom: soft ? 1 : 0 },
  });
  if (soft && !calm) {
    fx.shape(glow, {
      name: 'flame', dur: 0.13, pos: [0.35 * S, 0],
      size: [1.35 * S, 1.05 * S], color: 'primary', color2: 'core',
      alpha: fall(0.2, ease.out), glow: 1, p: { power: 1.8 },
    });
  }

  // ---- 2. Signature forward-rolling smoke vortex ring widening as it travels along +x.
  const travel = fx.p.ringTravel * S;
  const ringR = fx.p.ringSize * S;
  const ringSize = (u: number): number => ringR * (0.48 + 0.96 * ease.outCubic(u));
  fx.shape(smokeRing, {
    name: 'smokeRing', at: 0.03, dur: 1.76,
    pos: (u) => [0.35 * S + travel * ease.outCubic(u), 0.16 * S * ease.out(u)],
    size: [
      (u) => ringSize(u) * 0.48,
      (u) => ringSize(u) * 1.06,
    ],
    color: 'secondary', color2: 'primary', color3: 'accent',
    alpha: flat ? 1 : keys([0, 0], [0.06, 0.95], [0.62, 0.78], [0.96, 0], [1, 0]),
    glow: flat ? 0 : 0.48,
    p: {
      radius: 0.65,
      width: flat
        ? keys([0, 0.44], [0.24, 0.38], [0.72, 0.24], [0.83, 0.18], [0.86, 0], [1, 0])
        : ramp(0.38, 0.22, ease.out),
      roll: calm ? 0.4 : ramp(0, 2.0),
      puff: 1,
      heat: keys([0, 1], [0.22, 0.5], [0.45, 0]),
      bloom: soft ? 1 : 0,
    },
  });

  // ---- 3. Heavy bank of smoke billowing to both sides (+y and -y) and hanging until ~1.92 s.
  if (fx.p.smoke >= 1) {
    const sideCount = fx.p.smoke * 0.5 * n;
    const smokeSizeOver = flat
      ? keys([0, 0.40], [0.14, 1], [0.70, 1.12], [0.84, 0.45], [0.87, 0], [1, 0])
      : keys([0, 0.38], [0.16, 1], [1, 1.38]);
    const smokeAlpha = flat ? 1 : fade(0.08, 0.42);
    const smokeSpec = {
      name: 'sideSmoke', sprite: 'puff' as const, at: 0.03, emit: 0.12, life: [1.15, 1.78] as const,
      count: sideCount,
      from: { shape: 'box' as const, w: 0.65 * S, h: 0.42 * S, at: [0.38 * S, 0] as const },
      spread: 1.35,
      speed: calm ? [0.9 * S, 2.1 * S] as const : [1.3 * S, 4.2 * S] as const,
      drag: 2.4, gravity: -0.30,
      size: [0.36 * P, 0.64 * P] as const,
      sizeOver: smokeSizeOver, alphaOver: smokeAlpha,
      rot: [0, TAU] as const, spin: [-0.8, 0.8] as const,
      wobble: calm ? undefined : { amp: 0.08, freq: 1.0 },
      color: ['primary', 'secondary', 'secondary'] as const,
      glow: flat ? 0 : 0.44,
    };
    // Upper smoke bank billowing up-forward.
    fx.sprites({ ...smokeSpec, dir: UP - 0.16 });
    // Lower smoke bank billowing down-forward.
    fx.sprites({ ...smokeSpec, dir: -UP + 0.16 });
  }

  // ---- 4. Flat dust ring blown outward on the ground below the barrel.
  if (fx.p.groundDust >= 1) {
    const dustY = -0.82 * S;
    const dustX = 0.85 * S;
    const ringW = 1.55 * S;
    const ringH = 0.66 * S;
    if (flat) {
      fx.shape(solidRing, {
        name: 'groundDust', space: 'ground', at: 0.02, dur: 0.46,
        pos: [dustX, dustY], size: [ringW, ringH],
        color: 'accent', color2: 'secondary', glow: 0,
        p: { radius: ramp(0.16, 0.88, ease.outCubic), width: ramp(0.24, 0, ease.in) },
      });
    } else {
      fx.shape(ring, {
        name: 'groundDust', space: 'ground', at: 0.02, dur: 0.52,
        pos: [dustX, dustY], size: [ringW, ringH],
        color: 'accent', color2: 'secondary', alpha: fall(0.24, ease.out), glow: 0.72,
        p: { radius: ramp(0.16, 0.88, ease.outCubic), width: ramp(0.20, 0.03, ease.out) },
      });
    }
    const gDustCount = fx.p.groundDust * 0.5 * n;
    const gDustCommon = {
      name: 'groundDust', sprite: 'puff' as const, at: 0.02, emit: 0.06, life: [0.60, 1.18] as const,
      count: gDustCount,
      from: { shape: 'box' as const, w: 0.55 * S, h: 0.14 * S, at: [dustX, dustY] as const },
      spread: 0.42,
      speed: calm ? [1.0 * S, 2.0 * S] as const : [1.8 * S, 3.8 * S] as const,
      drag: 3.0, gravity: -0.22,
      size: [0.22 * P, 0.38 * P] as const,
      sizeOver: flat
        ? keys([0, 0.38], [0.16, 1], [0.70, 0.9], [0.88, 0], [1, 0])
        : keys([0, 0.32], [0.18, 1], [1, 1.2]),
      alphaOver: flat ? 1 : fade(0.06, 0.45),
      rot: [0, TAU] as const, spin: [-1.4, 1.4] as const,
      color: ['secondary', 'primary'] as const,
      glow: flat ? 0 : 0.46,
    };
    fx.sprites({ ...gDustCommon, dir: 0.14 });
    fx.sprites({ ...gDustCommon, dir: Math.PI - 0.14 });
  }

  // ---- 5. Burning powder sparks blasting out along +x and arcing down under real gravity.
  if (fx.p.sparks >= 1) {
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: 0.01, emit: 0.04,
      count: fx.p.sparks * n, life: [0.30, 0.66],
      from: { shape: 'disc', r: 0.18 * S, at: [0.25 * S, 0] },
      dir: 0, spread: 0.72,
      speed: calm ? [2.8 * S, 5.5 * S] : [5.5 * S, 11.2 * S],
      drag: 3.5, gravity: 6.5,
      size: [0.065, 0.115], aspect: [2.6, 4.8],
      sizeOver: flat
        ? keys([0, 0.6], [0.15, 1], [0.74, 0.75], [0.90, 0], [1, 0])
        : fall(0.35),
      alphaOver: flat ? 1 : fall(0.45),
      color: 'accent',
      glow: flat ? 0 : 1,
    });
  }

  // ---- 6. Glowing powder embers drifting inside the hanging smoke bank.
  if (fx.p.embers >= 1) {
    fx.sprites({
      name: 'embers', sprite: 'mote', at: 0.08, emit: 0.18,
      count: fx.p.embers * n, life: [1.0, 1.66],
      from: { shape: 'box', w: 1.6 * S, h: 1.2 * S, at: [0.9 * S, 0] },
      dir: UP, spread: 1.8,
      speed: [0.45 * S, 1.45 * S], drag: 1.7, gravity: -0.48,
      size: [0.085, 0.155],
      sizeOver: flat
        ? keys([0, 0.4], [0.18, 1], [0.76, 0.82], [0.90, 0], [1, 0])
        : keys([0, 0.25], [0.2, 1], [0.75, 0.82], [1, 0]),
      alphaOver: flat ? 1 : fade(0.1, 0.35),
      wobble: calm ? undefined : { amp: 0.08, freq: 1.5 },
      color: 'accent',
      glow: flat ? 0 : 0.95,
    });
  }

  // ---- 7. Muzzle flash light, heavy recoil feel and layered cannon audio.
  fx.light({
    name: 'light', dur: 0.36, pos: [1.1 * S, 0], color: 'primary',
    intensity: calm
      ? keys([0, 0], [0.18, 1.3], [1, 0])
      : keys([0, 2.6], [0.22, 1.2], [1, 0]),
    radius: 5.5 * S,
  });
  fx.feel({ shake: 0.65, hitstop: 55, zoom: 0.06 });
  fx.sound('explosion', { volume: 1.0, pitch: 0.85 });
  fx.sound('heavy', { at: 0.02, volume: 0.72, pitch: 0.75 });
  fx.sound('whoosh', { at: 0.06, volume: 0.45, pitch: 0.72 });
}

export default defineEffect({
  id: 'muzzle.cannon-blast',
  title: 'Cannon blast',
  category: 'muzzle',
  use: 'A cannon, tank gun or ship gun fires along +x: place at the barrel mouth to stab a flame tongue, roll a smoke ring forward and kick up floor dust.',
  find: {
    en: ['cannon blast', 'tank fire', 'ship cannon', 'artillery muzzle', 'heavy muzzle flash', 'smoke ring', 'big gun'],
    zh: ['加农炮口焰', '坦克开火', '舰炮发射', '重炮焰', '烟圈', '炮口冲击波'],
  },
  events: ['attack.shoot', 'explode.small'],
  timing: 'once',
  duration: 2.0,
  extent: 2.85,
  center: [1.5, 0],
  extentMax: 6.4,
  elemental: true,
  params: {
    size: { default: 1, min: 0.5, max: 1.6, about: 'Overall scale of the cannon blast; 1 gives a three-unit flame tongue, 1.6 a siege gun.' },
    smoke: { default: 18, min: 0, max: 36, about: 'How many heavy smoke puffs billow out to both sides of the barrel; 0 for none.' },
    flameLength: { default: 3.0, min: 1.6, max: 4.6, about: 'Length of the muzzle flame tongue stabbing out along +x, in units at size 1.' },
    ringTravel: { default: 2.8, min: 1.4, max: 4.2, about: 'How far the forward-rolling smoke ring travels along +x, in units at size 1.' },
    ringSize: { default: 1.0, min: 0.55, max: 1.6, about: 'How wide the forward-rolling smoke ring widens as it travels, as a share of the default.' },
    sparks: { default: 18, min: 0, max: 36, about: 'How many burning powder sparks blast forward out of the barrel; 0 for none.' },
    embers: { default: 14, min: 0, max: 24, about: 'How many glowing cinders drift in the hanging smoke; 0 for none.' },
    groundDust: { default: 12, min: 0, max: 26, about: 'How many dust puffs blow outward along the ground below the barrel; 0 for none.' },
  },
  variants: {
    blackPowder: {
      about: 'An old ship cannon firing black powder: thick pale grey-brown smoke banks, glowing embers and a wide slow smoke ring.',
      colors: ['#ffb84d', '#827870', '#ffe48a'],
      speed: 0.82,
      params: { smoke: 32, ringSize: 1.35, embers: 18, groundDust: 18 },
    },
    tank: {
      about: 'A modern tank gun discharge: a razor-long fiery lance, heavy floor shock dust and violent camera recoil.',
      colors: ['#ff8822', '#b85028', '#fff078'],
      shake: 1.5, zoom: 1.6,
      params: { size: 1.25, flameLength: 4.2, ringTravel: 3.8, sparks: 28, groundDust: 22 },
    },
    plasma: {
      about: 'A sci-fi plasma cannon blast: cyan-violet energy lance and glowing vortex ring with no ground dust.',
      colors: ['#4ce8ff', '#6e42ff', '#ff5ce8'],
      params: { flameLength: 3.8, ringTravel: 3.6, smoke: 8, sparks: 24, embers: 16, groundDust: 0 },
      parts: { groundDust: { off: true } },
    },
    compact: {
      about: 'A smaller field gun or turret shot: shorter flame, tighter smoke ring and lighter recoil for rapid firing.',
      scale: 0.65, speed: 1.25, volume: 0.7, shake: 0.5,
      params: { size: 0.7, smoke: 10, sparks: 10, groundDust: 6 },
    },
    siege: {
      about: 'A colossal fortress artillery shot: massive slow-rolling smoke ring, dense cloud banks and heavy ember shower.',
      colors: ['#ff5c1f', '#6b3228', '#ffd047'],
      speed: 0.85, shake: 1.8, volume: 1.3,
      params: { size: 1.45, flameLength: 4.0, ringSize: 1.45, smoke: 34, embers: 22, groundDust: 24 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
