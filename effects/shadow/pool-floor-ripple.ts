import { defineEffect } from '../../core/index.ts';

const tau = 2 * Math.PI;

export default defineEffect({
  id: 'shadow.pool-floor-ripple',
  title: 'Pool floor ripple shadow',
  category: 'shadow',
  use: 'Place on the pool bed under a drop or footstep to cast spreading shadow rings edged with refracted light.',
  find: {
    en: ['rippling pool floor ring shadow', 'underwater ripple shadow', 'pool bottom caustic rings', 'water refraction on the ground', 'pond bed wave rings'],
    zh: ['泳池底部波纹投影', '水底环形阴影', '水波折射光斑', '池底涟漪', '水下焦散光环'],
  },
  events: ['hit.light'],
  timing: 'once',
  duration: 1.6,
  extent: 2.45,
  extentMax: 3.35,
  kind: 'rings',
  objects: [],
  params: {
    radius: { default: 2.12, min: 1.35, max: 2.85, about: 'Reach of the first wave on the pool bed.' },
    count: { default: 3, min: 2, max: 4, about: 'Number of successive wave fronts.' },
    spacing: { default: 0.17, min: 0.11, max: 0.22, about: 'Seconds between passing crests.' },
    width: { default: 0.19, min: 0.11, max: 0.26, about: 'Thickness of the projected shadow band.' },
    ripple: { default: 0.042, min: 0.01, max: 0.085, about: 'How far surface chop bends each circle.' },
    focus: { default: 0.65, min: 0.32, max: 1, about: 'Length of the bright arcs focused along each crest.' },
    depth: { default: 0.74, min: 0.48, max: 1, about: 'Front to back breadth of the pool floor projection.' },
  },
  variants: {
    drizzle: { about: 'Small close ripples cast by light rain on a shallow pond.', params: { radius: 1.4, count: 2, width: 0.12, spacing: 0.12, ripple: 0.015 }, speed: 1.25 },
    sunlit: { about: 'Long turquoise caustics in a bright, wind-ruffled swimming pool.', colors: ['#29bfc7', '#126080', '#c2fff4'], params: { focus: 1, ripple: 0.078, depth: 0.58, count: 4 } },
    deepWater: { about: 'Broad, slow bands of shade beneath a deep well seen from above.', colors: ['#448dbe', '#16284c', '#8bbfd6'], params: { radius: 2.75, depth: 1, width: 0.26, spacing: 0.22, focus: 0.35 }, speed: 0.78 },
  },
  build(fx) {
    const { radius, count, spacing, width, ripple, focus, depth } = fx.p as Record<'radius' | 'count' | 'spacing' | 'width' | 'ripple' | 'focus' | 'depth', number>;
    const k = Math.sqrt(fx.intensity);
    const n = Math.round(count);
    const phase = fx.rand.range(0, tau);
    const light = fx.rand.range(0, tau);
    const flat = fx.look.solid > 0;
    for (let i = 0; i < n; i++) {
      const at = spacing * i;
      const dur = 1.43 - at;
      const size = radius * k * (1 - 0.16 * i);
      const line = width * k * (1 - 0.13 * i);
      const beam = light + 0.39 * i;
      const crest = (a: number, u: number, offset: number): [number, number] => {
        const r = size * (0.095 + 0.905 * u * (1.7 - 0.7 * u));
        const wave = Math.sin(3 * a + phase + 4 * u) + 0.44 * Math.sin(6 * a - phase - 5 * u + i);
        const d = r * (1 + ripple * wave) + offset;
        return [d * Math.cos(a), depth * d * Math.sin(a)];
      };
      const weight = (u: number) => line * Math.min(1, u * 12) * (1 - u ** 3) * (1 - u ** 5);
      const fade = (u: number) => flat ? 1 : (1 - u ** 5);
      const timing = { at, dur, space: 'ground' as const, glow: 0 };
      fx.ribbon({ ...timing, name: 'shadow', color: fx.recoloured('shadow') ? 'secondary' : 'dark', segments: 36,
        path: (s, u) => crest(s * tau, u, 0), width: u => 1.38 * weight(u),
        taper: s => 0.82 + 0.18 * Math.cos(s * tau * 3 + phase), alpha: u => flat ? 1 : 0.8 * fade(u) });
      fx.ribbon({ ...timing, name: 'trough', color: ['secondary', 'accent', 'secondary', 'accent', 'secondary'], segments: 36,
        path: (s, u) => crest(s * tau, u, -0.43 * weight(u)), width: u => 0.55 * weight(u),
        taper: s => 0.72 + 0.28 * Math.sin(s * tau * 4 + phase), alpha: u => flat ? 1 : 0.68 * fade(u) });
      for (let j = 0; j < 5; j++) {
        const start = beam + tau * (j + fx.rand.range(-0.18, 0.18)) / 5;
        const arc = tau / 5 * fx.rand.range(0.44, 1.2) * focus;
        const strength = 0.54 + 0.46 * Math.cos(start - light) ** 2;
        const angle = (s: number, u: number) => start + arc * s + 0.21 * Math.sin(u * 4 + j);
        fx.ribbon({ ...timing, name: 'caustics', color: ['primary', 'accent', 'primary'], segments: 7,
          path: (s, u) => crest(angle(s, u), u, weight(u) * (0.55 + 0.2 * Math.sin(s * Math.PI))),
          width: u => strength * weight(u), taper: s => Math.sin(Math.PI * s) ** 0.55, alpha: fade });
        if (j % 2 === 0) {
          fx.ribbon({ ...timing, name: 'glints', color: 'core', segments: 4,
            path: (s, u) => crest(angle(0.18 + 0.72 * s, u), u, weight(u) * (0.73 + 0.65 * Math.sin(s * Math.PI))),
            width: u => 0.27 * weight(u), taper: s => Math.sin(Math.PI * s), alpha: fade });
        }
      }
    }
    fx.sound('hit', { volume: 0.12 });
  },
});
