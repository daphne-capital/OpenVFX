import { defineEffect, fade, keys } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { reedCup } from '../../shapes/reed-cup.ts';

const tau = Math.PI * 2;

export default defineEffect({
  id: 'nature.reed-nest',
  title: 'Woven nest swaying between reeds',
  category: 'nature',
  use: 'Place at the nest rim in a marsh to rock a clutch of eggs between two bending cattails.',
  find: {
    en: ['woven nest swaying between reeds', 'reed warbler nest', 'bird eggs in grass cup', 'cattails in a breeze'],
    zh: ['芦苇间摇晃的鸟巢', '苇莺巢', '草编鸟窝', '香蒲随风摇摆'],
  },
  events: ['ambient.dust'],
  kind: 'strips', objects: ['nest', 'sun'],
  timing: 'loop', duration: 4, release: 0.55, attack: 0.14,
  extent: 2.6, extentMax: 3.4,
  params: {
    sway: { default: 0.34, min: 0.1, max: 0.6, about: 'Sideways travel of the suspended cup.' },
    height: { default: 2, min: 1.55, max: 2.48, about: 'Length of the tallest reed above the binding.' },
    radius: { default: 0.92, min: 0.65, max: 1.15, about: 'Width of the nest from its centre to each support.' },
    blades: { default: 0.17, min: 0.08, max: 0.28, about: 'Breadth of the arching leaves.' },
    rows: { default: 6, min: 3, max: 9, about: 'Density of the horizontal bands of woven sedge.' },
    plume: { default: 0.23, min: 0.13, max: 0.37, about: 'Thickness of the velvet seed heads.' },
    sunSize: { default: 0.38, min: 0.2, max: 1.26, about: 'Radius of the low sun behind the reeds.' },
    pollen: { default: 8, min: 3, max: 16, about: 'Number of drifting pollen grains released each second.' },
  },
  variants: {
    dusk: {
      about: 'An open stand of swaying reeds silhouettes against a peach sun at dusk.',
      colors: ['#845577', '#38294c', '#dc826d', '#ffd18e'],
      parts: { nest: { off: true }, sun: { colors: ['#ffac68', '#ff744f'] },
        cattails: { colors: ['#372042', '#572e51', '#b97576'] } },
      params: { sunSize: 1.21, radius: 0.68, blades: 0.22, sway: 0.46 },
    },
    spring: {
      about: 'Fresh green blades cradle a broad straw nest in a gentle spring breeze.',
      colors: ['#85bb55', '#28554c', '#e7ba62', '#fff4cd'],
      parts: { nest: { colors: { accent: '#da9c46', secondary: '#653829', core: '#fff3cd' } } },
      params: { radius: 1.12, blades: 0.25, sway: 0.17, rows: 4 }, speed: 0.77,
    },
    moonlit: {
      about: 'Silver pollen blows across slender blue reeds under a cold moon.',
      colors: ['#56bcb4', '#37477e', '#96a7ff', '#e4f9ff'],
      params: { pollen: 16, height: 2.38, sunSize: 0.63, blades: 0.11, plume: 0.15 },
    },
  },
  build(fx) {
    const { sway, height, radius, blades, rows, plume, sunSize, pollen } = fx.p as Record<
      'sway' | 'height' | 'radius' | 'blades' | 'rows' | 'plume' | 'sunSize' | 'pollen', number>;
    const phase = tau * fx.rand.next();
    const travel = sway * (fx.reduced ? 0.2 : 1) * Math.sqrt(fx.intensity);
    const drift = (u: number) => travel * (Math.sin(tau * u + phase) + 0.17 * Math.sin(2 * tau * u + phase));
    const tilt = (u: number) => -0.35 * drift(u - 0.04);
    const bob = (u: number) => -0.36 * drift(u) ** 2;
    const close = {
      size: keys([0, 1], [0.32, 0.8], [0.83, 0]),
      alpha: keys([0, 1], [0.42, 1], [0.8, 0]),
    };
    fx.shape(disc, { name: 'sun', pos: [0.46, 0.88], size: sunSize * 1.08,
      color: 'accent', color2: 'core', p: { radius: 0.91, hole: -0.1, bloom: 0.15 }, glow: 0.14, close });

    // The two inner stalks share the cup's displacement at the lashings; only their tips can flex freely.
    for (const outer of [true, false]) {
      for (const side of [-1, 1]) {
        const top = height * (outer ? 0.53 + fx.rand.next() * 0.23 : side < 0 ? 1.06 : 0.86);
        const lean = side * (0.14 + 0.24 * fx.rand.next());
        const base = radius * side * (outer ? 1.5 : 0.89);
        const joint = side * (radius + (outer ? 0.63 : 0));
        const delay = outer ? side * 0.08 : 0;
        const stalk = (s: number, u: number): [number, number] => {
          const y = -2 + (top + 2) * s;
          const bend = 1 + 0.5 * y;
          const tip = Math.max(0, y);
          const x = base + (joint - base) * bend + lean * y * bend * (outer ? 0.27 : 0.35);
          return [x + drift(u - delay) * (bend - 0.16 * tip), y + (bob(u) + joint * tilt(u)) * (bend - 0.36 * tip)];
        };
        fx.ribbon({ name: 'reeds', path: stalk, segments: 18, width: (outer ? 0.094 : 0.124) + 0.012 * fx.look.theme.pixel,
          color: ['secondary', 'primary', 'primary'], taper: s => (1 - 0.32 * s) * Math.min(1, s * 10), close });
        for (let j = 0; j < 3; ++j) {
          const root = 0.055 + 0.115 * j + 0.045 * fx.rand.next();
          const direction = j === 1 ? -side : side;
          const span = (outer ? 0.46 : 0.8) * (0.7 + 0.45 * fx.rand.next());
          const reach = (j === 1 ? 0.68 : 1.18) + 0.43 * fx.rand.next();
          fx.ribbon({ name: 'leaves', segments: 14, width: blades * (outer ? 0.82 : 1.12),
            color: j === 1 ? ['secondary', 'primary'] : ['secondary', 'primary', 'accent'],
            path: (s, u) => {
              const [x, y] = stalk(root, u);
              return [x + direction * span * s ** 1.55 + 0.66 * s * drift(u - delay - 0.08 * s),
                y + reach * s * (1.48 - s * 0.57) - 0.18 * direction * drift(u - delay) * s];
            }, taper: s => Math.sin(Math.PI * s) ** 0.8 * (1.34 - 0.94 * s), close });
        }
        fx.ribbon({ name: 'cattails', path: (s, u) => stalk(1 - (0.15 * (1 - s) + 0.032), u),
          segments: 12, width: plume * (outer ? 0.78 : 1), color: ['secondary', 'accent', 'accent', 'core'],
          taper: s => Math.sin(Math.PI * s) ** 0.26, close });
      }
    }
    fx.shape(reedCup, { name: 'nest', size: [1.14 * radius, 0.91 * radius],
      pos: u => [drift(u) + 0.22 * radius * tilt(u), bob(u) - 0.22 * radius], rot: tilt,
      color: 'accent', color2: 'secondary', color3: 'core', p: { rows, seed: phase }, close });
    for (const side of [-1, 1]) {
      for (let j = 0; j < 3; ++j) {
        const reach = 0.14 + fx.rand.next() * 0.19;
        fx.ribbon({ name: 'nest', segments: 10, width: 0.047 * radius,
          color: ['secondary', 'accent', 'core'], taper: s => 1 - s * s, close,
          path: (s, u) => {
            const x = side * radius * (0.62 + (0.4 + reach) * s);
            return [x + drift(u), bob(u) + x * tilt(u) + radius * (0.08 - j * 0.103 + 0.26 * s * (s - 0.66))];
          } });
      }
    }
    fx.sprites({ name: 'pollen', sprite: 'mote', from: { shape: 'box', w: 2.9, h: 2.4 },
      rate: pollen * fx.intensity, life: [1, 2], size: [0.024, 0.055], speed: [0.13, 0.42],
      dir: 0.18, spread: 0.68, gravity: -0.13, drag: 0.55, alphaOver: fade(0.18, 0.38),
      color: ['accent', 'core', 'primary'], glow: 0.45, close: { size: keys([0, 1], [0.32, 0]) } });
    fx.sound('wind', { loop: true, pitch: 1.13, volume: 0.15 });
  },
});
