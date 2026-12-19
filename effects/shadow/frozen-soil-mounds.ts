import { defineEffect } from '../../core/index.ts';
import { frostHeave } from '../../shapes/frozen-soil-mounds.ts';

export default defineEffect({
  id: 'shadow.frozen-soil-mounds',
  title: 'Frozen soil mounds casting shadows',
  category: 'shadow',
  use: 'Place on a patch of tundra to let a low sun swing long shadows across the ground beneath frost-heaved soil.',
  find: {
    en: ['frozen soil mounds casting shadows', 'frost heave', 'icy dirt hummocks', 'permafrost hillocks', 'long winter shadows'],
    zh: ['冻土丘投影', '霜冻土堆', '冻胀土丘', '冰霜长影'],
  },
  events: ['weather.snow'],
  timing: 'loop', duration: 6, release: 0.65,
  extent: 3.05, extentMax: 3.95,
  kind: 'shadow', objects: ['soil', 'frost'],
  params: {
    count: { default: 3, min: 2, max: 5, about: 'Number of separate hummocks in the patch.' },
    radius: { default: 1, min: 0.72, max: 1.18, about: 'Half-width of the largest mound in world units.' },
    height: { default: 0.86, min: 0.52, max: 1.12, about: 'Height of the heaved earth relative to its radius.' },
    spread: { default: 1, min: 0.78, max: 1.22, about: 'Spacing between the centres of the hummocks.' },
    frost: { default: 0.32, min: 0.15, max: 0.52, about: 'Depth of the uneven ice shelf below each crest.' },
    length: { default: 1.5, min: 0.84, max: 1.97, about: 'Reach of the projected shadow in mound radii.' },
    swing: { default: 0.76, min: 0.28, max: 1, about: 'Sideways travel of the shadows as the light turns.' },
    pause: { default: 0.45, min: 0, max: 0.95, about: 'How long the sun lingers at either horizon, with 0 for an even arc.' },
  },
  variants: {
    deepWinter: { about: 'Tall white shelves of ice over deep blue ground for midwinter.', colors: ['#6dcdea', '#36456c', '#b4effb', '#f5ffff'], params: { frost: 0.51, height: 1.1, count: 4 } },
    sunset: { about: 'A low amber sun throws the longest shadows across thinly frosted earth.', colors: ['#f7b78f', '#653c54', '#d97f50', '#fff2cf'], params: { length: 1.97, swing: 1, frost: 0.19 }, speed: 0.68 },
    windScoured: { about: 'Five low, widely spaced hummocks with short shadows on an exposed plain.', params: { radius: 0.78, count: 5, height: 0.57, length: 0.94, spread: 1.16 } },
  },
  build(fx) {
    const { count, radius, height, spread, frost, length, swing, pause } = fx.p as Record<'count' | 'radius' | 'height' | 'spread' | 'frost' | 'length' | 'swing' | 'pause', number>;
    const k = Math.sqrt(fx.intensity);
    const close = { size: (u: number) => Math.max(0, 1 - 1.25*u) ** 2 };
    const light = (u: number) => {
      const a = Math.cos(2 * Math.PI * u);
      return swing * (fx.reduced ? 0.16 : 1) * (a + pause * a * (1 - a*a) * 0.5);
    };
    const spots = [[-1.16, 0.65, 0.91], [0.09, -0.58, 1.1], [1.23, 0.34, 0.72], [0.24, 1.28, 0.52], [-1.54, -0.85, 0.43]] as const;
    const hills = spots.slice(0, Math.round(count)).map(([x, y, r]) => ({
      x: k * (x * spread + fx.rand.range(-0.08, 0.08)),
      y: k * (y * spread + fx.rand.range(-0.06, 0.06)),
      w: k * radius * r * fx.rand.range(0.94, 1.04),
      grain: fx.rand.range(2, 90),
    })).sort((a, b) => b.y - a.y);
    for (const { x, y, w, grain } of hills) {
      fx.shape(frostHeave, {
        name: 'shadows', pos: [x, y], close, glow: 0,
        size: [2*w, u => w * 1.26 * length * (0.68 + 0.32*Math.abs(light(u)))],
        color: 'secondary', color2: 'accent', color3: 'primary',
        p: { layer: 0, grain, lean: light },
      });
    }
    for (const { x, y, w, grain } of hills) {
      const base = { pos: [x, y] as [number, number], size: [w*1.1, w*height*1.18] as const, close, glow: 0 };
      fx.shape(frostHeave, { ...base, name: 'soil', color: 'secondary', color2: 'primary', color3: 'accent',
        p: { layer: 1, grain, sun: light } });
      fx.shape(frostHeave, { ...base, name: 'frost', material: 'ice', color: 'core', color2: 'accent', color3: 'secondary',
        p: { layer: 2, grain, sun: light, crust: frost } });
    }
    fx.sound('sweep', { pitch: 0.57, volume: 0.09, loop: true });
  },
});
