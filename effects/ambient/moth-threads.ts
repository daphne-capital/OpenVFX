import { defineEffect, keys } from '../../core/index.ts';
import { silkMoth } from '../../shapes/silk-moth.ts';

type Flight = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];
const tau = Math.PI * 2;
const wrap = (n: number) => n - Math.floor(n);
const close = { size: keys([0, 1], [0.35, 0.8], [0.84, 0], [1, 0]) };

function flight(fx: Flight, calm: boolean) {
  const p = fx.p;
  const count = Math.max(2, Math.round(p.count! * Math.sqrt(fx.intensity)));
  const flat = fx.look.solid > 0;
  const size = p.wings! * Math.sqrt(fx.intensity);
  for (let i = 0; i < count; i++) {
    const lane = (i / (count - 1) - 0.5) * p.spread!;
    const phase = wrap(i * 0.618 + fx.rand.range(0, 1) * 0.09);
    const angle = tau * fx.rand.range(0, 1);
    const radius = 1.23 * size * fx.rand.range(0.82, 1.08);
    const cycle = (u: number) => wrap(u + phase);
    const envelope = (t: number) => Math.max(0, Math.min(1, t * 8, (1 - t) * 6));
    const sway = p.sway! * (calm ? 0.25 : 1);
    const x = (t: number) => lane + sway * (Math.sin(angle + tau * 1.5 * t) + 0.2 * Math.sin(3 * tau * t - angle));
    const y = (t: number) => (t - 0.5) * p.height! * (calm ? 0.48 : 1) + 0.09 * Math.sin(tau * 3 * t + angle);
    const beat = (u: number) => Math.cos(angle + tau * cycle(u) * (calm ? 2 : p.beats!));
    const length = p.length! * (calm ? 0.7 : 1);
    const trailTime = (s: number, u: number) => cycle(u) - Math.min(length, cycle(u)) * (1 - s);
    fx.ribbon({
      name: 'threads', dur: 4, close: { size: close.size, alpha: keys([0, 1], [0.47, 1], [0.78, 0], [1, 0]) },
      path: (s, u) => {
        const t = trailTime(s, u);
        return [x(t), y(t)];
      },
      taper: s => Math.pow(s, 0.38), width: u => p.width! * envelope(cycle(u)) * (flat ? 1.35 : 1),
      color: ['secondary', 'accent', 'primary', 'core'], glow: 0.8,
    });
    // One tumbling petal peels away from each thread on alternating sides.
    const drift = (u: number) => wrap(2 * u + phase);
    const time = (u: number) => trailTime(1 - drift(u), u);
    const side = i % 2 ? -1 : 1;
    fx.shape(silkMoth, {
      name: 'petals', dur: 4, close,
      pos: u => [x(time(u)) + side * p.petals! * drift(u) * 1.9, y(time(u))],
      rot: u => angle + side * drift(u) * 4,
      size: u => p.petals! * envelope(cycle(u)) * Math.sin(Math.PI * drift(u)),
      color: i % 2 ? 'secondary' : 'accent', color2: 'core', glow: 0.55, p: { petal: 1 },
    });
    fx.shape(silkMoth, {
      name: 'moths', dur: 4, close,
      pos: u => [x(cycle(u)), y(cycle(u))],
      rot: u => -sway * 1.3 * Math.cos(angle + tau * 1.5 * cycle(u)),
      size: u => radius * envelope(cycle(u)),
      color: i % 2 ? 'accent' : 'primary', color2: 'secondary', color3: 'core', glow: 0.45,
      p: { fold: u => 0.74 + (calm ? 0.07 : 0.26) * beat(u), bloom: flat ? 0 : 0.5 },
    });
  }
  fx.sound('chime' as Parameters<typeof fx.sound>[0], { volume: 0.18 });
}

export default defineEffect({
  id: 'ambient.moth-threads',
  title: 'Glowing moth threads',
  category: 'ambient',
  use: 'Place at the centre of a clearing for luminous moths weaving upward on trails of silk.',
  find: {
    en: ['glowing moth threads drifting up', 'rising silk moths', 'luminous wing trails', 'fluttering moths'],
    zh: ['发光飞蛾向上飘', '飞蛾光丝', '发光蛾群', '飞蛾拖尾'],
  },
  events: [],
  timing: 'loop', duration: 4, release: 0.55,
  extent: 2.2, extentMax: 2.95, elemental: true,
  kind: 'glow', objects: [],
  params: {
    count: { default: 4, min: 3, max: 5, about: 'Number of moths sharing the air.' },
    spread: { default: 2.8, min: 1.5, max: 3.6, about: 'Width between the outer flight paths.' },
    height: { default: 3.9, min: 2.5, max: 5, about: 'Distance the moths climb before vanishing.' },
    wings: { default: 0.36, min: 0.23, max: 0.49, about: 'Half span of the open wings.' },
    beats: { default: 11, min: 5, max: 15, about: 'Wing beats during each climb.' },
    sway: { default: 0.29, min: 0.1, max: 0.48, about: 'How far each moth weaves sideways.' },
    length: { default: 0.35, min: 0.23, max: 0.54, about: 'Fraction of a flight traced by silk.' },
    width: { default: 0.065, min: 0.044, max: 0.1, about: 'Thickness of the silk below each moth.' },
    petals: { default: 0.072, min: 0.04, max: 0.21, about: 'Size and outward drift of petals shed from each thread.' },
  },
  variants: {
    petalWake: { about: 'Pink moths shed broad drifting petals over a flowering grove.', colors: ['#ff9abc', '#be427e', '#ffce81', '#fff5ee'], params: { petals: 0.2, width: 0.044, length: 0.46, count: 5, wings: 0.42 } },
    moonSilk: { about: 'Three large moths draw long silver threads in a quiet moonlit glade.', colors: ['#8cdbff', '#546abe', '#a9fff3'], params: { count: 3, wings: 0.48, length: 0.53, beats: 6 }, parts: { petals: { off: true } }, speed: 0.72 },
    fireFlock: { about: 'A dense flight of small golden moths weaves over a brazier.', colors: ['#ffba35', '#e34528', '#fff183'], params: { count: 5, spread: 2, wings: 0.26, length: 0.23, sway: 0.42 }, speed: 1.28 },
  },
  build(fx) { flight(fx, false); },
  reduced(fx) { flight(fx, true); },
});
