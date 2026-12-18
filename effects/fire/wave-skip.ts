import { defineEffect, keys } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { splash as sprayFan } from '../../shapes/matter.ts';

export default defineEffect({
  id: 'fire.wave-skip',
  title: 'Fireball skipping over waves',
  category: 'fire',
  use: 'Place at the middle of a sea crossing when a low fireball skips off three crests from left to right.',
  find: {
    en: ['burning glob skims ocean waves', 'skipping fireball', 'molten blob bouncing across water', 'flaming shot over the sea', 'fireball spray wake'],
    zh: ['火球掠过海浪', '熔岩球水上跳跃', '火球打水漂', '海面飞溅的火焰弹'],
  },
  events: ['spell.cast', 'water.splash'],
  timing: 'once', duration: 1.6, extent: 3.35, extentMax: 4.3,
  kind: 'sweep', objects: ['waves'], elemental: true,
  params: {
    reach: { default: 2.52, min: 1.85, max: 3.24, about: 'Distance on either side of the middle skip.' },
    radius: { default: 0.37, min: 0.24, max: 0.53, about: 'Radius of the burning glob.' },
    hop: { default: 0.47, min: 0.17, max: 0.85, about: 'Clearance above the wave crests between skips.' },
    swell: { default: 0.22, min: 0.12, max: 0.36, about: 'Height of a crest above the waterline.' },
    tail: { default: 1.56, min: 0.84, max: 2.04, about: 'Length of the flame swept back by flight.' },
    count: { default: 15, min: 5, max: 25, about: 'Number of droplets thrown from each crest.' },
    splash: { default: 0.87, min: 0.4, max: 1.13, about: 'Size of each fan of spray.' },
    flight: { default: 1.26, min: 1.03, max: 1.33, about: 'Seconds taken to skim the three crests.' },
  },
  variants: {
    lava: { about: 'A heavy clot of lava ploughs low through dark blue breakers.', params: { radius: 0.51, hop: 0.19, splash: 0.86, count: 20 }, colors: ['#ff6321', '#9e231d', '#ffbe38', '#fff4aa'], parts: { waves: { colors: ['#229ac6', '#133877', '#71d8eb', '#dbffff'] } } },
    willOWisp: { about: 'A small green ghost flame bounds high over a gentle sea.', params: { radius: 0.26, hop: 0.8, swell: 0.13, count: 6, splash: 0.42 }, colors: ['#41e8aa', '#22609d', '#b3ff71', '#f1fff7'] },
    tracer: { about: 'A fast jet leaves a long streak and a fine spray across open water.', params: { reach: 3.18, flight: 1.04, tail: 1.85, radius: 0.29, splash: 0.45 }, speed: 1.18 },
  },
  build(fx) {
    const { reach, radius, hop, swell, tail, count, splash, flight } = fx.p as Record<
      'reach' | 'radius' | 'hop' | 'swell' | 'tail' | 'count' | 'splash' | 'flight', number>;
    const calm = fx.reduced ? 0.48 : 1;
    const phase = fx.rand.range(0, Math.PI * 2);
    const r = radius * Math.sqrt(fx.intensity);
    const span = reach * calm;
    const tau = 2 * Math.PI;
    const seaLife = flight + 0.24;
    const wash = keys([0, 0], [0.12, 1], [0.78, 1], [0.96, 0]);
    const burn = keys([0, 0], [0.09, 1], [0.86, 1], [1, 0]);
    const x = (u: number) => (2 * u - 1) * span;
    const lift = (u: number) => Math.abs(Math.sin(Math.PI * (u - 0.2) / 0.3));
    const y = (u: number) => swell + r * 0.73 + hop * calm * lift(u);
    // Opposing drift means a new crest reaches the flight path every 0.3 of the crossing.
    const drift = 0.32 * span;
    const wavelength = 0.3 * (2 * span + drift);
    const wave = (px: number, t: number) => tau * (px + drift * (t - 0.5)) / wavelength;
    const edge = (s: number) => Math.min(1, 9 * s, 9 * (1 - s));
    const seaSpan = span + 0.53;
    for (let row = 0; row < 2; row++) {
      const offset = row * (0.29 + swell);
      const height = swell * (1 - 0.45 * row);
      const profile = (s: number, u: number): [number, number] => {
        const px = seaSpan * (2 * s - 1) * (1 - row * 0.14);
        const a = wave(px, u * seaLife / flight) * (1 + row * 0.32) + row * (phase + 1.8);
        return [px - 0.064 * wavelength * Math.sin(a), height * (Math.cos(a) + 0.22 * Math.sin(a) * (1 - Math.cos(a))) - offset];
      };
      fx.ribbon({ name: 'waves', dur: seaLife, segments: 72, path: profile,
        width: u => (0.19 + 0.64 * height) * (1 - 0.44 * row) * wash(u), taper: edge,
        color: ['secondary', 'primary', 'secondary', 'primary', 'secondary'], glow: 0.08 });
      fx.ribbon({ name: 'waves', dur: seaLife, segments: 72,
        path: (s, u) => {
          const [px, py] = profile(s, u);
          return [px, py + (0.077 + 0.26 * height) * (1 - row * 0.44) * wash(u) * edge(s)];
        }, width: u => (0.087 - 0.035 * row) * wash(u),
        taper: s => edge(s) * Math.max(0, 0.7 + 0.4 * Math.sin(49 * s + phase) + 0.3 * Math.cos(75 * s)),
        color: row ? 'primary' : 'core', glow: 0.24 });
    }

    for (const contact of [0.2, 0.5, 0.8]) {
      const at = contact * flight;
      const fanHeight = splash * 0.87 * calm;
      fx.shape(sprayFan, { name: 'surfCrown', at, dur: 0.44,
        pos: u => [x(contact) - 0.18 * splash * u, swell + fanHeight * 0.6],
        size: [splash * 0.88, fanHeight], color: 'core', color2: 'primary', color3: 'secondary',
        p: { age: u => u }, alpha: keys([0, 0], [0.12, 1], [0.65, 1], [1, 0]), glow: 0.19 });
      fx.sprites({ name: 'surfDroplets', at, sprite: 'mote', from: { shape: 'point', at: [x(contact), swell] },
        count: count * fx.intensity, emit: 0.06, life: [0.19, 0.36], dir: 1.48, spread: 1.68,
        speed: [2.4 * splash * calm, 4.2 * splash * calm], gravity: 18 * calm, drag: 1.3,
        size: [0.052 * splash, 0.09 * splash], sizeOver: u => 1 - u * u,
        color: ['core', 'primary', 'secondary'], glow: 0.24 });
      fx.sprites({ name: 'surfDroplets', at, sprite: 'spark', from: { shape: 'point', at: [x(contact), swell] },
        count: count * 0.55 * fx.intensity, emit: 0.045, life: [0.21, 0.39], dir: 2.33, spread: 1.05,
        speed: [2.6 * splash * calm, 5.4 * splash * calm], gravity: 15 * calm, drag: 1.4,
        size: [0.045 * splash, 0.087 * splash], aspect: [1.1, 2.1], sizeOver: u => 1 - u * u,
        color: ['core', 'primary', 'secondary'], glow: 0.32 });
      fx.sound('hit', { at, volume: 0.26, pitch: 1.18 + contact * 0.35 });
    }
    // Broken reflection rides the surface, not the glob's arc.
    for (let i = 0; i < 3; i++) {
      const shift = fx.rand.range(-0.13, 0.13);
      fx.ribbon({ name: 'reflection', dur: flight, segments: 12,
        path: (s, u) => [x(u) + shift + 0.12 * Math.sin(phase + 13 * u * calm + i * 2) + (s - 0.5) * r * (3.1 - i * 0.62),
          -0.13 - i * 0.17 + 0.046 * Math.sin(5 * s + phase + 16 * u * calm + i)],
        width: u => r * (0.34 - i * 0.055) * burn(u) * (1 - 0.52 * lift(u)),
        taper: s => Math.sin(Math.PI * s) * Math.max(0, 0.73 + 0.58 * Math.sin(13 * s + phase + i)),
        color: i ? 'accent' : 'core', glow: 0.65 });
    }
    const length = (u: number) => Math.min(tail, 2 * span * u + 0.22) * burn(u);
    fx.ribbon({ name: 'flames', dur: flight, segments: 24,
      path: (s, u) => {
        const back = (1 - s) * length(u) * 0.92;
        const past = Math.max(0, u - back / (2 * span));
        return [x(u) - back, 0.59 * y(u) + 0.41 * y(past) + 0.17 * back +
          r * (1 - s) * 0.26 * Math.sin(phase + 12 * s - 21 * u * calm) * burn(u)];
      }, width: u => 1.72 * r * burn(u), taper: s => Math.pow(s, 0.72) * (0.9 + 0.1 * Math.sin(17 * s + phase)),
      color: ['secondary', 'primary', 'accent'], glow: 0.29 });
    for (let strand = -1; strand <= 1; strand++) {
      const offset = fx.rand.range(0, tau);
      fx.ribbon({ name: 'flames', dur: flight, segments: 30,
        path: (s, u) => {
          const back = (1 - s) * length(u) * (1 - Math.abs(strand) * 0.25);
          const past = Math.max(0, u - back / (2 * span));
          return [x(u) - back, y(u) * 0.59 + y(past) * 0.41 + 0.19 * back + r * burn(u) *
            (strand * (0.78 - s * 0.53) + 0.43 * (1 - s) * Math.sin(11 * s - 23 * u * calm + offset))];
        }, width: u => r * (strand ? 0.49 : 0.82) * burn(u), taper: s => Math.sqrt(s) * (0.86 + 0.14 * Math.cos(13 * s + offset)),
        color: ['primary', 'accent', 'core'], glow: 0.52 });
    }
    const head = (u: number): [number, number] => [x(u), y(u)];
    if (fx.look.edge > 0.2) fx.shape(glow, { name: 'glob', dur: flight, pos: head,
      size: u => 2.3 * r * burn(u), color: 'accent', alpha: 0.52, glow: 1 });
    fx.shape(disc, { name: 'glob', dur: flight, pos: head,
      size: u => 1.16 * r * burn(u) * (1 + 0.045 * Math.sin(32 * u * calm + phase)),
      color: 'accent', color2: 'primary', glow: 0.24, p: { radius: 0.85, hole: -0.2, bloom: 0.24 } });
    fx.shape(disc, { name: 'glob', dur: flight, pos: u => [x(u) + 0.14 * r, y(u) - 0.095 * r],
      size: u => 0.79 * r * burn(u), color: 'core', color2: 'accent', glow: 0.6,
      p: { radius: 0.81, hole: -0.2, bloom: 0.34 } });
    fx.sound('whoosh', { at: 0.02, pitch: 0.92, volume: 0.64 });
  },
});
