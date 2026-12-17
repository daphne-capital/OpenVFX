import { defineEffect, ease, keys } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { varnishBand, woodPanel } from '../../shapes/ambient-seventies.ts';

const UP = Math.PI / 2;
const DURATION = 2.4;
// The sweep starts at this share of the duration.
const START = 0.12;
const WINDOWS = 6;

export default defineEffect({
  id: 'ambient.seventies',
  title: 'Varnished pine panel',
  category: 'ambient',
  kind: 'sweep',
  objects: ['panel'],
  use: 'A retro room or a loading flourish: a bare pine wall panel wipes from dull to glossy amber as a varnish sweep crosses it. Play it over the wall it should reveal.',
  find: {
    en: ['varnish', 'pine panel', 'wood panel', 'wood grain', 'seventies', 'retro wall', 'glossy wood', 'wood reveal', 'knotty pine', 'polish'],
    zh: ['清漆', '松木板', '木纹', '七十年代', '复古墙板', '抛光', '木节'],
  },
  source: 'seventies/grain-reveal',
  events: ['level.start', 'checkpoint', 'ui.confirm'],
  timing: 'once',
  duration: DURATION,
  extent: 2.1,
  extentMax: 3.4,
  params: {
    boards: { default: 5, min: 2, max: 8, about: 'How many upright boards make the panel. Rounded to a whole number.' },
    grainDepth: { default: 1, min: 0, max: 1.5, about: 'How deep the grain ridges and knots rise once varnished; 0 leaves the wood flat.' },
    sheen: { default: 1, min: 0, max: 2, about: 'How bright the line of fresh varnish is as it sweeps across; 0 for none.' },
    sweepSpan: { default: 0.55, min: 0.3, max: 0.65, about: 'How much of the play the sweep takes to cross: low is a quick wipe, high a slow one.' },
    knots: { default: 0.7, min: 0, max: 1, about: 'Share of the boards with a knot; 0 for none.' },
    grainDensity: { default: 1, min: 0.5, max: 2.5, about: 'How many grain lines run down each board.' },
    panelWidth: { default: 1, min: 0.6, max: 1.3, about: 'Width of the panel, as a share of the usual width.' },
    panelHeight: { default: 1, min: 0.6, max: 1.3, about: 'Height of the panel, as a share of the usual height.' },
    halo: { default: 1, min: 0, max: 2, about: 'The amber glow the panel gives off once it is finished; 0 for none.' },
    glints: { default: 1, min: 0, max: 3, about: 'Specks of light that rise from the edge of the sweep; 0 for none.' },
  },
  variants: {
    teak: {
      about: 'Dark teak: deeper reddish wood, strong ridges, many knots and a slow sweep.',
      colors: ['#b5541c', '#3a1608', '#ffb978', '#ff9a3c'], params: { grainDepth: 1.5, knots: 1, boards: 4, sweepSpan: 0.65, grainDensity: 1.6 },
    },
    birch: {
      about: 'Pale birch: fine, light grain with no knots, a quick bright wipe.',
      colors: ['#e8c88c', '#9c7a45', '#fffbe8', '#ffe9b0'], params: { knots: 0, grainDensity: 2.2, grainDepth: 0.6, sweepSpan: 0.35, boards: 7 },
    },
    cabin: {
      about: 'A wide log-cabin wall: few thick boards, big knots and a heavy glow.',
      params: { boards: 2, knots: 1, grainDensity: 0.6, panelWidth: 1.3, panelHeight: 1.3, halo: 2, grainDepth: 1.3 },
    },
    glassy: {
      about: 'A mirror finish: flat wood under a very bright sweep with a rain of glints.',
      colors: ['#e0a84a', '#6b3f12', '#ffffff', '#ffd27a'], params: { grainDepth: 0.2, sheen: 2, glints: 3, knots: 0.3 },
    },
    dimming: {
      about: 'Flat room wall panels dimming smoothly from lit to deep dark across a slow sweep.',
      colors: ['#16151b', '#050508', '#24222c', '#3d3c47'],
      glow: 0,
      params: { boards: 6, grainDepth: 0, sheen: 0, sweepSpan: 0.65, knots: 0, grainDensity: 0.5, panelWidth: 1.3, panelHeight: 1.25, halo: 0, glints: 0 },
      parts: { panel: { brightness: 1.45 }, light: { off: true } },
    },
  },
  build(fx) {
    const flat = fx.look.solid > 0;
    const chunk = fx.look.chunk;
    const k = fx.intensity;
    const W = (1.7 * fx.p.panelWidth) / 0.94;
    const H = (1.1 * fx.p.panelHeight) / 0.94;
    const span = fx.p.sweepSpan;
    // How far the sweep has got over the play: eased, from the left edge to past the right.
    const sweep = (u: number): number => ease.inOut(Math.min(1, Math.max(0, (u - START) / span)));
    const front = (u: number): number => -1.45 + 2.9 * sweep(u);
    const appear = keys([0, 0.9], [0.1, 1], [0.8, 1], [1, 0.94]);
    const body = keys([0, 0], [0.07, 1], [0.8, 1], [0.95, 0], [1, 0]);

    fx.shape(woodPanel, {
      name: 'panel', size: [(u) => W * appear(u), (u) => H * appear(u)], color: 'gold', color2: 'secondary', color3: 'accent', glow: 0.3, alpha: body,
      p: { front, soft: 0.12, slant: 0.3, grain: fx.p.grainDepth, boards: Math.round(fx.p.boards), density: 5 * fx.p.grainDensity, knots: fx.p.knots },
    });
    if (fx.p.sheen > 0) {
      fx.shape(varnishBand, {
        name: 'sheen', size: [W, H], color: 'core', color2: 'gold', glow: 1,
        alpha: (u) => (u < START || u > START + span + 0.04 ? 0 : fx.p.sheen > 1 ? 1 : 0.4 + 0.6 * fx.p.sheen),
        p: { front, slant: 0.3, width: (flat ? 0.05 * Math.sqrt(chunk) : 0.045) * (0.4 + 0.6 * fx.p.sheen), trail: 0.3 },
      });
    }
    if (!flat) {
      fx.shape(glow, {
        name: 'halo', size: [W * 1.2, H * 1.3], color: 'accent', color2: 'gold', glow: 1,
        alpha: (u) => 0.5 * fx.p.halo * ease.smooth(Math.min(1, Math.max(0, (u - START - 0.6 * span) / 0.25))) * (u > 0.8 ? Math.max(0, 1 - (u - 0.8) / 0.2) : 1),
        p: { power: 1.6 },
      });
    }
    // Specks rising where the sweep has got to, one burst after another along its way.
    for (let i = 0; i < WINDOWS; i += 1) {
      const u0 = START + (i / WINDOWS) * span;
      const f = front(u0 + span / WINDOWS / 2);
      const edge = 0.9 * W * 0.94;
      const x0 = Math.max(-edge, Math.min(edge, W * (f - 0.27)));
      const x1 = Math.max(-edge, Math.min(edge, W * (f + 0.27)));
      fx.sprites({
        name: 'glints', sprite: 'mote', at: u0 * DURATION, count: 5 * fx.p.glints * k, emit: (span / WINDOWS) * DURATION, life: [0.35, 0.6],
        from: { shape: 'line', from: [x0, -0.9 * H], to: [x1, 0.9 * H] }, dir: UP, spread: 1.2, speed: [0.1, 0.4], gravity: -0.4, drag: 0.5,
        size: [0.035, 0.07], sizeOver: keys([0, 0], [0.3, 1], [1, 0]), color: ['core', 'gold', 'core'], glow: 1,
      });
    }
    fx.light({ name: 'light', pos: [0, 0], color: 'gold', intensity: keys([0, 0], [0.5, 0.5], [0.75, 0.8], [1, 0]), radius: 3.2 * W });

    fx.sound('sweep', { volume: 0.35 });
    fx.sound('sparkle', { at: (START + span) * DURATION, volume: 0.3 });
  },
});
