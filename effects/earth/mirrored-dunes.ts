import { defineEffect, keys } from '../../core/index.ts';
import { duneFan } from '../../shapes/mirrored-dunes.ts';

export default defineEffect({
  id: 'earth.mirrored-dunes',
  title: 'Eight mirrored dunes',
  category: 'earth',
  use: 'Place at the heart of a desert enchantment to send eight fans of rippling sand out across the ground.',
  find: {
    en: ['eight mirrored dunes ripple radially', 'radial sand ripples', 'eightfold dune mandala', 'mirrored crescent dunes', 'sand ridges spreading outward'],
    zh: ['八向镜像沙丘径向起伏', '向外扩散的沙纹', '八瓣沙丘', '镜像新月沙丘', '沙漠曼陀罗'],
  },
  events: ['ambient.dust'],
  timing: 'loop', duration: 4, release: 0.75,
  extent: 3.8, extentMax: 5,
  kind: 'rings', objects: [],
  params: {
    radius: { default: 3.8, min: 2.4, max: 5, about: 'Reach of the sand fans in ground units.' },
    sectors: { default: 8, min: 4, max: 12, about: 'Number of mirrored fans around the centre, rounded to a whole number.' },
    rows: { default: 3.6, min: 2.6, max: 5.5, about: 'Crest spacings along one radius.' },
    span: { default: 0.9, min: 0.65, max: 0.98, about: 'Share of each sector occupied by the two horns.' },
    curl: { default: 0.36, min: 0.12, max: 0.57, about: 'Forward sweep of the dune tips in crest spacings.' },
    breadth: { default: 0.84, min: 0.54, max: 1, about: 'Width of the sand faces relative to their spacing.' },
    lip: { default: 0.115, min: 0.055, max: 0.21, about: 'Fraction of the slope caught by the bright crest.' },
    surge: { default: 0.42, min: 0.08, max: 0.85, about: 'How much the outward drift accelerates with each gust.' },
  },
  variants: {
    redBasin: {
      about: 'Four broad copper dunes move slowly over deep red shadows.',
      colors: ['#ed9153', '#7b2c26', '#ffdf92'], speed: 0.65,
      params: { sectors: 4, rows: 2.7, breadth: 1, curl: 0.55 },
    },
    saltFlat: {
      about: 'Twelve fine fans of silver sand skim over blue salt flats.',
      colors: ['#8dd9eb', '#425496', '#fff3d2'], speed: 1.34,
      params: { sectors: 12, rows: 5, breadth: 0.64, curl: 0.18, span: 0.96 },
    },
    sinkhole: {
      about: 'Six golden crescent ridges slide inward towards a buried opening.',
      reverse: true, speed: 1.6, params: { sectors: 6, span: 0.76, lip: 0.2, rows: 3, surge: 0.74 },
    },
  },
  build(fx) {
    const { radius, sectors, rows, span, curl, breadth, lip, surge } = fx.p as Record<
      'radius' | 'sectors' | 'rows' | 'span' | 'curl' | 'breadth' | 'lip' | 'surge', number>;
    const seed = fx.rand.next() * 13;
    const offset = fx.rand.next();
    const rot = fx.rand.angle();
    const phase = (u: number) => offset + (fx.reduced ? 0.036 * Math.sin(2 * Math.PI * u)
      : 2 * u - surge * Math.sin(4 * Math.PI * u) / (2 * Math.PI));
    const shape = {
      space: 'ground' as const, size: radius * Math.sqrt(fx.intensity), glow: 0,
      close: { size: keys([0, 1], [0.24, 0.88], [0.68, 0.19], [0.9, 0], [1, 0]) },
    };
    const p = { sectors: Math.round(sectors), rows, span, curl, breadth, lip, phase, seed, turn: rot };
    fx.shape(duneFan, {
      ...shape, name: 'slipFaces', color: 'secondary', color2: fx.recoloured('slipFaces') ? 'accent' : 'gold', color3: 'primary',
      p: { ...p, layer: 0 },
    });
    fx.shape(duneFan, {
      ...shape, name: 'slopes', color: fx.recoloured('slopes') ? 'primary' : 'gold', color2: 'secondary', color3: 'accent',
      p: { ...p, layer: 1, relief: fx.look.solid > 0 ? 0.34 : 0.88 },
    });
    fx.shape(duneFan, {
      ...shape, name: 'crests', color: 'accent', color2: 'core', color3: 'primary',
      p: { ...p, layer: 2 },
    });
    fx.sound('whoosh', { loop: true, pitch: 0.58, volume: 0.12 });
  },
});
