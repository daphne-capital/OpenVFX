import { clamp01, defineEffect, ease, fade, fall, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { windblownCorolla } from '../../shapes/windblown-corolla.ts';

type Controls = 'count' | 'spread' | 'height' | 'bend' | 'radius' | 'petals' | 'drift' | 'loft' | 'stagger' | 'flutter' | 'pollen';
const smooth = (v: number) => ease.smooth(clamp01(v));

function flowerBed(calm: boolean) {
  return function build(fx: Fx<Controls>) {
    const { count, spread, height, bend, radius, petals, drift, loft, stagger, flutter, pollen } = fx.p;
    const { wind, gravity, lift } = fx.look;
    const motion = calm ? 0.32 : 1;
    const n = Math.max(2, Math.min(7, Math.round(count * Math.sqrt(fx.intensity))));
    const weight = Math.pow(fx.intensity, 0.22);
    const enter = (u: number) => ease.outCubic(clamp01(u / 0.11));
    const dust: (() => void)[] = [];
    const heads: (() => void)[] = [];

    for (let i = 0; i < n; i++) {
      const lane = i / (n - 1);
      const base = spread * (lane - 0.5);
      const reach = height * (0.79 + 0.21 * (i % 2) + fx.rand.range(-0.06, 0.06));
      const lean = 0.28 * (lane - 0.5) + fx.rand.range(-0.055, 0.055);
      const release = 0.19 + (1 - lane) * stagger + fx.rand.range(0, 0.025);
      const phase = fx.rand.angle();
      const size = radius * weight * fx.rand.range(0.9, 1.1);
      const flight = drift * fx.rand.range(0.87, 1.07);
      const rise = loft * (1.15 - lane * 0.35 + fx.rand.range(-0.08, 0.08));
      const twist = fx.rand.range(1.8, 3.4) * fx.rand.sign();
      const stemLife = (u: number) => enter(u) * (1 - smooth((u - 0.64 - lane * 0.06) / 0.21));
      // The stem takes the gust first. After the break it springs back past upright.
      const bow = (u: number) => {
        const t = u - release;
        return bend * motion * (t < 0 ? smooth(1 + t / 0.16) : Math.exp(-11 * t) * Math.cos(23 * t));
      };
      const stem = (s: number, u: number): Vec2 => {
        const b = bow(u);
        const h = stemLife(u);
        return [base + h * (s * s * (lean + b) - 0.07 * Math.sin(Math.PI * s)),
          h * s * (reach - s * b * 0.32)];
      };
      const start = stem(1, release);
      const end = 0.85 + lane * 0.06;
      const dur = fx.duration * end;
      fx.ribbon({
        name: 'stalks', dur, path: (s, u) => stem(s, u * end), segments: 12,
        width: u => 0.088 * weight * stemLife(u * end),
        taper: s => 1 - 0.34 * s, color: ['secondary', 'secondary', 'accent'],
      });
      // A matched leaf pair meets at the pinched middle of a single band.
      const node = fx.rand.range(0.33, 0.47);
      const length = fx.rand.range(0.26, 0.37);
      fx.ribbon({
        name: 'leaves', dur, segments: 16, color: ['accent', 'secondary', 'accent'],
        width: u => 0.17 * weight * stemLife(u * end), taper: s => Math.abs(Math.sin(TAU * s)) ** 0.8,
        path: (s, u) => {
          const t = u * end;
          const [x, y] = stem(node, t);
          const side = s < 0.5 ? -1 : 1;
          const v = Math.abs(2 * s - 1);
          const k = v * length * stemLife(t);
          return [x + k * (side + bow(t)), y + k * (1.16 - 0.54 * v - side * bow(t))];
        },
      });

      // Carry each intact bloom from its own exact point of separation, never from the root.
      const progress = (u: number) => clamp01((u - release) / (0.98 - release));
      const position = (u: number): Vec2 => {
        if (u <= release) return stem(1, u);
        const t = progress(u);
        const a = t * (2 - t);
        const breeze = motion * flutter * Math.sin(phase + TAU * t) * Math.sin(Math.PI * t);
        const air = 0.5 * ((u - release) * fx.duration) ** 2 / (1 + 3 * t);
        return [start[0] + motion * flight * (0.58 * a + 0.42 * t) + breeze * 0.08 + air * wind,
          start[1] + motion * rise * (1.42 * a - 0.42 * t * t * gravity) + breeze * 0.16 + air * lift];
      };
      heads.push(() => fx.shape(windblownCorolla, {
        name: 'flowers', pos: position,
        size: u => size * enter(u) * (1 - smooth((progress(u) - 0.66) / 0.32)),
        rot: u => phase - bow(Math.min(u, release)) + motion * twist * progress(u),
        color: i % 3 === 1 ? 'accent' : 'primary', color2: 'secondary', color3: 'core',
        p: {
          petals: Math.round(petals),
          tilt: u => 0.96 - motion * flutter * 0.21 * Math.sin(progress(u) * 6.2) ** 2,
        },
      }));
      dust.push(() => fx.sprites({
        name: 'pollen', sprite: 'mote', at: release * fx.duration, from: { shape: 'point', at: start },
        count: pollen * fx.intensity, life: [0.36, 0.76], emit: 0.08, dir: 0.55, spread: 2.1,
        speed: [0.55 * motion, 1.75 * motion], drag: 1.4, gravity: 0.85 * motion,
        size: [0.027, 0.058], sizeOver: fall(0.35), alphaOver: fade(0.06, 0.32),
        color: ['core', 'accent', 'primary'], glow: 0.55,
      }));
    }
    for (const draw of dust) draw();
    for (const draw of heads) draw();
    fx.sound('whoosh', { at: 0.24, volume: 0.21, pitch: 1.22 });
    fx.sound('sparkle', { at: 0.19 * fx.duration, volume: 0.14, pitch: 1.14 });
  };
}

export default defineEffect({
  id: 'nature.windblown-flowers', title: 'Windblown flowers', category: 'nature',
  use: 'Place at the roots of a flower patch as a passing gust bends the stalks and blows whole blossoms into the air.',
  find: {
    en: ['floating flowers blown from stalks', 'windblown flowers', 'whole blossoms lifting off stems', 'gust through wildflowers', 'flowers breaking free'],
    zh: ['花朵被风吹离花茎', '随风飘起的花朵', '风吹野花', '整朵花飘走', '花枝摇曳'],
  },
  events: ['dash', 'footstep'], timing: 'once', duration: 2.5, elemental: true,
  extent: 2.26, extentMax: 3.3, center: [0.72, 1.55], kind: 'flock', objects: ['stalks', 'leaves'],
  params: {
    count: { default: 4, min: 2, max: 6, about: 'Number of flowering stalks in the patch.' },
    spread: { default: 1.95, min: 1.55, max: 2.55, about: 'Distance between the outer roots.' },
    height: { default: 1.48, min: 1, max: 1.9, about: 'Height of the tallest stems before they bend.' },
    bend: { default: 0.26, min: 0.1, max: 0.44, about: 'How far the tips bend before the flowers come loose.' },
    radius: { default: 0.34, min: 0.24, max: 0.42, about: 'Radius of each flower head.' },
    petals: { default: 5, min: 4, max: 8, about: 'Number of rounded petals on a blossom.' },
    drift: { default: 1.32, min: 0.6, max: 1.85, about: 'Horizontal travel of a windborne flower.' },
    loft: { default: 1.35, min: 0.75, max: 1.88, about: 'Height gained in the updraft.' },
    stagger: { default: 0.2, min: 0.06, max: 0.32, about: 'Fraction of the play between the first and last releases.' },
    flutter: { default: 1, min: 0.2, max: 1.45, about: 'Strength of the airborne bob and tilt.' },
    pollen: { default: 7, min: 0, max: 15, about: 'Pollen grains shaken out of each flower, 0 for none.' },
  },
  variants: {
    meadow: { about: 'A broad row of small, pale daisies rises on a slow breeze.', colors: ['#fff6d9', '#287d61', '#e7b444', '#fff5a6'], speed: 0.8, params: { count: 6, spread: 2.55, petals: 8, radius: 0.26, drift: 0.88 } },
    squall: { about: 'A sharp gust carries bright pink blooms sideways almost all at once.', colors: ['#ff7dac', '#813d97', '#ef4771'], speed: 1.35, params: { stagger: 0.06, bend: 0.43, drift: 1.82, loft: 0.84, flutter: 1.4 } },
    updraft: { about: 'Two large violet flowers float high above the stems without shedding pollen.', colors: ['#ac8aff', '#3957a1', '#86e7fa'], params: { count: 2, radius: 0.42, petals: 4, loft: 1.88, drift: 0.64, pollen: 0 } },
  },
  build: flowerBed(false), reduced: flowerBed(true),
});
