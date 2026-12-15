import { defineEffect, fade, keys, pulse, TAU } from '../../core/index.ts';
import type { Fx, Particle, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';

type Params = 'density' | 'lift' | 'glints' | 'reach' | 'flake' | 'spread' | 'arc' | 'hang';

/** One cycle. 2 s is a whole number of drawings at 12 and 15 fps, and every flake's life divides it. */
const PERIOD = 2;
/** Seconds the plume takes to settle after stop(). */
const RELEASE = 0.6;
/** Seconds the plume takes to build up. */
const ATTACK = 0.4;
/** How far the plume carries at reach 1, in units. */
const CARRY = 3;

/** Both versions share one builder; `calm` is the reduced-motion one: a thinner plume that hangs longer, no twinkle. */
function make(fx: Fx<Params>, calm: boolean): void {
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  // Over a light background core turns deep ink-like; there the main colour is the bright powder instead.
  const hot: Role = fx.look.backdrop === 'light' ? 'primary' : 'core';

  const angle = (fx.p.lift * Math.PI) / 180;
  const reach = fx.p.reach;
  const flake = fx.p.flake;
  const L = CARRY * reach;
  // The plume rolls up and over: the height of the arc it draws is where the powder peaks.
  const H = Math.max(0.25, 0.5 * L * Math.tan(angle) * 0.5);
  const tame = flat ? 0.75 : 1;

  // Colours. Unrecoloured the powder is white-hot and the crystals the theme's main colour; given colours, the powder
  // runs main to second to third so every colour of a game's list shows.
  const powderPaint: readonly Role[] = fx.recoloured('powder') ? ['primary', 'secondary', 'accent'] : [hot, 'primary', 'primary'];
  const crystalPaint: readonly Role[] = fx.recoloured('crystals') ? ['accent', 'primary', 'secondary'] : [hot, 'primary', 'secondary'];
  const glintPaint: readonly Role[] = fx.recoloured('glints') ? ['accent', 'core', 'primary'] : [hot, hot, 'accent'];
  const arcPaint: readonly Role[] = fx.recoloured('arc') ? ['secondary', 'primary', 'accent'] : ['primary', hot, 'primary'];
  const sunPaint: Role = fx.recoloured('sun') ? 'accent' : 'primary';
  const shrink = { size: keys([0, 1], [0.35, 0]) };

  // A flake that falls out of the low sun dims, then catches it again: slow, and different for every flake.
  const catchSun = (p: Particle): void => {
    const f = 0.55 + 0.45 * Math.sin(TAU * (0.5 * p.age + p.r[1]));
    p.alpha *= f;
    if (flat && p.alpha < 0.2) p.alpha = 0;
  };

  // ---- sun: a low warm pool of light lying along the plume (soft themes only: flat ones have no soft paint)
  if (soft) {
    const breathe = pulse(1);
    fx.shape(glow, {
      name: 'sun', pos: [0.45 * L, 0.55 * H + 0.2], size: [0.62 * L + 0.4, 0.9 * H + 0.5], rot: 0.45 * angle,
      color: sunPaint, color2: hot, glow: 1, alpha: (u) => 0.1 + 0.07 * breathe(u), p: { power: 1.7 },
    });
  }

  // ---- arc: the held glowing arc the sun catches. A ribbon rides its path, so wind never bends it.
  const rise = fx.p.arc;
  const wave = pulse(1);
  fx.ribbon({
    name: 'arc',
    path: (s, u) => {
      const x = L * s;
      const y = Math.tan(angle) * x * (1 - s) * (1 + 0.06 * Math.sin(TAU * (s * 1.5 + u)));
      return [x, y];
    },
    head: 1, tail: 0,
    width: (u) => (0.16 + 0.07 * wave(u)) * rise * Math.max(1, 0.7 * chunk),
    taper: (s) => Math.sin(Math.PI * Math.min(1, s * 1.05)) ** 0.7,
    color: arcPaint, glow: 1, alpha: soft ? (u) => 0.3 + 0.12 * wave(u) : 1,
    segments: 24,
  });

  // ---- powder: the soft body of the plume, thrown up off the outer edge and rolling over. Real gravity pulls it back
  // down (scaled by the game's gravity); the fan is wind-blown, as snow should be.
  const dens = fx.p.density * (calm ? 0.6 : 1) * n;
  fx.sprites({
    name: 'powder', sprite: 'puff', rate: 13 * dens, life: [0.9, PERIOD],
    from: { shape: 'disc', r: 0.15, at: [0.1, 0.05] },
    dir: angle, spread: fx.p.spread, speed: [3.6 * reach, 6.6 * reach], gravity: 1.1 * fx.p.hang, drag: 1.3,
    size: [0.32 * flake * tame, 0.58 * flake * tame], sizeOver: pix ? keys([0, 0.4], [0.25, 1], [0.8, 0.9], [1, 0]) : keys([0, 0.4], [0.25, 1], [1, 0.7]),
    alpha: 0.85, alphaOver: pix ? undefined : fade(0.15, 0.55), spin: [-0.4, 0.4],
    color: powderPaint, glow: 0.5, each: catchSun, close: shrink,
  });

  // ---- crystals: the fine grains the sun catches, many more and smaller, hanging longer than the powder
  fx.sprites({
    name: 'crystals', sprite: 'mote', rate: 22 * dens, life: [0.8, PERIOD],
    from: { shape: 'disc', r: 0.2, at: [0.1, 0.05] },
    dir: angle, spread: fx.p.spread * 1.15, speed: [2.5, 7 * reach], gravity: 0.8 * fx.p.hang, drag: 1.2, wobble: { amp: 0.15, freq: 1 / PERIOD },
    size: [0.07 * flake * tame, 0.13 * flake * tame], sizeOver: pix ? keys([0, 0.5], [0.2, 1], [0.8, 1], [1, 0]) : keys([0, 0.4], [0.2, 1], [1, 0.4]),
    alphaOver: pix ? undefined : fade(0.12, 0.45), color: crystalPaint, glow: 1, each: catchSun, close: shrink,
  });

  // ---- glints: sparkles that wink on the arc where the sun hits it, in place, then go out
  if (!calm && fx.p.glints > 0) {
    fx.sprites({
      name: 'glints', sprite: 'flare', rate: fx.p.glints * n, life: [0.25, 0.55],
      from: { shape: 'line', from: [0.25 * L, 0.3 * H], to: [0.9 * L, 0.2 * H] }, dir: angle, spread: 1.2, speed: [0.1, 0.5], drag: 1,
      size: [0.08 * flake * tame, 0.15 * flake * tame], sizeOver: keys([0, 0], [0.3, 1], [1, 0]), rot: [0, 1], spin: [-1.5, 1.5],
      color: glintPaint, glow: 1, close: shrink,
    });
  }

  fx.light({ name: 'sun', pos: [0.4 * L, 0.5 * H], color: sunPaint, radius: 1.5 + L * 0.7, intensity: (u) => 0.4 + 0.1 * wave(u) });

  fx.sound('sweep', { loop: true, volume: 0.2, pitch: 1.2 });
}

export default defineEffect({
  id: 'ambient.winter-sports',
  title: 'Ski powder plume',
  category: 'ambient',
  use: 'A skier or snowboarder carves through fresh snow. Play it at the outer edge of the ski or board, pointing along +x, and stop it when the turn ends.',
  find: {
    en: ['ski plume', 'powder spray', 'snow spray', 'carving', 'snowboard', 'powder', 'snow kick up', 'ski turn', 'winter sports', 'snow trail'],
    zh: ['滑雪', '粉雪', '雪雾', '雪板', '滑雪板', '雪花飞溅', '冰雪运动'],
  },
  events: ['slide', 'weather.snow'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: ATTACK,
  extent: 3.2,
  center: [1.9, 1.1],
  // Longest reach, lifted steepest, thrown widest and hanging longest.
  extentMax: 7.5,
  params: {
    density: { default: 1, min: 0.3, max: 2.5, about: 'How much powder and how many crystals the ski throws: 0.3 a light dusting, 2.5 a deep cloud.' },
    lift: { default: 40, min: 12, max: 75, about: 'Angle the plume leaves the ski at, in degrees above the slope: 12 a low sheet, 75 nearly straight up.' },
    glints: { default: 6, min: 0, max: 16, about: 'Sparkles winking on the arc per second; 0 for none.' },
    reach: { default: 1, min: 0.5, max: 1.8, about: 'How far the ski throws the plume: 0.5 a short kick, 1.8 a long rooster tail.' },
    flake: { default: 1, min: 0.5, max: 2, about: 'Size of every puff, crystal and glint.' },
    spread: { default: 0.6, min: 0.2, max: 1.4, about: 'Width of the fan the powder leaves in, in radians: 0.2 a tight jet, 1.4 a wide bloom.' },
    arc: { default: 1, min: 0.4, max: 2, about: 'Thickness of the glowing arc the sun holds over the plume.' },
    hang: { default: 1, min: 0.3, max: 2, about: 'How hard the snow falls back: 0.3 hangs in the air, 2 drops quickly.' },
  },
  variants: {
    fresh: {
      about: 'Deep powder day: a dense, wide, billowing cloud with extra glints.',
      params: { density: 2, spread: 1, flake: 1.4, glints: 12, hang: 0.5 },
    },
    spring: {
      about: 'Heavy spring slush: a low, short, wet spray that drops fast, in warm pale orange.',
      colors: ['#ffc78a', '#e0803a', '#fff0d4'], params: { lift: 18, reach: 0.7, hang: 1.8, glints: 2, density: 1.3 },
    },
    iceChips: {
      about: 'Hard-pack ice chips: a steep, tight jet of small bright crystals with no soft powder.',
      colors: ['#2f9bea', '#1f5fb0', '#bfeaff'], params: { lift: 62, spread: 0.3, flake: 1.5, density: 2, glints: 14, arc: 1.6 }, parts: { powder: { off: true } },
    },
    dusk: {
      about: 'A pink low-sun evening plume with a broad glowing arc.',
      colors: ['#ff8fb8', '#8a5cff', '#ffd9a0'], params: { arc: 1.8, hang: 0.6, density: 0.8 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
