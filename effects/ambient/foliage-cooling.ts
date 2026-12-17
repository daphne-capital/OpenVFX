import { clamp01, defineEffect, ease } from '../../core/index.ts';
import { coolingLeaf } from '../../shapes/foliage-cooling.ts';

export default defineEffect({
  id: 'ambient.foliage-cooling',
  title: 'Foliage cooling to grey',
  category: 'ambient',
  use: 'Centre on a shrub as twilight or a spell draws the colour out of its leaves.',
  find: {
    en: ['foliage color cooling to grey', 'leaves losing colour', 'grey foliage', 'desaturate plant', 'leaves turning gray'],
    zh: ['枝叶褪色', '树叶变灰', '草木失去色彩', '暮色中的叶子'],
  },
  events: [],
  timing: 'once',
  duration: 3,
  extent: 2.2,
  extentMax: 3.1,
  kind: 'sweep',
  objects: ['stem'],
  params: {
    pairs: { default: 3, min: 2, max: 4, about: 'Number of leaf pairs below the tip.' },
    length: { default: 1.77, min: 1.32, max: 2.14, about: 'Length of the lowest leaves in units.' },
    breadth: { default: 0.43, min: 0.27, max: 0.56, about: 'Width of each blade relative to its length.' },
    spread: { default: 1.29, min: 1, max: 1.65, about: 'Opening angle of the lowest pair in radians.' },
    lean: { default: 0.23, min: -0.55, max: 0.55, about: 'Tilt of the stem to the right in radians.' },
    crossing: { default: 0.46, min: 0.26, max: 0.6, about: 'Fraction of the play spent draining the colour.' },
    curl: { default: 0.14, min: -0.19, max: 0.24, about: 'Arch of each midrib away from a straight line.' },
  },
  variants: {
    sunset: {
      about: 'Amber and coral light slowly leaves a spray of broad leaves at sunset.',
      colors: ['#ff8441', '#bf3357', '#ffdb72'],
      params: { crossing: 0.59, breadth: 0.5, lean: -0.39 }, speed: 0.8,
    },
    willow: {
      about: 'Long narrow green leaves curl down as evening reaches a riverbank.',
      colors: ['#73bd66', '#157069', '#cfeb63'],
      params: { pairs: 4, breadth: 0.27, length: 2.1, curl: -0.18, spread: 1.6 },
    },
    blight: {
      about: 'A quick curse drains the violet colour from a squat herb.',
      colors: ['#cc64ff', '#672887', '#ffabb7'], speed: 1.5,
      params: { pairs: 2, crossing: 0.27, breadth: 0.55, length: 1.4, lean: 0 },
    },
  },
  build(fx) {
    const { pairs, length, breadth, spread, lean, crossing, curl } = fx.p;
    const count = Math.round(pairs);
    const k = Math.sqrt(fx.intensity);
    const scale = (u: number) => k * ease.smooth(clamp01(u / 0.14))
      * ease.smooth(clamp01((0.98 - u) / 0.18));
    const wave = (u: number) => (u - 0.17) / crossing;
    const axis = Math.PI / 2 - lean;
    const stem = 2.55;
    const root = -1.85;
    function blade(name: string, node: number, angle: number, span: number, arch: number, order: number) {
      const x = node * Math.cos(axis) + 0.5 * span * Math.cos(angle);
      const y = node * Math.sin(axis) + 0.5 * span * Math.sin(angle);
      fx.shape(coolingLeaf, {
        name, dur: fx.duration, pos: u => [x * scale(u), y * scale(u)],
        size: u => span * scale(u) / 1.84, rot: angle,
        color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
        p: { breadth, arch, order, wave, stalk: name === 'stem' ? 1 : 0,
          tint: fx.recoloured(name) ? 0.22 : 0 },
      });
    }
    blade('stem', root, axis, stem + 0.12, 0, 0);
    for (let i = 0; i < count; i++) {
      const t = i / count;
      for (const side of [-1, 1]) {
        const node = root + 0.5 + 2.05 * t + side * 0.065;
        const angle = axis + side * (spread - 0.52 * t + fx.rand.range(-0.06, 0.06));
        blade(i === 0 ? 'lowerLeaves' : 'leaves', node, angle,
          length * (1 - 0.26 * t) * fx.rand.range(0.95, 1.04), side * curl, 0.51 * (1 - t) + side * 0.055);
      }
    }
    blade('leaves', root + stem, axis, 0.73 * length, curl * 0.5, 0);
    fx.sound('whoosh', { at: fx.duration * 0.17, volume: 0.13, pitch: 0.67 });
  },
});
