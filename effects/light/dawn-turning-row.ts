import { defineEffect } from '../../core/index.ts';
import { dawnRow } from '../../shapes/dawn-turning-row.ts';

export default defineEffect({
  id: 'light.dawn-turning-row',
  title: 'Dawn light on a turning row',
  category: 'light',
  use: 'Place at the middle of a curved solar array as the first light of day turns the mirrors towards the sun in sequence.',
  find: {
    en: ['dawn light sweeping turning row', 'sunrise across turning mirrors', 'first light on pivoting solar panels', 'morning sun sweeping a curved row of reflectors'],
    zh: ['晨光扫过转动的一排镜面', '日出时依次转向的太阳能板', '弧形反光镜阵列', '清晨阳光掠过镜面'],
  },
  events: ['level.start'],
  timing: 'once', duration: 3.6, extent: 3.2, extentMax: 4,
  kind: 'sweep', objects: ['panels'],
  params: {
    count: { default: 6, min: 4, max: 8, about: 'Number of independently turning reflectors.' },
    span: { default: 3.2, min: 2.4, max: 4, about: 'Half span of the sweep including its spill.' },
    bend: { default: 0.25, min: 0.05, max: 0.39, about: 'How far the two ends of the row curve into the distance.' },
    height: { default: 0.22, min: 0.15, max: 0.29, about: 'Half height of a mirror relative to the span.' },
    turn: { default: 1.17, min: 0.54, max: 1.41, about: 'Starting angle of each mirror from face on, in radians.' },
    breadth: { default: 0.32, min: 0.19, max: 0.52, about: 'Reach of the sunbeam to either side of the brightest mirror.' },
    crossing: { default: 0.66, min: 0.44, max: 0.74, about: 'Share of the play spent crossing the row.' },
    sun: { default: 0.22, min: 0.14, max: 0.31, about: 'Radius of the rising sun relative to the span.' },
  },
  variants: {
    solstice: { about: 'A large amber sun bathes four wide mirrors in slow afternoon light.',
      colors: ['#ee8542', '#663358', '#ffc180', '#fff4ce'], speed: 0.78, params: { count: 4, sun: 0.31, breadth: 0.51, height: 0.27 } },
    frost: { about: 'A narrow cold glint races along a nearly straight rank of tall mirrors.',
      colors: ['#69d7ef', '#273978', '#b9eaff'], params: { count: 8, bend: 0.06, breadth: 0.21, crossing: 0.47, height: 0.28 } },
    valley: { about: 'Low reflectors turn sharply around a deep curve below a small distant sun.',
      params: { bend: 0.39, height: 0.15, turn: 1.4, sun: 0.14, count: 5 }, parts: { rays: { off: true } } },
  },
  build(fx) {
    const { count, span, bend, height, turn, breadth, crossing, sun } = fx.p as Record<
      'count' | 'span' | 'bend' | 'height' | 'turn' | 'breadth' | 'crossing' | 'sun', number>;
    const calm = fx.reduced === true;
    const offset = 0.19 * Math.sin(fx.rand.angle());
    const progress = (u: number) => Math.max(0, Math.min(1, (u - 0.105) / crossing));
    const open = (u: number) => {
      const v = Math.max(0, Math.min(1, u / 0.16, (0.975 - u) / 0.18));
      return v * v * (3 - 2 * v);
    };
    const p = {
      count: Math.round(count), bend, height, sun, offset, open,
      turn: turn * (calm ? 0.24 : 1), breadth: breadth * (calm ? 1.75 : 1),
      front: (u: number) => (progress(u) - 0.5) * (calm ? 0.38 : 2.12),
      rise: (u: number) => calm ? 0.71 : Math.min(1, 1.45 * u),
    };
    const layerStyle = { size: span * Math.sqrt(fx.intensity), alpha: (u: number) => Math.min(1, 2 * open(u)) };
    fx.shape(dawnRow, { name: 'rays', ...layerStyle, color: 'gold', color2: 'accent', color3: 'primary', glow: 0.52, p: { ...p, layer: 0 } });
    fx.shape(dawnRow, { name: 'sun', ...layerStyle, color: 'gold', color2: 'accent', color3: 'core', glow: 0.28, p: { ...p, layer: 1 } });
    fx.shape(dawnRow, { name: 'panels', ...layerStyle, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0, p: { ...p, layer: 2 } });
    fx.shape(dawnRow, { name: 'reflection', ...layerStyle, color: 'gold', color2: 'accent', color3: 'core', glow: 0.42, p: { ...p, layer: 3 } });
    fx.shape(dawnRow, { name: 'glints', ...layerStyle, color: 'core', color2: 'gold', glow: 0.65, p: { ...p, layer: 4 } });
    fx.sound('sweep', { at: 0.36, volume: 0.22, pitch: 0.82 });
  },
});
