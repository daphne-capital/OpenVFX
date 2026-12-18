import { defineEffect, keys } from '../../core/index.ts';
import { flareWedge } from '../../shapes/flare-wedge.ts';

function reflection(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
  const { spread, rows, chop, flare, drift, gleam, reach } = fx.p as Record<'spread' | 'rows' | 'chop' | 'flare' | 'drift' | 'gleam' | 'reach', number>;
  const size = reach * Math.sqrt(fx.intensity);
  const phase = (u: number) => u * 2 * Math.PI;
  const pulse = (u: number) => {
    const wave = 0.5 - 0.5 * Math.cos(2 * Math.PI * u);
    return calm ? 0.55 + 0.12 * wave : 1 - flare * (1 - wave * wave);
  };
  const p = { spread, rows: Math.round(rows), chop, pulse, phase, drift: calm ? 0.16 : drift, gleam };
  const close = { size: keys([0, 1], [0.24, 0.86], [0.72, 0], [1, 0]) };
  const surface = { size, close, space: 'ground' as const, dur: 2 };
  fx.shape(flareWedge, {
    ...surface, name: 'water', color: 'secondary', color2: 'primary', p: { ...p, pass: 0 },
  });
  fx.shape(flareWedge, {
    ...surface, name: 'reflection', color: 'primary', color2: 'accent', color3: 'core',
    p: { ...p, pass: 1 }, glow: 0.26,
  });
  fx.shape(flareWedge, {
    ...surface, name: 'whitecaps', color: 'accent', color2: 'core', p: { ...p, pass: 2 }, glow: 0.73,
  });
  fx.shape(flareWedge, {
    ...surface, name: 'glints', color: 'core', p: { ...p, pass: 3, gleam: calm ? gleam * 0.55 : gleam }, glow: 1,
  });
  fx.sound('hum' as Parameters<typeof fx.sound>[0], { loop: true, volume: 0.12 });
}

export default defineEffect({
  id: 'water.flare-wedge',
  title: 'Pulsing water wedge',
  category: 'water',
  use: 'Centre on a stretch of water to make a wedge of rippling reflections flare white and ebb.',
  find: {
    en: ['pulsing water wedge flaring white', 'bright light wedge on water', 'glitter path on waves', 'triangular reflection', 'shimmering sea glare'],
    zh: ['水面白光脉冲', '楔形波光', '水面扇形倒影', '海面粼粼闪光'],
  },
  events: ['ambient.fireflies'],
  timing: 'loop', duration: 2, release: 0.6,
  extent: 2.55, extentMax: 3.6,
  kind: 'reflect', objects: ['water'], elemental: true,
  params: {
    spread: { default: 0.66, min: 0.32, max: 0.8, about: 'Width of the fan at the near edge of the water.' },
    rows: { default: 14, min: 8, max: 23, about: 'Number of wave crests between the point and the near edge.' },
    chop: { default: 1, min: 0.25, max: 1.65, about: 'How deeply cross ripples break up the wave faces.' },
    flare: { default: 0.94, min: 0.1, max: 1, about: 'Depth of the ebb between white pulses.' },
    drift: { default: 1, min: 0.25, max: 1.4, about: 'Sideways rocking of the wave crests.' },
    gleam: { default: 1, min: 0.52, max: 1.38, about: 'Thickness of the whitecaps and length of their star points.' },
    reach: { default: 2.6, min: 1.65, max: 3.6, about: 'Scale of the water patch in world units.' },
  },
  variants: {
    brightWedge: {
      about: 'A steady bright wedge of sunlight across broad blue swells for an open bay.',
      colors: ['#42ccef', '#155697', '#ffdf86', '#fffef0'], params: { flare: 0.16, spread: 0.76, rows: 11, gleam: 1.22 },
    },
    moonPath: {
      about: 'A thin silver trail on quiet dark water for moonlit crossings.',
      colors: ['#4784bd', '#253671', '#b7ceff', '#f6faff'], speed: 0.65,
      params: { spread: 0.34, rows: 21, chop: 0.4, drift: 0.36, gleam: 0.74 },
    },
    sunset: {
      about: 'A short copper fan on rough waves for a sunset at the shore.',
      colors: ['#ff814b', '#70255b', '#ffc438', '#fff4bb'], parts: { glints: { off: true } },
      params: { rows: 9, reach: 2.1, chop: 1.6, flare: 0.6, spread: 0.73 },
    },
  },
  build(fx) { reflection(fx, false); },
  reduced(fx) { reflection(fx, true); },
});
