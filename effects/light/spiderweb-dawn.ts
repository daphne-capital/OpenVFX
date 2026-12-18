import { defineEffect } from '../../core/index.ts';

function smooth(t: number) {
  const v = Math.min(1, Math.max(0, t));
  return v * v * (3 - 2 * v);
}

export default defineEffect({
  id: 'light.spiderweb-dawn',
  title: 'Morning glow on a spiderweb',
  category: 'light',
  use: 'Place the hub between leaves as the first sunlight runs out along the silk and catches the dew.',
  find: {
    en: ['morning glow spreading on spiderweb', 'dawn light on cobweb', 'sunlit gossamer', 'dewdrops sparkling on spider silk'],
    zh: ['晨光在蜘蛛网上蔓延', '蛛网露珠闪光', '朝阳照亮蛛丝', '晨露蛛网'],
  },
  events: ['spawn'],
  timing: 'once', duration: 2.4, extent: 2.55, extentMax: 3.35,
  kind: 'glow', objects: ['spokes', 'silk', 'dew'],
  params: {
    radius: { default: 2.1, min: 1.35, max: 2.8, about: 'Reach from the hub to the outer anchors.' },
    spokes: { default: 11, min: 7, max: 14, about: 'Number of radial support threads.' },
    rows: { default: 5, min: 3, max: 7, about: 'Number of scalloped silk courses.' },
    sag: { default: 0.095, min: 0.035, max: 0.19, about: 'Inward bow of the silk between two anchors.' },
    thread: { default: 0.054, min: 0.033, max: 0.077, about: 'Width of the individual silk threads.' },
    bead: { default: 0.066, min: 0.035, max: 0.115, about: 'Radius of the dew caught on the cross threads.' },
    spread: { default: 0.49, min: 0.25, max: 0.62, about: 'Fraction of the play the light takes to reach the edge.' },
    gleam: { default: 0.19, min: 0.09, max: 0.31, about: 'Length of the rays reflected by a sunlit bead.' },
  },
  variants: {
    honey: { about: 'Slow amber light warms a broad web heavy with dew.', colors: ['#ffbb45', '#ae572b', '#ffed92', '#fffde4'], params: { spread: 0.61, bead: 0.105, radius: 2.45, spokes: 9 } },
    hoarfrost: { about: 'A tight blue lace of frosted threads catches sharp points of light.', colors: ['#72daff', '#4961b5', '#baf9ff', '#ffffff'], params: { rows: 7, spokes: 14, sag: 0.04, gleam: 0.3, thread: 0.036 } },
    hedgerow: { about: 'A small loose web lights up quickly between close branches.', params: { radius: 1.45, rows: 3, spokes: 7, sag: 0.18, spread: 0.28 }, speed: 1.3 },
  },
  build(fx) {
    const { radius, spokes, rows, sag, thread, bead, spread, gleam } = fx.p as Record<'radius' | 'spokes' | 'rows' | 'sag' | 'thread' | 'bead' | 'spread' | 'gleam', number>;
    const n = Math.round(spokes), m = Math.round(rows);
    const k = Math.sqrt(fx.intensity), r = radius * k;
    const w = thread * k * (fx.look.theme.pixel > 0 ? 1.45 : 1);
    const turn = fx.rand.next() * 0.55;
    const tips: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      const angle = turn + (i + (fx.rand.next() - 0.5) * 0.28) * 2 * Math.PI / n;
      const reach = r * (0.89 + 0.18 * fx.rand.next());
      tips.push([reach * Math.cos(angle), reach * 0.91 * Math.sin(angle)]);
    }
    // A chord bows towards the hub; the knots, droplets and glints all use this same curve.
    const knot = (s: number, distance: number): [number, number] => {
      const j = Math.floor(s), t = s - j;
      const [x, y] = tips[j % n]!, [a, b] = tips[(j + 1) % n]!;
      const d = distance * (1 - 4 * t * (1 - t) * sag);
      return [(x + (a - x) * t) * d, (y + (b - y) * t) * d];
    };
    const veil = (u: number) => smooth(u / 0.13) * smooth((0.90 - u) / 0.17);
    const front = (u: number) => smooth((u - 0.07) / spread);
    for (let i = 0; i < n; i++) {
      const path = (s: number) => knot(i, s);
      fx.ribbon({ dur: 2.28, name: 'spokes', path, segments: 1, color: 'secondary', width: u => w * veil(u), taper: s => 1.15 - s * 0.72 });
      fx.ribbon({ dur: 2.28, name: 'sunlight', path, segments: 2, color: ['core', 'primary', 'accent'], head: front,
        width: u => w * 1.22 * veil(u), taper: s => 1.2 - 0.95 * s, glow: 0.65 });
    }
    for (let j = 0; j < m; j++) {
      const d = 0.145 + 0.7 * j / (m - 1);
      const path = (s: number) => knot(s * n, d);
      const arrival = 0.07 + spread * Math.acos(1 - 2 * d) / Math.PI;
      const shine = (u: number) => smooth((u - arrival + 0.06) / 0.12) * smooth((0.89 - u) / 0.18);
      const crest = (u: number) => smooth(1 - Math.abs(u - arrival - 0.045) / 0.15);
      fx.ribbon({ dur: 2.28, name: 'silk', path, segments: n * 2, taper: () => 1, color: 'secondary', width: u => w * veil(u) });
      fx.ribbon({ dur: 2.28, name: 'sunlight', path, segments: n * 2, taper: () => 1, color: ['accent', 'primary', 'accent', 'primary'],
        width: u => w * (shine(u) + 0.95 * crest(u)), glow: 0.75 });
      const site = (j * 0.382 + 0.08 * fx.rand.next()) % 1;
      const [x, y] = knot(Math.round(site * n * 2) / 2, d);
      const size = bead * k * (1.45 + 0.65 * fx.rand.next());
      const peak = arrival + 0.025 + 0.1 * fx.rand.next();
      const flash = (u: number) => smooth(1 - Math.abs(u - peak) / 0.14);
      const drop = (u: number) => size * (veil(u) + 0.65 * flash(u));
      fx.ribbon({ dur: 2.28, name: 'dew', segments: 5,
        path: (s, u) => [x, y + (s - 0.57) * 1.35 * drop(u)],
        width: u => 1.12 * drop(u), taper: s => 2 * Math.sqrt(s * (1 - s)),
        color: j % 2 ? ['secondary', 'accent', 'core'] : ['secondary', 'primary', 'core'], glow: 0.38 });
      for (let axis = 0; axis < 2; axis++) {
        const a = 0.17 + axis * Math.PI / 2, length = gleam * k * (axis ? 1.7 : 1.08) * (0.78 + d * 0.65);
        fx.ribbon({ dur: 2.28, name: 'glints', segments: 2, color: 'core', glow: 1,
          path: (s, u) => [x + (2 * s - 1) * length * flash(u) * Math.cos(a), y + (2 * s - 1) * length * flash(u) * Math.sin(a)],
          width: u => w * 2.1 * flash(u), taper: s => 1 - Math.abs(2 * s - 1) });
      }
    }
    fx.sound('hit', { at: 0.35 + spread, volume: 0.08, pitch: 1.8 });
  },
});
