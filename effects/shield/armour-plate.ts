import { bump, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { gauntlet } from '../../shapes/shield-armour-plate.ts';

type Params = 'knuckles' | 'opening' | 'seam' | 'plate' | 'palm' | 'stagger' | 'sparks' | 'glints' | 'shine' | 'curl';

/** Seconds the whole play takes: the fingers open, the light slides, the hand holds a moment and closes away. */
const DURATION = 1.8;
/** Room round the longest reach, in units, for the plates' width and the shape's soft edge. */
const MARGIN = 0.25;

function make(fx: Fx<Params>, calm: boolean): void {
  const P = fx.p.palm;
  const L = fx.p.plate;
  const k = Math.sqrt(fx.intensity);
  const fan = (fx.p.opening * Math.PI) / 180;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  // The quad is a square round the palm that holds the hand at full reach: palm, three plates and a margin.
  const Q = P + 3 * L + MARGIN;
  const grow = keys([0, 0.55], [0.12, 1]);
  const visible = keys([0, 0], [0.06, 1], [0.78, 1], [1, 0]);

  // ---- the gauntlet: the fingers hinge open one by one (the shape staggers them by `open`), then the light slides
  // along them and flares at each seam, and the palm's ring lights once the hand lies flat. It closes away by shrinking.
  fx.shape(gauntlet, {
    name: 'plates', size: Q, alpha: visible,
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.5,
    p: {
      scale: grow,
      open: calm ? keys([0, 0.15], [0.12, 1], [1, 1]) : keys([0, 0], [0.05, 0], [0.55, 1], [1, 1]),
      light: keys([0, 0], [0.34, 0], [0.88, 1], [1, 1]),
      count: () => Math.round(fx.p.knuckles), fan: () => fan, palm: () => P, plate: () => L,
      seam: () => 0.02 * fx.p.seam * chunk, curl: () => fx.p.curl, stag: () => (calm ? 0.2 : fx.p.stagger),
      shine: () => fx.p.shine, glow: keys([0, 0], [0.5, 0], [0.64, 1], [0.86, 0.6], [1, 0.3]),
      mark: () => 1,
    },
  });

  // ---- a shock ring that runs out to the fingertips the moment the last plate lands.
  const at = calm ? 0.12 : 0.5;
  if (flat) {
    fx.shape(solidRing, {
      name: 'shock', at, dur: 0.4, size: Q, color: 'primary', color2: 'core', glow: 0,
      p: { radius: ramp(0.2, 0.88, ease.outCubic), width: ramp(0.07 * chunk, 0, ease.out) },
    });
  } else {
    fx.shape(ring, {
      name: 'shock', at, dur: 0.4, size: Q, color: 'primary', color2: 'core', alpha: fall(0.2, ease.out), glow: 0.9,
      p: { radius: ramp(0.2, 0.9, ease.outCubic), width: ramp(0.1, 0.02, ease.out) },
    });
  }

  // ---- sparks thrown off the plates as they snap open, and glints that hang over the fan while the light slides.
  fx.sprites({
    name: 'sparks', sprite: 'spark', at: calm ? 0.1 : 0.3, emit: calm ? 0.1 : 0.4, count: fx.p.sparks * k, life: [0.25, 0.5],
    from: { shape: 'arc', r: P + 2.2 * L, a0: Math.PI / 2 - fan / 2, a1: Math.PI / 2 + fan / 2 }, speed: [1.2, 2.8], drag: 3.2,
    size: [0.04, 0.08], aspect: [2.5, 4.5], sizeOver: fall(0.3), color: ['core', 'primary', 'accent'], glow: 1,
  });
  fx.sprites({
    name: 'glints', sprite: 'flare', at: 0.45, emit: 0.7, count: fx.p.glints * k, life: [0.35, 0.7],
    from: { shape: 'arc', r: P + 1.5 * L, a0: Math.PI / 2 - fan / 2, a1: Math.PI / 2 + fan / 2 }, speed: [0.1, 0.6], drag: 2,
    size: [0.09 * (1 + 0.5 * fx.look.edge), 0.16 * (1 + 0.5 * fx.look.edge)], sizeOver: bump(0.35), spin: [-3, 3],
    color: ['core', 'accent', 'primary'], glow: 1,
  });

  fx.sound('sweep', { volume: 0.5 });
  fx.sound('shield', { at, volume: 0.6 });
  fx.sound('sparkle', { at: 0.62, volume: 0.4 });
  if (!calm) fx.feel({ at, shake: 0.06 });
}

export default defineEffect({
  id: 'shield.armour-plate',
  title: 'Gauntlet unfolding',
  category: 'shield',
  kind: 'peel',
  objects: ['plates'],
  use: 'A suit of armour or a power-up is made ready: a steel gauntlet opens its knuckle plates one by one until the palm lies flat, with light sliding along each seam. Play it over the hand or the character that gains the armour.',
  find: {
    en: ['gauntlet', 'armour', 'armor', 'steel plates', 'knuckle plates', 'equip', 'armor up', 'metal hand', 'power-up ready'],
    zh: ['护手', '铠甲', '钢板', '装备', '金属手甲', '盔甲展开'],
  },
  events: ['ui.ready', 'pickup.powerup'],
  source: 'armour-plate/gauntlet-hinge-spread',
  timing: 'once',
  duration: DURATION,
  extent: 2.3,
  // At the longest plates, the widest palm and the sparks flying out from the fan's middle.
  extentMax: 3.6,
  params: {
    knuckles: { default: 5, min: 3, max: 7, about: 'Knuckle plates, one finger each, across the fan. Rounded to a whole number.' },
    opening: { default: 130, min: 50, max: 180, about: 'How wide the fingers fan out when open, in degrees: 50 a narrow spread, 180 a hand laid flat to both sides.' },
    seam: { default: 1, min: 0.5, max: 2.5, about: 'Width of the seam lines between plates, where the light flares: 2.5 is a bold groove.' },
    plate: { default: 0.45, min: 0.3, max: 0.65, about: 'Length of each of the three plates on a finger, in units.' },
    palm: { default: 0.55, min: 0.35, max: 0.8, about: 'Radius of the palm plate, in units.' },
    stagger: { default: 0.5, min: 0, max: 1, about: 'How much the fingers open one after another: 0 all together, 1 each waits for the one before.' },
    sparks: { default: 14, min: 0, max: 30, about: 'Sparks thrown off the plates as they open; 0 for none.' },
    glints: { default: 8, min: 0, max: 20, about: 'Glints of light left hanging over the fan; 0 for none.' },
    shine: { default: 1, min: 0.4, max: 1.5, about: 'How bright the light is as it slides along the fingers and seams.' },
    curl: { default: 1.9, min: 1, max: 2.4, about: 'How tightly each finger is folded before it opens, in radians a plate: 1 a loose curl, 2.4 a tight fist.' },
  },
  variants: {
    gilded: {
      about: 'A gold-plated gauntlet with bold seam grooves and a shower of sparks, for royal or holy armour.',
      colors: ['#ffc83a', '#b8741a', '#fff2b0'], params: { seam: 1.8, sparks: 24, shine: 1.3 },
    },
    frost: {
      about: 'Ice-blue steel with a slow, even unfolding and few sparks, for a cold or ghostly suit.',
      colors: ['#9fdcff', '#3a7bd8', '#f0fbff'], params: { stagger: 0.8, sparks: 6, glints: 14 }, speed: 0.8,
    },
    wide: {
      about: 'A broad hand of seven short plates fanned out flat, opening almost all at once.',
      params: { knuckles: 7, opening: 180, plate: 0.38, stagger: 0.2, palm: 0.7 },
    },
    fist: {
      about: 'A tight, narrow hand of three long plates that clench shut and snap open fast, with no glints.',
      params: { knuckles: 3, opening: 70, plate: 0.6, curl: 2.4, stagger: 0.2 }, speed: 1.4, parts: { glints: { off: true } },
    },
    quiet: {
      about: 'Only the plates unfolding: no shock ring, sparks or glints, for a quiet equipment screen.',
      parts: { shock: { off: true }, sparks: { off: true }, glints: { off: true } }, volume: 0.5, shake: 0,
    },
    rimGlint: {
      about: 'A bright reflection travels along the upper rim of an oval steel plate.',
      colors: ['#43576c', '#141e2a', '#9eb4c9'],
      params: { knuckles: 3, opening: 50, plate: 0.3, palm: 0.8, seam: 0.55, stagger: 0, curl: 1, shine: 0.5, glints: 6 },
      parts: {
        plates: { stretch: [1.55, 0.38] }, shock: { off: true }, sparks: { off: true },
        glints: { size: 3.2, stretch: [1.45, 0.5], offset: [0, -0.34], colors: ['#ffffff', '#e4f6ff', '#c6dfff'] },
      },
      shake: 0, volume: 0, speed: 1.25,
    },
    steelSheen: {
      about: 'A silver sheen flows from the knuckles to the tips of a steel gauntlet.',
      colors: ['#63778a', '#192534', '#e6f5ff'],
      params: { knuckles: 5, opening: 50, plate: 0.38, palm: 0.42, seam: 1.8, stagger: 0, curl: 1, shine: 1.5 },
      parts: { plates: { stretch: [1.25, 1] }, shock: { off: true }, sparks: { off: true }, glints: { off: true } },
      speed: 0.8, shake: 0, volume: 0,
    },
    slidingGlint: {
      about: 'A silver glint slides up a narrow steel edge and thins to a point.',
      colors: ['#6395b7', '#1b3554', '#b4e5ff'],
      params: { knuckles: 3, opening: 50, palm: 0.8, plate: 0.3, seam: 0.5, stagger: 0, curl: 1, shine: 0.5, sparks: 1 },
      parts: {
        plates: { stretch: [0.27, 1.25], offset: [0, -0.42] }, shock: { off: true }, glints: { off: true },
        sparks: { size: 3.6, stretch: [0.6, 2.3], offset: [0.16, -4.25], speed: 0.75, colors: ['#ffffff', '#d2ffff', '#f1fbff'] },
      },
      speed: 0.85, shake: 0, volume: 0,
    },
    edgeSparks: {
      about: 'Tiny warm sparks fly off the curved edge of a fan of steel plates.',
      colors: ['#a2b7c8', '#394961', '#ecfaff'],
      params: { knuckles: 7, opening: 50, plate: 0.46, palm: 0.35, sparks: 28, stagger: 0, curl: 1, shine: 0.6 },
      parts: {
        plates: { stretch: [1.45, 0.7] }, shock: { off: true }, glints: { off: true },
        sparks: { size: 0.8, delay: 0.36, stretch: [1.6, 1], offset: [0, -0.15], colors: ['#fff0b0', '#ffe9ac', '#fffeec'] },
      },
      shake: 0, volume: 0, speed: 1.25,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
