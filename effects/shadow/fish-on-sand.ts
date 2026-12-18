import { defineEffect, keys, TAU } from '../../core/index.ts';
import { rippleSand, shoalShadow } from '../../shapes/fish-on-sand.ts';

export default defineEffect({
  id: 'shadow.fish-on-sand', title: 'Drifting fish shadows on sand', category: 'shadow',
  kind: 'shadow', objects: ['sand'],
  use: 'Place on a shallow seabed to cast a passing school of fish across sunlit sand.',
  find: {
    en: ['drifting fish shadows on sand', 'school of fish silhouettes', 'underwater shadows on seabed', 'shoal over rippled sand', 'fish in the shallows'],
    zh: ['沙地上游动的鱼影', '海底鱼群投影', '浅水鱼影', '水下沙纹和波光'],
  },
  events: ['ambient.dust'], timing: 'loop', duration: 8, release: 0.9,
  extent: 4, extentMax: 5.5,
  params: {
    radius: { default: 4, min: 2.5, max: 5.5, about: 'Half-width of the shallows in world units.' },
    count: { default: 6, min: 3, max: 8, about: 'Number of fish passing in one cycle.' },
    length: { default: 0.235, min: 0.16, max: 0.29, about: 'Fish half-length relative to the shoal radius.' },
    spread: { default: 0.38, min: 0.22, max: 0.46, about: 'Separation of the outer swimming lanes from the middle.' },
    bend: { default: 0.15, min: 0.05, max: 0.24, about: 'Sideways sweep of each tail as it beats.' },
    glide: { default: 0.12, min: 0.03, max: 0.23, about: 'How much each fish slows between strokes.' },
    ridges: { default: 7, min: 4, max: 11, about: 'Frequency of the ripples in the sand.' },
    depth: { default: 0.78, min: 0.55, max: 0.97, about: 'Darkness of the shadows beneath the school.' },
  },
  variants: {
    minnows: { about: 'A quick, close shoal of little fish in pale turquoise water.', speed: 1.35,
      colors: ['#7bd9cd', '#337891', '#fff4bb'], params: { count: 8, length: 0.16, spread: 0.26, bend: 0.21 } },
    lowTide: { about: 'Three large shadows glide over golden sand at low tide.', speed: 0.68,
      colors: ['#f9cd81', '#916943', '#fff4ce'], params: { count: 3, length: 0.29, ridges: 5, glide: 0.2 } },
    deepWater: { about: 'Faint widely spaced fish cross a dark blue bank beyond the sunlit shallows.',
      colors: ['#367d9e', '#213450', '#6ea2ba'], parts: { reflections: { off: true } },
      params: { depth: 0.57, spread: 0.46, count: 5, ridges: 10 } },
  },
  build(fx) {
    const { radius, count, length, spread, bend, glide, ridges, depth } = fx.p as Record<
      'radius' | 'count' | 'length' | 'spread' | 'bend' | 'glide' | 'ridges' | 'depth', number>;
    const r = radius * Math.sqrt(fx.intensity);
    const phase = fx.rand.angle();
    const calm = fx.reduced;
    const sunlight = calm && fx.look.backdrop !== 'light' ? 0.44 : 1;
    const quietFade = calm && fx.look.solid === 0;
    const close = quietFade ? { alpha: keys([0, 1], [0.86, 0], [1, 0]) }
      : { size: keys([0, 1], [0.32, 1], [0.8, 0], [1, 0]) };
    for (const [light, name] of ['sand', 'reflections'].entries()) {
      fx.shape(rippleSand, {
        name, space: 'ground', size: [r, r * 0.79], close, glow: 0,
        color: 'primary', color2: 'secondary', color3: 'accent',
        p: { light, phase, ridges, sunlight, tint: fx.recoloured(name) ? 1 : 0.56,
          drift: u => calm ? 0 : TAU * u },
      });
    }
    const n = Math.round(count);
    const pass = keys([0, 0], [0.08, 0.48], [0.21, 1], [0.79, 1], [0.94, 0.4], [1, 0]);
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / 2) + (i % 2) * Math.ceil(n / 2);
      const lane = (2 * row / (n - 1) - 1) * spread * 0.87;
      const reach = Math.sqrt(1 - (lane / 0.51) ** 2);
      const lag = (i + fx.rand.range(0.05, 0.5)) / n;
      const offset = fx.rand.angle();
      const size = length * r * fx.rand.range(0.8, 1.08);
      const age = (u: number) => calm ? 0.18 + 0.64 * lag : (u + lag) % 1;
      const track = (u: number) => reach * (1.32 * (age(u) - 0.5) + glide * Math.sin(2 * TAU * age(u) + offset) / 3);
      const wave = (u: number) => TAU * age(u) + offset;
      fx.shape(shoalShadow, {
        name: 'fish', space: 'ground', glow: 0,
        close: quietFade ? close : { size: keys([0, 1], [0.32, 0], [1, 0]) },
        size: u => 1.24 * size * pass(age(u)),
        pos: u => [r * track(u), r * (lane + 0.12 * track(u) + 0.047 * Math.sin(wave(u)))],
        rot: u => 0.12 + 0.19 * Math.cos(wave(u)),
        color: 'primary', color2: 'secondary', color3: 'accent',
        p: { beat: u => calm ? offset : offset + TAU * u * 7, bend: calm ? bend * 0.2 : bend,
          girth: fx.rand.range(0.88, 1.13), shade: fx.recoloured('fish', true) ? 1 : sunlight * (1 - depth),
          blur: fx.rand.range(0.05, 0.115) },
      });
    }
    fx.sound('sweep', { volume: 0.075, pitch: 0.55 });
  },
});
