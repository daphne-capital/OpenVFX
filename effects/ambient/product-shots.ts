import { defineEffect, ease, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { plinth } from '../../shapes/ambient-plinth.ts';

type Param = 'size' | 'spin' | 'keyAngle' | 'keySize' | 'gloss' | 'reflect' | 'ticks' | 'dust' | 'sheen';

/** Seconds of one loop: a whole number of drawings in the stepped themes. A dust mote lives at most half of it. */
const PERIOD = 4;
const RELEASE = 0.5;
/** The plinth draws its circle at this share of its quad. */
const FIT = 0.92;

/** The turntable stage. `calm` is the reduced-motion version: the same stage turning once per loop, with no dust. */
function stage(fx: Fx<Param>, calm: boolean): void {
  const R = fx.p.size;
  const quad = R / FIT;
  const turn = calm ? 1 : Math.round(fx.p.spin);
  const start = (fx.p.keyAngle / 180) * Math.PI;
  const shut = { size: keys([0, 1], [0.8, 0]) };
  const angle = (u: number): number => start + TAU * turn * u;
  const orbit = R * 0.55;
  const k = Math.sqrt(fx.intensity);

  // The turntable top, lying on the floor: a faint face, a bright rim and a ring of tick marks that turns with the key light.
  fx.shape(plinth, {
    name: 'plinth', space: 'ground', size: quad, color: 'primary', color2: 'secondary', glow: 0.4, close: shut,
    p: { radius: FIT, ticks: Math.round(fx.p.ticks), turn: -turn, rim: 1, face: 1 },
  });

  // The floor reflection: a soft oval under the stage that stretches and shortens as the stage turns, as the product's
  // shape comes round. Its glossiness is its strength.
  const halfLen = (u: number): number => R * 0.5 * fx.p.reflect * (0.65 + 0.35 * Math.sin(angle(u) * 1));
  const halfWide = (u: number): number => R * 0.55 * (0.9 + 0.1 * Math.cos(angle(u)));
  fx.shape(disc, {
    name: 'reflection', size: [(u) => halfWide(u) * 1.5 * k, (u) => halfLen(u) * 1.5 * k],
    pos: (u) => [Math.cos(angle(u)) * R * 0.12, -(R * 0.62 + halfLen(u))],
    color: 'secondary', color2: 'core', glow: 0.7, close: shut, alpha: 0.15 + 0.5 * fx.p.gloss,
    p: { radius: 0.62, hole: -1, bloom: 0.6 },
  });

  // The key light: a soft pool sliding round the plinth, and a glint running along the rim beside it.
  const pool = {
    name: 'keyLight', space: 'ground' as const, size: R * 0.75 * fx.p.keySize * k, glow: 1, close: shut,
    pos: (u: number): [number, number] => [Math.cos(angle(u)) * orbit, Math.sin(angle(u)) * orbit],
  };
  // A flat style has no soft light: the pool is a solid disc there, drawn solid.
  if (fx.look.solid > 0) {
    fx.shape(disc, { ...pool, size: R * 0.8 * fx.p.keySize * k, color: 'accent', color2: 'core', alpha: 0.65, p: { radius: 0.62, hole: -1, bloom: 0 } });
  } else {
    fx.shape(glow, { ...pool, color: 'accent', color2: 'core', alpha: 0.85, p: { radius: 1, power: 1.3 } });
  }
  const arc = TAU * fx.p.sheen;
  fx.ribbon({
    name: 'sheen', space: 'ground', path: (s, u) => {
      const a = angle(u) + (s - 0.5) * arc;
      return [Math.cos(a) * R * 0.97, Math.sin(a) * R * 0.97];
    },
    head: 1, tail: 0, width: 0.07, taper: (s) => Math.sin(Math.PI * s) ** 0.6, color: ['primary', 'core', 'primary'], alpha: 0.9, glow: 1, segments: 36,
    close: { alpha: keys([0, 1], [0.6, 0]) },
  });

  // Dust turning in the light. The longest life is half the period, so the loop closes.
  if (fx.p.dust >= 1 && !calm) {
    fx.sprites({
      name: 'dust', sprite: 'mote', rate: fx.p.dust * fx.intensity, life: [1, 2], from: { shape: 'disc', r: R * 0.85 }, speed: [0.03, 0.14],
      gravity: -0.12, size: [0.03, 0.06], sizeOver: ramp(1, 0.5), alphaOver: keys([0, 0], [0.3, 1], [1, 0]),
      color: ['core', 'primary', 'accent'], glow: 1, close: { size: keys([0, 1], [0.35, 0]) },
    });
  }

  fx.light({ name: 'keyLight', color: 'core', intensity: 0.8, radius: R * 2.2 });
  fx.sound('sweep', { loop: true, volume: 0.15, pitch: 0.7 });
}

export default defineEffect({
  id: 'ambient.product-shots',
  title: 'Product turntable',
  category: 'ambient',
  use: 'A showroom or reveal for an item: a turntable top slowly turning under a soft key light with a stretching floor reflection. Place it at the foot of the item; the game draws the item over it.',
  find: {
    en: ['turntable', 'product shot', 'plinth', 'showroom', 'spotlight', 'item showcase', 'reflection', 'inspect item', 'rotating display'],
    zh: ['转盘', '产品展示', '展台', '聚光灯', '倒影', '物品展示', '旋转展示'],
  },
  events: [],
  source: 'product-shots/plinth-spin',
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 2.1,
  center: [0, -0.4],
  // At size 2.2 the quad reaches 2.4 and the longest reflection about 1.26 sizes below the centre.
  extentMax: 4.4,
  params: {
    size: { default: 1.3, min: 0.8, max: 2.2, about: 'Radius of the turntable top in units.' },
    spin: { default: 1, min: 1, max: 3, about: 'Turns the turntable makes each 4 s loop. Rounded to a whole number, so the loop has no jump.' },
    keyAngle: { default: 40, min: 0, max: 360, about: 'Where round the plinth the key light starts, in degrees.' },
    keySize: { default: 1, min: 0.5, max: 1.6, about: 'Size of the key light pool: 0.5 a tight spot, 1.6 a broad wash.' },
    gloss: { default: 0.6, min: 0.1, max: 1, about: 'How glossy the floor is: the strength of the reflection.' },
    reflect: { default: 1, min: 0.4, max: 1.2, about: 'How far the reflection stretches under the stage when it is longest.' },
    ticks: { default: 24, min: 8, max: 48, about: 'Tick marks round the turntable ring. Rounded to a whole number.' },
    dust: { default: 6, min: 0, max: 14, about: 'Dust motes a second drifting in the light; 0 for none.' },
    sheen: { default: 0.3, min: 0.1, max: 0.7, about: 'Length of the glint along the rim by the key light, as a share of a full circle.' },
  },
  variants: {
    gold: {
      about: 'A luxury gold showcase: a glossy floor, a warm light and plenty of drifting dust.',
      colors: ['#ffd23f', '#ff9a2b', '#fff6d0'], params: { gloss: 1, dust: 12, keySize: 1.2 },
    },
    studio: {
      about: 'A cool white photo studio: a tight light, fine ticks, a long reflection and clean air.',
      colors: ['#dfe9ff', '#8fb0ff', '#ffffff'], params: { keySize: 0.6, ticks: 40, reflect: 1.2, dust: 0, sheen: 0.2 },
    },
    showroom: {
      about: 'A big showroom floor turning twice a loop, with a wide light and a bold, glossy reflection.',
      params: { size: 1.9, spin: 2, keySize: 1.4, gloss: 1, reflect: 1.1, dust: 10 }, scale: 1,
    },
    slow: {
      about: 'A slow, dim reveal: the stage turning at half speed with a soft, faint reflection.',
      params: { gloss: 0.25, sheen: 0.45, dust: 3 }, speed: 0.5,
    },
    mini: {
      about: 'A small display coaster for a tiny item, with few marks and a short reflection.',
      params: { size: 0.8, ticks: 12, reflect: 0.5, dust: 2 }, volume: 0.5,
    },
  },
  build(fx) {
    stage(fx, false);
  },
  reduced(fx) {
    stage(fx, true);
  },
});
