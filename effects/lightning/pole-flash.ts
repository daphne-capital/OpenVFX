import { defineEffect, keys, fall } from '../../core/index.ts';
import { burst, glow } from '../../shapes/basic.ts';

type Point = [number, number];

function segment(points: Point[], s: number): Point {
  const t = s * (points.length - 1);
  const i = Math.min(Math.floor(t), points.length - 2);
  const [x, y] = points[i]!;
  const [xx, yy] = points[i + 1]!;
  return [x + (xx - x) * (t - i), y + (yy - y) * (t - i)];
}

export default defineEffect({
  id: 'lightning.pole-flash',
  title: 'Lightning flash on utility poles',
  category: 'lightning',
  use: 'Place at the tip of the middle power pole when lightning strikes and a surge races along the lines to either side.',
  find: {
    en: ['bright storm flash on poles', 'lightning strikes utility poles', 'power line surge', 'electric flash on telephone wires', 'thunderstorm over power poles'],
    zh: ['雷光照亮电线杆', '闪电击中电线杆', '高压线过电', '电线杆上的雷暴闪光'],
  },
  events: ['weather.thunder', 'strike.lightning'],
  timing: 'once', duration: 0.92, extent: 3.15, extentMax: 4,
  kind: 'branch', objects: ['poles', 'wires'], elemental: true,
  params: {
    span: { default: 2.08, min: 1.58, max: 2.8, about: 'Distance between neighbouring poles.' },
    height: { default: 2.65, min: 1.95, max: 3.52, about: 'Height of the struck pole above its foot.' },
    sag: { default: 0.37, min: 0.13, max: 0.67, about: 'Dip at the midpoint of each overhead cable.' },
    reach: { default: 2.82, min: 1.85, max: 3.7, about: 'Height of the lightning above the pole tip.' },
    width: { default: 0.105, min: 0.055, max: 0.18, about: 'Width of the strike and the charged wire fronts.' },
    flare: { default: 1.32, min: 0.78, max: 1.95, about: 'Radius of the flash at the middle pole.' },
    transit: { default: 0.19, min: 0.1, max: 0.29, about: 'Seconds for the surge to reach the outer poles.' },
    sparks: { default: 11, min: 4, max: 20, about: 'Number of sparks thrown off by each outer insulator.' },
  },
  variants: {
    blackout: { about: 'A thick violet strike jumps across widely spaced lines and showers sparks.', colors: ['#9e7aff', '#493584', '#ff8dfc'], params: { span: 2.72, sparks: 20, width: 0.17, flare: 1.85 } },
    fence: { about: 'A short amber snap runs down low, tightly strung fence wires.', colors: ['#ffac34', '#993e30', '#ffed88'], params: { height: 1.95, span: 1.64, reach: 1.98, sag: 0.14, transit: 0.11, sparks: 5 }, speed: 1.25 },
    iceStorm: { about: 'A tall thin fork sends a slow blue pulse along ice-laden cables.', colors: ['#58ceff', '#2654a2', '#a5fff4'], params: { reach: 3.6, height: 3.35, sag: 0.64, width: 0.066, transit: 0.29 }, speed: 0.82 },
  },
  build(fx) {
    const { span, height, sag, reach, width, flare, transit, sparks } = fx.p as Record<
      'span' | 'height' | 'sag' | 'reach' | 'width' | 'flare' | 'transit' | 'sparks', number>;
    const k = Math.sqrt(fx.intensity);
    const contact = 0.088;
    const end = 0.54 + transit;
    const reveal = keys([0, 0.24], [0.1, 1], [0.57, 1], [0.76, 0.62], [1, 0]);
    const retreat = keys([0, 0], [0.54, 0], [0.8, 0.7], [1, 1]);
    const flat = fx.look.solid > 0;
    const base = -height * k;
    const drop = fx.rand.range(0.13, 0.2) * height * k;
    const cross = 0.39 * k;

    const flash = keys([0, 0.08], [0.16, 1], [0.45, 0.63], [1, 0]);
    if (!flat) fx.shape(glow, { name: 'contact', at: contact * 0.65, dur: 0.35,
      size: [flare * k * 1.55, flare * k * 0.92], color: 'primary', color2: 'accent',
      alpha: u => 0.7 * flash(u), glow: 0.92 });

    // Two heights of insulators feed two independent runs of cable on each side.
    for (const side of [-1, 1]) {
      const offset = side < 0 ? drop : drop * 1.38;
      const x = side * span * k;
      for (const row of [0, 1]) {
        const cable = (s: number): [number, number] => [
          side * cross * 0.78 + (x - side * cross * 1.56) * s,
          -(0.13 + row * 0.29) * k - offset * s - 4 * s * (1 - s) * sag * k * (1 + row * 0.19),
        ];
        fx.ribbon({ name: 'wires', dur: end, path: cable, segments: 18, taper: () => 1,
          width: u => (flat ? 0.088 : 0.073) * k * reveal(u), color: ['primary', 'secondary', 'primary'], glow: 0.12 });
        fx.ribbon({ name: 'surge', at: contact + row * 0.037, dur: transit * 1.62, path: cable,
          segments: 18, head: u => Math.min(1, u * 1.62), tail: u => Math.max(0, u * 1.62 - 0.62),
          width: u => width * k * (1.3 - 0.55 * u), taper: () => 1,
          color: ['core', 'primary', 'accent'], glow: 0.85 });
      }
      const tip: [number, number] = [x - side * cross * 0.78, -offset - 0.13 * k];
      fx.shape(burst, { name: 'surge', pos: tip, at: contact + transit, dur: 0.17,
        size: u => 0.37 * k * flare * flash(u), rot: side * 0.36,
        color: 'primary', color2: 'core', glow: 0.82,
        p: { spikes: 6, sharp: 2, inner: 0.22, jitter: 0.25 } });
      fx.sprites({ name: 'sparks', at: contact + transit, emit: 0.045, count: sparks * fx.intensity,
        from: { shape: 'point', at: tip },
        sprite: 'spark', life: [0.2, 0.43], speed: [1.4 * k, 4.1 * k], drag: 3.8, gravity: 10 * k,
        dir: 1.57 - side * 0.45, spread: 4.4, size: [0.05 * k, 0.097 * k], aspect: [1.7, 3.5],
        sizeOver: fall(0.22), color: ['core', 'accent', 'primary'], glow: 0.82 });
    }

    for (const side of [-1, 0, 1]) {
      const x = side * span * k;
      const top = side === 0 ? 0 : side < 0 ? -drop : -1.38 * drop;
      const gauge = k * (side === 0 ? 1 : 0.81);
      fx.ribbon({ name: 'poles', dur: end, segments: 3, tail: retreat, path: s => [x, base + (top - base) * s],
        width: u => 0.21 * gauge * reveal(u), taper: s => 1 - 0.38 * s,
        color: ['secondary', 'secondary', 'primary'], glow: 0 });
      fx.ribbon({ name: 'poles', dur: end, segments: 3, tail: retreat,
        path: s => [x + (0.079 - s * 0.034) * gauge, base + (top - base) * s],
        width: u => 0.043 * gauge * reveal(u), taper: s => 0.18 + 0.82 * s,
        color: ['primary', 'accent'], glow: 0.34 });
      for (const row of [0, 1]) {
        const y = top - (0.25 + row * 0.29) * k;
        fx.ribbon({ name: 'poles', dur: end, segments: 2, path: s => [x + (2 * s - 1) * cross, y],
          width: u => 0.105 * k * reveal(u), taper: () => 1, color: 'primary', glow: 0 });
        for (const sign of [-1, 1]) {
          fx.ribbon({ name: 'poles', dur: end, segments: 2,
            path: s => [x + sign * cross * 0.78, y + 0.16 * k * s], taper: s => 1 - 0.27 * s,
            width: u => 0.115 * k * reveal(u), color: ['secondary', 'accent'], glow: 0.18 });
        }
      }
    }
    // The leader zigzags into the pole cap. Its last fork splits onto the two live terminals.
    const channel: Point[] = [];
    const lean = fx.rand.range(-0.32, 0.32);
    for (let i = 0; i < 14; i++) {
      const h = 1 - i / 14;
      const elbow = (i % 2 ? -1 : 1) * fx.rand.range(0.022, 0.088);
      const drift = Math.sin(h * 10) * 0.14 + lean * h;
      channel.push([reach * k * (drift + elbow), reach * k * h]);
    }
    channel.push([0, 0]);
    const hot = keys([0, 0.32], [0.22, 1], [0.47, 0.91], [0.78, 0.45], [1, 0]);
    const stroke = {
      name: 'bolt', dur: 0.4, path: (s: number) => segment(channel, s), segments: 14,
      head: (u: number) => Math.min(1, 0.4 * u / contact), taper: (s: number) => 0.65 + s * 0.54,
    };
    if (!flat) fx.ribbon({ ...stroke, width: width * k * 5.3, alpha: u => hot(u) * 0.28, glow: 1, color: 'primary' });
    fx.ribbon({ ...stroke, width: u => width * k * 2.3 * hot(u), color: 'primary', glow: 0.72 });
    fx.ribbon({ ...stroke, width: u => width * k * 1.05 * hot(u), color: 'core', glow: 1 });
    for (const side of [-1, 1]) {
      const root = side < 0 ? 4 : 7;
      const [x, y] = channel[root]!;
      const branch: Point[] = [channel[root]!];
      for (let j = 1; j <= 5; j++) {
        branch.push([x + side * reach * k * j * 0.07, y - reach * k * (j * 0.053 + fx.rand.range(-0.05, 0.05))]);
      }
      fx.ribbon({ name: 'forks', at: contact * root / 14, dur: 0.25, path: s => segment(branch, s),
        segments: 5, head: u => Math.min(1, u * 3.6), taper: s => 1 - s,
        width: u => width * k * 1.25 * hot(u), color: ['core', 'accent', 'primary'], glow: 0.84 });
      const jump: Point[] = [channel[12]!, [side * k * 0.32, 0.2 * k], [side * k * 0.19, 0.11 * k], [side * cross * 0.78, -0.13 * k]];
      fx.ribbon({ name: 'forks', at: contact * 0.85, dur: 0.21, segments: 3,
        path: s => segment(jump, s), taper: () => 1, width: u => width * k * hot(u), color: 'accent', glow: 0.9 });
    }
    fx.shape(burst, { name: 'contact', at: contact, dur: 0.235,
      size: [u => flare * k * flash(u), u => flare * k * 0.64 * flash(u)],
      color: 'accent', color2: 'core', glow: 0.9,
      p: { spikes: 9, sharp: 2.9, inner: 0.13, jitter: 0.31 } });
    fx.sound('zap', { at: contact });
    fx.sound('thunder', { at: contact + transit });
    fx.feel({ shake: 0.14 });
  },
});
