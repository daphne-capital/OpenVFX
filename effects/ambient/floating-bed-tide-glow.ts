import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { sleepingTide, tideBed, tideGlints } from '../../shapes/ambient-floating-bed-tide-glow.ts';

type Params = 'bedSize' | 'hover' | 'bob' | 'fold' | 'radius' | 'swell' | 'curls' | 'glints' | 'shine';

function build(calm: boolean, fx: Fx<Params>): void {
  const { bedSize, hover, bob, fold, radius, swell, curls, glints, shine } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const offset = fx.rand.angle();
  const phase = (u: number) => offset + (calm ? 0.12 * Math.sin(TAU * u) : TAU * u);
  const close = { size: keys([0, 1], [0.23, 0.93], [0.72, 0.08], [0.83, 0]) };
  const span = radius * k;
  const bed = bedSize * k;
  const motion = calm ? 0.15 : 1;
  fx.shape(sleepingTide, {
    name: 'swell', size: [span, 0.72 * k], pos: [0, -0.29 * k], close,
    color: 'primary', color2: 'secondary', color3: 'core', glow: 0.28,
    p: { phase, swell, curls, depth: 0.46, shine: 0.75 * shine },
  });
  fx.shape(tideBed, {
    name: 'bed', size: [bed, bed * 0.58], close,
    pos: (u) => [0.09 * k * motion * Math.cos(phase(u)), k * (hover + bob * motion * Math.sin(phase(u)))],
    rot: (u) => motion * 0.52 * bob * Math.cos(phase(u)),
    color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
    p: { fold },
  });
  fx.shape(sleepingTide, {
    name: 'foam', size: [span * 0.88, 0.64 * k], pos: [0, -0.53 * k], close,
    color: 'accent', color2: 'secondary', color3: 'core', glow: 0.32,
    p: { phase: (u) => 2.6 - phase(u), swell: swell * 0.81, curls: curls * 1.19, depth: 0.29, shine },
  });
  fx.shape(tideGlints, {
    name: 'glints', color: 'primary', color2: 'core', glow: 0.75, close,
    pos: [0, k * (hover + bob + bedSize * 0.27 + 0.44)], size: [span, 0.67 * k],
    p: { count: Math.max(1, Math.round(glints * k)), phase, motion, size: 0.12 * k * Math.sqrt(shine), arc: 0.12 },
  });
  fx.sound('rain', { loop: true, pitch: 0.68, volume: 0.14 });
  fx.sound('sparkle', { pitch: 0.78, volume: 0.26 });
}

export default defineEffect({
  id: 'ambient.floating-bed-tide-glow',
  title: 'Floating bed on a glowing tide',
  category: 'ambient',
  use: 'Place at the waterline of a dream scene to rock a quilted bed above two luminous swells.',
  find: {
    en: ['floating bed blue tide glow', 'dream bed on glowing waves', 'sleeping on a moonlit sea', 'levitating bed over water', 'luminous ocean lullaby'],
    zh: ['漂浮床蓝色潮汐光', '海面漂浮的床', '月光下的发光波浪', '梦境摇床', '潮汐微光'],
  },
  events: ['ambient.fireflies'],
  timing: 'loop', duration: 4, attack: 0.32, release: 0.72,
  extent: 2.38, extentMax: 3.12, elemental: true,
  kind: 'glow', objects: ['bed'],
  params: {
    bedSize: { default: 1.66, min: 1.23, max: 1.96, about: 'Half length of the bedstead and quilt in units.' },
    hover: { default: 0.51, min: 0.35, max: 0.92, about: 'Height of the mattress above the waterline.' },
    bob: { default: 0.145, min: 0.035, max: 0.24, about: 'Vertical travel and tilt on each swell.' },
    fold: { default: -0.24, min: -0.43, max: 0.025, about: 'Position of the folded blanket edge along the mattress.' },
    radius: { default: 2.36, min: 1.98, max: 3.05, about: 'Half span of the luminous tide in units.' },
    swell: { default: 0.31, min: 0.11, max: 0.43, about: 'Height of the curling wave crests.' },
    curls: { default: 7.4, min: 4, max: 12, about: 'How tightly the swells are spaced across the water.' },
    glints: { default: 9, min: 3, max: 16, about: 'Number of star reflections suspended in the spray.' },
    shine: { default: 1, min: 0.42, max: 1.65, about: 'Size of the glints and strength of each crest halo.' },
  },
  variants: {
    blueTide: { about: 'A deep blue sea with cyan foam for a moonlit dream.', colors: ['#268bff', '#172374', '#35dfed', '#d9ffff'], params: { swell: 0.41, radius: 2.75, glints: 14 } },
    lullaby: { about: 'Slow lavender ripples rock a small bed just above the water.', colors: ['#b586fd', '#453f9b', '#ffabea'], speed: 0.65, params: { bedSize: 1.35, bob: 0.06, glints: 4, curls: 4.5, swell: 0.16 } },
    sunrise: { about: 'A high drifting bed rides short amber waves at daybreak.', colors: ['#ffa844', '#aa3559', '#ffce7f'], params: { hover: 0.86, curls: 11, fold: -0.4, shine: 1.5 } },
  },
  build: build.bind(null, false),
  reduced: build.bind(null, true),
});
