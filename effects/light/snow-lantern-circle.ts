import { defineEffect, keys } from '../../core/index.ts';
import { snowLanternBank, snowLanternFrame, snowLanternLight } from '../../shapes/light-snow-lantern-circle.ts';

const cycle = 3;
const close = { size: keys([0, 1], [0.2, 0.86], [0.68, 0]) };

export default defineEffect({
  id: 'light.snow-lantern-circle',
  title: 'Snow lantern circle',
  category: 'light',
  use: 'Place at the centre of a snowy clearing to mark its boundary with steady lanterns until stopped.',
  find: {
    en: ['circle of steady snow lanterns', 'ring of snow capped lamps', 'winter lantern circle', 'steady lights around a snowy clearing'],
    zh: ['雪地灯笼圈', '一圈常亮的雪灯', '积雪提灯环', '雪中灯阵'],
  },
  events: ['weather.snow'],
  timing: 'loop', duration: cycle, release: 0.6,
  extent: 3.35, extentMax: 4.45,
  kind: 'glow', objects: ['lanterns', 'snowbanks'],
  params: {
    count: { default: 8, min: 5, max: 10, about: 'Number of evenly spaced lanterns.' },
    radius: { default: 2.25, min: 1.65, max: 3, about: 'Radius of the open clearing in units.' },
    depth: { default: 0.82, min: 0.62, max: 1, about: 'Projected depth of the circle, with 1 for a view from above.' },
    size: { default: 0.59, min: 0.38, max: 0.77, about: 'Lantern half-height before fitting the spacing.' },
    pane: { default: 0.32, min: 0.23, max: 0.43, about: 'Width of the luminous glass and its frame.' },
    spill: { default: 0.82, min: 0.51, max: 1.14, about: 'Reach of each light across the snow.' },
    cap: { default: 0.21, min: 0.1, max: 0.33, about: 'Depth of snow on the sloping roofs.' },
    snowfall: { default: 24, min: 6, max: 48, about: 'Flakes drifting through the circle per second.' },
    fall: { default: 1.5, min: 0.6, max: 2.4, about: 'Downward acceleration of the flakes.' },
  },
  variants: {
    vigil: { about: 'Five tall lanterns guard a small, quiet clearing.', params: { count: 5, size: 0.76, radius: 1.8, snowfall: 7, pane: 0.4 } },
    solstice: { about: 'A wide ring of golden windows glows through thick falling snow.', colors: ['#ffb13e', '#494175', '#b5e6ff', '#fff8cb'], params: { count: 10, radius: 2.8, depth: 0.67, snowfall: 44, spill: 1.1 } },
    moonlit: { about: 'Small blue ice lamps mark a perfect circle with no falling snow.', colors: ['#71deff', '#364795', '#a9afff'], params: { depth: 1, size: 0.43, count: 7 }, parts: { flakes: { off: true } } },
  },
  build(fx) {
    const { count, radius, depth, size, pane, spill, cap, snowfall, fall } = fx.p as Record<
      'count' | 'radius' | 'depth' | 'size' | 'pane' | 'spill' | 'cap' | 'snowfall' | 'fall', number>;
    const n = Math.round(count);
    const k = Math.sqrt(fx.intensity);
    const r = radius * k;
    const turn = fx.rand.range(-0.22, 0.22);
    const pitch = r * depth * Math.sin(Math.PI / n);
    const lamp = size * Math.min(k, pitch / 0.68);
    const span = r + lamp * 1.65;
    const layout = { radius: r / span, depth, count: n, turn, lamp: lamp / span };
    fx.shape(snowLanternBank, {
      name: 'snowbanks', dur: cycle, size: span,
      color: 'secondary', color2: 'accent', color3: 'primary',
      p: { ...layout, phase: fx.rand.range(0, 6.28), spill }, close,
    });
    fx.shape(snowLanternLight, {
      name: 'windows', dur: cycle, size: span,
      color: 'primary', color2: 'accent', color3: 'core', glow: 0.78, p: { ...layout, pane, spill }, close,
    });
    fx.shape(snowLanternFrame, {
      name: 'lanterns', dur: cycle, size: span,
      color: 'secondary', color2: 'accent', color3: 'core', glow: 0, p: { ...layout, pane, cap }, close,
    });
    fx.sprites({
      name: 'flakes', sprite: 'mote', rate: snowfall * fx.intensity,
      from: { shape: 'disc', r: r * 0.95, at: [0, 0.42 * k] },
      life: [0.7, 1], gravity: fall * k, speed: [0.02 * k, 0.16 * k],
      size: fx.look.edge > 0.2 ? [0.063 * k, 0.118 * k] : [0.035 * k, 0.071 * k],
      sizeOver: keys([0, 0], [0.17, 1], [0.7, 0.97], [1, 0]),
      color: ['accent', 'core', 'primary'], glow: 0.26, close: { size: keys([0, 1], [0.34, 0]) },
    });
    fx.sound('sparkle', { volume: 0.19, pitch: 0.81 });
  },
});
