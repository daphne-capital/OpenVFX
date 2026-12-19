import { defineEffect, keys } from '../../core/index.ts';
import { reactorDistrict } from '../../shapes/skyscraper-cores.ts';

export default defineEffect({
  id: 'tech.skyscraper-cores',
  title: 'Dark skyscrapers with pulsing cores',
  category: 'tech',
  use: 'Place at the centre of a futuristic skyline to show a bank of reactors powering the city at night.',
  find: {
    en: ['dark skyscrapers with pulsing cores', 'reactor towers', 'breathing lights inside high rises', 'cyberpunk city skyline', 'pulsating tower hearts'],
    zh: ['核心脉动的暗色摩天大楼', '赛博朋克城市天际线', '高楼内部能量脉冲', '反应堆塔群'],
  },
  events: ['charge.gather'],
  timing: 'loop', duration: 4, release: 0.6,
  extent: 3.5, extentMax: 5.2,
  kind: 'glow', objects: ['towers', 'windows'], elemental: true,
  params: {
    span: { default: 3.5, min: 2.25, max: 4.4, about: 'Half-width of the district in effect units.' },
    height: { default: 1, min: 0.72, max: 1.18, about: 'Vertical stretch of the towers and their shafts.' },
    count: { default: 5, min: 3, max: 7, about: 'Number of skyscrapers with working reactors.' },
    windows: { default: 0.52, min: 0.15, max: 0.95, about: 'Fraction of occupied offices lit along the outer walls.' },
    radius: { default: 0.58, min: 0.38, max: 0.8, about: 'Reactor radius as a share of the facade half-width.' },
    beats: { default: 3, min: 1, max: 5, about: 'Pulses in each tower over four seconds.' },
    lag: { default: 0.16, min: 0, max: 0.45, about: 'Delay between neighbours in beats, 0 for a simultaneous pulse.' },
    depth: { default: 0.95, min: 0.32, max: 1, about: 'Contrast between resting light and peak charge.' },
  },
  variants: {
    blackout: { about: 'Three nearly deserted towers run on slow amber backup power.',
      colors: ['#ff823b', '#683661', '#ffd37e'], params: { count: 3, windows: 0.15, beats: 1, radius: 0.45 } },
    overload: { about: 'Large pink reactors surge together at the brink of failure.',
      colors: ['#ff3271', '#612680', '#ff964c'], params: { lag: 0, beats: 5, radius: 0.8, height: 1.16 } },
    financialDistrict: { about: 'A dense row of blue office towers sends a ripple down the avenue.',
      colors: ['#40ceff', '#3847ba', '#83ffcb'], params: { count: 7, windows: 0.86, lag: 0.32, height: 0.8 } },
  },
  build(fx) {
    const { span, height, count, windows, radius, beats, lag, depth } = fx.p as Record<
      'span' | 'height' | 'count' | 'windows' | 'radius' | 'beats' | 'lag' | 'depth', number>;
    const size = span * Math.sqrt(fx.intensity);
    const close = { size: keys([0, 1], [0.18, 0.94], [0.7, 0], [1, 0]) };
    const plan = fx.rand.range(1, 45);
    const start = fx.rand.next();
    const p = {
      plan, count: Math.round(count), windows, radius, lag,
      depth: fx.reduced ? depth * 0.18 : depth,
      phase: (u: number) => start + u * (fx.reduced ? 1 : Math.round(beats)),
    };
    const frame = { size: [size, size * height] as const, close };
    fx.shape(reactorDistrict, { ...frame, name: 'towers', color: 'secondary', color2: 'primary', color3: 'accent',
      glow: 0, p: { ...p, pass: 0, painted: fx.recoloured('towers') ? 1 : 0 } });
    fx.shape(reactorDistrict, { ...frame, name: 'windows', color: 'accent', color2: 'primary', color3: 'secondary',
      glow: 0.22, p: { ...p, pass: 1 } });
    fx.shape(reactorDistrict, { ...frame, name: 'cores', color: 'primary', color2: 'accent', color3: 'core',
      glow: 0.55, p: { ...p, pass: 2 } });
    fx.sound('rise', { volume: 0.12 });
  },
});
