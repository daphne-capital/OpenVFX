import { defineEffect, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { dustFold, dustReflection } from '../../shapes/rose-dust-haze.ts';

function morning(fx: Fx, calm: boolean) {
  const { width, depth, drift, curl, grains, grainSize, veil, water } = fx.p as Record<'width' | 'depth' | 'drift' | 'curl' | 'grains' | 'grainSize' | 'veil' | 'water', number>;
  const k = Math.sqrt(fx.intensity);
  const w = width * k;
  const h = depth * k;
  const travel = drift * (calm ? 0.12 : 1);
  const flat = fx.look.solid > 0;
  const thin = keys([0, 1], [0.42, 0.65], [0.92, 0]);
  const close = { p: { veil: thin }, alpha: thin };
  const phase = fx.rand.next() * 8;
  if (water > 0) {
    fx.shape(dustReflection, {
      name: 'reflections', pos: [0, -0.78 * h], size: [w, h * 0.44],
      color: 'primary', color2: 'secondary', color3: 'core', glow: 0.12,
      p: { travel, sheen: water }, close: { size: thin },
    });
  }
  fx.shape(dustFold, {
    name: 'haze', pos: [-w * 0.04, h * 0.09], size: [w * 0.96, h * 1.24],
    color: 'accent', color2: 'secondary', color3: 'core',
    alpha: flat ? 1 : 0.84, glow: 0.06, close,
    p: { phase, travel: travel * 0.55, curl, veil },
  });
  fx.shape(dustFold, {
    name: 'sunlight', pos: [w * 0.17, h * 0.38], size: [w * 0.74, h * 0.66],
    color: 'primary', color2: 'accent', color3: 'core',
    alpha: flat ? 1 : 0.64, glow: 0.28, close,
    p: { phase: phase + 2.4, travel: travel * 0.76, curl, veil: veil * 0.87 },
  });
  fx.shape(dustFold, {
    name: 'wisps', pos: [w * 0.04, -h * 0.23], size: [w * 0.91, h * 0.61],
    color: 'secondary', color2: 'accent', color3: 'core',
    alpha: flat ? 1 : 0.8, glow: 0.07, close,
    p: { phase: phase + 5.6, travel, curl, veil: veil * 0.93 },
  });
  fx.sprites({
    name: 'dust', sprite: 'mote', rate: grains * fx.intensity, life: [1.25, 2],
    from: { shape: 'box', w: 1.48 * w, h: 1.45 * h, at: [-0.14 * travel * k, 0.28 * h] },
    dir: 0, spread: 0.44, speed: [0.08 * travel * k, 0.29 * travel * k],
    gravity: -0.065 * travel * k, drag: 0.44,
    size: [grainSize * 0.52 * k, grainSize * k], sizeOver: keys([0, 0], [0.25, 1], [0.74, 0.91], [1, 0]),
    color: ['secondary', 'primary', 'core', 'accent'], alphaOver: fade(0.25, 0.34), glow: 0.46,
    close: { size: keys([0, 1], [0.45, 0]) },
  });
  fx.sound('sweep', { loop: true, pitch: 0.58, volume: 0.08 });
}

export default defineEffect({
  id: 'ambient.rose-dust-haze',
  title: 'Morning dust haze',
  category: 'ambient',
  use: 'Place across a sunlit clearing at dawn for drifting banks of fine dust and scattered flecks of light.',
  find: {
    en: ['pale rose morning dust haze', 'sunlit dust hanging in air', 'dawn haze', 'drifting powder mist', 'dust over water'],
    zh: ['淡玫瑰色晨霭', '晨光中的浮尘', '水面薄雾', '飘动的尘雾'],
  },
  events: ['ambient.dust', 'weather.fog'],
  timing: 'loop', duration: 4, attack: 0.52, release: 1,
  extent: 3.2, extentMax: 4.3,
  kind: 'vapour', objects: [],
  params: {
    width: { default: 3.1, min: 2.3, max: 4.2, about: 'Half the span of the drifting bank.' },
    depth: { default: 1.26, min: 0.86, max: 1.65, about: 'Height of the folds and the air occupied by the grains.' },
    drift: { default: 0.85, min: 0.3, max: 1.4, about: 'Speed of the dust and the travel of the billows.' },
    curl: { default: 0.95, min: 0.36, max: 1.32, about: 'How far the lips of the folds billow out of line.' },
    grains: { default: 32, min: 14, max: 68, about: 'Dust grains that catch the light each second.' },
    grainSize: { default: 0.074, min: 0.045, max: 0.11, about: 'Radius of the nearest sunlit grains.' },
    veil: { default: 1, min: 0.8, max: 1.24, about: 'Thickness of the suspended dust in each fold.' },
    water: { default: 0, min: 0, max: 1.3, about: 'Width of reflected streaks on water below the dust, 0 for none.' },
  },
  variants: {
    roseDawn: {
      about: 'Pale rose and peach light pool in thick dust at first light.',
      colors: ['#ffbec9', '#bd7597', '#ffdbbe', '#fff1df'], params: { veil: 1.18, drift: 0.5, grains: 44 },
    },
    overWater: {
      about: 'A low pale dust bank floats above broken silver reflections on still water.',
      colors: ['#ecdacb', '#7399ad', '#ffead2', '#fffbed'],
      params: { water: 1.2, depth: 1.05, curl: 0.54, grains: 24 },
      parts: { reflections: { colors: ['#a3cedd', '#41779c', '#fff3dc'] } },
    },
    dryGust: {
      about: 'A gust rolls ochre dust into high folds with coarse grains in the foreground.',
      colors: ['#f3b967', '#a56047', '#ffdc93'],
      params: { grains: 61, grainSize: 0.1, drift: 1.38, curl: 1.28, depth: 1.58 }, speed: 1.42,
    },
  },
  build(fx) { morning(fx, false); },
  reduced(fx) { morning(fx, true); },
});
