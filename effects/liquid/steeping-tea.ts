import { defineEffect, ease, keys } from '../../core/index.ts';
import { infusion, sachet } from '../../shapes/steeping-tea.ts';

export default defineEffect({
  id: 'liquid.steeping-tea',
  title: 'Steeping tea colour cloud',
  category: 'liquid',
  use: 'Place at the bottom seam of a tea bag as it touches hot water to let colour unfurl through the cup.',
  find: {
    en: ['steeping tea colour cloud', 'tea bag dye spreading in water', 'brewing tea', 'tea infusion', 'tannin diffusion', 'tea color plume'],
    zh: ['泡茶茶色扩散', '茶包浸泡', '茶汤晕染', '茶水中的色雾', '茶叶冲泡'],
  },
  events: ['water.splash'],
  timing: 'once', duration: 3.2,
  center: [0, -0.61], extent: 1.53, extentMax: 1.97,
  kind: 'vapour', objects: ['teaBag'],
  params: {
    depth: { default: 1.26, min: 0.95, max: 1.5, about: 'How far the infusion spreads from the seam.' },
    spread: { default: 1, min: 0.68, max: 1.17, about: 'Width of the spreading front relative to its depth.' },
    curl: { default: 1, min: 0.46, max: 1.38, about: 'How tightly the two sides of the cloud turn back into the stream.' },
    steep: { default: 1.5, min: 0.85, max: 2.3, about: 'How quickly the first wash reaches its full depth.' },
    bagSize: { default: 0.42, min: 0.29, max: 0.51, about: 'Size of the folded tea sachet above the plume.' },
    leaves: { default: 13, min: 4, max: 24, about: 'Number of fine tea fragments released through the paper.' },
  },
  variants: {
    blackTea: { about: 'A long amber plume with dark, tightly folded eddies for strong black tea.',
      colors: ['#c4641e', '#682608', '#ffb84a'], params: { curl: 1.3, depth: 1.46, spread: 0.86, leaves: 19 } },
    greenTea: { about: 'A broad, pale green wash that opens slowly with only a few leaf specks.',
      colors: ['#93b543', '#496325', '#e5ec83'], params: { spread: 1.15, steep: 0.95, curl: 0.6, leaves: 5 }, speed: 0.76 },
    hibiscus: { about: 'A quick crimson bloom of loose hibiscus with no paper bag.',
      colors: ['#df2456', '#831345', '#ff9486'], parts: { teaBag: { off: true } },
      params: { depth: 1.08, leaves: 22, steep: 2.2 }, speed: 1.22 },
  },
  build(fx) {
    const { depth, spread, curl, steep, bagSize, leaves } = fx.p as Record<'depth' | 'spread' | 'curl' | 'steep' | 'bagSize' | 'leaves', number>;
    const phase = fx.rand.next() * Math.PI * 2;
    const k = Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const tilt = (fx.rand.next() - 0.5) * 0.34;
    // Both washes start at the same seam. The second is still arriving as the first disperses.
    for (let i = 0; i < 2; i++) {
      const reach = (u: number) => depth * k * (i ? 0.71 : 1) * (1 - (1 - u) ** (steep * 1.6));
      fx.shape(infusion, {
        name: i ? 'tendrils' : 'cloud', at: i ? 0.42 : 0, dur: i ? 2.69 : 3.04,
        size: reach, pos: u => [(i ? 0.075 : -0.025) * reach(u), -0.64 * reach(u) + 0.05 * bagSize],
        color: i ? 'accent' : 'primary', color2: i ? 'primary' : 'secondary', color3: i ? 'secondary' : 'accent',
        alpha: flat ? 1 : keys([0, 0.42], [0.26, i ? 0.76 : 0.96], [0.62, 0.74], [1, 0]), glow: 0,
        p: { phase: phase + 2.9*i, curl, breadth: spread * (i ? 0.83 : 1), age: u => u,
          fade: u => ease.inOut(Math.max(0, (u - 0.56) / 0.44)) * (flat ? 1.24 : 1) },
      });
    }
    fx.sprites({
      name: 'leafDust', sprite: 'mote', count: leaves * fx.intensity, emit: 1.23, life: [1.01, 1.75],
      from: { shape: 'disc', r: bagSize * 0.28 }, speed: [0.09, 0.37], gravity: 1.35 * depth, drag: 1.55,
      size: [0.021, 0.052], aspect: [1, 1.9], sizeOver: keys([0, 0], [0.19, 1], [0.6, 0.82], [1, 0]),
      color: ['secondary', 'primary', 'accent'], glow: 0,
    });
    const lift = keys([0, 0], [0.08, 1], [0.66, 1], [0.85, 0]);
    fx.shape(sachet, {
      name: 'teaBag', dur: 3.1, size: u => bagSize * k * lift(u),
      pos: u => [0, bagSize * k * 0.78 * lift(u)], rot: u => tilt + 0.065 * Math.sin(phase + 5*u),
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { wet: u => ease.outCubic(u), phase },
    });
    fx.sound('pop', { at: 0.08, pitch: 0.72, volume: 0.17 });
  },
});
