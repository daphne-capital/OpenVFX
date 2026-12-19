import { defineEffect } from '../../core/index.ts';
import { winterShelf, winterVeil, winterWraith } from '../../shapes/drifting-figures.ts';

type Builder = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function drift(fx: Builder, calm: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const tau = 2 * Math.PI;
  const motion = calm ? 0.18 : 1;
  const phase = fx.rand.range(0, 1) * tau;
  const cycle = (u: number) => u * tau + phase;
  const close = { size: (u: number) => Math.max(0, 1 - u * 1.8) ** 2 };
  const thaw = { size: (u: number) => Math.max(0, 1 - u * u * 1.46) ** 2 };
  const flat = fx.look.solid > 0;
  const span = p.radius! * k;
  const glide = (u: number) => motion * p.travel! * Math.sin(cycle(u));

  fx.shape(winterVeil, {
    name: 'mist', size: span, pos: [0, 0.42 * k], color: 'primary', color2: 'secondary', color3: 'core',
    glow: 0.45, alpha: flat ? 0.88 : 0.58, close,
    p: { phase: cycle, drift: glide, loft: p.loft! },
  });
  fx.shape(winterShelf, {
    name: 'ice', size: span, color: flat ? 'accent' : 'primary', color2: 'secondary', color3: flat ? 'primary' : 'accent',
    glow: 0.08, close: thaw, p: { depth: p.depth!, shine: u => glide(u) * 3.5 },
  });

  const n = Math.max(1, Math.min(6, Math.round(p.count! * k)));
  for (let i = 0; i < n; i++) {
    const lane = (i % 2 === 0 ? 1 : -1) * Math.ceil(i / 2);
    const offset = (lane - (n % 2 === 0 ? 0.5 : 0)) * (1.22 / Math.max(n, 3));
    const wave = fx.rand.range(0, 1) * tau;
    const scale = (i === 0 ? 1 : 0.69 + 0.15 * fx.rand.range(0, 1)) * Math.min(1, 3.6 / n);
    const h = p.height! * scale * k;
    const x = (u: number) => span * (offset + glide(u) + 0.035 * motion * Math.sin(cycle(u) * 2 + wave));
    const foot = (u: number) => span * p.depth! * (0.13 + 0.22 * (1 - scale) + 0.074 * motion * Math.sin(cycle(u) + wave));
    const fold = (u: number) => wave + (calm ? 0.22 * Math.sin(cycle(u)) : u * tau * 2);
    const reflection = span * p.depth! * 0.36 * scale;
    fx.shape(winterWraith, {
      name: 'reflections', pos: u => [x(u), foot(u) - reflection * 0.71], size: [h * 1.24, reflection * 1.24],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.1, alpha: flat ? 1 : 0.66,
      close, p: { phase: fold, train: p.train!, mirror: 1 },
    });
    fx.shape(winterWraith, {
      name: 'figures', pos: u => [x(u), foot(u) + h * 0.64], size: h * 1.24,
      color: 'primary', color2: 'accent', color3: 'core', glow: 0.28,
      close, p: { phase: fold, train: p.train! },
    });
  }
  fx.sound('wind' as Parameters<typeof fx.sound>[0], { loop: true, volume: 0.18 });
}

export default defineEffect({
  id: 'ice.drifting-figures',
  title: 'Pale figures drifting on ice',
  category: 'ice',
  use: 'Place at the surface of a frozen lake for a procession of pale spirits sliding through low mist.',
  find: {
    en: ['pale figures drifting on ice', 'ghosts gliding across a frozen lake', 'spectral skaters', 'winter apparitions', 'ice spirits'],
    zh: ['冰面漂移的苍白人影', '冰湖幽灵', '冰上幻影', '冰雾中的魂灵'],
  },
  events: ['weather.snow'],
  timing: 'loop', duration: 6, release: 0.8,
  extent: 2.65, extentMax: 3.35, center: [0, 0.48],
  kind: 'fog', objects: ['ice', 'reflections', 'figures'],
  params: {
    count: { default: 3, min: 1, max: 5, about: 'Number of spirits crossing the shelf at normal intensity.' },
    radius: { default: 2.62, min: 2.15, max: 3.35, about: 'Half span of the ice and its mist bank.' },
    height: { default: 1.08, min: 0.78, max: 1.32, about: 'Size of the leader and the figures behind it.' },
    depth: { default: 0.27, min: 0.18, max: 0.36, about: 'Foreshortening of the reflecting ice surface.' },
    travel: { default: 0.17, min: 0.06, max: 0.25, about: 'Fraction of the shelf traversed in each sway.' },
    train: { default: 0.31, min: 0.12, max: 0.46, about: 'How far the wind pulls the hems and trailing sleeves back.' },
    loft: { default: 0.29, min: 0.18, max: 0.48, about: 'Height of the luminous bank of mist above the ice.' },
  },
  variants: {
    frostShiver: {
      about: 'A lone fog ghost trembles just above the ice, mirrored in the frozen surface.',
      colors: ['#b5e2ee', '#416e91', '#81c5d6', '#f2ffff'],
      params: { count: 1, radius: 2.15, height: 1.26, depth: 0.24, travel: 0.06, train: 0.14, loft: 0.44 },
      speed: 3, parts: {
        figures: { speed: 4, offset: [0, 0.59], brightness: 0.84 },
        reflections: { speed: 4, brightness: 0.72 },
        mist: { speed: 0.35, size: 1.22, offset: [0, 0.22] },
      },
    },
    paleCloud: {
      about: 'A soft cloud of pale light drifts alone through the air.',
      parts: { ice: { off: true }, figures: { off: true }, reflections: { off: true } },
      colors: ['#b5e7ff', '#8aa6dc', '#fff8ef'], params: { loft: 0.47, travel: 0.25 }, speed: 0.74,
    },
    loneWatcher: {
      about: 'One tall spirit in violet robes watches over a narrow, still sheet of ice.',
      colors: ['#beafff', '#52458f', '#a094ff', '#ffefff'], params: { count: 1, height: 1.32, radius: 2.15, travel: 0.07 },
    },
    procession: {
      about: 'Five swift green spirits leave long trains over a wide ice floe.',
      colors: ['#65efd5', '#226a75', '#8be6af', '#edfff8'], params: { count: 5, radius: 3.25, train: 0.46 }, speed: 1.38,
    },
  },
  build(fx) { drift(fx, false); },
  reduced(fx) { drift(fx, true); },
});
