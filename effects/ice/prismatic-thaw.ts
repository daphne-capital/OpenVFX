import { defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { thawFilm } from '../../shapes/prismatic-thaw.ts';

type Controls = 'radius' | 'depth' | 'crystals' | 'streaks' | 'width' | 'slant' | 'delay' | 'boot';

function thaw(fx: Fx<Controls>, calm: boolean) {
  const { radius, depth, crystals, streaks, width, slant, delay, boot } = fx.p;
  const flat = fx.look.solid > 0;
  const r = radius * Math.sqrt(fx.intensity);
  const size = [r, r * depth] as const;
  const field = {
    crystals, streaks, band: width, slant, boot, phase: fx.rand.angle(),
    front: (u: number) => 1.22 - 2.56 * ease.smooth(Math.max(0, (u - delay) / (1 - delay))),
    drift: (u: number) => (calm ? 0 : 0.21) * ease.out(u),
  };
  const cool = (part: string) => flat && !fx.recoloured(part) && !fx.look.element;
  fx.shape(thawFilm, {
    name: 'frost', dur: 1.92, space: 'ground', size, glow: 0,
    color: cool('frost') ? 'accent' : 'secondary', color2: cool('frost') ? 'core' : 'primary', color3: 'core',
    p: { ...field, layer: 0 },
  });
  fx.shape(thawFilm, {
    name: 'streaks', dur: 1.92, space: 'ground', size, glow: 0,
    color: 'primary', color2: 'secondary', color3: 'accent',
    p: { ...field, layer: 1, prism: fx.recoloured('streaks') || fx.look.element ? 0 : 1 },
  });
  fx.shape(thawFilm, {
    name: 'crystals', dur: 1.92, space: 'ground', size, glow: flat ? 0 : 0.15,
    color: 'core', color2: cool('crystals') ? 'accent' : 'primary', color3: 'accent',
    p: { ...field, layer: 2 },
  });
  fx.sound('sparkle', { pitch: 1.36, volume: 0.45 });
  fx.sound('rain', { at: delay * 1.92, volume: 0.22, pitch: 1.54 });
}

export default defineEffect({
  id: 'ice.prismatic-thaw',
  title: 'Melting frost with rainbow streaks',
  category: 'ice',
  use: 'Place on the ground as a frozen patch thaws and sunlight splits into bands across the wet ice.',
  find: {
    en: ['melting frost rainbow streaks', 'prismatic thaw', 'rainbow ice melt', 'iridescent melting snow crystals'],
    zh: ['霜融化彩虹条纹', '冰霜消融', '七彩冰面反光', '雪花融化'],
  },
  events: ['spell.cast'],
  timing: 'once',
  duration: 2,
  extent: 2.6,
  extentMax: 3.6,
  elemental: true,
  kind: 'creep',
  objects: [],
  params: {
    radius: { default: 2.6, min: 1.55, max: 3.6, about: 'Half width of the frost field.' },
    depth: { default: 0.8, min: 0.48, max: 1, about: 'Depth relative to the full width.' },
    crystals: { default: 1.8, min: 1.1, max: 4, about: 'Crystal clusters per radius.' },
    streaks: { default: 2.2, min: 1, max: 3.6, about: 'Rainbow bands per radius.' },
    width: { default: 0.56, min: 0.28, max: 0.8, about: 'Share of the spacing covered by each streak.' },
    slant: { default: 0.53, min: -0.8, max: 0.8, about: 'Slope of the rainbow streaks across the sheet.' },
    delay: { default: 0.12, min: 0.02, max: 0.38, about: 'Fraction of the play before melting begins.' },
    boot: { default: 0, min: 0, max: 1, about: 'Shape the frost from an open patch at 0 into a boot tread at 1.' },
  },
  variants: {
    diffractionDrift: {
      about: 'Parallel lines of light split into rainbow bands and drift across the ground.',
      speed: 0.7,
      params: { radius: 3.3, depth: 0.94, streaks: 3.2, width: 0.42, slant: -0.55, delay: 0.37 },
      parts: { frost: { size: 0.36, colors: ['#37265a', '#201842', '#906bbe'] }, crystals: { off: true } },
    },
    footprint: {
      about: 'A single icy bootprint dissolves from toe to heel after a step.',
      params: { boot: 1, depth: 1, delay: 0.28, slant: 0.12 },
      parts: { streaks: { off: true } },
    },
    sunbeam: {
      about: 'Broad shafts of light sweep a shallow frozen puddle in the morning.',
      params: { streaks: 1.2, width: 0.78, depth: 0.53, slant: -0.55, delay: 0.04 },
    },
    blueHour: {
      about: 'Fine blue streaks linger on the ice in cold twilight.',
      colors: ['#50c5ff', '#343d95', '#86ffce'],
      params: { crystals: 3.8, streaks: 3.2, width: 0.32, delay: 0.35 },
    },
  },
  build(fx) { thaw(fx, false); },
  reduced(fx) { thaw(fx, true); },
});
