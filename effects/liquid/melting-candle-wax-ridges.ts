import { defineEffect, ease } from '../../core/index.ts';
import { waxPillar, waxRunnels, waxWick } from '../../shapes/liquid-melting-candle-wax-ridges.ts';

type Knob = 'radius' | 'height' | 'count' | 'reach' | 'thickness' | 'meltTime' | 'flameSize';

export default defineEffect({
  id: 'liquid.melting-candle-wax-ridges',
  title: 'Melting candle wax ridges',
  category: 'liquid',
  use: 'When a lit candle is set down, play at its centre to show the molten rim spilling into raised, glossy trails.',
  find: {
    en: ['melting candle wax ridges', 'dripping pillar candle', 'wax runs', 'molten wax rivulets', 'candle tears', 'wax pooling around wick'],
    zh: ['蜡烛融化蜡痕', '烛泪流淌', '蜡油挂壁', '烛芯熔池', '滴蜡', '蜡烛表面凸起的蜡条'],
  },
  events: ['item.drop'],
  kind: 'drops',
  objects: ['pillar'],
  timing: 'once',
  duration: 3.6,
  extent: 1.65,
  extentMax: 2.1,
  params: {
    radius: { default: 0.93, min: 0.62, max: 1.18, about: 'Half-width of the wax column and its rolled lip.' },
    height: { default: 1.24, min: 0.91, max: 1.52, about: 'Half-height of the column below the flame.' },
    count: { default: 6, min: 4, max: 8, about: 'Number of individual ridges fed by the melting rim.' },
    reach: { default: 1, min: 0.51, max: 1.14, about: 'How far the longest wax fingers creep down the side.' },
    thickness: { default: 1, min: 0.71, max: 1.2, about: 'Thickness of each ridge relative to the gap between runs.' },
    meltTime: { default: 0.73, min: 0.43, max: 0.88, about: 'Fraction of the play until the wax stops advancing.' },
    flameSize: { default: 0.37, min: 0.25, max: 0.48, about: 'Size of the wick flame above the pool.' },
  },
  variants: {
    beeswax: {
      about: 'A squat honey candle with four broad, slow streams of wax.',
      colors: ['#ffb740', '#994018', '#ffe68a', '#fff4cc'],
      params: { radius: 1.14, height: 0.94, count: 4, thickness: 1.17, meltTime: 0.87 },
    },
    vigil: {
      about: 'A tall red vigil candle with narrow, nearly full-length tears.',
      colors: ['#df3655', '#68123c', '#ff8959', '#ffecd1'],
      params: { radius: 0.67, height: 1.49, count: 5, reach: 1.13, thickness: 0.79, flameSize: 0.29 },
    },
    frost: {
      about: 'A blue votive with a short fringe of icy wax and no flame.',
      colors: ['#81cfff', '#344ba2', '#b0faff', '#f0ffff'],
      params: { count: 8, reach: 0.57, meltTime: 0.46 },
      parts: { flame: { off: true } },
    },
  },
  build(fx) {
    const { radius, height, count, reach, thickness, meltTime, flameSize } = fx.p as Record<Knob, number>;
    const phase = fx.rand.next() * Math.PI * 2;
    const k = Math.sqrt(fx.intensity);
    const scale = (u: number) => k * ease.outCubic(Math.min(1, u / 0.095))
      * ease.smooth(Math.min(1, Math.max(0, (0.97 - u) / 0.18)));
    const width = (u: number) => radius * scale(u);
    const tall = (u: number) => height * scale(u);
    const melt = (u: number) => Math.min(1, u / meltTime);
    const breathe = (u: number) => Math.sin(phase + 16 * u) * 0.64 + Math.sin(phase + 27 * u) * 0.36;
    fx.shape(waxPillar, {
      name: 'pillar', size: [width, tall], color: 'primary', color2: 'secondary', color3: 'core',
      p: { heat: u => 0.48 + 0.32 * melt(u) + 0.15 * breathe(u) },
    });
    fx.shape(waxRunnels, {
      name: 'ridges', size: [width, tall], color: 'accent', color2: 'secondary', color3: 'core',
      p: { count: Math.round(count), reach, thickness, melt, phase },
    });
    const fire = (u: number) => flameSize * (1 + 0.07 * breathe(u));
    fx.shape(waxWick, {
      name: 'flame', size: [u => 0.54 * fire(u) * scale(u), u => fire(u) * scale(u)],
      pos: u => [0, (height * 0.7 + 0.92 * fire(u)) * scale(u)],
      color: 'accent', color2: 'primary', color3: 'core', glow: 0.35,
      p: { bend: u => 0.31 * breathe(u) },
    });
    fx.sound('whoosh', { at: 0.05, volume: 0.11 });
  },
});
