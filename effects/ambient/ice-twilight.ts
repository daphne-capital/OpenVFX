import { defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { blueHour, duskIce, eveningOrb, iceRange, polarShafts } from '../../shapes/ambient-ice-twilight.ts';

type Param = 'horizon' | 'deepen' | 'depth' | 'moonX' | 'moonSize' | 'ridge' | 'fractures' | 'frost' | 'reflection' | 'stars' | 'rays' | 'submerged';

function paint(fx: Fx<Param>, calm: boolean) {
  const { horizon, deepen, depth, moonX: sun, moonSize: radius, ridge: height, fractures: scale,
    frost, reflection: path, stars, rays, submerged } = fx.p;
  const seed = fx.rand.next();
  const strength = Math.min(1, Math.sqrt(fx.intensity)) * (calm ? 0.42 : 1);
  const alpha = keys([0, 0], [0.16, strength], [0.77, strength], [0.98, 0], [1, 0]);
  const night = (u: number) => calm ? 0.58 : ease.smooth(Math.min(1, Math.max(0, (u - 0.09) / deepen)));
  const drift = (u: number) => seed * 5 + (calm ? 0 : u * 1.8);
  const cold = (part: string) => fx.look.solid > 0 && !fx.recoloured(part) ? 0.86 : 0;
  fx.post(blueHour, {
    name: 'twilight', color: 'primary', color2: 'secondary', color3: 'accent', alpha,
    p: { horizon, sun, night, depth, submerged, drift, cold: cold('twilight') },
  });
  fx.post(polarShafts, {
    name: 'rays', color: 'accent', color2: 'primary', alpha,
    p: { sun, night, drift, submerged, rays },
  });
  fx.post(eveningOrb, {
    name: 'moon', color: 'primary', color2: 'core',
    alpha: keys([0, 0], [0.22, strength], [0.75, strength], [0.92, 0]),
    p: { horizon, sun, night, radius, stars },
  });
  fx.post(iceRange, {
    name: 'ridge', color: 'accent', color2: 'secondary', color3: 'primary', alpha,
    p: { horizon, sun, night, height, cold: cold('ridge') },
  });
  fx.post(duskIce, {
    name: 'ice', color: 'secondary', color2: 'primary', color3: 'accent', alpha,
    p: { horizon, sun, night, scale, frost, path, depth, drift, cold: cold('ice') },
  });
  fx.sound('rise', { pitch: 0.52, volume: 0.18 });
}

export default defineEffect({
  id: 'ambient.ice-twilight',
  title: 'Blue twilight on ice',
  category: 'ambient',
  kind: 'wash',
  objects: ['ice', 'ridge', 'moon'],
  use: 'Play over the whole view at nightfall to darken a frozen lake around a broken column of moonlight.',
  find: {
    en: ['deepening blue twilight on ice', 'frozen lake at dusk', 'blue hour ice reflection', 'moonlit ice', 'nightfall on a glacier'],
    zh: ['冰面蓝色暮光渐深', '冰湖黄昏', '冰面月光倒影', '冰川夜幕降临'],
  },
  events: ['scene.change', 'level.start'],
  timing: 'once',
  duration: 6,
  extent: 5,
  params: {
    horizon: { default: 0.04, min: -0.24, max: 0.28, about: 'Height of the far shore relative to the centre of the view.' },
    deepen: { default: 0.63, min: 0.32, max: 0.85, about: 'Fraction of the play it takes the last daylight to drain away.' },
    depth: { default: 1, min: 0.5, max: 1.2, about: 'How dark the foreground and upper sky become at night.' },
    moonX: { default: -0.25, min: -0.68, max: 0.68, about: 'Horizontal position of the moon and its reflection.' },
    moonSize: { default: 0.09, min: 0.045, max: 0.17, about: 'Radius of the moon as a fraction of half the screen height.' },
    ridge: { default: 0.29, min: 0.12, max: 0.43, about: 'Height of the peaks beyond the lake.' },
    fractures: { default: 2.8, min: 1.25, max: 4.6, about: 'Number of ice plates across a unit of the foreground.' },
    frost: { default: 1, min: 0.45, max: 2, about: 'Width of the frost lining each split in the ice.' },
    reflection: { default: 0.23, min: 0.08, max: 0.56, about: 'Width of the lane of light stretching towards the viewer.' },
    stars: { default: 0.46, min: 0.1, max: 0.95, about: 'Share of the sky cells that hold a star.' },
    rays: { default: 1, min: 0.25, max: 2, about: 'Strength of the slanting shafts of light.' },
    submerged: { default: 0, min: 0, max: 1, about: 'Move the source of light from the shore to the surface above, with 0 for a dry view.' },
  },
  variants: {
    underwaterShadow: {
      about: 'A deep blue shadow rises from below as the last shafts of surface light shrink underwater.',
      colors: ['#167fc9', '#102c75', '#70f4ff'], parts: { moon: { off: true }, ridge: { off: true }, ice: { off: true } },
      params: { submerged: 1, depth: 1.16, rays: 1.95, deepen: 0.68 },
    },
    roseDusk: {
      about: 'A broad rose reflection fills the lake beneath a large moon at the right of the pass.',
      colors: ['#a478cb', '#393479', '#ffb697', '#fff4cc'],
      params: { moonX: 0.43, moonSize: 0.16, reflection: 0.48, depth: 0.65, ridge: 0.18 },
    },
    blackIce: {
      about: 'A tiny moon and narrow silver seams cross great slabs of almost black ice.',
      colors: ['#398fc0', '#192d70', '#bdefff', '#efffff'],
      params: { horizon: 0.24, moonSize: 0.05, depth: 1.18, reflection: 0.1, fractures: 1.35, deepen: 0.36 },
    },
  },
  build(fx) { paint(fx, false); },
  reduced(fx) { paint(fx, true); },
});
