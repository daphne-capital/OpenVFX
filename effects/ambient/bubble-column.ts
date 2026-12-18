import { defineEffect, fade, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { columnPearl } from '../../shapes/ambient-bubble-column.ts';

type Params = 'count' | 'height' | 'spread' | 'radius' | 'film' | 'turns' | 'coil' | 'fizz' | 'sheen';

function column(fx: Fx<Params>, calm: boolean): void {
  const p = fx.p;
  const n = Math.round(p.count);
  const strength = Math.pow(fx.intensity, 0.25);
  const close = { size: keys([0, 1], [0.14, 0.92], [0.62, 0]) };
  const spin = calm ? 0 : 1;
  const drift = fx.look.wind * 0.16;
  const lift = p.height * fx.look.gravity + fx.look.lift * 0.16;
  const start = fx.rand.next();

  // The rear shoal is smaller. Its reflections reverse so the two lanes stay distinct at a crossing.
  for (let i = 0; i < n; i++) {
    const far = i % 3 === 0;
    const offset = (i + 0.4 * fx.rand.next()) / n;
    const lane = 2 * fx.rand.next() - 1;
    const phase = fx.rand.next();
    const radius = p.radius * strength * (far ? 0.75 + 0.11 * p.coil : 1) * (0.83 + 0.4 * fx.rand.next());
    const age = (u: number) => (offset + (calm ? 0 : u)) % 1;
    const angle = (u: number) => TAU * (start + p.turns * age(u) - spin * u + (far ? 0.5 : 0));
    const frame = (u: number) => {
      const a = age(u);
      return Math.sqrt(Math.min(1, a * 9, (1 - a) * 7));
    };
    fx.shape(columnPearl, {
      name: far ? 'pearls' : 'bubbles',
      pos: (u) => {
        const a = age(u);
        const sway = Math.sin(TAU * (phase + a * 1.6 + u * spin));
        const x = p.spread * (lane * (1 - 0.84 * p.coil) + 0.17 * sway + p.coil * Math.cos(angle(u)));
        return [x + drift * a * a, lift * a * (0.84 + 0.16 * a)];
      },
      size: (u) => 1.4 * radius * frame(u) * (0.84 + 0.32 * age(u) + 0.19 * p.coil * Math.sin(angle(u))) / 0.65,
      color: far ? 'secondary' : 'primary', color2: far ? 'primary' : 'accent', color3: 'core',
      p: {
        film: p.film, sheen: p.sheen, scale: (u) => frame(u) / 1.4,
        squeeze: (u) => 1 + (calm ? 0.015 : 0.055) * Math.sin(TAU * (phase + 3 * u)),
      },
      glow: 0.48, close: { size: (u) => Math.sqrt(close.size(u)), p: { scale: (u) => Math.sqrt(close.size(u)) } },
    });
  }

  fx.sprites({
    name: 'fizz', sprite: 'mote', rate: p.fizz * fx.intensity, life: [0.75, 1],
    from: { shape: 'box', w: 1.7 * p.spread, h: 0.12, at: [0, 0.1] },
    gravity: -(calm ? 0.45 : 1.45) * p.height, wobble: { amp: 0.16 * p.spread, freq: calm ? 0.4 : 1.4 },
    size: [p.radius * 0.15, p.radius * 0.34], sizeOver: keys([0, 0.3], [0.25, 1], [0.76, 0.83], [1, 0]),
    color: ['secondary', 'accent', 'core'], alphaOver: fade(0.12, 0.3), glow: 0.85, close,
  });
  fx.sound('rise', { loop: true, volume: 0.12, pitch: 1.25 });
}

export default defineEffect({
  id: 'ambient.bubble-column',
  title: 'Glowing bubble column',
  category: 'ambient',
  use: 'Place the origin at an underwater vent or a magical spring to send a narrow column of luminous bubbles upward until stopped.',
  find: {
    en: ['glowing bubbles rising in column', 'luminous bubble stream', 'underwater air vent', 'rising soap bubbles', 'vertical bubble plume'],
    zh: ['发光气泡柱', '上升的气泡', '水下气泡流', '冒泡泉眼'],
  },
  events: ['ambient.fireflies'],
  timing: 'loop', duration: 3, release: 0.6,
  extent: 2.25, center: [0, 2], extentMax: 3.15,
  kind: 'bubbles', objects: [], elemental: true,
  params: {
    count: { default: 13, min: 8, max: 15, about: 'Number of bubbles along the column, rounded to a whole bubble.' },
    height: { default: 4, min: 2.8, max: 4.8, about: 'Distance in units climbed in one cycle, setting the rise speed.' },
    spread: { default: 0.6, min: 0.26, max: 0.95, about: 'Half-width in units of the stream and its sideways drift.' },
    radius: { default: 0.235, min: 0.15, max: 0.3, about: 'Typical radius in units of a foreground bubble.' },
    film: { default: 0.14, min: 0.09, max: 0.23, about: 'Thickness of the luminous rim relative to the bubble frame.' },
    turns: { default: 1.4, min: 0.6, max: 2.6, about: 'Turns the winding current makes from bottom to top.' },
    coil: { default: 0.23, min: 0, max: 1, about: 'How closely bubbles follow the helix, with 0 for a loose straight stream.' },
    fizz: { default: 13, min: 4, max: 26, about: 'Fine flecks of light released per second between the bubbles.' },
    sheen: { default: 1, min: 0.55, max: 1.55, about: 'Width of the reflected crescent and its companion glint.' },
  },
  variants: {
    spiral: {
      about: 'Two intertwined streams of violet and turquoise bubbles wind up a magical spring.',
      colors: ['#38edff', '#a66aff', '#2971ff', '#f2fffd'], params: { coil: 1, turns: 1.35, count: 15, spread: 0.73, radius: 0.205, fizz: 6 },
    },
    goldEmbers: {
      about: 'Small gold cinders and amber sparks climb in a tight column over a brazier.',
      colors: ['#ffbd2f', '#ec6514', '#ffe359', '#fff4a3'],
      parts: { bubbles: { sprite: 'diamond', size: 0.51 }, pearls: { sprite: 'glow', size: 0.8 } },
      params: { count: 15, radius: 0.21, fizz: 26, spread: 0.48, coil: 0.09 }, speed: 1.32,
    },
    slowPearls: {
      about: 'Large rose bubbles float slowly apart in a quiet, shallow pool.',
      colors: ['#ff8bbb', '#ae5bef', '#ffcf76', '#fff5df'],
      params: { count: 10, radius: 0.26, spread: 0.87, height: 3.2, film: 0.11, fizz: 5 }, speed: 0.65,
    },
  },
  build(fx) { column(fx, false); },
  reduced(fx) { column(fx, true); },
});
