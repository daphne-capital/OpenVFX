import { defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import {
  coilCrestHighlight,
  springTableBase,
  tinCoilSpring,
} from '../../shapes/ambient-coiled-spring-toy-stair-walk.ts';

type Params =
  | 'turnCount'
  | 'rippleSpeed'
  | 'waveDepth'
  | 'coilHeight'
  | 'coilRadius'
  | 'wireGauge'
  | 'glintRate'
  | 'dustRate';

const UP = Math.PI / 2;
// Two seconds: 30 exact frames at 15 fps (toon) and 24 exact frames at 12 fps (pixel), so loops never stutter.
const PERIOD = 2;
const RELEASE = 0.65;
const ATTACK = 0.2;

/** Solid closing compression shrink over the release, cutting cleanly to 0 before the release ends. */
function closeCoil(flat: boolean): (e: number) => number {
  return (e) => {
    const s = e < 0.14 ? 1 + 0.04 * ease.out(e / 0.14) : 1.04 * (1 - ease.in(Math.min(1, (e - 0.14) / 0.72)));
    return flat && s < 0.15 ? 0 : Math.max(0, s);
  };
}

/** Shared builder for full and calm reduced-motion versions. */
function make(fx: Fx<Params>, calmMode: boolean): void {
  const turns = Math.round(fx.p.turnCount);
  const cycles = calmMode ? 0 : Math.round(fx.p.rippleSpeed);
  const waveDepth = calmMode ? fx.p.waveDepth * 0.3 : fx.p.waveDepth;
  const coilH = fx.p.coilHeight;
  const coilR = fx.p.coilRadius;
  const gauge = fx.p.wireGauge;
  const n = fx.intensity;
  const phase = fx.rand.next();

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const shut = closeCoil(flat);
  const shrinkOut = { size: keys([0, 1], [0.34, 0]) };

  // Frame the sprung coil comfortably inside an isotropic square quad with generous margin around top & base!
  const quad = Math.max(coilH * 0.96, coilR * 1.95);
  const hSpan = Math.min(1.22, coilH / quad);
  const baseRx = Math.min(0.42, (coilR * 0.72) / quad);
  const quadPos: readonly [number, number] = [0, 0.2];
  const tableY = quadPos[1] - 0.62 * quad;
  const midY = quadPos[1] + (-0.58 + hSpan * 0.5) * quad;

  // ---- 1. Flat tabletop plinth with rebound ring (`table`).
  fx.shape(springTableBase, {
    name: 'table',
    pos: quadPos,
    size: quad,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: 0.14,
    p: { baseRx, cycles, waveDepth, phase },
    close: { size: shut },
  });

  // ---- 2. Tall sprung tin wire coil with bending turns (`coil`).
  fx.shape(tinCoilSpring, {
    name: 'coil',
    pos: quadPos,
    size: quad,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: 0.24,
    p: { turns, hSpan, baseRx, gauge, waveDepth, cycles, phase },
    close: { size: shut },
  });

  // ---- 3. Luminous traveling crest highlight overlay riding the bending loops (`crest`).
  fx.shape(coilCrestHighlight, {
    name: 'crest',
    pos: quadPos,
    size: quad,
    color: 'core',
    color2: 'accent',
    color3: 'primary',
    glow: 0.9,
    p: { turns, hSpan, baseRx, gauge, waveDepth, cycles, phase },
    close: { size: shut },
  });

  // ---- 4. Crisp metallic rim glints flashing off the bending turns (`glints`, buoyant drift).
  // Longest life (0.5 s) divides PERIOD = 2 s cleanly so the loop closes seamlessly.
  const glintRate = fx.p.glintRate * n;
  if (glintRate > 0) {
    fx.sprites({
      name: 'glints',
      at: 0.14,
      sprite: 'flare',
      rate: glintRate,
      life: [0.28, 0.5],
      from: { shape: 'box', w: baseRx * quad * 2.5, h: hSpan * quad * 0.98, at: [0, midY] },
      dir: UP,
      spread: 1.8,
      speed: calmMode ? [0.08, 0.18] : [0.2, 0.48],
      gravity: calmMode ? -0.22 : -0.55,
      drag: 1.7,
      rot: [-0.45, 0.45],
      size: [0.1, 0.165],
      sizeOver: keys([0, 0.2], [0.26, 1], [0.72, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fade(0.14, 0.35),
      color: ['core', 'accent', 'primary'],
      glow: 1,
      close: { size: keys([0, 1], [0.3, 0]) },
    });
  }

  // ---- 5. Sunlit tabletop dust specks disturbed around the base of the coil (`motes`, real downward gravity!).
  // Longest life (1.0 s) divides PERIOD = 2 s cleanly.
  const dustRate = fx.p.dustRate * n;
  if (dustRate > 0) {
    fx.sprites({
      name: 'motes',
      at: 0.16,
      sprite: 'mote',
      rate: dustRate,
      life: [0.55, 1.0],
      from: { shape: 'box', w: Math.min(quad * 1.45, baseRx * quad * 3.2), h: 0.26, at: [0, tableY + 0.2] },
      dir: UP,
      spread: 1.9,
      speed: calmMode ? [0.16, 0.34] : [0.4, 0.86],
      gravity: calmMode ? 0.6 : 1.5,
      drag: 1.1,
      wobble: calmMode ? undefined : { amp: 0.05, freq: 1.6 },
      size: [0.065, 0.105],
      sizeOver: pix
        ? keys([0, 0.35], [0.18, 1], [0.76, 0.8], [1, 0])
        : keys([0, 0.28], [0.18, 1], [0.78, 0.82], [1, 0.14]),
      alphaOver: pix ? undefined : fade(0.14, 0.35),
      color: ['core', 'secondary', 'accent'],
      glow: 0.78,
      close: shrinkOut,
    });
  }

  // ---- 6. Ambient light tracking the traveling crest along the spring (`light`).
  fx.light({
    name: 'light',
    pos: [0, midY],
    color: 'accent',
    intensity: (u) => (calmMode ? 0.65 : 0.58 + 0.32 * (0.5 + 0.5 * Math.cos(TAU * (cycles * u + phase)))),
    radius: quad * 2.4,
    close: { alpha: keys([0, 1], [0.82, 0]) },
  });

  // ---- Sounds: subtle metallic wire hum loop, bright spring ping on entry, and quiet settle on stop.
  fx.sound('portal', { loop: true, pitch: 1.35, volume: 0.16 });
  fx.sound('sparkle', { at: 0.08, pitch: 1.22, volume: 0.34 });
  fx.sound('pop', { when: 'stop', pitch: 1.08, volume: 0.28 });
}

export default defineEffect({
  id: 'ambient.coiled-spring-toy-stair-walk',
  title: 'Coiled Spring Toy Stair Walk',
  category: 'ambient',
  kind: 'pathpulse',
  objects: ['table', 'coil'],
  use: 'A tall sprung tin wire coil stands on a tabletop while a bright ripple crest runs down from the top turn to the bottom, bending each loop as it passes and rebounding back up; place on a bench or prop and stop when leaving.',
  find: {
    en: [
      'coiled spring',
      'spring toy',
      'tin coil',
      'coil ripple',
      'wire spring',
      'spring wave',
      'slinky wave',
      'metal coil',
      'stair walk toy',
    ],
    zh: ['弹簧玩具', '铁皮弹簧', '线圈波纹', '弹性波', '复古弹簧', '桌面摆件'],
  },
  events: ['ambient.fireflies', 'ambient.dust'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: ATTACK,
  center: [0, 0.2],
  extent: 2.05,
  extentMax: 3.15,
  elemental: true,
  source: 'coiled-spring-toy-stair-walk/tin-coil-ripple-wave',
  params: {
    turnCount: {
      default: 6,
      min: 4,
      max: 8,
      about: 'Number of sprung tin coil turns stacked above the tabletop; rounded to a whole number.',
    },
    rippleSpeed: {
      default: 2,
      min: 1,
      max: 3,
      about: 'Down-and-up wave round trips per 2 s loop; rounded to a whole number so the loop closes cleanly.',
    },
    waveDepth: {
      default: 0.75,
      min: 0.15,
      max: 1.4,
      about: 'How strongly each coil loop bends, bulges and sways as the bright ripple crest passes through it.',
    },
    coilHeight: {
      default: 1.55,
      min: 0.95,
      max: 2.25,
      about: 'Sprung standing height of the tin coil above the table in units.',
    },
    coilRadius: {
      default: 0.95,
      min: 0.55,
      max: 1.38,
      about: 'Width of the tin coil turns and tabletop base in units.',
    },
    wireGauge: {
      default: 1.0,
      min: 0.6,
      max: 1.6,
      about: 'Thickness of the flat metal coil ribbon turns.',
    },
    glintRate: {
      default: 12,
      min: 0,
      max: 30,
      about: 'Metallic rim glints flashing off the bending turns per second; 0 for none.',
    },
    dustRate: {
      default: 10,
      min: 0,
      max: 26,
      about: 'Sunlit tabletop dust specks stirred around the coil base per second; 0 for none.',
    },
  },
  variants: {
    rainbowPlastic: {
      about: 'A retro iridescent rainbow coil: eight vibrant cyan, violet and yellow loops rippling briskly with deep flex.',
      colors: ['#28e8ff', '#a83bff', '#ffda38'],
      params: { turnCount: 8, rippleSpeed: 3, waveDepth: 1.25, glintRate: 22 },
    },
    antiqueBrass: {
      about: 'A heavy antique brass workshop spring: thick warm gold-bronze ribbon turns rolling slowly over a walnut bench.',
      colors: ['#f2be4c', '#6e4526', '#ff7b3a'],
      speed: 0.75,
      params: { wireGauge: 1.5, rippleSpeed: 1, waveDepth: 0.95 },
    },
    steelDesk: {
      about: 'A tall slender chrome-steel desk spring: eight tight silver-blue turns shimmering cleanly with no dust.',
      colors: ['#c4dcff', '#3a5582', '#64ffe0'],
      params: { turnCount: 8, coilHeight: 2.05, coilRadius: 0.72, dustRate: 0 },
    },
    squatSpring: {
      about: 'A short wide bouncy compression coil: four chunky emerald-gold turns flexing heavily near the tabletop.',
      colors: ['#54f08a', '#1e5c4e', '#ffe45e'],
      params: { turnCount: 4, coilHeight: 1.0, coilRadius: 1.32, wireGauge: 1.45, waveDepth: 1.3 },
    },
    calmWire: {
      about: 'A quiet slender wire spring idling gently with a slow low-amplitude ripple and sparse glints.',
      params: { rippleSpeed: 1, waveDepth: 0.25, wireGauge: 0.68, glintRate: 4, dustRate: 4 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
