import { defineEffect, keys, type Fx } from '../../core/index.ts';
import { stellarSurface } from '../../shapes/starspot-swirl.ts';

type Controls = 'radius' | 'count' | 'spread' | 'twist' | 'rays' | 'grain' | 'drift';

function stellarLoop(calm: boolean) {
  return function build(fx: Fx<Controls>) {
    const { radius, count, spread, twist, rays, grain, drift } = fx.p as Record<Controls, number>;
    const seed = fx.rand.range(0, Math.PI * 2);
    const size = radius * Math.sqrt(fx.intensity) / 0.72;
    const phase = (u: number) => {
      const a = u * Math.PI * 2;
      return calm ? 0.075 * Math.sin(a) : a + drift * Math.sin(a);
    };
    const p = { seed, phase, count: Math.round(count), spread, twist, rays, grain };
    const close = { size: keys([0, 1], [0.12, 1.02], [0.45, 0.57], [0.66, 0.15], [0.76, 0], [1, 0]) };
    fx.shape(stellarSurface, { name: 'corona', size, close, color: 'secondary', color2: 'accent', glow: 0.58, p: { ...p, layer: 0 } });
    fx.shape(stellarSurface, { name: 'star', size, close, color: 'primary', color2: 'secondary', color3: 'core', glow: 0, p: { ...p, layer: 1 } });
    fx.shape(stellarSurface, { name: 'storms', size, close, color: fx.recoloured('storms') ? 'accent' : 'bad', color2: 'secondary', color3: 'primary', glow: 0, p: { ...p, layer: 2 } });
    fx.sound('hit', { when: 'stop', volume: 0.12 });
  };
}

export default defineEffect({
  id: 'cosmic.starspot-swirl',
  title: 'Swirling starspots',
  category: 'cosmic',
  use: 'Centre on a star in a solar map to show red magnetic storms winding across its surface.',
  find: {
    en: ['reddish patches swirling on star', 'rotating sunspots', 'red stellar vortices', 'churning solar surface', 'sun with plasma storms'],
    zh: ['恒星表面旋转的红斑', '太阳黑子', '恒星涡旋', '翻滚的日面', '太阳等离子风暴'],
  },
  events: [],
  timing: 'loop',
  duration: 8,
  release: 0.6,
  extent: 2,
  extentMax: 2.8,
  kind: 'vortex',
  objects: ['star'],
  params: {
    radius: { default: 1.4, min: 0.82, max: 2, about: 'Radius of the visible stellar disc.' },
    count: { default: 6, min: 4, max: 8, about: 'Number of storm centres around the whole star.' },
    spread: { default: 0.45, min: 0.32, max: 0.59, about: 'Width of each cool region relative to the disc.' },
    twist: { default: 5, min: 2, max: 8, about: 'How tightly the filaments wrap around each storm eye.' },
    rays: { default: 0.17, min: 0.08, max: 0.22, about: 'Reach of the bright tongues around the limb.' },
    grain: { default: 13, min: 6, max: 23, about: 'Number of convection cells per stellar radius.' },
    drift: { default: 0.36, min: 0.08, max: 0.8, about: 'Variation in rotation speed over one turn.' },
  },
  variants: {
    redGiant: { about: 'Broad garnet swirls turn slowly on an expanded amber sun.', colors: ['#ffb531', '#ed391c', '#99182c', '#fff4ae'], params: { radius: 1.85, spread: 0.58, count: 5, grain: 8 }, speed: 0.62 },
    whiteDwarf: { about: 'A small blue-white star with fine, tightly curled storms spins rapidly.', colors: ['#b8faff', '#477bea', '#34249e', '#ffffff'], params: { radius: 0.88, twist: 7.4, grain: 21, spread: 0.35 }, speed: 1.45 },
    flareStar: { about: 'Dense active regions churn under a high, ragged violet corona.', colors: ['#ffa4d2', '#e6409d', '#691454', '#fff3de'], params: { rays: 0.22, count: 8, twist: 3, drift: 0.7 }, speed: 1.18 },
  },
  build: stellarLoop(false),
  reduced: stellarLoop(true),
});
