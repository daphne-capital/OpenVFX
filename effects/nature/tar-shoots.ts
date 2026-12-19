import { clamp01, defineEffect, ease } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';
import { pebble, pull, slick } from '../../shapes/tar-shoots.ts';

const smooth = (v: number) => ease.smooth(clamp01(v));

export default defineEffect({
  id: 'nature.tar-shoots',
  title: 'Green shoots growing from tar',
  category: 'nature',
  use: 'Place at ground level when new growth breaks the surface of a tar pit or reclaims a patch of rubble.',
  find: {
    en: ['green shoots growing from tar', 'sprouts breaking through asphalt', 'seedlings in black sludge', 'leaves emerging from an oil slick'],
    zh: ['焦油中长出绿芽', '嫩苗破开沥青', '黑泥里发芽', '油污中长出新叶'],
  },
  events: ['pickup.health'],
  timing: 'once', duration: 2.8, center: [0, 0.87], extent: 1.85, extentMax: 2.55,
  kind: 'growth', objects: ['ground', 'crust'],
  params: {
    count: { default: 3, min: 2, max: 5, about: 'Number of seedlings sharing the patch.' },
    radius: { default: 1.52, min: 1.16, max: 1.94, about: 'Half width of the ground and spacing of the shoots.' },
    height: { default: 1.55, min: 1, max: 2.06, about: 'Height of the tallest stem before the leaves open.' },
    thickness: { default: 0.116, min: 0.076, max: 0.16, about: 'Width of the stems at the root.' },
    length: { default: 0.69, min: 0.44, max: 0.86, about: 'Length of a fully opened top leaf.' },
    spread: { default: 1.02, min: 0.54, max: 1.34, about: 'Angle in radians that the leaves turn away from vertical.' },
    growth: { default: 0.36, min: 0.24, max: 0.46, about: 'Fraction of the play spent extending each shoot.' },
    tension: { default: 0.48, min: 0.24, max: 0.78, about: 'Height of the pulled tar or distance the loose stones shift.' },
    gravel: { default: 0, min: 0, max: 1, about: 'Stone cover, from 0 for pure tar to 1 for a loose gravel bed.' },
  },
  variants: {
    gravel: {
      about: 'Green shoots push loose gravel apart on a reclaimed path.',
      params: { gravel: 1, count: 4, radius: 1.74, height: 1.31, length: 0.59, growth: 0.32 },
      parts: { ground: { colors: ['#948676', '#4b4647', '#d4bd9e'] }, crust: { colors: ['#716a65', '#413b39', '#bcafa1'] } },
    },
    thicket: {
      about: 'A dense stand of narrow upright leaves rises quickly from the slick.',
      params: { count: 5, growth: 0.25, height: 1.84, spread: 0.6, length: 0.56, radius: 1.86 },
    },
    copper: {
      about: 'Two broad copper seedlings slowly pull free of deep pitch.',
      params: { count: 2, height: 1.18, length: 0.86, spread: 1.24, tension: 0.77, growth: 0.45 },
      parts: { leaves: { colors: ['#ff9838', '#9e3320', '#fff199'] }, stems: { colors: '#db693c' } },
    },
  },
  build(fx) {
    const { count, radius, height, thickness, length, spread, growth, tension, gravel } = fx.p as
      Record<'count' | 'radius' | 'height' | 'thickness' | 'length' | 'spread' | 'growth' | 'tension' | 'gravel', number>;
    const dur = fx.duration;
    const n = Math.round(count);
    const heft = Math.pow(fx.intensity, 0.28);
    const calm = fx.reduced;
    const green = fx.recoloured('leaves') ? 'primary' : 'good';
    const stemColor = fx.recoloured('stems') ? 'primary' : 'good';
    const bed = (u: number) => ease.outCubic(clamp01(u * 8)) * (1 - smooth((u - 0.8) / 0.16));
    const finish = (u: number) => 1 - smooth((u - 0.74) / 0.18);
    const phase = fx.rand.range(0, 6.28);
    if (gravel < 1) {
      fx.shape(slick, {
        name: 'ground', dur, space: 'ground', glow: 0,
        size: [u => radius * bed(u), u => (0.47 - 0.21 * gravel) * bed(u) * heft],
        color: 'secondary', color2: 'primary', color3: fx.recoloured('ground') ? 'accent' : 'core',
        p: { ripple: u => calm ? 0 : 3.2 * smooth(u * 2), tone: fx.recoloured('ground') ? 0.68 : 0.095 },
      });
    }
    // Stagger the stones in depth. They slide apart as the buds pierce the bed.
    const stoneRow = (row: number) => {
      if (!gravel) return;
      fx.shape(pebble, {
        name: row === 2 ? 'crust' : 'ground', dur, glow: 0,
        pos: u => [(row === 1 ? -0.06 : 0.045) * bed(u), (0.175 - row * 0.16) * bed(u)],
        size: [u => radius * (row === 1 ? 1 : 0.91) * bed(u), u => 0.21 * bed(u) * heft * Math.sqrt(gravel)],
        color: 'primary', color2: 'secondary', color3: 'accent',
        p: { row, shift: u => smooth((u - 0.14) / growth) * (calm ? 0.1 : tension * 1.8) },
      });
    };
    stoneRow(0);
    stoneRow(1);
    const alpha = (u: number) => smooth(2 * finish(u));
    const tinted = fx.recoloured('leaves');
    for (let i = 0; i < n; i++) {
      const lane = 2 * i / (n - 1) - 1;
      const side = fx.rand.sign();
      const x = radius * (0.53 * lane + fx.rand.range(-0.03, 0.03));
      const delay = 0.064 + (calm ? 0 : 0.12 * Math.abs(lane) + fx.rand.range(0, 0.06));
      const h = height * (1 - 0.34 * Math.abs(lane)) * fx.rand.range(0.91, 1.06);
      const lean = 0.16 * lane + fx.rand.range(-0.075, 0.075);
      const grow = (u: number) => smooth((u - delay) / growth);
      const rise = (u: number) => (0.12 * smooth((u - delay) * 16) + 0.88 * grow(u)) * finish(u);
      const stem = (s: number, u: number): Vec2 => {
        const sway = calm ? 0 : 0.044 * Math.sin(phase + 12 * u + i) * s;
        const bow = lean * s + side * (1 - s) * 0.28 + sway;
        return [x * bed(u) + h * s * rise(u) * bow, s * h * rise(u)];
      };
      fx.ribbon({
        name: 'stems', dur, alpha, path: stem, segments: 12, head: 1, tail: 0,
        width: u => thickness * heft * Math.sqrt(rise(u)), taper: s => 1.22 - 0.56 * s,
        color: fx.recoloured('stems') ? ['secondary', stemColor, stemColor] : stemColor, glow: 0,
      });
      // Rotating the leaf around its heel keeps its base attached throughout unfolding.
      for (let j = 0; j < 3; j++) {
        const dir = j === 1 ? -side : side;
        const node = j === 0 ? 0.53 : j === 1 ? 0.94 : 1;
        const size = length * (j === 0 ? 0.73 : j === 1 ? 1 : 0.84) * fx.rand.range(0.91, 1.07) * (1 - 0.17 * Math.abs(lane));
        const open = (u: number) => smooth(((u - delay) / growth - 0.2 - 0.17 * j) / 0.58);
        const half = (u: number) => 0.5 * size * finish(u) * open(u);
        const turn = (u: number) => Math.PI / 2 - dir * (0.14 + (spread + 0.3 - 0.22 * j) * open(u));
        const leaf = (s: number, u: number): Vec2 => {
          const [px, py] = stem(node, u);
          const a = turn(u);
          const reach = 2 * half(u) * s;
          const curl = dir * 0.49 * (1 - s);
          return [px + reach * (Math.cos(a) - curl * Math.sin(a)), py + reach * (Math.sin(a) + curl * Math.cos(a))];
        };
        fx.ribbon({
          name: 'leaves', dur, alpha, path: leaf, segments: 14, head: 1, tail: 0, glow: 0,
          width: u => half(u) * (0.57 + 0.36 * open(u)) * heft,
          taper: s => 4 * s * (1 - s) * (1.23 - 0.49 * s),
          color: tinted ? ['secondary', j === 0 ? 'primary' : 'accent', j === 0 ? 'primary' : 'accent', green] : [green, green, green, 'core'],
        });
        fx.ribbon({
          name: 'leaves', dur, alpha, path: leaf, segments: 10, head: 0.87, tail: 0.04, glow: 0,
          width: u => half(u) * (tinted ? 0.28 : 0.106) * heft,
          taper: s => 1.18 - s, color: tinted ? 'accent' : 'core',
        });
      }
      if (gravel < 1) {
        const stretch = (u: number) => Math.sin(Math.PI * smooth((u - delay + 0.04) / (growth * 0.81)));
        const lip = (u: number) => (0.1 + stretch(u) * tension * (calm ? 0.17 : 0.55)) * bed(u) * (1 - gravel);
        fx.shape(pull, {
          name: 'crust', dur, glow: 0, color: 'secondary', color2: 'core',
          size: [u => (0.29 - 0.09 * stretch(u)) * bed(u) * heft, lip],
          pos: u => [x * bed(u), 0.84 * lip(u) - 0.046 * bed(u)],
          p: { tone: fx.recoloured('crust') ? 0.7 : 0.105, tension: u => 1 - stretch(u) },
        });
      }
    }
    stoneRow(2);
    fx.sound('pop', { at: 0.16 * dur, volume: 0.24, pitch: 0.76 });
    fx.sound('rise', { at: (0.12 + 0.38 * growth) * dur, volume: 0.28 });
  },
});
