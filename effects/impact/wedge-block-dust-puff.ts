import { clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import { wedgeBlock } from '../../shapes/impact-wedge-block.ts';

export default defineEffect({
  id: 'impact.wedge-block-dust-puff',
  title: 'Wedge block dust puff',
  category: 'impact',
  use: 'Play at the middle of the base as a wedge block slides into its seat and squeezes a puff of dust out from under its tip.',
  find: {
    en: ['wedge block dust puff', 'triangular stone block landing', 'ramp block slides into place', 'chock kicks up dust', 'dust under a wedge'],
    zh: ['楔形方块扬尘', '三角石块落地', '斜坡砖就位', '楔块滑入', '楔尖冒出灰尘'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 0.96,
  extent: 1.95, extentMax: 2.65, center: [0.13, 0.38],
  kind: 'vapour', objects: ['wedge'],
  params: {
    width: { default: 1.04, min: 0.78, max: 1.3, about: 'Half width of the block including its receding edge.' },
    height: { default: 0.69, min: 0.44, max: 0.9, about: 'Height of the heel from the floor to the top of the incline in half units.' },
    slide: { default: 0.47, min: 0.14, max: 0.81, about: 'Distance the wedge is driven toward the right before it stops.' },
    count: { default: 10, min: 5, max: 17, about: 'Number of rolling clumps in the puff at the tip.' },
    radius: { default: 0.23, min: 0.14, max: 0.32, about: 'Radius of the largest clumps of dust.' },
    speed: { default: 4.1, min: 2.4, max: 5.4, about: 'Outward speed of the dust as it escapes the block.' },
    lift: { default: 2.7, min: 0.8, max: 4.9, about: 'Buoyancy that curls the slowing dust upward.' },
    grit: { default: 8, min: 3, max: 15, about: 'Number of loose grains ejected ahead of the puff.' },
  },
  variants: {
    sandstone: { about: 'A broad low ramp ploughs through loose sand and throws a long spray of grains.', colors: ['#d79750', '#844123', '#ffe4a4'], params: { width: 1.28, height: 0.48, speed: 5.2, slide: 0.78, grit: 15 } },
    slate: { about: 'A tall slate chock seats with a short stroke and a dense, low puff.', colors: ['#8495a9', '#34445e', '#dceefc'], params: { width: 0.85, height: 0.9, slide: 0.2, lift: 1, radius: 0.31, speed: 2.6 }, speed: 0.82 },
    chalk: { about: 'A small chalk wedge sends a fine pale plume curling up over its tip.', colors: ['#bdcfc5', '#548287', '#fff5d8'], params: { width: 0.8, height: 0.53, count: 17, lift: 4.8, radius: 0.17 }, parts: { grit: { off: true } } },
  },
  build(fx) {
    const { width, height, slide, count, radius, speed, lift, grit } = fx.p as Record<'width' | 'height' | 'slide' | 'count' | 'radius' | 'speed' | 'lift' | 'grit', number>;
    const k = Math.sqrt(fx.intensity);
    const w = width * k, h = height * k;
    const hit = 0.12;
    const dur = 0.85;
    const settle = keys([0, -1], [hit / dur, 0], [0.21, -0.065], [0.29, 0], [1, 0]);
    const hold = (u: number) => 1 - ease.smooth(clamp01((u - 0.65) / 0.33));
    const puff = radius * (1.08 + 1.12 * fx.look.edge) * k;
    const pitch = fx.rand.range(0.38, 0.57);

    // The foot stays on the contact line even as the stone withdraws.
    fx.shape(wedgeBlock, { name: 'wedge', dur, glow: 0,
      size: [u => w * hold(u), u => h * hold(u)],
      pos: u => [slide * k * settle(u), 0.72 * h * hold(u)],
      color: 'primary', color2: 'secondary', color3: 'accent', p: { grain: fx.rand.range(0, 1) },
    });
    fx.ribbon({ name: 'scuff', at: hit - 0.05, dur: 0.39, glow: 0,
      path: (s, u) => [w * (s * 1.85 - 0.98) + (s * 2 - 1) * 0.37 * ease.outCubic(u) * k, 0.018 * k],
      color: ['secondary', 'accent', 'core'], width: u => 0.13 * k * (1 - u * u), taper: s => Math.sin(Math.PI * s),
    });
    // A short backwash follows the heel; most of the dust jets forward under the toe.
    for (const toe of [true, false]) {
      const x = w * (toe ? 0.56 : -0.81);
      const velocity = speed * k * (toe ? 1 : 0.62);
      const r = puff * (toe ? 1 : 0.7);
      const at = toe ? hit : hit - 0.045;
      fx.sprites({ name: 'dust', sprite: 'puff', at, emit: 0.105,
        from: { shape: 'point', at: [x, 0.06 * k] }, count: count * (toe ? 1 : 0.54) * fx.intensity,
        dir: toe ? pitch : Math.PI - 0.38, spread: toe ? 0.85 : 0.6, speed: [0.37 * velocity, velocity],
        drag: 3.8, gravity: -lift, life: [0.42, 0.62], size: [r * 0.56, r],
        sizeOver: keys([0, 0.18], [0.23, 0.86], [0.47, 1.12], [0.73, 0.81], [1, 0]),
        spin: toe ? [-3.5, -1] : [1, 3.5], color: ['core', 'accent', 'primary', 'secondary'],
        alphaOver: u => 1 - u * u, glow: 0,
      });
    }
    fx.sprites({ name: 'grit', sprite: 'shard', at: hit, emit: 0.055, count: grit * fx.intensity,
      from: { shape: 'point', at: [0.59 * w, 0.05 * k] }, dir: 0.91, spread: 0.95,
      speed: [0.91 * speed * k, 1.28 * speed * k], gravity: 13, drag: 1.9, life: [0.26, 0.44],
      size: [0.055 * k, 0.097 * k], sizeOver: u => 1 - u ** 3, spin: [-9, 9],
      color: ['core', 'accent', 'secondary'], glow: 0,
    });
    fx.feel({ at: hit, shake: 0.065 });
    fx.sound('hit', { at: hit, volume: 0.42 });
  },
});
