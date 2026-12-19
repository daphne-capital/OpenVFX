import { defineEffect, ease, keys, TAU } from '../../core/index.ts';
import { ventPearl, ventShelf } from '../../shapes/ice-bubble-vent.ts';

export default defineEffect({
  id: 'ice.bubble-vent', title: 'Bubbles rising through ice', category: 'ice',
  use: 'Place at a crack in a frozen lake to show air threading through the ice and escaping above it.',
  find: {
    en: ['bubbles rising through ice', 'air escaping through a frozen lake', 'ice fissure bubble stream', 'bubbles under an ice sheet'],
    zh: ['气泡穿过冰层上升', '冰湖裂缝冒泡', '冰下气泡', '冰面冒出气泡'],
  },
  events: ['ambient.fireflies'], timing: 'loop', duration: 3, release: 0.6,
  extent: 2.12, extentMax: 2.65, kind: 'bubbles', objects: ['iceSheet'], elemental: true,
  params: {
    count: { default: 11, min: 7, max: 15, about: 'Number of air pockets in the rising column.' },
    radius: { default: 0.225, min: 0.15, max: 0.29, about: 'Radius of a large bubble away from the vent.' },
    spread: { default: 0.93, min: 0.48, max: 1.24, about: 'Width to either side of the vent where bubbles gather.' },
    rise: { default: 3.82, min: 3.05, max: 4.65, about: 'Distance climbed per cycle, setting the speed of the current.' },
    width: { default: 1.95, min: 1.42, max: 2.48, about: 'Half span of the shelf of ice.' },
    thickness: { default: 0.59, min: 0.38, max: 0.83, about: 'Depth of the faceted ice below the snowy lip.' },
    gap: { default: 0.265, min: 0.16, max: 0.46, about: 'Half width of the opening through the ice.' },
    rim: { default: 0.24, min: 0.16, max: 0.33, about: 'Thickness of the curved bubble walls relative to their radius.' },
  },
  variants: {
    seep: {
      about: 'A thin thread of tiny bubbles seeps slowly through thick blue ice.',
      speed: 0.7, params: { radius: 0.15, gap: 0.17, thickness: 0.81, spread: 0.51, count: 8 },
      colors: ['#6ccffb', '#214490', '#c0fbff', '#ffffff'],
    },
    thaw: {
      about: 'Big, widely spaced bubbles float through a broad opening in the last thin spring ice.',
      params: { thickness: 0.39, width: 1.68, gap: 0.45, count: 7, radius: 0.29, spread: 1.2 },
      colors: ['#43cfce', '#226298', '#b6ffd7'],
    },
    gasJet: {
      about: 'A fast jet of closely packed pearls marks a pressurized gas leak.',
      speed: 1.34, params: { rise: 4.53, count: 15, radius: 0.18, spread: 0.48, rim: 0.23 },
    },
  },
  build(fx) {
    const { count, radius, spread, rise, width, thickness, gap, rim } = fx.p as Record<
      'count' | 'radius' | 'spread' | 'rise' | 'width' | 'thickness' | 'gap' | 'rim', number>;
    const calm = fx.reduced;
    const k = Math.sqrt(fx.intensity);
    const n = Math.max(4, Math.round(count * k * (calm ? 0.72 : 1)));
    const phase = fx.rand.next();
    // Leave room for the smaller bead between each pair of large bubbles.
    const spacing = Math.min(1, Math.sqrt(0.68 * rise / (n * radius * k)));
    const close = { size: keys([0, 1], [0.18, 0.83], [0.6, 0]) };
    const { gravity, wind, lift } = fx.look;
    // Stratify the launch times so the vent never runs dry. Constrain the flow near the slit,
    // then open the lanes again as the pressure drops on the other side of the ice.
    for (let i = 0; i < n; i++) {
      const small = i % 2 === 0;
      const offset = (i + 0.16 + fx.rand.next() * 0.68) / n;
      const lane = 2 * ((phase + i * 0.396 + fx.rand.next() * 0.13) % 1) - 1;
      const angle = fx.rand.next() * TAU;
      const r = radius * k * spacing * (small ? 0.48 : 0.94) * (0.83 + 0.34 * fx.rand.next());
      const age = (u: number) => (offset + (calm ? 0 : u)) % 1;
      const height = (a: number) => rise * (gravity * a * (0.86 + 0.14 * a) - 0.5) + lift * 0.15 * a;
      const open = (y: number) => ease.smooth(Math.min(1, Math.max(0, (Math.abs(y) - 0.36 * thickness) / (0.31 * rise))));
      const scale = (a: number) => r * ease.smooth(Math.min(1, a * 9, (1 - a) * 7)) / 0.85;
      fx.shape(ventPearl, {
        name: small ? 'beads' : 'bubbles', close,
        color: small ? 'accent' : 'primary', color2: 'secondary', color3: 'core', glow: 0.23,
        pos: u => {
          const a = age(u);
          const y = height(a);
          const fan = open(y);
          const drift = 0.19 * Math.sin(angle + 11 * a);
          return [(lane + drift) * (spread * fan + 0.36 * gap * (1 - fan)) + wind * 0.12 * a * a, y];
        },
        size: [u => {
          const a = age(u);
          const pinch = Math.min(1, 0.63 * gap / r);
          return scale(a) * (pinch + (1 - pinch) * open(height(a)));
        }, u => {
          const a = age(u);
          return scale(a) * (0.94 + 0.16 * (1 - open(height(a))));
        }],
        p: { rim: rim * (small ? 1.39 : 1), tilt: u => 0.24 * Math.sin(angle + 12 * age(u)) },
      });
    }
    fx.shape(ventShelf, {
      name: 'iceSheet', size: [width, thickness], color: 'primary', color2: 'secondary', color3: 'accent',
      close: { size: keys([0, 1], [0.2, 0.89], [0.78, 0]) },
      p: { gap: gap / width, grain: phase, glint: u => calm ? 0.5 : 1.5 * u - 0.25 },
    });
    fx.sound('rise', { loop: true, pitch: 1.28, volume: 0.08 });
  },
});
