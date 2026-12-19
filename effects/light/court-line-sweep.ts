import { defineEffect } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';

type Path = (s: number) => [number, number];
const unit = (v: number) => Math.max(0, Math.min(1, v));
const arc = (s: number) => Math.PI * 0.5 * s;

export default defineEffect({
  id: 'light.court-line-sweep',
  title: 'Court markings light up outward',
  category: 'light',
  use: 'Place at midcourt on tip-off to send light along the basketball court lines from the center circle to both baselines.',
  find: {
    en: ['court markings light up outward', 'basketball court lines illuminate', 'midcourt to sidelines', 'glowing three point arcs', 'arena floor line reveal', 'tip off court lights'],
    zh: ['球场标线从中心向外亮起', '篮球场划线发光', '中圈亮起', '三分线点亮', '开球场地特效'],
  },
  events: ['level.start'],
  timing: 'once', duration: 1.8, extent: 4.4, extentMax: 5.6,
  kind: 'sweep', objects: [], elemental: true,
  params: {
    length: { default: 3.9, min: 3, max: 5, about: 'Distance from center court to either baseline in units.' },
    depth: { default: 0.55, min: 0.46, max: 0.63, about: 'Court width as a fraction of its full length.' },
    circle: { default: 0.26, min: 0.18, max: 0.38, about: 'Center circle radius in half court widths.' },
    lane: { default: 0.36, min: 0.28, max: 0.43, about: 'Length of each free throw lane in half court lengths.' },
    stripe: { default: 0.155, min: 0.095, max: 0.205, about: 'Width of the lit paint in units at the standard court size.' },
    travel: { default: 1, min: 0.68, max: 1.22, about: 'Seconds until the last light reaches the corners.' },
    flare: { default: 0.32, min: 0.19, max: 0.48, about: 'Radius of the glints where the light meets a corner.' },
  },
  variants: {
    quickStart: { about: 'A quick gold tip-off with broad lines and large corner glints.', colors: ['#ffc233', '#ee6628', '#fff4af'], params: { travel: 0.7, stripe: 0.195, flare: 0.46 }, speed: 1.35 },
    practice: { about: 'A compact blue training court with a wide center circle and no glints.', colors: ['#27bfee', '#496eee', '#73ffe3'], params: { length: 3.1, circle: 0.37, depth: 0.62 }, parts: { glints: { off: true } } },
    nightGame: { about: 'A slow violet reveal with long lanes and a narrow luminous stripe.', colors: ['#d268ff', '#6953eb', '#5af5ff'], params: { lane: 0.43, travel: 1.2, stripe: 0.105 }, speed: 0.8 },
  },
  build(fx) {
    const { length, depth, circle, lane, stripe, travel, flare } = fx.p as Record<'length' | 'depth' | 'circle' | 'lane' | 'stripe' | 'travel' | 'flare', number>;
    const h = length * depth;
    const r = h * circle;
    const key = length * (1 - lane);
    // Leave room outside the free throw semicircle even on a narrow court with long lanes.
    const arcReach = length * lane + h * 0.23 + length * 0.1;
    const w = stripe * length / 3.9 * Math.sqrt(fx.intensity);
    const calm = fx.reduced;
    const flat = fx.look.solid > 0;
    const brightness = fx.rand.range(0.92, 1.1);

    // Each pair of tracks meets at exactly the same point. Only the leading light varies.
    const trace = (name: string, path: Path, start: number, end: number, color: 'primary' | 'secondary' | 'accent', segments = 4) => {
      const at = travel * start;
      const run = (end - start) * travel;
      const dur = 1.72 - at;
      const head = (u: number) => unit(u * dur / run);
      const release = (u: number) => unit((u * dur + at - 1.31 - start * 0.12) / (0.3 - start * 0.1));
      const thickness = w * brightness * (name === 'boundary' ? 1.24 : 1);
      fx.ribbon({
        name, space: 'ground', at, dur, path, segments, color, glow: 0.65,
        head: calm ? 1 : head, tail: u => calm ? 0 : release(u) ** 2,
        width: u => thickness * (1 - release(u)) * (calm ? head(u) : 1),
        alpha: u => flat ? 1 : 1 - release(u), taper: () => 1,
      });
      if (!calm) {
        // The white-hot tip runs a short way past the end in time, not in space.
        const reach = fx.rand.range(0.18, 0.31);
        fx.ribbon({
          name: 'runners', space: 'ground', path, at, dur: run * (1 + reach), segments,
          head: u => unit(u * (1 + reach)), tail: u => unit(u * (1 + reach) - reach),
          width: u => w * (flat ? 1.55 : 1.9) * Math.min(1, (1 - u) * 6), taper: () => 1,
          color: 'core', glow: 0.95,
        });
      }
    };

    for (const x of [-1, 1]) {
      trace('midcourt', s => [0, x * h * s], 0, 0.28, 'primary');
      trace('circle', s => [x * r * Math.sin(Math.PI * s), r * Math.cos(Math.PI * s)], 0.06, 0.31, 'accent', 24);
      for (const y of [-1, 1]) {
        trace('boundary', s => [x * length * s, y * h], 0.28, 1, 'primary');
        trace('arcs', s => [x * (length - arcReach * Math.cos(arc(s))), y * h * 0.83 * Math.sin(arc(s))], 0.43, 0.9, 'secondary', 18);
        trace('lanes', s => [x * (key - h * 0.23 * Math.cos(arc(s))), y * h * 0.23 * Math.sin(arc(s))], 0.5, 0.64, 'accent', 12);
        trace('lanes', s => [x * key, y * h * 0.31 * s], 0.57, 0.68, 'accent');
        trace('lanes', s => [x * (key + length * lane * s), y * h * 0.31], 0.68, 0.85, 'accent');
        trace('boundary', s => [x * length, y * h * s], 0.78, 1, 'primary');
        const size = flare * Math.sqrt(fx.intensity) * fx.rand.range(0.82, 1.12);
        fx.shape(burst, {
          name: 'glints', space: 'ground', pos: [x * length, y * h], at: travel * 0.96, dur: 0.31,
          size: u => size * (calm ? 0.45 : 1) * Math.min(1, u * 5) * (1 - u * u),
          rot: fx.rand.range(-0.28, 0.28), color: 'accent', color2: 'core', glow: 0.8,
          p: { spikes: 4, sharp: 2.8, inner: 0.21, jitter: 0.12 },
        });
      }
    }
    fx.sound('hit', { pitch: 1.3, volume: 0.32 });
    fx.sound('hit', { at: travel, pitch: 1.8, volume: 0.22 });
  },
});
