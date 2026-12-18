import { clamp01, defineEffect, ease, keys, TAU } from '../../core/index.ts';
import { airborneBead, glintNeedle } from '../../shapes/liquid-slow-glitter-droplets.ts';

type Control = 'count' | 'radius' | 'spread' | 'height' | 'hang' | 'stretch' | 'glitter' | 'mist';

const bloom = keys([0, 0], [0.22, 0.22], [0.45, 1], [0.58, 0.84], [0.77, 0.24], [1, 0]);
const grow = (u: number) => ease.outCubic(clamp01(u / 0.16)) * ease.smooth(clamp01((1 - u) / 0.26));

export default defineEffect({
  id: 'liquid.slow-glitter-droplets',
  title: 'Slow-motion glittering droplets',
  category: 'liquid', kind: 'drops', objects: [], elemental: true,
  use: 'Place at a splash in a slow-motion replay to suspend a fan of liquid beads as light skips across them.',
  find: {
    en: ['slow motion glittering liquid droplets', 'slow motion water spray', 'sparkling droplets in midair', 'suspended glistening water beads', 'slow mo splash'],
    zh: ['慢动作闪光液滴', '慢镜头水珠飞溅', '空中闪烁的水滴', '晶莹水花', '悬浮液滴'],
  },
  events: ['water.splash'], timing: 'once', duration: 2.6,
  center: [0, 0.88], extent: 2.42, extentMax: 3.18,
  params: {
    count: { default: 8, min: 5, max: 10, about: 'Number of distinct droplets in the fan.' },
    radius: { default: 0.32, min: 0.22, max: 0.42, about: 'Half-width of the largest airborne beads.' },
    spread: { default: 1.94, min: 1.28, max: 2.52, about: 'Horizontal reach of each side of the spray.' },
    height: { default: 2.16, min: 1.48, max: 2.75, about: 'Height of the highest arc above the splash.' },
    hang: { default: 2.21, min: 1.68, max: 2.36, about: 'Seconds for the longest droplet flight.' },
    stretch: { default: 0.64, min: 0.2, max: 1, about: 'How far the necks draw out as the drops gain speed.' },
    glitter: { default: 1.16, min: 0.58, max: 1.65, about: 'Length of the sweeping glints relative to a bead.' },
    mist: { default: 24, min: 9, max: 44, about: 'Number of fine satellite droplets between the larger arcs.' },
  },
  variants: {
    champagne: { about: 'A wide spray of fine golden fizz for a celebration.', colors: ['#ffb445', '#c56023', '#fff898'], params: { count: 10, radius: 0.22, spread: 2.45, mist: 43 }, speed: 1.18 },
    mercury: { about: 'A few heavy silver beads stay round and hang low in the air.', colors: ['#98bfd5', '#47416f', '#f1ffff'], params: { count: 5, radius: 0.42, height: 1.5, stretch: 0.22, mist: 10 }, speed: 0.78 },
    rosewater: { about: 'A tall, narrow plume of pink drops catches long pearly highlights.', colors: ['#ff79b8', '#94319e', '#ffddb2'], params: { height: 2.65, spread: 1.33, stretch: 0.97, glitter: 1.55 } },
  },
  build(fx) {
    const { count, radius, spread, height, hang, stretch, glitter, mist } = fx.p as Record<Control, number>;
    const k = Math.sqrt(fx.intensity);
    // Intensity fattens the lenses and multiplies the fine spray, not the number of focal points.
    const n = Math.round(count);
    const { gravity, wind } = fx.look;
    const phase = fx.rand.range(0, TAU);
    fx.sprites({
      name: 'spray', sprite: 'mote', count: mist * fx.intensity, emit: 0.21, life: [0.4 * hang, 0.69 * hang],
      from: { shape: 'disc', r: 0.16 * radius }, dir: Math.PI / 2, spread: 0.38 * spread,
      speed: [2.55 * height / hang, 3.8 * height / hang], gravity: 6.6 * height / (hang * hang),
      size: [0.12 * radius, 0.32 * radius], sizeOver: grow, aspect: [1, 1.42],
      color: ['secondary', 'primary', 'accent', 'core'], glow: 0.36,
    });
    for (let i = 0; i < n; ++i) {
      const lane = (2 * i + fx.rand.range(-0.35, 0.35)) / (n - 1) - 1;
      const delay = fx.rand.range(0, 0.19);
      const life = hang * fx.rand.range(0.83, 1);
      const reach = spread * lane;
      const crest = height * (1 - 0.33 * lane * lane) * (i % 2 ? fx.rand.range(0.52, 0.71) : fx.rand.range(0.89, 1.04));
      const r = radius * k * (i % 2 ? fx.rand.range(0.52, 0.81) : fx.rand.range(0.8, 1.1));
      const angle = phase + 2.4 * i;
      // A short outward throw gives way to a long slow arc; the reflection rides the very same lens.
      const x = (u: number) => reach * (0.17 + 0.83 * ease.outCubic(u)) + 0.5 * wind * (life * u) ** 2;
      const y = (u: number) => 4 * crest * u * (1 - gravity * u);
      const elongation = (u: number) => stretch * (0.33 + 0.55 * (2 * u - 1) ** 2 + 0.12 * Math.sin(angle + TAU * u * 2));
      const width = (u: number) => r * grow(u) * (1 - 0.23 * elongation(u));
      const length = (u: number) => r * grow(u) * (1 + elongation(u));
      const turn = (u: number) => lane * (0.65 - 0.92 * u) + 0.11 * Math.sin(angle + TAU * u);
      fx.shape(airborneBead, {
        name: 'droplets', at: delay, dur: life, pos: u => [x(u), y(u)], size: [width, length], rot: turn,
        color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.07,
        p: { pull: elongation, tilt: u => 0.55 * Math.sin(angle + 4 * u) - turn(u) },
      });
      // A sweep of light picks out four lenses across the fan, from one side to the other.
      const rank = Math.round(3 * i / (n - 1));
      if (i === Math.round(rank * (n - 1) / 3)) {
        const begin = 0.06 + 0.15 * (phase < Math.PI ? rank : 3 - rank);
        const span = fx.rand.range(0.36, 0.42);
        const ray = (u: number) => 1.44 * r * glitter * bloom(u);
        fx.shape(glintNeedle, {
          name: 'glints', at: delay + begin * life, dur: span * life,
          pos: u => {
            const t = begin + span * u;
            const a = 2.68 - 0.92 * u + turn(t);
            return [x(t) + 0.58 * width(t) * Math.cos(a), y(t) + 0.54 * length(t) * Math.sin(a)];
          },
          size: [u => ray(u) * 0.68, ray], rot: u => -0.22 + 0.42 * u,
          color: 'core', color2: 'accent', glow: 0.82, p: { waist: 0.075 },
        });
      }
    }
    fx.sound('pop', { volume: 0.26, pitch: 0.77 });
    fx.sound('sparkle', { at: hang * 0.32, volume: 0.32, pitch: 1.14 });
  },
  reduced(fx) {
    const { count, radius, spread, height, hang, glitter, stretch } = fx.p as Record<Control, number>;
    const n = Math.ceil(count * 0.65);
    for (let i = 0; i < n; i++) {
      const lane = 2 * i / (n - 1) - 1;
      const x = 0.81 * spread * lane;
      const y = height * (i % 2 ? 0.42 : 0.73) + fx.rand.range(-0.14, 0.14);
      const r = radius * fx.rand.range(0.78, 1.16) * Math.sqrt(fx.intensity);
      fx.shape(airborneBead, { name: 'droplets', dur: hang, pos: [x, y], size: [u => r * grow(u), u => 1.2 * r * grow(u)],
        color: 'primary', color2: 'secondary', color3: 'accent', p: { pull: stretch * 0.7 } });
      fx.shape(glintNeedle, { name: 'glints', at: hang * 0.23, dur: hang * 0.56, pos: [x - 0.36 * r, y + 0.48 * r],
        size: u => glitter * r * bloom(u) * 0.65, color: 'core', color2: 'accent', glow: 0.42 });
    }
    fx.sound('pop', { volume: 0.26, pitch: 0.77 });
    fx.sound('sparkle', { at: hang * 0.32, volume: 0.32, pitch: 1.14 });
  },
});
