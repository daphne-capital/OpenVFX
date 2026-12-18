import { defineEffect } from '../../core/index.ts';
import { leatherBand, leatherSoil } from '../../shapes/leather-band.ts';

type RingContext = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function spin(fx: RingContext, calm: boolean) {
  const { radius, breadth, depth, tilt, stitches, plies, wear, soil, drive } = fx.p as Record<'radius' | 'breadth' | 'depth' | 'tilt' | 'stitches' | 'plies' | 'wear' | 'soil' | 'drive', number>;
  const size = radius * Math.sqrt(fx.intensity);
  const angle = (u: number) => (calm ? 0.075 * Math.sin(u * Math.PI * 2)
    : u * Math.PI * 2 + drive * Math.sin(2 * Math.PI * u));
  const close = { size: (u: number) => Math.max(0, 1 - u * 1.4) ** 2 };
  const common = { size, dur: 3, glow: 0, close, space: 'ground' as const };
  const surface = { tilt, depth, breadth };
  const detail = { ...surface, angle, count: Math.round(stitches), plies: Math.round(plies), wear };
  fx.shape(leatherSoil, {
    ...common, name: 'soil', color: 'primary', color2: 'secondary', color3: 'accent', p: { ...surface, soil },
  });
  fx.shape(leatherBand, {
    ...common, name: 'cutEdge', color: 'primary', color2: 'secondary', color3: 'accent', p: { ...detail, layer: 0 },
  });
  fx.shape(leatherBand, {
    ...common, name: 'hide', color: 'primary', color2: 'secondary', color3: 'accent', p: { ...detail, layer: 1 },
  });
  fx.shape(leatherBand, {
    ...common, name: 'stitching', color: 'primary', color2: 'secondary', color3: 'core', p: { ...detail, layer: 2 },
  });
  fx.sound('whoosh');
}

export default defineEffect({
  id: 'ambient.leather-ring',
  title: 'Rotating compressed leather ring',
  category: 'ambient',
  use: 'Centre this turning pressed-leather marker on a heavy strike and set a hold to show how long the ground stays marked.',
  find: {
    en: ['rotating compressed leather ring', 'spinning leather washer', 'layered hide ring', 'stitched leather circle'],
    zh: ['旋转的压制皮革环', '皮革垫圈', '缝线皮圈', '旋转皮环'],
  },
  events: ['hit.heavy'],
  timing: 'loop',
  duration: 3,
  release: 0.48,
  extent: 1.55,
  extentMax: 2.28,
  kind: 'rings',
  objects: ['soil'],
  params: {
    radius: { default: 1.72, min: 1.15, max: 2.26, about: 'Size of the ring and its contact patch.' },
    breadth: { default: 0.29, min: 0.2, max: 0.41, about: 'Width of the leather from bore to outer edge.' },
    depth: { default: 0.15, min: 0.075, max: 0.23, about: 'Thickness of the pressed stack of hides.' },
    tilt: { default: 0.65, min: 0.46, max: 0.86, about: 'Foreshortening from a low view to nearly overhead.' },
    stitches: { default: 32, min: 14, max: 48, about: 'Number of saddle stitches circling the face.' },
    plies: { default: 4, min: 2, max: 6, about: 'Number of compressed layers visible on the cut edge.' },
    wear: { default: 0.73, min: 0.1, max: 1.45, about: 'Contrast of the creased grain and mottled wear.' },
    drive: { default: 0.22, min: -0.72, max: 0.8, about: 'How much the turn speeds up at the join rather than halfway around.' },
    soil: { default: 0.17, min: 0.08, max: 1, about: 'Spread of the soil from a contact trace to a full patch.' },
  },
  variants: {
    darkSoil: {
      about: 'A blackened leather ring turns on loose brown soil for a rugged ground marker.',
      colors: ['#493228', '#1e1515', '#94593b', '#efc68e'],
      parts: { soil: { colors: ['#b47c4d', '#69442b', '#e5b370'] } },
      params: { soil: 1, tilt: 0.76, depth: 0.11, breadth: 0.25, wear: 1.2 },
    },
    saddle: {
      about: 'Broad chestnut leather with thick flax stitches turns slowly at a saddler’s bench.',
      colors: ['#b65a2b', '#63301d', '#eeaa5c', '#fff0b5'],
      params: { breadth: 0.4, depth: 0.22, plies: 3, stitches: 18, tilt: 0.54 },
      parts: { soil: { off: true } }, speed: 0.72,
    },
    racing: {
      about: 'A slim red dyed band with a fine seam spins quickly for a speed bonus.',
      colors: ['#e13935', '#761b36', '#ff9661', '#ffebd3'],
      params: { breadth: 0.2, depth: 0.08, stitches: 44, drive: 0.05, tilt: 0.85 },
      speed: 1.65, parts: { soil: { off: true } },
    },
  },
  build(fx) { spin(fx, false); },
  reduced(fx) { spin(fx, true); },
});
