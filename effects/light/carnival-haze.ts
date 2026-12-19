import { defineEffect, keys } from '../../core/index.ts';
import { midwayFog, midwayStrand, midwayWheel } from '../../shapes/light-carnival-haze.ts';

export default defineEffect({
  id: 'light.carnival-haze',
  title: 'Dim carnival lights through haze',
  category: 'light',
  use: 'Place over a distant fairground to show strings of bulbs and a slowly turning wheel of lights through mist.',
  find: {
    en: ['dim carnival lights through haze', 'foggy fairground', 'hazy Ferris wheel lights', 'strings of festival bulbs', 'midway lights in the mist'],
    zh: ['薄雾中朦胧的游乐场灯光', '雾中摩天轮彩灯', '嘉年华灯串', '游乐园夜景'],
  },
  events: ['weather.fog'],
  timing: 'loop', duration: 6, release: 0.8,
  extent: 3.2, extentMax: 4.2,
  kind: 'glow', objects: [],
  params: {
    span: { default: 3.2, min: 2.3, max: 4.2, about: 'Half width of the fairground in the mist.' },
    count: { default: 12, min: 7, max: 16, about: 'Bulbs along the nearest string.' },
    sag: { default: 0.4, min: 0.18, max: 0.57, about: 'How low the string hangs at its centre.' },
    bulb: { default: 0.044, min: 0.032, max: 0.054, about: 'Bulb radius as a share of the span.' },
    wheel: { default: 0.46, min: 0.32, max: 0.58, about: 'Radius of the distant wheel relative to the span.' },
    mist: { default: 1, min: 0.45, max: 1.6, about: 'Density of the fog and the light scattered around each bulb.' },
    chase: { default: 0.83, min: 0.2, max: 1.3, about: 'Depth of the travelling dips in brightness.' },
    drift: { default: 0.62, min: 0.15, max: 1.2, about: 'How far the wind shifts the bands of haze each cycle.' },
  },
  variants: {
    closingTime: { about: 'Sparse amber lamps linger in deep fog after closing time.',
      colors: ['#ffc274', '#904151', '#ff7455'], speed: 0.67, params: { count: 7, mist: 1.46, wheel: 0.34, sag: 0.52 } },
    boardwalk: { about: 'Wide strings of pink and turquoise lights chase along a seaside promenade.',
      colors: ['#fd659b', '#3966ce', '#58ffe0'], speed: 1.4, params: { span: 4, sag: 0.21, count: 16, mist: 0.58, chase: 1.2 } },
    winterFair: { about: 'A tall silver wheel gleams above small blue bulbs in snow fog.',
      colors: ['#7fc9fc', '#5866b5', '#e6fbff'], params: { wheel: 0.57, bulb: 0.033, drift: 1.08, span: 2.6 } },
  },
  build(fx) {
    const { span, count, sag, bulb, wheel, mist, chase, drift } = fx.p as Record<
      'span' | 'count' | 'sag' | 'bulb' | 'wheel' | 'mist' | 'chase' | 'drift', number>;
    const size = span * Math.sqrt(fx.intensity);
    const phase = fx.rand.angle();
    const motion = fx.reduced ? 0 : 1;
    const flat = fx.look.solid > 0;
    const fade = keys([0, 1], [0.42, 0.54], [0.83, 0]);
    const close = flat ? { size: keys([0, 1], [0.35, 0.38], [0.59, 0]) } : { alpha: fade };
    const drawFog = () => fx.shape(midwayFog, {
      name: 'haze', size, color: 'secondary', color2: 'primary', glow: 0.08,
      p: { mist, phase, drift: u => drift * (motion ? 1 : 0.08) * Math.sin(2*Math.PI*u + phase) }, close,
    });
    if (flat) drawFog();
    fx.shape(midwayWheel, {
      name: 'wheelLights', size, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.38,
      p: { radius: wheel, phase: phase / (2*Math.PI), motion, mist, chase }, close,
    });
    fx.shape(midwayStrand, {
      name: 'distantLights', size, color: 'accent', color2: 'secondary', color3: 'primary', glow: 0.38,
      p: { count: Math.round(count * 1.25), sag: sag * 0.66, bulb: bulb * 0.74, far: 1, mist, phase, chase, motion }, close,
    });
    if (!flat) drawFog();
    fx.shape(midwayStrand, {
      name: 'festoon', size, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.56,
      p: { count: Math.round(count), sag, bulb, far: 0, mist, phase: phase + 2.3, chase, motion }, close,
    });
    fx.sound('sparkle', { volume: 0.14, pitch: 0.63 });
  },
});
