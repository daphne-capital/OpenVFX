import { defineEffect, ease, fade, fall, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Paint, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { rubberPatch, spinningTire } from '../../shapes/vehicle-vehicles.ts';

type Params = 'spin' | 'smoke' | 'radius' | 'patch' | 'wear' | 'steam' | 'roll' | 'billow' | 'sparks' | 'blocks';

/** One period is two seconds, a whole number of frames in the stepped themes, so every loop closes exactly. */
const PERIOD = 2;
const RELEASE = 1;
/** Seconds the black patch takes to spread to its full size. */
const SPREAD = 0.7;
const PI = Math.PI;
/** The tyre's shape radius inside its quad, and the patch's: the rest is room for the ink outline and ragged edge. */
const WHEEL = 0.88;
const PATCH = 0.8;

/** Both versions share one builder; `calm` is the reduced-motion one: the wheel turns slowly and nothing rattles. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const P = fx.p.patch;
  const n = fx.intensity;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const soft = fx.look.edge > 0.2;
  const chunk = fx.look.chunk;
  const turns = calm ? 1 : Math.round(fx.p.spin);
  const roll = fx.p.roll;
  const billow = fx.p.billow;

  // Unrecoloured, the rubber is the theme's dark, the smoke its pale grey, the cords hot gold and the patch glows red.
  // Given colours of its own (the whole play, or the part), every part is painted with the roles a colour reaches, so
  // every colour of a game's combination shows: secondary for rubber and smoke, core for cords and steam, accent for
  // the rim and the heat, primary for the gloss.
  const own = (part: string, role: Role, plain: Role): Role => (fx.recoloured(part) ? role : plain);
  const rubber = (part: string): Role => own(part, 'secondary', 'dark');
  const smokePaint: Paint = fx.recoloured('smoke') ? ['core', 'primary', 'accent', 'secondary'] : ['light', 'dark'];
  const steamPaint: Paint = fx.recoloured('steam') ? ['core', 'primary'] : ['light', 'light'];
  const sparkPaint: Paint = fx.recoloured('sparks') ? ['core', 'accent'] : ['gold', 'bad'];

  // ---- The patch of black rubber it paints on the road: it spreads outward, then holds, hot on its inner side.
  const patch = (radius: (u: number) => number): Record<string, (u: number) => number> => ({
    radius, width: () => 0.32 + 0.06 * (chunk - 1), heat: () => 0.6, ragged: () => 0.5,
  });
  const patchColors = {
    color: rubber('patch'), color2: own('patch', 'accent', 'bad'), color3: own('patch', 'primary', 'light'),
  } as const;
  fx.shape(rubberPatch, {
    name: 'patch', loop: false, dur: SPREAD, space: 'ground', size: P / PATCH, ...patchColors, glow: 0.2,
    p: patch((u) => 0.18 + (PATCH - 0.18) * ease.outCubic(u)),
  });
  fx.shape(rubberPatch, {
    name: 'patch', at: SPREAD, space: 'ground', size: P / PATCH, ...patchColors, glow: 0.2,
    p: patch((u) => PATCH + 0.012 * pulse(2)(u)),
    close: { size: keys([0, 1], [0.4, 1], [0.8, 0]) },
  });
  if (soft) {
    // Heat on the road under the wheel, and a light that follows it.
    fx.shape(glow, {
      name: 'heat', pos: [0, 0.12], size: [P * 1.3 + 0.3, 0.55 + 0.3 * R], color: own('heat', 'accent', 'bad'), color2: own('heat', 'core', 'gold'), glow: 1,
      alpha: (u) => 0.22 + 0.12 * pulse(4)(u), p: { power: 1.5 }, close: { alpha: fall(0, ease.out) },
    });
  }
  fx.light({ name: 'heat', pos: [0, 0.4], color: 'bad', intensity: (u) => 0.5 + 0.15 * pulse(4)(u), radius: 2.5 + P });

  // ---- Steam lifting off the hot patch from the middle outward, then rolling away.
  fx.sprites({
    name: 'steam', sprite: 'puff', rate: fx.p.steam * n * (flat ? 0.5 : 1), life: [0.5, 1], from: { shape: 'disc', r: 0.6 * P, at: [0, 0.08] },
    speed: [0.3, 1], gravity: -1.7, drag: 0.8, size: [0.1, 0.18], aspect: [1, 1.3],
    sizeOver: pix ? keys([0, 0.5], [0.4, 1], [0.8, 1.3], [1, 0]) : keys([0, 0.5], [0.4, 1], [1, 1.5]),
    alpha: 0.7, alphaOver: pix ? undefined : fade(0.15, 0.6), color: steamPaint, glow: 0.2, close: { size: keys([0, 1], [0.4, 0]) },
  });

  // ---- The smoke: thick, rolling backward off the patch and climbing as it goes. A stream repeats every longest life,
  // so its longest is one period. A buoyant (negative) gravity lifts it, which a game's `gravity` option scales.
  fx.sprites({
    name: 'smoke', sprite: 'puff', rate: fx.p.smoke * n, life: [1.1, PERIOD], from: { shape: 'box', w: 1.2 * P, h: 0.3, at: [-0.35, 0.25] },
    dir: PI, spread: 0.8, speed: [0.5 * roll, 1.1 * roll], gravity: -0.8, drag: 0.9, rot: [0, TAU], spin: [-0.6, 0.6],
    size: [0.2 * billow, 0.38 * billow], aspect: [1, 1.25],
    sizeOver: pix ? keys([0, 0.4], [0.3, 1], [0.85, 1.6], [1, 0]) : keys([0, 0.4], [0.3, 1], [1, 1.9]),
    alpha: 1, alphaOver: pix ? undefined : fade(0.12, 0.55), color: smokePaint, glow: 0, close: { size: keys([0, 1], [0.5, 0]) },
  });
  // The first rush when the wheel bites, so the cloud is already there.
  fx.sprites({
    name: 'smoke', loop: false, sprite: 'puff', count: 8 * n, emit: 0.4, life: [0.9, 1.6], from: { shape: 'box', w: 1.2 * P, h: 0.3, at: [-0.35, 0.25] },
    dir: PI, spread: 0.7, speed: [0.6 * roll, 1.3 * roll], gravity: -0.8, drag: 0.9, rot: [0, TAU],
    size: [0.2 * billow, 0.35 * billow], sizeOver: pix ? keys([0, 0.4], [0.3, 1], [0.85, 1.6], [1, 0]) : keys([0, 0.4], [0.3, 1], [1, 1.8]),
    alpha: 1, alphaOver: pix ? undefined : fade(0.12, 0.55), color: smokePaint, glow: 0,
  });

  // ---- Friction sparks and flecks of rubber flung back off the tread, falling to the road.
  fx.sprites({
    name: 'sparks', sprite: 'spark', rate: fx.p.sparks * n, life: [0.25, 0.5], from: { shape: 'point', at: [0.05, 0.12] },
    dir: PI * 0.88, spread: 0.55, speed: [3, 7], gravity: 9, drag: 0.6, size: [0.04, 0.07], aspect: [2.5, 4], sizeOver: fall(0.3),
    color: sparkPaint, glow: 1, close: { size: keys([0, 1], [0.3, 0]) },
  });
  fx.sprites({
    name: 'sparks', sprite: 'shard', rate: fx.p.sparks * 0.5 * n, life: [0.4, 0.5], from: { shape: 'point', at: [0.05, 0.14] },
    dir: PI * 0.85, spread: 0.6, speed: [2, 5], gravity: 10, drag: 0.4, size: [0.05, 0.09], aspect: [1, 1.8], rot: [0, TAU], spin: [-8, 8],
    sizeOver: fall(0.2), color: rubber('sparks'), glow: 0, close: { size: keys([0, 1], [0.3, 0]) },
  });

  // ---- The wheel, drawn last so the smoke never hides it: turning in place, shivering a little, its worn cords bright. It stays solid and shrinks away at the end.
  const rattle = pulse(10);
  const wheelSize = R / WHEEL;
  fx.shape(spinningTire, {
    name: 'tire', pos: (u) => [0, R + (calm ? 0 : 0.018 * R * (rattle(u) - 0.5))], size: wheelSize,
    color: rubber('tire'), color2: own('tire', 'core', 'gold'), color3: own('tire', 'accent', 'light'),
    glow: 0.3, close: { size: keys([0, 1], [0.45, 1], [0.8, 0]) },
    p: { radius: WHEEL, blocks: Math.round(fx.p.blocks), wear: fx.p.wear, turn: turns, notch: 0.07 * Math.sqrt(chunk), spokes: 5 },
  });

  fx.sound('charge', { loop: true, volume: 0.6, pitch: 1.2 });
  fx.sound('whoosh', { when: 'stop', volume: 0.5 });
  if (!calm) fx.feel({ shake: 0.04 });
}

export default defineEffect({
  id: 'vehicle.vehicles',
  title: 'Tyre burnout',
  category: 'vehicle',
  use: 'A car spins a rear wheel in place: play it at the point where the tyre meets the road and stop it when the car launches or lets off.',
  find: {
    en: ['burnout', 'tire smoke', 'tyre smoke', 'wheel spin', 'skid', 'rubber', 'drift smoke', 'racing', 'car launch', 'burning rubber', 'tire spin'],
    zh: ['烧胎', '轮胎冒烟', '轮胎打滑', '漂移烟雾', '赛车起步', '橡胶焦痕', '车轮空转'],
  },
  events: ['slide', 'buff.speed'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.3,
  // The smoke rolls back along -x, so the square that holds it sits behind the wheel and a little above the road.
  extent: 3,
  center: [-1.2, 1.1],
  extentMax: 5.6,
  source: 'vehicles/burnout-lacquer',
  params: {
    spin: { default: 4, min: 1, max: 8, about: 'Turns the wheel makes every 2 s; 1 is a lazy spin, 8 a screaming one. Rounded to a whole number.' },
    smoke: { default: 22, min: 3, max: 36, about: 'Puffs of grey smoke rolling off the tyre each second; 36 is a thick fog.' },
    radius: { default: 0.6, min: 0.35, max: 1, about: 'Radius of the wheel in units; 0.6 suits a car one character wide.' },
    patch: { default: 1, min: 0.5, max: 2, about: 'Radius of the black patch of rubber on the road, in units.' },
    wear: { default: 0.55, min: 0, max: 1, about: 'How far the tread has worn to the bright cords; 0 shows none, 1 shows them on every block.' },
    steam: { default: 10, min: 0, max: 24, about: 'Wisps of steam lifting off the hot patch each second; 0 for none.' },
    roll: { default: 3, min: 1, max: 5, about: 'How fast the smoke rolls back off the tyre, in units per second.' },
    billow: { default: 1.2, min: 0.7, max: 2, about: 'Size of each puff of smoke; 2 is big, slow-looking clouds.' },
    sparks: { default: 6, min: 0, max: 20, about: 'Sparks and flecks of rubber thrown off the tread each second; 0 for none.' },
    blocks: { default: 14, min: 8, max: 24, about: 'Tread blocks round the tyre. Rounded to a whole number.' },
  },
  variants: {
    dragster: {
      about: 'A big launch: a screaming wheel on a wide patch under a wall of fast smoke and a shower of sparks.',
      params: { spin: 8, smoke: 34, patch: 1.6, roll: 4.5, billow: 1.5, sparks: 18, radius: 0.8 }, shake: 2,
    },
    scorch: {
      about: 'A red-hot burnout: bare cords glowing, a blazing patch and orange smoke.',
      colors: ['#ff7a1a', '#ff3b14', '#ffd36b', '#ffb02e'], params: { wear: 1, sparks: 16, steam: 18 },
    },
    mud: {
      about: 'A wheel spinning in a dirt road: thin brown dust, a few flung clods and no steam.',
      colors: ['#a8743a', '#6b4423', '#d9b27a'], params: { smoke: 8, steam: 0, sparks: 14, wear: 0.1, billow: 1.3, roll: 4 },
      parts: { heat: { off: true } }, sounds: { charge: 'rise' },
    },
    toxic: {
      about: 'Acid-green smoke boiling off a fouled tyre, for a hazard or a poisoned vehicle.',
      colors: ['#7dff3a', '#2f9d1e', '#d8ff7a'], params: { smoke: 26, steam: 20, billow: 1.4, spin: 3 },
    },
    idle: {
      about: 'A tyre barely spinning on a warm road: a thin trickle of smoke, no sparks, for a car just starting to slip.',
      params: { spin: 1, smoke: 4, steam: 5, sparks: 0, patch: 0.7 }, parts: { heat: { off: true } }, volume: 0.5, shake: 0,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
