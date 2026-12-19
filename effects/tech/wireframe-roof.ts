import { clamp01, defineEffect, keys } from '../../core/index.ts';

type Point = [number, number];

function between(a: Point, b: Point, t: number): Point {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

export default defineEffect({
  id: 'tech.wireframe-roof',
  title: 'Pulsing wireframe roof',
  category: 'tech',
  use: 'Place over a building footprint to show a holographic roof plan scanning from the front gable to the back.',
  find: {
    en: ['cyan wireframe roof with pulses', 'holographic roof blueprint', 'pulsing gable roof grid', 'construction preview', 'scanning rafters', 'neon roof mesh'],
    zh: ['青色线框屋顶脉冲', '全息屋顶蓝图', '屋顶网格扫描', '建筑预览', '发光屋架'],
  },
  events: ['ui.select', 'spawn'],
  timing: 'once', duration: 2.4,
  extent: 2.75, extentMax: 3.6,
  kind: 'sweep', objects: ['gable', 'frame', 'grid'],
  params: {
    span: { default: 1.24, min: 0.95, max: 1.55, about: 'Half the width of the front gable.' },
    rise: { default: 1.55, min: 1.1, max: 2.05, about: 'Height of the ridge above the eaves.' },
    depth: { default: 2.35, min: 1.65, max: 3.1, about: 'Projected run from the near truss to the far truss.' },
    bays: { default: 6, min: 3, max: 8, about: 'Number of bays between rafters along the ridge.' },
    rows: { default: 4, min: 2, max: 6, about: 'Number of wire cells down the slope.' },
    wire: { default: 0.068, min: 0.046, max: 0.085, about: 'Thickness of the grid wires in effect units.' },
    pulses: { default: 2, min: 1, max: 3, about: 'Number of scan fronts crossing the roof per cycle.' },
    wake: { default: 0.23, min: 0.12, max: 0.32, about: 'Length of the luminous trails as a fraction of the ridge.' },
    joint: { default: 0.105, min: 0.075, max: 0.15, about: 'Radius of the illuminated ridge and eave joints.' },
  },
  variants: {
    cyanBlueprint: { about: 'Cyan construction lines carry a single broad scan across a long roof.', colors: ['#00ecff', '#127fcd', '#63fff4', '#e1ffff'], params: { depth: 2.95, pulses: 1, wake: 0.31, bays: 8 } },
    chalet: { about: 'A steep compact gable lights up in warm copper for a small cabin.', colors: ['#ffac53', '#c35836', '#ffe890'], params: { span: 1, depth: 1.68, rise: 2, rows: 3, bays: 3, wire: 0.06 } },
    hangar: { about: 'Fast violet scans race along a low wide industrial roof.', colors: ['#b596ff', '#6759db', '#ff88dd'], params: { rise: 1.14, span: 1.54, depth: 3, pulses: 3, wake: 0.14, rows: 2 } },
  },
  build(fx) {
    const { span, rise, depth, bays, rows, wire, pulses, wake, joint } = fx.p as Record<
      'span' | 'rise' | 'depth' | 'bays' | 'rows' | 'wire' | 'pulses' | 'wake' | 'joint', number>;
    const flat = fx.look.solid > 0;
    const width = wire * Math.sqrt(fx.intensity) * (flat ? 1.26 : 1);
    const n = Math.round(bays), m = Math.round(rows);
    const phase = fx.rand.next();
    const count = fx.reduced ? 1 : Math.round(pulses);
    // Retire the ribbon strips as the construction hologram powers down, before the sound tails out.
    const envelope = keys([0, 0], [0.1, 1], [0.83, 1], [0.93, 0.74], [1, 0]);
    const timing = { dur: fx.duration * 0.94, alpha: keys([0, 0], [0.06, 1], [0.93, 1], [1, 0]) };
    const constant = () => 1;
    // The front truss is seen end-on, with the far pitch hidden behind the ridge.
    const ridge: Point = [-depth * 0.5, rise * 0.5 - depth * 0.19];
    const left: Point = [ridge[0] - span, ridge[1] - rise + span * 0.32];
    const right: Point = [ridge[0] + span, ridge[1] - rise - span * 0.32];
    const roof = (t: number, slope: number): Point => [ridge[0] + depth * t + slope * span,
      ridge[1] + 0.38 * depth * t - slope * (rise + 0.32 * span)];
    const beam = (name: string, a: Point, b: Point, weight: number, color: 'primary' | 'secondary' | 'accent') => {
      const arrival = name === 'grid' ? 0.07 : name === 'frame' ? 0.035 : 0;
      fx.ribbon({ name, ...timing, path: s => between(a, b, s), segments: 2,
        head: u => fx.reduced ? 1 : 1 - (1 - clamp01((u - arrival) / 0.14)) ** 3,
        width: u => weight * width * envelope(u) * (1 + 0.15 * Math.sin(2 * Math.PI * (u * count - arrival + phase))),
        taper: constant, color, glow: 0.28 });
    };
    for (let i = 1; i < n; i++) beam('grid', roof(i / n, 0), roof(i / n, 1), 1, 'primary');
    for (let i = 1; i < m; i++) beam('grid', roof(0, i / m), roof(1, i / m), 0.92, 'secondary');
    const foot = between(left, right, 0.5);
    beam('gable', ridge, foot, 1.1, 'secondary');
    for (const eave of [left, right]) beam('gable', foot, between(eave, ridge, 0.48), 1, 'secondary');
    beam('gable', left, right, 1.45, 'accent');
    beam('gable', left, ridge, 1.7, 'primary');
    beam('frame', ridge, right, 1.8, 'primary');
    beam('frame', roof(1, 0), roof(1, 1), 1.6, 'primary');
    for (const side of [0, 1]) beam('frame', roof(0, side), roof(1, side), 1.75, 'primary');

    // A bright rafter sweeps across the fixed lattice. Each strand retains a tapered afterimage.
    const progress = (u: number) => (clamp01((u - 0.1) / 0.76) * count) % 1;
    const head = (u: number) => fx.reduced ? 0.54 : progress(u) * (1 + wake);
    const pulse = (u: number) => fx.reduced ? 0.6 + 0.13 * Math.sin(2 * Math.PI * u) :
      clamp01(head(u) / 0.08) * clamp01((1 - head(u)) / 0.08);
    for (let j = 0; j <= m; j++) {
      const y = j / m;
      fx.ribbon({ name: 'trails', ...timing, segments: 10,
        path: (s, u) => roof(clamp01(head(u) - wake * (1 - s)), y),
        width: u => width * (j === 0 || j === m ? 2.8 : 1.85) * envelope(u) * (fx.reduced ? pulse(u) : clamp01(head(u) / 0.04)),
        taper: s => s, color: ['primary', 'accent', 'core'], glow: 0.82 });
    }
    fx.ribbon({ name: 'scan', ...timing, segments: 8, path: (s, u) => roof(clamp01(head(u)), s),
      width: u => 2.45 * width * pulse(u) * envelope(u), taper: constant, color: 'accent', glow: 0.64 });
    fx.ribbon({ name: 'scan', ...timing, segments: 8, path: (s, u) => roof(clamp01(head(u)), s),
      width: u => 1.4 * width * pulse(u) * envelope(u), taper: constant, color: 'core', glow: 0.88 });
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const energy = (u: number) => fx.reduced ? 0.25 * pulse(u) :
        clamp01(1 - Math.abs(head(u) - t - 0.04) / 0.12) * clamp01(head(u) / 0.04) * clamp01((1 + wake - head(u)) / 0.08);
      for (const side of [0, 1]) {
        const pos = roof(t, side);
        const radius = joint * (0.88 + 0.24 * fx.rand.next()) * Math.sqrt(fx.intensity);
        const size = (u: number) => radius * envelope(u) * (0.89 + 0.92 * energy(u));
        fx.ribbon({ name: 'joints', ...timing, segments: 4,
          path: (s, u) => [pos[0], pos[1] + (2 * s - 1) * size(u)],
          width: u => 1.86 * size(u), taper: s => 1 - Math.abs(2 * s - 1),
          color: ['accent', 'core', 'accent'], glow: 0.72 });
      }
    }
    fx.sound('sweep', { volume: 0.32, pitch: 1.12 });
  },
});
