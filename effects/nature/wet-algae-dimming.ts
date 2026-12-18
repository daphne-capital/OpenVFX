import { defineEffect } from '../../core/index.ts';
import { algaeFilm } from '../../shapes/wet-algae-dimming.ts';

export default defineEffect({
  id: 'nature.wet-algae-dimming',
  title: 'Wet algae softly dimming',
  category: 'nature',
  use: 'Place on a wet bank as the living light in a patch of algae sinks back into the roots.',
  find: {
    en: ['wet algae softly dimming', 'fading bioluminescent algae', 'dewy pond scum', 'algae ring on wet roots'],
    zh: ['湿藻微光渐暗', '发光藻类消退', '潮湿树根上的藻环', '水藻露珠'],
  },
  events: ['water.splash'],
  timing: 'once', duration: 2.4, extent: 1.7, extentMax: 2.2,
  kind: 'glow', objects: ['roots'], elemental: true,
  params: {
    radius: { default: 1.6, min: 1.1, max: 2.1, about: 'Half span of the wet root bed in units.' },
    depth: { default: 0.72, min: 0.5, max: 0.95, about: 'Depth of the mat relative to its width.' },
    opening: { default: 0, min: 0, max: 0.49, about: 'Radius of the gap between colonies; 0 leaves the centre covered.' },
    cells: { default: 6, min: 4, max: 11, about: 'Number of cell clusters along one radius of the film.' },
    beads: { default: 0.27, min: 0.16, max: 0.34, about: 'Radius of each water lens relative to its cell.' },
    fringe: { default: 0.27, min: 0.1, max: 0.36, about: 'How deeply the edges of the film scallop in and out.' },
    linger: { default: 1.35, min: 0.78, max: 2.4, about: 'How long the colony keeps its light before going dark.' },
    rootWidth: { default: 0.09, min: 0.045, max: 0.22, about: 'Thickness of the wet roots under the algae.' },
  },
  variants: {
    rootRing: {
      about: 'A bright green ring of algae frames exposed wet roots at the waterline.',
      colors: ['#51c783', '#13544d', '#b2ed55', '#edffdc'],
      parts: { roots: { colors: ['#915836', '#472a28', '#d09452'] } },
      params: { opening: 0.44, rootWidth: 0.2, depth: 0.91, fringe: 0.17, linger: 2.1 },
    },
    tidePool: {
      about: 'Large turquoise beads linger on a shallow coastal mat without roots.',
      colors: ['#31d3c4', '#17477c', '#7fffd9', '#f1fffd'],
      parts: { roots: { off: true } }, params: { cells: 4, depth: 0.53, beads: 0.34, linger: 2.3 },
    },
    rustBloom: {
      about: 'A small copper bloom loses its light quickly as a marsh dries.',
      colors: ['#e67335', '#83344b', '#ffd058', '#fff8da'],
      params: { radius: 1.18, cells: 10, linger: 0.8, fringe: 0.36, opening: 0.19 },
    },
  },
  build(fx) {
    const { radius, depth, opening, cells, beads, fringe, linger, rootWidth } = fx.p;
    const span = radius * Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const light = (u: number) => Math.max(0, 1 - Math.pow(Math.min(1, u / 0.96), linger));
    const alpha = (u: number) => flat ? Math.min(1, light(u) * 5) : Math.sqrt(light(u));
    const common = { space: 'ground' as const, dur: 2.4, alpha };
    for (let i = 0; i < 3; i++) {
      const sign = i === 1 ? -1 : 1;
      const phase = fx.rand.range(-0.6, 0.6);
      const slope = fx.rand.range(0.22, 0.49) * sign;
      const y = (s: number) => (i - 1) * 0.32 + slope * (s - 0.5) + 0.095 * Math.sin(s * 8 + phase + i)
        + 0.036 * Math.sin(s * 18 + phase);
      const x = (s: number) => (s * 1.9 - 0.95) * sign;
      const thick = rootWidth * span * (1 - 0.13 * i);
      const width = (u: number) => thick * Math.pow(light(u), 1.12) * Math.min(1, Math.max(0, (0.88 - u) * 5));
      const taper = (s: number) => Math.pow(Math.sin(s * Math.PI), 0.52) * (1.4 - s);
      fx.ribbon({ ...common, name: 'roots', segments: 34, width, taper,
        path: s => [x(s) * span, y(s) * span * depth], color: ['secondary', 'primary', 'secondary'], glow: 0,
      });
      fx.ribbon({ ...common, name: 'roots', segments: 20, width: u => width(u) * 0.46, taper: s => 1 - s,
        path: s => [x(0.29 + s * 0.57) * span, (y(0.29) - sign * (0.31 * s + 0.055 * Math.sin(7 * s))) * span * depth],
        color: ['primary', 'secondary'], glow: 0,
      });
      fx.ribbon({ ...common, name: 'roots', segments: 32, width: u => width(u) * 0.17, taper,
        path: (s, u) => [x(s) * span, y(s) * span * depth + width(u) * 0.26 * taper(s)],
        color: ['primary', 'accent', 'primary'], glow: 0.1,
      });
    }
    const size = [span, span * depth] as const;
    const p = { hole: opening, grain: cells, fringe, light, bead: beads };
    fx.shape(algaeFilm, { ...common, name: 'algae', size, color: 'primary', color2: 'secondary', color3: 'accent',
      glow: 0.14, p,
    });
    fx.shape(algaeFilm, { ...common, name: 'droplets', size, color: 'accent', color2: 'secondary', color3: 'core',
      glow: 0.22, p: { ...p, dew: 1 },
    });
    fx.sound('pop', { volume: 0.13, pitch: 0.74 });
  },
});
