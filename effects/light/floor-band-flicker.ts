import { defineEffect, keys } from '../../core/index.ts';
import { floorBand } from '../../shapes/floor-band-flicker.ts';

export default defineEffect({
  id: 'light.floor-band-flicker', category: 'light', title: 'Flickering light band on the floor',
  use: 'Place at the centre of a strip of floor where a failing overhead light repeatedly dims and catches again.',
  find: {
    en: ['flickering light band on floor', 'failing strip light on tiles', 'stationary light flicker', 'intermittent floor illumination'],
    zh: ['地面闪烁光带', '忽明忽暗的地砖反光', '灯管接触不良', '地板上的条形灯光'],
  },
  kind: 'lightcast', objects: [], events: ['charge.gather'], elemental: true,
  timing: 'loop', duration: 3, release: 0.38, extent: 2.65, extentMax: 3.7,
  params: {
    length: { default: 4.3, min: 2.8, max: 5.8, about: 'Length of the lit strip across the floor in units.' },
    width: { default: 0.74, min: 0.38, max: 1.1, about: 'Width of the bright part of the projection in units.' },
    rake: { default: 0.15, min: -0.22, max: 0.22, about: 'Slant of the ends of the projected strip.' },
    tiles: { default: 6, min: 3, max: 10, about: 'Number of paving joints across the illuminated patch.' },
    spread: { default: 1, min: 0.5, max: 1.45, about: 'Reach of the soft light past the strip edges.' },
    depth: { default: 0.84, min: 0.33, max: 0.95, about: 'Fraction of light lost in the deepest dip.' },
    dropout: { default: 0.13, min: 0.07, max: 0.24, about: 'Duration in seconds of a typical dip in power.' },
  },
  variants: {
    underDoor: { about: 'A thin amber slit spills from under a door.', colors: ['#ffb138', '#ca4718', '#ffed9b'], params: { width: 0.38, length: 3, tiles: 3, depth: 0.43 } },
    coldTube: { about: 'A long blue tube cuts out hard over closely set tiles.', colors: ['#65e4ff', '#3552c4', '#dbfffc'], params: { length: 5.6, tiles: 10, dropout: 0.22, depth: 0.95 } },
    skylight: { about: 'A broad, gently fluttering patch falls at a reverse angle.', params: { width: 1.1, rake: -0.22, spread: 1.4, depth: 0.35 }, parts: { glints: { opacity: 0.4 } } },
  },
  build(fx) {
    const { length, width, rake, tiles, spread, depth, dropout } = fx.p as Record<'length' | 'width' | 'rake' | 'tiles' | 'spread' | 'depth' | 'dropout', number>;
    const offset = fx.rand.range(0.1, 9.9);
    const phase = fx.rand.range(0, 1);
    const power = (u: number) => {
      const t = ((u + phase) % 1) * fx.duration;
      if (fx.reduced) return 0.88 + 0.06 * Math.cos(t * Math.PI * 2 / fx.duration);
      // Uneven outages with a fast cut and a slower recovery, shared by the entire footprint.
      const dip = (centre: number, span: number) => {
        const x = (t - centre) / (dropout * span);
        const v = Math.min(1, Math.max(0, x < 0 ? -x * 2 : x));
        return 1 - v * v * (3 - 2 * v);
      };
      const loss = dip(0.25, 1) + 0.64 * dip(0.63, 0.75) + 0.88 * dip(1.41, 1.55) + 0.47 * dip(2.16, 1.1) + dip(2.59, 0.84);
      return 1 - depth * loss;
    };
    const scale = Math.sqrt(fx.intensity);
    const patch = {
      space: 'ground' as const, size: [length * scale / 1.42, width * scale / 0.6] as const,
      close: { size: keys([0, 1], [0.2, 0.85], [0.64, 0]) },
    };
    const surface = { power, offset, rake, tiles, spread };
    fx.shape(floorBand, { ...patch, name: 'spill', color: 'secondary', color2: 'primary', glow: 0.48,
      p: { ...surface, pass: 0, power: u => 0.26 + 0.74 * power(u + 1 - 0.036 / fx.duration) } });
    fx.shape(floorBand, { ...patch, name: 'band', color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.26,
      p: { ...surface, pass: 1 } });
    fx.shape(floorBand, { ...patch, name: 'glints', color: 'core', color2: 'accent', glow: 0.65,
      p: { ...surface, pass: 2 } });
    fx.sound('sparkle', { when: 'stop', volume: 0.09, pitch: 0.65 });
  },
});
