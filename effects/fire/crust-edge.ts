import { clamp01, defineEffect, ease } from '../../core/index.ts';
import { crustEdge } from '../../shapes/crust-edge.ts';

const duration = 2.1;
type Control = 'radius' | 'arch' | 'thickness' | 'height' | 'count' | 'spread' | 'toast' | 'embers';

export default defineEffect({
  id: 'fire.crust-edge', title: 'Pie crust catching fire', category: 'fire',
  use: 'Place at the back edge of a pie slice as it is lifted from the oven and a low flame runs along the crust.',
  find: {
    en: ['crust edge catching low flame', 'pie crust on fire', 'burnt pastry rim', 'oven flare on dough', 'low flames licking a crust', 'scorched lattice pie'],
    zh: ['饼皮边缘起火', '馅饼焦边', '烤箱小火苗', '酥皮着火', '火苗沿饼边蔓延'],
  },
  events: ['pickup.item'], timing: 'once', duration, extent: 1.65, extentMax: 2.15,
  kind: 'sweep', objects: ['pastry'], elemental: true,
  params: {
    radius: { default: 1.55, min: 1, max: 2.05, about: 'Half-size of the pie and fire together in units.' },
    arch: { default: 0.23, min: 0.08, max: 0.36, about: 'Curvature of the outer edge of the slice.' },
    thickness: { default: 0.21, min: 0.14, max: 0.3, about: 'Thickness of the folded dough at the rim.' },
    height: { default: 0.39, min: 0.22, max: 0.55, about: 'Flame height as a fraction of the radius.' },
    count: { default: 7, min: 4, max: 11, about: 'Number of flame tongues along the whole rim.' },
    spread: { default: 0.42, min: 0.24, max: 0.53, about: 'Fraction of the play spent lighting the edge from left to right.' },
    toast: { default: 0.74, min: 0.28, max: 0.94, about: 'Depth of the scorch left on the pastry.' },
    embers: { default: 12, min: 4, max: 24, about: 'Number of hot crumbs lifted off the advancing flame.' },
  },
  variants: {
    singe: { about: 'A thin tart catches a shallow, fleeting line of fire.', speed: 1.35, params: { height: 0.23, thickness: 0.15, count: 10, toast: 0.36, embers: 4 } },
    overbaked: { about: 'Slow, broad flames leave a thick pie rim almost black.', speed: 0.84, params: { height: 0.53, thickness: 0.29, count: 4, toast: 0.94, spread: 0.51, embers: 22 } },
    rimOnly: { about: 'Lay the quick flare over existing food art without drawing the pie.', parts: { pastry: { off: true } }, params: { arch: 0.1, count: 8, spread: 0.27 } },
  },
  build(fx) {
    const { radius, arch, thickness, height, count, spread, toast, embers } = fx.p as Record<Control, number>;
    const seed = fx.rand.range(0.1, 6.2);
    const half = radius * Math.sqrt(fx.intensity);
    const size = (u: number) => half * (0.64 + 0.36 * ease.outCubic(clamp01(u / 0.13)))
      * (1 - ease.smooth(clamp01((u - 0.76) / 0.18)));
    const shape = { dur: duration, size };
    const seam = { seed, arch, thickness, height, count, char: toast,
      front: (u: number) => (u - 0.075) / spread,
      retreat: (u: number) => (u - 0.54) / 0.28,
      flutter: (u: number) => seed + u * (fx.reduced ? 3 : 24) };
    fx.shape(crustEdge, { ...shape, name: 'pastry', glow: 0,
      color: fx.recoloured('pastry') ? 'primary' : 'gold', color2: 'secondary', color3: 'accent', p: { ...seam, layer: 0 } });
    fx.shape(crustEdge, { ...shape, name: 'coals', glow: 0.22,
      color: 'primary', color2: 'secondary', color3: 'core', p: { ...seam, layer: 1 } });
    fx.shape(crustEdge, { ...shape, name: 'flames', glow: 0.32,
      color: 'core', color2: 'accent', color3: 'primary', p: { ...seam, layer: 2, bath: 0.5 * fx.look.edge } });
    // Emit at successive crimps, not from the cold end of the pastry.
    for (let i = 0; i < 4; i++) {
      const s = (i + 0.5) / 4;
      const x = 1.48 * (s - 0.5);
      fx.sprites({ name: 'embers', sprite: 'spark', at: duration * (0.125 + spread * s), emit: 0.19,
        from: { shape: 'point', at: [x * half, half * (0.08 - arch * x * x)] },
        count: embers * fx.intensity / 4, life: [0.29, 0.49], speed: [0.22 * half, 0.68 * half],
        dir: Math.PI / 2, spread: 1.45, gravity: -3.6 * half, drag: 1.3,
        size: [0.019 * half, 0.035 * half], aspect: [1.35, 2.1], sizeOver: u => 1 - u * u,
        color: ['core', 'accent', 'primary'], glow: 0.68 });
    }
    fx.sound('pop', { at: 0.19, volume: 0.26, pitch: 1.4 });
    fx.sound('whoosh', { at: duration * (0.08 + spread * 0.26), volume: 0.29, pitch: 1.36 });
  },
});
