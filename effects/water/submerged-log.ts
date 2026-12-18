import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { lakeTimber } from '../../shapes/lake-timber.ts';

type Param = 'radius' | 'thickness' | 'slope' | 'bend' | 'waves' | 'drift' | 'shine';

function lake(calm: boolean) {
  return function build(fx: Fx<Param>) {
    const { radius, thickness, slope, bend, waves, drift, shine } = fx.p as Record<Param, number>;
    const size = radius * Math.sqrt(fx.intensity);
    const phase = fx.rand.next() * Math.PI * 2;
    // Keep the image and its lens in register, even when the water closes over the log.
    const close = { size: keys([0, 1], [0.18, 0.92], [0.52, 0.38], [0.78, 0]) };
    const p = {
      thickness, slope, waves, shine, phase, bend: bend * (calm ? 0.28 : 1),
      time: (u: number) => phase + Math.PI * 2 * u * (calm ? 1 : 2),
      drift: calm ? 0.12 : drift,
    };
    const coolWater = fx.look.solid > 0 && !fx.recoloured('shallows');
    const warmWood = fx.look.solid > 0 && !fx.recoloured('log');
    fx.shape(lakeTimber, {
      name: 'shallows', space: 'ground', size, close, color: coolWater ? 'accent' : 'secondary',
      color2: coolWater ? 'core' : 'primary', color3: coolWater ? 'primary' : 'accent',
      p: { ...p, plane: 0 },
    });
    fx.shape(lakeTimber, {
      name: 'log', space: 'ground', size, close, color: warmWood ? 'primary' : 'accent',
      color2: 'secondary', color3: warmWood ? 'accent' : 'primary',
      p: { ...p, plane: 1 },
    });
    fx.shape(lakeTimber, {
      name: 'wavelets', space: 'ground', size, close,
      color: fx.look.solid > 0 && !fx.recoloured('wavelets') ? 'accent' : 'primary', color2: 'core', color3: 'secondary',
      p: { ...p, plane: 2 }, glow: 0.24,
    });
    fx.sound('rain', { loop: true, volume: 0.12 * Math.sqrt(fx.intensity) });
  };
}

export default defineEffect({
  id: 'water.submerged-log', title: 'Submerged log through lake ripples', category: 'water',
  use: 'Place at the centre of a sunken tree in shallow water to let passing lake ripples bend its outline and wood grain.',
  find: {
    en: ['lake surface refracts submerged log', 'sunken tree trunk', 'underwater log distortion', 'ripples over driftwood', 'shallow lake refraction'],
    zh: ['湖面折射水下的沉木', '水波扭曲树干', '浅水中的木头', '湖底沉木', '水面折射'],
  },
  kind: 'shimmer', objects: ['log'], events: ['water.splash'], elemental: true,
  timing: 'loop', duration: 4, release: 0.65, extent: 2.4, extentMax: 3.2,
  params: {
    radius: { default: 2.4, min: 1.4, max: 3.2, about: 'Half span of the patch of lake in world units.' },
    thickness: { default: 0.16, min: 0.105, max: 0.21, about: 'Radius of the near cut end relative to the lake patch.' },
    slope: { default: 0.36, min: -0.42, max: 0.6, about: 'Angle of the submerged trunk in radians.' },
    bend: { default: 0.052, min: 0.012, max: 0.085, about: 'Distance the moving water displaces the wood beneath each crest.' },
    waves: { default: 5, min: 3, max: 8, about: 'Number of long wave fronts across the shallows.' },
    drift: { default: 0.72, min: 0.2, max: 1.4, about: 'Sideways travel of the reflections during each swell.' },
    shine: { default: 1, min: 0.5, max: 1.65, about: 'Width of the broken sky reflections on the crests.' },
  },
  variants: {
    clearSpring: { about: 'Clear turquoise shallows reveal the grain of a slender sunken branch.',
      colors: ['#46d6cf', '#126482', '#cf8744'], params: { thickness: 0.115, waves: 3.4, bend: 0.019, shine: 0.65 }, speed: 0.7 },
    choppy: { about: 'Wind chops the reflection into short bright facets over a thick trunk.',
      colors: ['#8ad6fe', '#245488', '#b1784c'], params: { thickness: 0.2, waves: 7.5, bend: 0.077, drift: 1.27, slope: -0.32 }, speed: 1.3 },
    dusk: { about: 'Long copper evening reflections cross a steep log in violet water.',
      colors: ['#f6a45b', '#3b3274', '#d95f63'], params: { slope: 0.58, waves: 3, drift: 0.28, shine: 1.58 }, speed: 0.52 },
  },
  build: lake(false), reduced: lake(true),
});
