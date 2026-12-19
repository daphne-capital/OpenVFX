import { defineEffect } from '../../core/index.ts';
import { burst, disc, glow } from '../../shapes/basic.ts';

// Smoothly uncover each arc from the brightest point, then fold it back into that point.
function reveal(u: number, opening: number, closing: number): number {
  const t = Math.max(0, Math.min(1, u / opening, (1 - u) / closing));
  return t * t * (3 - 2 * t);
}

export default defineEffect({
  id: 'weather.sun-dogs',
  title: 'Twin rainbows flanking the sun',
  category: 'weather',
  use: 'Place at the sun in a cold, clear sky when ice crystals catch the light on both sides.',
  find: {
    en: ['twin rainbows flanking the sun', 'sun dogs', 'parhelia', 'mock suns', 'mirrored rainbow arcs', 'ice crystal refraction'],
    zh: ['幻日', '太阳两侧的彩虹', '双侧彩色光弧', '冰晶折射', '三个太阳'],
  },
  events: ['victory'],
  timing: 'once', duration: 3.6,
  extent: 3.5, extentMax: 4.8,
  kind: 'glow', objects: ['sun', 'rays'],
  params: {
    distance: { default: 2.34, min: 1.8, max: 3.15, about: 'Distance from the sun to each rainbow in units.' },
    span: { default: 0.82, min: 0.14, max: 1.12, about: 'Angle in radians from the horizon to each tip.' },
    width: { default: 0.64, min: 0.36, max: 0.92, about: 'Width of the spectrum through each bright spot.' },
    radius: { default: 0.49, min: 0.32, max: 0.68, about: 'Radius of the central sun disc.' },
    rays: { default: 14, min: 8, max: 24, about: 'Number of points around the sun.' },
    streak: { default: 0.82, min: 0.38, max: 1.24, about: 'Length of the horizontal flare outside each arc.' },
    opening: { default: 0.26, min: 0.12, max: 0.46, about: 'Fraction of the rainbow lifetime spent opening.' },
  },
  variants: {
    rainbowSpots: { about: 'Two compact rainbow spots sit beside the sun in a thin layer of ice haze.',
      params: { span: 0.16, width: 0.78, distance: 2.06, streak: 1.04, rays: 10 } },
    highArcs: { about: 'Slender, tall bows frame a small sun high above the horizon.',
      params: { span: 1.1, width: 0.44, distance: 2.85, radius: 0.36, streak: 0.44, opening: 0.4 } },
    sunset: { about: 'Wide copper and rose bands catch the last light of a large setting sun.',
      colors: ['#ff7344', '#ffa246', '#ce5f9e', '#fff1af'], params: { radius: 0.66, distance: 2.15, span: 0.54, width: 0.85, rays: 20 } },
  },
  build(fx) {
    const { distance, span, width, radius, rays, streak, opening } = fx.p as Record<
      'distance' | 'span' | 'width' | 'radius' | 'rays' | 'streak' | 'opening', number>;
    const flat = fx.look.solid > 0;
    const light = fx.look.backdrop === 'light';
    const k = Math.sqrt(fx.intensity);
    const r = radius * k;
    const d = distance * k;
    const w = width * k * (flat ? 1.16 : 1);
    const phase = fx.rand.angle();
    const angle = span * fx.rand.range(0.95, 1.05);
    const turn = fx.reduced ? 0 : fx.rand.range(0.22, 0.48);
    const sun = (u: number) => reveal(u, 0.16, 0.23);
    const open = (u: number) => reveal(u, opening, 0.29);
    const breathe = (u: number) => 1 + (fx.reduced ? 0 : 0.07) * Math.sin(u * 11 + phase);
    const warm = fx.recoloured('sun') ? 'primary' : 'gold';
    const corona = fx.recoloured('rays') ? 'secondary' : 'gold';
    const spectrum = fx.recoloured('rainbows')
      ? ['primary', 'primary', 'secondary', 'secondary', 'accent', 'accent'] as const
      : ['bad', 'gold', 'good', 'primary', 'secondary', 'accent'] as const;

    if (!flat) {
      fx.shape(glow, { name: 'rays', color: corona, color2: 'core', glow: 0.75,
        size: u => 3.8 * r * breathe(u), alpha: u => 0.68 * sun(u), p: { power: 2.4 } });
    }
    fx.shape(burst, { name: 'rays', at: 0.08, dur: 3.32, color: corona, color2: 'core',
      size: u => r * 2.35 * sun(u) * breathe(u), rot: u => phase + turn * u,
      p: { spikes: Math.round(rays), sharp: 1.65, inner: 0.39, jitter: 0.28 }, glow: flat ? 0 : 0.68 });
    fx.shape(disc, { name: 'sun', size: u => 1.8 * r * sun(u), color: warm, color2: light ? warm : 'core',
      alpha: flat ? 1 : sun, p: { hole: -0.3, radius: 0.56, bloom: 0 }, glow: flat || light ? 0 : 0.62 });

    for (const side of [-1, 1]) {
      const arc = (s: number, u: number) => (2 * s - 1) * angle * open(u);
      const taper = (s: number) => Math.pow(Math.max(0, Math.sin(Math.PI * s)), 0.69);
      const band = (u: number) => w * open(u) * breathe(u);
      if (!flat) {
        fx.ribbon({ name: 'rainbows', at: 0.22, dur: 2.96, segments: 24,
          path: (s, u) => [side * d * Math.cos(arc(s, u)), d * Math.sin(arc(s, u))],
          width: u => 1.48 * band(u), taper, color: ['secondary', 'core', 'secondary'],
          glow: 0.72, alpha: u => 0.19 * open(u) });
      }
      // A common taper bends the boundaries together at both tips instead of leaving six blunt ends.
      spectrum.forEach((color, i) => {
        fx.ribbon({ name: 'rainbows', at: 0.22, dur: 2.96, color, segments: 24,
          path: (s, u) => {
            const a = arc(s, u);
            const rho = d + (i - 2.5) * band(u) * taper(s) / 6;
            return [side * rho * Math.cos(a), rho * Math.sin(a)];
          },
          width: u => band(u) * (flat ? 0.32 : 0.26), taper, glow: flat || light ? 0 : 0.24,
          alpha: flat ? 1 : u => open(u) * 0.92,
        });
      });
      const gleam = (u: number) => reveal(u, opening * 0.8, 0.36) * breathe(u);
      const x = side * d;
      if (!flat) {
        fx.shape(glow, { name: 'glints', pos: [x, 0], at: 0.3, dur: 2.8,
          size: [u => w * 1.35 * gleam(u), u => w * gleam(u)],
          color: 'primary', color2: 'core', glow: 0.72, alpha: u => 0.4 * gleam(u) });
      }
      fx.ribbon({ name: 'glints', at: 0.3, dur: 2.8, segments: 16,
        path: (s, u) => [x + side * (1.6 * s - 0.6) * streak * k * gleam(u), 0],
        taper: s => Math.pow(Math.max(0, 1 - Math.abs(s - 0.375) * (s < 0.375 ? 2.66667 : 1.6)), 2),
        width: u => (flat ? 0.32 : 0.24) * w * gleam(u), color: ['primary', 'core', 'core', 'accent'], glow: flat ? 0 : 0.84 });
      fx.shape(burst, { name: 'glints', pos: [x, 0], at: 0.36, dur: 2.6,
        size: u => 0.44 * w * gleam(u), color: 'core', color2: 'core', glow: flat ? 0 : 0.92,
        p: { spikes: 4, inner: 0.19, sharp: 2, jitter: 0 } });
    }
    fx.sound('rise', { volume: 0.22, pitch: 1.12 });
    fx.sound('sparkle', { at: 0.22 + 2.96 * opening, volume: 0.18, pitch: 1.22 });
  },
});
