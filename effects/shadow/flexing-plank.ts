import { clamp01, defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { flexingPlank } from '../../shapes/flexing-plank.ts';

type Key = 'span' | 'depth' | 'thickness' | 'sag' | 'gap' | 'slant' | 'grain' | 'peak';

function build(fx: Fx<Key>) {
  const { span, depth, thickness, sag, gap, slant, grain, peak } = fx.p as Record<Key, number>;
  const size = (u: number) => span * Math.sqrt(fx.intensity) * ease.outCubic(clamp01(u / 0.13))
    * ease.smooth(clamp01((0.96 - u) / 0.15));
  const bend = (u: number) => {
    const load = ease.smooth(clamp01((u - 0.1) / (peak - 0.1)));
    const release = clamp01((u - peak - 0.07) / (0.84 - peak));
    if (fx.reduced) return sag * (0.44 + 0.23 * load * (1 - ease.smooth(release)));
    // A short spring back past straight, then a smaller downward deflection.
    return sag * load * Math.cos(release * 6.7) * (1 - release) ** 2;
  };
  const wood = { bend, depth, thickness, gap, slant, grain, knot: fx.rand.range(-0.53, -0.16), phase: fx.rand.angle() };
  const tint = fx.recoloured('shadow');
  fx.shape(flexingPlank, {
    name: 'shadow', size, dur: fx.duration, glow: 0,
    color: tint ? 'primary' : 'dark', color2: 'secondary', color3: 'accent',
    p: { ...wood, layer: 0, tint: tint ? 1 : 0 },
  });
  fx.shape(flexingPlank, {
    name: 'cutEdge', size, dur: fx.duration, glow: 0,
    color: 'secondary', color2: 'primary', color3: 'accent', p: { ...wood, layer: 1 },
  });
  fx.shape(flexingPlank, {
    name: 'face', size, dur: fx.duration, glow: 0,
    color: 'primary', color2: 'secondary', color3: 'accent', p: { ...wood, layer: 2 },
  });
  fx.sound('hit', { at: fx.duration * peak, volume: 0.21, pitch: 0.57 });
}

export default defineEffect({
  id: 'shadow.flexing-plank', category: 'shadow', title: 'Flexing plank and shifting shadow',
  kind: 'shadow', objects: ['face', 'cutEdge'],
  use: 'Place below the middle of a wooden board when a load bends it and draws its shadow closer.',
  find: {
    en: ['wooden board bending shadow shift', 'flexing plank shadow', 'sagging floorboard', 'bowing timber', 'wood spring back'],
    zh: ['木板弯曲阴影移动', '木板受压下弯', '木板回弹', '地板弯曲投影'],
  },
  events: ['hit.heavy'], timing: 'once', duration: 2.2, extent: 2.4, extentMax: 3.2,
  params: {
    span: { default: 2.4, min: 1.55, max: 3.2, about: 'Half size of the board and its projected shadow in scene units.' },
    depth: { default: 0.21, min: 0.13, max: 0.28, about: 'Width of the visible top surface relative to the span.' },
    thickness: { default: 0.11, min: 0.07, max: 0.16, about: 'Thickness of the sawn front edge.' },
    sag: { default: 0.42, min: 0.15, max: 0.54, about: 'Maximum dip of the middle between the two fixed ends.' },
    gap: { default: 0.48, min: 0.34, max: 0.57, about: 'Separation of the board and its shadow before loading.' },
    slant: { default: 0.13, min: -0.09, max: 0.19, about: 'Sideways throw of the shadow from the overhead light.' },
    grain: { default: 5, min: 3, max: 9, about: 'Number of growth lines crossing the width of the board.' },
    peak: { default: 0.44, min: 0.29, max: 0.6, about: 'Fraction of the play when pressure reaches its peak.' },
  },
  variants: {
    underPressure: { about: 'A thin oak board bends deeply and holds the weight before springing back.',
      colors: ['#d08b48', '#65341e', '#ffd58d'], params: { sag: 0.54, thickness: 0.075, peak: 0.56, gap: 0.38 }, speed: 0.8 },
    sleeper: { about: 'A thick dark sleeper gives only a little under a sudden impact.',
      colors: ['#915739', '#41232a', '#d79363'], params: { depth: 0.28, thickness: 0.16, grain: 8, sag: 0.17, peak: 0.3 }, speed: 1.3 },
    footbridge: { about: 'A narrow sunbleached walkway plank casts a long shadow to the left.',
      colors: ['#dbc9a3', '#665856', '#fff1c6'], params: { depth: 0.14, grain: 3, gap: 0.57, slant: -0.09, sag: 0.33 } },
  },
  build, reduced: build,
});
