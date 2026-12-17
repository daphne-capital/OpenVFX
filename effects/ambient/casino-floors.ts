import { clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { burst, glow } from '../../shapes/basic.ts';
import { rouletteWheel } from '../../shapes/ambient-casino-floors.ts';

const TAU = Math.PI * 2;
/** Seconds from the flick until the wheel has gone from the scene. */
const DURATION = 3.6;
/** How long one picture is exposed, in seconds: what turns speed into blur. */
const EXPOSURE = 0.024;
/** The wheel's radius as a share of its quad's half-size, as the shape draws it. */
const FILL = 0.78;
/** How wide a rim stud is, as a share of the gap between studs. */
const STUD = 0.34;

const PARAMS = {
  spinSpeed: { default: 4, min: 1.5, max: 8, about: 'How fast the wheel turns when it is flicked, in turns a second.' },
  friction: { default: 1.2, min: 0.4, max: 3, about: 'How the spin dies away: small holds its speed then stops short, large loses speed at once and crawls to a halt.' },
  spinTime: { default: 2.8, min: 1.6, max: 3, about: 'Seconds the wheel takes to come to a stop.' },
  radius: { default: 1.5, min: 0.9, max: 2.2, about: 'Radius of the wheel in units.' },
  pockets: { default: 24, min: 12, max: 36, about: 'Coloured pockets round the wheel. Rounded to a whole number.' },
  studs: { default: 24, min: 12, max: 48, about: 'Brass studs round the rim, each a flash as it passes the lamp. Rounded to a whole number.' },
  glint: { default: 1, min: 0.4, max: 2, about: 'How brightly the rim catches the light.' },
  lamp: { default: 2.2, min: 0, max: 6.28, about: 'Which way the light falls from, in radians round the wheel from the right: 1.57 is straight above, 2.2 upper left.' },
  hub: { default: 0.14, min: 0.08, max: 0.24, about: 'Size of the spindle in the middle, as a share of the quad.' },
  sparks: { default: 14, min: 0, max: 30, about: 'Sparks of light flung off the rim per second while it spins; 0 for none.' },
} as const;

type WheelParamKey = keyof typeof PARAMS;

function buildWheel(fx: Fx<WheelParamKey>, calm: boolean): void {
  const n = fx.intensity;
  const R = fx.p.radius;
  const w0 = calm ? Math.min(0.4, fx.p.spinSpeed * 0.08) : fx.p.spinSpeed;
  const f = fx.p.friction;
  const T = fx.p.spinTime;
  const studs = Math.round(fx.p.studs);
  const spacing = TAU / studs;
  const lamp = fx.p.lamp;
  const size = R / FILL;
  const startAngle = fx.rand.angle();
  // Turns a second at time t, and the turns made by then: the speed falls as (1 - t/T)^friction.
  const omega = (t: number): number => (t >= T ? 0 : w0 * (1 - t / T) ** f);
  const turned = (t: number): number => ((w0 * T) / (f + 1)) * (1 - (1 - Math.min(t, T) / T) ** (f + 1));
  const angle = (u: number): number => startAngle + turned(u * DURATION) * TAU;
  // How much of a turn the wheel makes while one picture is exposed, as an angle: the blur.
  const smear = (u: number): number => (calm ? 0 : omega(u * DURATION) * TAU * EXPOSURE);
  // The wheel pops in at the flick, holds, and shrinks cleanly to zero before the effect ends.
  const grow = (u: number): number => size * ease.outCubic(clamp01(u / 0.06)) * (u < 0.85 ? 1 : clamp01((0.96 - u) / 0.11));
  const shown = keys([0, 1], [0.91, 1], [0.96, 0]);
  // The light on the stud that is under the lamp, for the flare: 1 as a stud crosses it, tapering when blurred.
  const flash = (u: number): number => {
    if (calm) return 0.55;
    const len = smear(u);
    const x = (((lamp - angle(u)) % spacing) + spacing) % spacing;
    const ws = STUD * spacing;
    const lm = Math.max(len, 0.01 * spacing);
    const ov = Math.max(0, Math.min(x + lm, ws) - x) + Math.max(0, Math.min(x + lm, spacing + ws) - Math.max(x, spacing));
    const run = clamp01((len - 0.7 * spacing) / (0.6 * spacing));
    return (ov / lm) * (1 - run * run * (3 - 2 * run));
  };
  const shape = {
    angle, smear, segs: Math.round(fx.p.pockets), studs, hub: fx.p.hub, light: lamp, gl: fx.p.glint, stud: STUD,
  };
  const soft = fx.look.edge > 0.2;
  const glintRec = fx.recoloured('glints', true);
  const flareRec = fx.recoloured('flare', true);
  const sparkRec = fx.recoloured('sparks', true);

  if (soft) {
    fx.shape(glow, {
      name: 'glints', pos: [0, 0], size: [(u) => 1.15 * grow(u) * FILL, (u) => 1.15 * grow(u) * FILL],
      color: glintRec ? 'primary' : 'accent', color2: glintRec ? 'secondary' : 'core', glow: 1,
      alpha: (u) => 0.18 * shown(u), p: { power: 2.2 },
    });
  }
  fx.shape(rouletteWheel, {
    name: 'wheel', size: grow, color: 'primary', color2: 'secondary', color3: 'accent', alpha: shown, p: { ...shape, mode: 0 },
  });
  fx.shape(rouletteWheel, {
    name: 'glints', size: grow, color: glintRec ? 'primary' : 'core', color2: glintRec ? 'secondary' : 'accent', glow: 1, alpha: shown, p: { ...shape, mode: 1 },
  });
  // A flare anchored to the brass rim at the lamp spot, pulsing as studs pass and shrinking with the wheel.
  const spotAt = (u: number): readonly [number, number] => {
    const rad = grow(u) * FILL * 0.92;
    return [Math.cos(lamp) * rad, Math.sin(lamp) * rad];
  };
  const flarePulse = (u: number): number => 0.48 + 0.52 * flash(u);
  fx.shape(burst, {
    name: 'flare', pos: spotAt,
    size: (u) => 0.62 * (0.5 + 0.5 * fx.p.glint / 2) * flarePulse(u) * (grow(u) / size),
    color: flareRec ? 'primary' : 'core', color2: flareRec ? 'secondary' : 'accent', glow: 1,
    rot: (u) => angle(u) * 0.12,
    alpha: (u) => shown(u) * Math.min(1, (0.72 + 0.45 * flash(u)) * (0.7 + 0.3 * fx.p.glint)),
    p: { radius: 0.92, spikes: 4, sharp: 2.4, inner: 0.16, jitter: 0 },
  });
  // Sparks thrown off the outer brass rim once the wheel pops in and spins.
  const sparkStart = 0.16;
  const sparkDur = Math.max(0.5, Math.min(T, DURATION * 0.8) - sparkStart);
  fx.sprites({
    name: 'sparks', sprite: 'spark', at: sparkStart, dur: sparkDur,
    rate: fx.p.sparks * n * (calm ? 0.45 : 1), life: [0.25, 0.52],
    from: { shape: 'ring', r: R * 1.02 }, speed: calm ? [0.6, 1.3] : [1.1, 2.9], drag: 2.8, gravity: 1.4,
    size: [0.06, 0.105], aspect: [1.6, 2.6],
    sizeOver: keys([0, 1], [0.65, 0.85], [1, 0]), alphaOver: fade(0.05, 0.3),
    color: sparkRec ? ['primary', 'secondary', 'accent'] : ['core', 'accent', 'secondary'], glow: 1,
  });
  const spot: readonly [number, number] = [Math.cos(lamp) * R * 0.9, Math.sin(lamp) * R * 0.9];
  fx.light({ name: 'glints', pos: spot, color: glintRec ? 'primary' : 'accent', intensity: keys([0, 0], [0.08, 0.9], [0.8, 0.8], [0.96, 0]), radius: 2 + R });

  fx.sound('whoosh', { volume: 0.6 });
  fx.sound('sparkle', { at: Math.min(T, DURATION * 0.8), volume: 0.4 });
}

export default defineEffect({
  id: 'ambient.casino-floors',
  title: 'Spinning casino wheel',
  category: 'ambient',
  kind: 'orbit',
  objects: ['wheel'],
  use: 'A casino wheel is flicked and spins down, its brass rim glinting. Play it at the wheel\'s centre when a game of chance starts a round; it lasts about three and a half seconds.',
  find: {
    en: ['roulette', 'casino wheel', 'wheel spin', 'spin the wheel', 'wheel of fortune', 'brass rim glint', 'spin down', 'lucky wheel', 'gambling'],
    zh: ['轮盘', '赌场', '转盘', '幸运转盘', '轮盘赌', '旋转'],
  },
  events: ['reward.big', 'pickup.powerup'],
  timing: 'once',
  duration: DURATION,
  extent: 2.4,
  extentMax: 3.6,
  source: 'casino-floors/wheel-spin-decay',
  params: PARAMS,
  variants: {
    royal: {
      about: 'A rich red and gold table: a deep red wheel with bright brass, many glints and a long, slow spin.',
      colors: ['#c8102e', '#1b1b1b', '#ffc83d', '#fff6d6'], params: { glint: 1.6, spinTime: 3, friction: 2, studs: 36 },
    },
    jackpot: {
      about: 'A fast jackpot spin: a bigger, brighter wheel in hot pink and teal, throwing a shower of sparks.',
      colors: ['#ff2a7a', '#00b8a9', '#ffd23f', '#ffffff'], params: { spinSpeed: 8, sparks: 30, glint: 2, radius: 1.9 },
    },
    carnival: {
      about: 'A small funfair wheel: a few chunky pockets and studs, a gentle flick and no sparks.',
      colors: ['#ff6b35', '#2a9d8f', '#ffd166', '#fffbe8'], params: { pockets: 12, studs: 12, spinSpeed: 2, sparks: 0, radius: 1.1 }, scale: 0.9,
    },
    moonlit: {
      about: 'A ghostly wheel: cold silver glints on a blue and violet wheel, lamp straight above.',
      colors: ['#5b6cff', '#1a1458', '#b9c6ff', '#f0f4ff'], params: { lamp: 1.57, glint: 1.4, friction: 0.7 },
    },
    metalRim: {
      about: 'A spinning dark steel wheel with a bright chrome rim catching a sharp white gleam.',
      colors: ['#58626e', '#262b33', '#c8d6e5', '#ffffff'],
      params: { glint: 2, spinSpeed: 5.5, friction: 1, studs: 32, sparks: 0, hub: 0.16 },
    },
  },
  build(fx) {
    buildWheel(fx, false);
  },
  reduced(fx) {
    buildWheel(fx, true);
  },
});
