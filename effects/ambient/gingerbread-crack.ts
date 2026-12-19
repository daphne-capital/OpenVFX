import { defineEffect, ease } from '../../core/index.ts';
import { gingerbread } from '../../shapes/gingerbread-crack.ts';

function smooth(t: number) {
  return ease.smooth(Math.max(0, Math.min(1, t)));
}

export default defineEffect({
  id: 'ambient.gingerbread-crack',
  title: 'Gingerbread swells then cracks',
  category: 'ambient',
  use: 'Centre on a baking tray when a gingerbread cookie puffs up and the crust splits between its icing buttons.',
  find: {
    en: ['gingerbread swells then cracks', 'gingerbread man baking', 'cookie dough puffs up', 'biscuit crust splits under pressure', 'baked gingerbread crumbs'],
    zh: ['姜饼膨胀后裂开', '烤姜饼人', '饼干面团鼓起', '烘焙表皮开裂', '姜饼碎屑'],
  },
  events: ['hit.light'], timing: 'once', duration: 2, extent: 1.65, extentMax: 2.35,
  kind: 'deform', objects: ['crust', 'biscuit', 'icing'],
  params: {
    radius: { default: 1.58, min: 1.05, max: 2.12, about: 'Half-size of the fully risen cookie in world units.' },
    puff: { default: 0.32, min: 0.14, max: 0.43, about: 'Share of the cookie gained as the dough rises.' },
    bake: { default: 0.93, min: 0.64, max: 1.15, about: 'Seconds of baking before the first split.' },
    gap: { default: 0.04, min: 0.018, max: 0.068, about: 'Opening at the centre of the broken crust.' },
    piping: { default: 0.024, min: 0.015, max: 0.036, about: 'Thickness of the sugar piping on the face and cuffs.' },
    crumbs: { default: 13, min: 5, max: 25, about: 'Number of biscuit flakes thrown from the split.' },
    scatter: { default: 2.15, min: 1.35, max: 2.75, about: 'Launch speed of the loose crumbs in cookie radii per second.' },
  },
  variants: {
    molasses: { about: 'Dark molasses dough rises slowly and opens in a deep split under thick cream piping.',
      colors: ['#ae532a', '#521e1a', '#ffaf50', '#fff5ca'], params: { bake: 1.14, gap: 0.064, piping: 0.034, puff: 0.41 } },
    snap: { about: 'A small crisp ginger snap breaks quickly into a shower of fine crumbs.',
      colors: ['#df8b39', '#81341a', '#ffe27a', '#fff6e7'], params: { radius: 1.17, bake: 0.65, puff: 0.18, crumbs: 24, scatter: 2.7 }, speed: 1.2 },
    plain: { about: 'A large uniced biscuit develops a hairline crack with only a few flakes.',
      parts: { icing: { off: true } }, params: { radius: 2, gap: 0.02, crumbs: 6, scatter: 1.5 } },
  },
  build(fx) {
    const { radius, puff, bake, gap, piping, crumbs, scatter } = fx.p as Record<
      'radius' | 'puff' | 'bake' | 'gap' | 'piping' | 'crumbs' | 'scatter', number>;
    const r = radius * Math.sqrt(fx.intensity);
    const bias = fx.rand.range(-0.052, 0.052);
    const rise = puff * (fx.reduced ? 0.48 : 1);
    const swell = (u: number) => smooth((2 * u - 0.12) / (bake - 0.12));
    const open = (u: number) => smooth((2 * u - bake) / 0.31);
    const size = (u: number) => r * smooth(u / 0.085) * smooth((0.97 - u) / 0.2)
      * (1 - rise * (1 - swell(u) + 0.16 * open(u)));
    const p = { bias, gap, piping, open, rise: (u: number) => rise * (swell(u) - 0.3 * open(u)) };
    const body = { size, dur: 2, glow: 0 };
    fx.shape(gingerbread, { ...body, name: 'crust', color: 'secondary', color2: fx.recoloured('crust') ? 'primary' : 'gold',
      color3: 'accent', p: { ...p, part: -1 } });
    fx.shape(gingerbread, { ...body, name: 'biscuit', color: fx.recoloured('biscuit') ? 'primary' : 'gold',
      color2: 'secondary', color3: 'accent', p: { ...p, part: 0 } });
    fx.shape(gingerbread, { ...body, name: 'icing', color: 'core', color2: 'secondary', color3: 'accent', p: { ...p, part: 1 } });
    fx.shape(gingerbread, { ...body, name: 'split', color: 'secondary', color2: 'accent', color3: 'primary', p: { ...p, part: 2 } });
    const speed = scatter * r * (fx.reduced ? 0.55 : 1);
    for (const side of [-1, 1]) {
      fx.sprites({ name: 'crumbs', at: bake + 0.11, emit: 0.115, count: crumbs * fx.intensity / 2,
        from: { shape: 'disc', at: [side * r * 0.16, r * (side * 0.043 - 0.06)], r: r * 0.055 },
        sprite: 'shard', life: [0.35, 0.57], dir: Math.PI / 2 - side * 1.13, spread: 1.35,
        speed: [0.66 * speed, speed], gravity: r * 4.8, drag: 1.75,
        spin: [-10, 10], size: [0.027 * r, 0.06 * r], sizeOver: u => 1 - u * u,
        color: [fx.recoloured('crumbs') ? 'primary' : 'gold', 'secondary'], glow: 0 });
    }
    fx.sound('hit', { at: bake + 0.06, volume: 0.32, pitch: 1.46 });
    fx.feel({ at: bake + 0.06, shake: 0.055 });
  },
});
