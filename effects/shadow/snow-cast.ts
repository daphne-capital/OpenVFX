import { clamp01, defineEffect, ease, type Fx, TAU } from '../../core/index.ts';
import { snowCast } from '../../shapes/shadow-snow-cast.ts';

type Keys = 'count' | 'length' | 'width' | 'height' | 'swing' | 'softness' | 'posts' | 'mist';

function cast(fx: Fx<Keys>, calm: boolean) {
  const { count, length, width, height, swing, softness, posts, mist } = fx.p;
  const phase = fx.rand.angle();
  const vanish = (u: number) => ease.smooth(clamp01(1 - u * 1.35));
  const close = calm ? { p: { reveal: vanish } } : { size: vanish };
  const cool = fx.look.solid > 0 ? 'accent' : 'primary';
  const travel = (u: number) => phase + TAU * u;
  const p = {
    count: Math.round(count), width, height, softness, posts, mist,
    reach: (u: number) => length * (1 + (calm ? 0 : .1 * Math.sin(travel(u)))),
    slope: (u: number) => .44 + (calm ? 0 : swing * Math.cos(travel(u))),
    drift: (u: number) => calm ? phase : travel(u),
  };
  for (const [mode, name] of (['snow', 'shadows', 'trees'] as const).entries()) {
    const styled = fx.recoloured(name);
    fx.shape(snowCast, {
      name, close, glow: 0, size: 3 * Math.sqrt(fx.intensity),
      color: styled ? 'primary' : cool,
      color2: styled ? 'secondary' : 'dark',
      color3: styled ? 'accent' : cool,
      p: { ...p, mode, reveal: 1, frost: styled ? 0 : 1, calm: calm ? 1 : 0 },
    });
  }
  fx.sound('sweep', { loop: true, volume: .13, pitch: .58 });
}

export default defineEffect({
  id: 'shadow.snow-cast',
  title: 'Long blue shadows on snow',
  category: 'shadow',
  kind: 'shadow',
  objects: ['snow', 'trees'],
  use: 'Place at the centre of a snowy clearing to cast long pine shadows in shifting winter light.',
  find: {
    en: ['long blue shadow on snow', 'pine tree shadows', 'winter afternoon light', 'long cast shadows'],
    zh: ['雪地上的蓝色长影', '松树投影', '冬日斜阳', '雪地树影'],
  },
  events: ['weather.snow'],
  timing: 'loop',
  duration: 6,
  attack: .42,
  release: .55,
  extent: 3,
  params: {
    count: { default: 3, min: 1, max: 4, about: 'Number of trees casting shadows.' },
    length: { default: 1.22, min: .66, max: 1.48, about: 'Reach of the projected silhouettes across the ground.' },
    width: { default: .135, min: .08, max: .19, about: 'Spread of the low branches and their shadows.' },
    height: { default: .52, min: .32, max: .63, about: 'Height of the standing trees.' },
    swing: { default: .19, min: .04, max: .33, about: 'How far the shadow tips swing as the light moves.' },
    softness: { default: .022, min: .005, max: .13, about: 'Penumbra width at the far end of each shadow.' },
    posts: { default: 0, min: 0, max: 1, about: 'Morph the trees into square columns, with 0 for natural pines.' },
    mist: { default: .06, min: 0, max: 1, about: 'Strength of passing veils of mist, 0 for clear air.' },
  },
  variants: {
    mist: {
      about: 'A screen of fog softens long shadows in a silver grove.',
      colors: ['#82a1a6', '#425268', '#edf7ed'],
      params: { mist: .92, count: 4, softness: .12, width: .16, swing: .08 },
    },
    warehouse: {
      about: 'Steel columns throw long dark shadows over warm concrete.',
      colors: ['#aa8968', '#222334', '#fcd69c'],
      params: { posts: 1, count: 4, softness: .009, mist: 0, length: 1.4, swing: .28 },
    },
    moonrise: {
      about: 'One broad fir stands against violet snow by moonlight.',
      colors: ['#6862b7', '#201e47', '#ccafff'],
      params: { count: 1, height: .62, width: .19, swing: .32, length: 1.36 },
    },
  },
  build(fx) { cast(fx, false); },
  reduced(fx) { cast(fx, true); },
});
