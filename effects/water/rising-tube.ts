import { defineEffect } from '../../core/index.ts';
import { tubeFill } from '../../shapes/rising-tube.ts';

type Builder = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function fillTube(fx: Builder, calm: boolean) {
  const { radius, height, level, fillTime, ripple, count, bubbleSize, current, bore, tubes } = fx.p as Record<'radius' | 'height' | 'level' | 'fillTime' | 'ripple' | 'count' | 'bubbleSize' | 'current' | 'bore' | 'tubes', number>;
  const group = Math.round(tubes);
  const size = (u: number) => {
    const open = Math.min(1, u / 0.12, (1 - u) / 0.21);
    return 2.15 * Math.sqrt(fx.intensity) * open * open * (3 - 2 * open);
  };
  const p = {
    radius: radius / group, height, rows: count, bead: bubbleSize / group, bore, group,
    shine: fx.look.solid > 0 ? 1 : 0.48,
    level: (u: number) => {
      const t = Math.max(0, Math.min(1, (u - 0.065) / fillTime));
      const start = calm ? level * 0.62 : 0.075;
      return start + (level - start) * t * t * (3 - 2 * t);
    },
    phase: (u: number) => u * current * (calm ? 0.18 : 1),
    wave: (u: number) => ripple * (calm ? 0.13 : 1) * (1 - 0.8 * Math.min(1, Math.max(0, (u - fillTime) * 6))),
  };
  fx.shape(tubeFill, {
    name: 'water', size, dur: 2.6, color: 'primary', color2: 'secondary', color3: 'accent',
    glow: 0.08, p: { ...p, pass: 0 },
  });
  fx.shape(tubeFill, {
    name: 'bubbles', size, dur: 2.6, color: 'accent', color2: 'primary', color3: 'core',
    glow: 0.42, p: { ...p, pass: 1 },
  });
  fx.shape(tubeFill, {
    name: 'meniscus', size, dur: 2.6, color: 'core', color2: 'primary', color3: 'accent',
    glow: 0.36, p: { ...p, pass: 2 },
  });
  fx.shape(tubeFill, {
    name: 'glass', size, dur: 2.6, color: 'primary', color2: 'secondary', color3: 'core',
    glow: 0.15, p: { ...p, pass: 3 },
  });
  fx.sound('splash' as Parameters<typeof fx.sound>[0], { at: 0.21, volume: 0.35 });
}

export default defineEffect({
  id: 'water.rising-tube',
  title: 'Water rising in a tube',
  category: 'water',
  use: 'Place at the middle of a glass gauge to show a reservoir filling or a water pump starting.',
  find: {
    en: ['water rising in tube', 'glass cylinder filling with water', 'liquid level rising', 'bubbling water gauge'],
    zh: ['管内水位上升', '玻璃量筒注水', '液面升高', '冒泡水柱'],
  },
  events: ['water.splash'],
  elemental: true,
  timing: 'once',
  duration: 2.6,
  extent: 2.04,
  extentMax: 2.16,
  kind: 'liquid',
  objects: ['glass'],
  params: {
    radius: { default: 0.34, min: 0.24, max: 0.45, about: 'Width of the bore and the curved glass lip.' },
    height: { default: 0.76, min: 0.56, max: 0.82, about: 'Height of the graduated column.' },
    level: { default: 0.88, min: 0.42, max: 0.94, about: 'Fraction of the vessel filled at rest.' },
    fillTime: { default: 0.64, min: 0.34, max: 0.73, about: 'Share of the play spent raising the waterline.' },
    ripple: { default: 0.032, min: 0.005, max: 0.055, about: 'Wave amplitude on the moving surface.' },
    count: { default: 4, min: 2, max: 7, about: 'Bubble rows along a full tube.' },
    bubbleSize: { default: 0.052, min: 0.03, max: 0.094, about: 'Radius of the air pockets under the waterline.' },
    current: { default: 19, min: 8, max: 32, about: 'Speed of the current carrying the bubbles.' },
    bore: { default: 0, min: 0, max: 0.64, about: 'Width of the dry opening through the column, 0 for a solid fill.' },
    tubes: { default: 1, min: 1, max: 3, about: 'Number of parallel tubes in the gauge.' },
  },
  variants: {
    lightOrbs: {
      about: 'Three glass tubes carry bright gold orbs up through violet fluid for a charging machine.',
      colors: ['#754ace', '#272362', '#ffe768', '#fffce3'],
      params: { tubes: 3, radius: 0.44, bubbleSize: 0.091, count: 3, current: 30, fillTime: 0.36 },
      parts: { bubbles: { colors: ['#ffe569', '#ff9c3a', '#ffffed'], blend: 'add' } },
    },
    hollowColumn: {
      about: 'A wide sleeve of water rises around an open centre without the glass gauge.',
      params: { bore: 0.55, radius: 0.45, ripple: 0.049, bubbleSize: 0.037 },
      parts: { glass: { off: true } },
      colors: ['#19bddb', '#1559ae', '#6aedff', '#dbffff'],
    },
    slowSample: {
      about: 'A slender sample tube fills halfway with a few large bubbles for a slow measurement.',
      params: { radius: 0.25, count: 2, level: 0.51, ripple: 0.009, current: 9, bubbleSize: 0.074 },
      speed: 0.78, colors: ['#49dbab', '#14695c', '#c5ff92'],
    },
  },
  build(fx) { fillTube(fx, false); },
  reduced(fx) { fillTube(fx, true); },
});
