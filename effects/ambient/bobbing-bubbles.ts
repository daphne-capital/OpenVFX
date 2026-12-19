import { defineEffect, TAU } from '../../core/index.ts';
import { floatingFilm } from '../../shapes/floating-film.ts';

export default defineEffect({
  id: 'ambient.bobbing-bubbles',
  title: 'Bobbing bubbles',
  category: 'ambient',
  use: 'Place at the centre of a pocket of suspended bubbles that float up and down without drifting away.',
  find: {
    en: ['bubbles floating up and down', 'bobbing bubbles', 'hovering soap bubbles', 'suspended bubbles changing focus'],
    zh: ['上下浮动的气泡', '悬浮泡泡', '上下起伏的肥皂泡', '变焦气泡'],
  },
  kind: 'bubbles', objects: [], elemental: true, events: ['ambient.dust'],
  timing: 'loop', duration: 6, release: 0.55, extent: 2.45, extentMax: 3.45,
  params: {
    count: { default: 12, min: 6, max: 15, about: 'Number of bubbles across the three depth planes.' },
    radius: { default: 0.42, min: 0.28, max: 0.55, about: 'Radius of the largest bubbles in units.' },
    spread: { default: 1.65, min: 1.25, max: 2.22, about: 'Half-width of the pocket at rest.' },
    bob: { default: 0.64, min: 0.18, max: 1, about: 'Vertical excursion either side of the resting height.' },
    sway: { default: 0.2, min: 0.04, max: 0.46, about: 'Sideways drift as the bubbles reverse direction.' },
    cycles: { default: 2, min: 1, max: 4, about: 'Whole bobs per loop for the foreground bubbles.' },
    rim: { default: 0.074, min: 0.042, max: 0.115, about: 'Thickness of the coloured skin relative to the bubble.' },
    focus: { default: 0.8, min: 0.1, max: 1, about: 'How strongly a retreating bubble softens and shrinks.' },
    shine: { default: 1, min: 0.6, max: 1.45, about: 'Size of the reflected light on each bubble.' },
  },
  variants: {
    lullaby: { about: 'A few large bubbles barely move in a calm pool.', params: { count: 6, cycles: 1, radius: 0.54, bob: 0.26, sway: 0.1 } },
    fizz: { about: 'Small lively beads bob quickly over a broad area.', params: { count: 15, radius: 0.29, cycles: 4, spread: 2, rim: 0.104 } },
    swell: { about: 'A loose cluster rolls with a deep cross-current.', params: { bob: 1, sway: 0.46, spread: 1.28, count: 9, focus: 1 }, hue: 75 },
  },
  build(fx) {
    const { count, radius, spread, bob, sway, cycles, rim, focus, shine } = fx.p as Record<
      'count' | 'radius' | 'spread' | 'bob' | 'sway' | 'cycles' | 'rim' | 'focus' | 'shine', number>;
    const calm = fx.reduced;
    const motion = calm ? 0.17 : 1;
    const total = Math.min(15, Math.max(3, Math.round(count * Math.sqrt(fx.intensity))));
    const turn = fx.rand.range(0, TAU);
    // Distribute the resting points on a flattened spiral, then paint from back to front.
    for (let plane = 0; plane < 3; plane++) {
      for (let i = plane; i < total; i += 3) {
        const angle = turn + i * 2.39996 + fx.rand.range(-0.13, 0.13);
        const reach = spread * Math.sqrt((i + 0.45) / total);
        // Keep the widest bubbles in separate lanes so two rims cannot stay nested for a whole bob.
        const lane = (Math.floor(i / 3) + 0.5) / Math.floor(total / 3);
        const x = plane === 2 ? spread * (lane * 2 - 1) : reach * Math.cos(angle);
        const y = 0.72 * reach * Math.sin(angle);
        const phase = fx.rand.range(0, TAU);
        const drift = fx.rand.range(0, TAU);
        const lift = bob * motion * fx.rand.range(0.67, 1);
        const r = radius * (0.51 + 0.24 * plane) * fx.rand.range(0.8, 1.04) * 1.24 / 0.83;
        const rate = calm ? 1 : Math.round(cycles) + (plane === 0 ? 1 : 0);
        const wave = (u: number) => phase + TAU * rate * u + 0.26 * Math.sin(TAU * u + drift);
        const depth = (u: number) => 0.5 + 0.5 * Math.cos(TAU * u + drift);
        const blur = (u: number) => focus * (0.14 * (2 - plane) + 0.7 * depth(u) * motion);
        const size = (u: number) => r * (1 - 0.21 * blur(u));
        const squeeze = (u: number) => 0.044 * motion * Math.cos(2 * wave(u));
        const end = fx.rand.range(0.58, 0.84);
        fx.shape(floatingFilm, {
          name: plane === 0 ? 'distant' : plane === 1 ? 'middle' : 'foreground',
          pos: u => [x + sway * motion * Math.sin(TAU * u + drift), y + lift * Math.sin(wave(u))],
          size: [u => size(u) * (1 - squeeze(u)), u => size(u) * (1 + squeeze(u))],
          color: plane === 0 ? 'secondary' : plane === 1 ? 'primary' : 'accent',
          color2: plane === 0 ? 'accent' : plane === 1 ? 'secondary' : 'primary', color3: 'core',
          glow: 0.24,
          p: { rim: rim * (fx.look.solid > 0 ? 1.66 : 1.08), blur, shine, tilt: u => 0.22 * motion * Math.sin(wave(u) + drift) },
          close: { size: t => Math.max(0, 1 - (t / end) ** 2) ** 2 },
        });
      }
    }
    fx.sound('rise', { loop: true, volume: 0.08, pitch: 0.55 });
  },
});
