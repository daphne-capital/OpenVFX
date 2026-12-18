import { defineEffect } from '../../core/index.ts';
import { cottageBoot, cottageGable, cottagePane } from '../../shapes/boot-cottage.ts';

function rise(t: number, a: number, b: number): number {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}

export default defineEffect({
  id: 'summon.boot-cottage',
  title: 'Boot swelling into a lit cottage',
  category: 'summon',
  use: 'Play at ground level when a traveller plants a boot and turns it into a tiny inn for the night.',
  find: {
    en: ['boot swelling into lit building', 'boot turns into a cottage', 'magical shoe house', 'growing boot with glowing windows'],
    zh: ['靴子膨胀变成亮灯的小屋', '魔法靴子屋', '鞋子变房子', '靴子旅店亮灯'],
  },
  events: ['spawn'],
  timing: 'once', duration: 3, center: [0, 1.64], extent: 2.18, extentMax: 2.65,
  elemental: true, kind: 'deform', objects: ['boot', 'roof'],
  params: {
    width: { default: 0.38, min: 0.31, max: 0.445, about: 'Half-width of the inflated shaft relative to the boot.' },
    toe: { default: 0.79, min: 0.7, max: 0.89, about: 'Length of the rounded toe that becomes the side room.' },
    height: { default: 1.98, min: 1.62, max: 2.24, about: 'Vertical scale in units of the fully grown boot.' },
    pitch: { default: 0.62, min: 0.42, max: 0.79, about: 'Height scale of the roof as it folds up from the cuff.' },
    growth: { default: 1.03, min: 0.7, max: 1.32, about: 'Seconds from compression to the full height of the boot.' },
    panes: { default: 1, min: 0.73, max: 1.19, about: 'Size of the arched windows in their frames.' },
    sparks: { default: 18, min: 6, max: 36, about: 'Number of floating sparks shaken out of the seams.' },
  },
  variants: {
    wayside: { about: 'A low mossy roadside inn with a long toe and broad windows.', colors: ['#65b587', '#264053', '#ffba48'], params: { height: 1.65, toe: 0.88, panes: 1.17, pitch: 0.44 } },
    belfry: { about: 'A narrow violet tower with a tall pointed roof that rises slowly.', colors: ['#b493ff', '#47256c', '#8bfaff'], params: { width: 0.31, height: 2.2, pitch: 0.78, growth: 1.3 } },
    hearth: { about: 'A red winter boot that springs open in a shower of golden flecks.', colors: ['#da5444', '#592437', '#ffdc79'], params: { sparks: 35, growth: 0.74, width: 0.44 }, speed: 1.18 },
  },
  build(fx) {
    const { width, toe, height, pitch, growth, panes, sparks } = fx.p as Record<
      'width' | 'toe' | 'height' | 'pitch' | 'growth' | 'panes' | 'sparks', number>;
    const calm = fx.reduced;
    const k = Math.sqrt(fx.intensity);
    const lean = fx.rand.range(-0.12, 0.13);
    const start = 0.29;
    const grow = (u: number) => rise(u * 3, start, start + growth);
    const shut = (u: number) => k * (1 - rise(u, 0.79, 0.975));
    const press = (u: number) => calm ? 0 : rise(u, 0.04, 0.105) - rise(u, 0.105, 0.195);
    const wide = (u: number) => 0.238 + (width - 0.238) * grow(u);
    const span = (u: number) => (1.19 + 0.83 * grow(u) + 0.1 * press(u)) * shut(u);
    const tall = (u: number) => (1.29 + (height - 1.29) * grow(u) - 0.16 * press(u)) * shut(u);
    const unfold = (u: number) => rise(3 * u, start + 0.52 * growth, start + growth + 0.18);
    const roofHeight = (u: number) => pitch * unfold(u) * shut(u);
    fx.shape(cottageBoot, {
      name: 'boot', size: [span, tall], pos: u => [0, 0.815 * tall(u)],
      color: 'primary', color2: 'secondary', color3: 'accent',
      p: { swell: grow, width: wide, toe, door: unfold },
    });
    fx.shape(cottageGable, {
      name: 'roof', size: [u => (wide(u) + 0.127) * span(u) * unfold(u), roofHeight],
      pos: u => [-0.26 * span(u), 1.19 * tall(u) + 0.8 * roofHeight(u)],
      color: 'accent', color2: 'secondary', color3: 'primary', p: { slope: lean },
    });
    // The first light comes on in the toe, then travels up to the two loft rooms.
    for (let i = 0; i < 3; i++) {
      const time = start + growth * 0.86 + 0.145 * i;
      const x = (u: number) => i === 0 ? (toe + wide(u) - 0.26) / 2 : -0.26 + (i === 1 ? -0.49 : 0.49) * wide(u);
      const room = (u: number) => panes * rise(3 * u, time - 0.21, time + 0.02);
      fx.shape(cottagePane, {
        name: 'windows', size: [u => room(u) * span(u) * wide(u) * 0.565, u => room(u) * tall(u) * 0.204],
        pos: u => [x(u) * span(u), (i === 0 ? 0.313 : 0.822) * tall(u)],
        color: 'accent', color2: 'secondary', color3: 'core', glow: 0.24,
        p: { lit: u => rise(3 * u, time, time + 0.24) },
      });
    }
    fx.sprites({
      name: 'sparks', sprite: 'flare', at: start + growth * 0.58, emit: 0.79,
      from: { shape: 'ring', r: 1.39 * k, at: [0, 1.47 * k] }, count: sparks * fx.intensity,
      life: [0.34, 0.7], gravity: calm ? -0.35 : -1.8, speed: calm ? 0 : [0.15, 0.59], drag: 2,
      size: [0.06, 0.127], sizeOver: u => Math.sin(Math.PI * u), color: ['accent', 'core', 'primary'], glow: 0.8,
    });
    fx.feel({ at: start + growth, shake: 0.055 });
    fx.sound('hit', { at: start, pitch: 0.65, volume: 0.32 });
    fx.sound('hit', { at: start + growth, pitch: 1.4, volume: 0.24 });
  },
});
