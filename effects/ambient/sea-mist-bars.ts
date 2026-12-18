import { defineEffect, keys, TAU } from '../../core/index.ts';
import { pierBars, saltVeil } from '../../shapes/sea-mist-bars.ts';

export default defineEffect({
  id: 'ambient.sea-mist-bars',
  title: 'Sea mist clinging to bars',
  category: 'ambient',
  use: 'Place at the centre of a seaside railing where salt fog rolls through the gaps and beads on the bars.',
  find: {
    en: ['sea mist clinging to bars', 'coastal fog caught on railings', 'damp iron bars', 'pier railing condensation', 'sea fret through a grille'],
    zh: ['海雾缠绕栏杆', '铁栏上凝结的水珠', '码头护栏上的雾气', '海边薄雾穿过栅栏'],
  },
  events: ['weather.fog'],
  timing: 'loop', duration: 4, release: 0.85,
  extent: 2.5, extentMax: 3.2,
  kind: 'fog', objects: ['bars'],
  params: {
    span: { default: 2.4, min: 1.6, max: 3.1, about: 'Half the width of the mist bank in units.' },
    count: { default: 5, min: 3, max: 8, about: 'Number of wet uprights catching the mist.' },
    gauge: { default: 0.037, min: 0.022, max: 0.062, about: 'Radius of each bar as a fraction of the span.' },
    height: { default: 0.63, min: 0.44, max: 0.81, about: 'Distance from the centre to each cross rail relative to the span.' },
    depth: { default: 0.22, min: 0.11, max: 0.33, about: 'Thickness of the fog rolling through the gaps.' },
    cling: { default: 0.16, min: 0.045, max: 0.31, about: 'How far the wisps reach along the bars.' },
    drift: { default: 0.19, min: 0.05, max: 0.42, about: 'Distance the folds travel with each pulse of the breeze.' },
    beads: { default: 3, min: 1, max: 6, about: 'Drops of condensation shed per bar each second.' },
  },
  variants: {
    harbour: { about: 'A low blue fog bank wraps the heavy rails of a harbour wall.', colors: ['#77c7d3', '#18395c', '#b7ede6'], params: { count: 4, height: 0.48, gauge: 0.058, depth: 0.29 } },
    spindrift: { about: 'Brisk sea spray leaves bright droplets along a narrow grille.', speed: 1.35, params: { count: 8, gauge: 0.026, depth: 0.13, drift: 0.39, beads: 6 } },
    dusk: { about: 'Thin mauve strands linger on widely spaced bars at sundown.', colors: ['#c8aedc', '#48395e', '#ffcea9'], speed: 0.72, params: { count: 3, cling: 0.3, depth: 0.15, beads: 1 } },
  },
  build(fx) {
    const { span, count, gauge, height, depth, cling, drift, beads } = fx.p as Record<
      'span' | 'count' | 'gauge' | 'height' | 'depth' | 'cling' | 'drift' | 'beads', number>;
    const posts = Math.round(count);
    const phase = fx.rand.next() * TAU;
    const close = { size: keys([0, 1], [0.18, 0.94], [0.76, 0]) };
    const fog = {
      count: posts, depth: depth * Math.pow(fx.intensity, 0.2), cling, phase, drift,
      tide: (u: number) => Math.sin(TAU * u + phase),
      swell: (u: number) => Math.cos(TAU * u + phase),
    };
    fx.shape(saltVeil, {
      name: 'seaFog', size: span, color: 'secondary', color2: 'primary', color3: 'accent',
      p: { ...fog, front: 0 }, close,
    });
    fx.shape(pierBars, {
      name: 'bars', size: span, color: 'secondary', color2: 'primary', color3: 'core',
      p: { count: posts, height, gauge }, close,
    });
    fx.shape(saltVeil, {
      name: 'wisps', size: span, color: 'primary', color2: 'core', color3: 'accent',
      p: { ...fog, front: 1 }, close,
    });
    for (let i = 0; i < posts; i++) {
      const x = span * (-0.66 + 1.32 * i / (posts - 1) - gauge * 0.48);
      fx.sprites({
        name: 'beads', sprite: 'mote', rate: beads * fx.intensity, life: [0.55, 1],
        from: { shape: 'line', from: [x, -span * 0.24], to: [x, span * (height - 0.09)] },
        gravity: 0.68 * span, speed: 0, size: [0.011 * span, 0.025 * span], aspect: [1, 1.7],
        sizeOver: keys([0, 0], [0.35, 1], [0.7, 0.92], [1, 0]), color: ['primary', 'core', 'accent'],
        close: { size: keys([0, 1], [0.3, 0]) },
      });
    }
    fx.sound('rain', { loop: true, volume: 0.14, pitch: 0.78 });
  },
});
