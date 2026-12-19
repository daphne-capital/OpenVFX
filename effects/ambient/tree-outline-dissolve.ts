import { defineEffect, fade, keys, TAU } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { oakTrace } from '../../shapes/oak-trace.ts';

// Release sites in the drawing's coordinates, running down the canopy, forks and roots.
const sites = [
  [0.23, 0.68], [0.5, 0.51], [0.05, 0.84], [0.71, 0.38], [-0.22, 0.79],
  [0.25, 0.36], [0.78, 0.11], [-0.43, 0.69], [0.51, 0.12], [-0.04, 0.4],
  [0.45, -0.14], [-0.62, 0.48], [0.03, 0.12], [-0.32, 0.28], [-0.74, 0.26],
  [-0.45, 0.18], [-0.01, -0.13], [-0.66, -0.06], [-0.04, -0.33], [0.06, -0.51],
  [-0.09, -0.59], [0.23, -0.75], [0.01, -0.75], [-0.26, -0.77],
] as const;

export default defineEffect({
  id: 'ambient.tree-outline-dissolve',
  title: 'Tree outline dissolve',
  category: 'ambient',
  use: 'Place at the roots when an enchanted tree vanishes, leaving its outline to crumble from crown to roots.',
  find: {
    en: ['tree outline dissolve', 'fading oak contour', 'tree disintegrates into leaves', 'vanishing tree silhouette'],
    zh: ['树木轮廓消散', '橡树化为碎片', '树影消失', '树冠溶解'],
  },
  events: ['spell.cast'], timing: 'once', duration: 2.2, elemental: true,
  extent: 2.6, extentMax: 3.55, center: [0, 1.8], kind: 'peel', objects: ['tree'],
  params: {
    height: { default: 3.55, min: 2.7, max: 4.12, about: 'Height of the tree from root flare to crown.' },
    spread: { default: 1, min: 0.69, max: 1.24, about: 'Horizontal spread of the boughs and crown.' },
    stroke: { default: 0.031, min: 0.022, max: 0.047, about: 'Weight of the lines around the branches.' },
    fringe: { default: 1.12, min: 0.67, max: 1.65, about: 'Thickness of the outer leaf contour relative to the wood.' },
    grain: { default: 15, min: 6, max: 29, about: 'Number of ragged bites along the erasing edge.' },
    hold: { default: 0.34, min: 0.11, max: 0.74, about: 'Seconds the full drawing holds before the crown breaks.' },
    flakes: { default: 92, min: 36, max: 155, about: 'Number of tumbling leaf fragments freed by the cut.' },
    drift: { default: 1.1, min: 0.38, max: 1.85, about: 'Sideways speed of the released pieces.' },
    paper: { default: 0, min: 0, max: 1, about: 'Size of the backlit paper disc and its two small trees, 0 for none.' },
  },
  variants: {
    backlitPaper: {
      about: 'Three fine sepia tree outlines stand against a warm paper lantern before the paper clears.',
      colors: ['#692f26', '#321829', '#b45126', '#fff1bf'],
      parts: { lantern: { colors: ['#ffb347', '#fff3c3'], blend: 'normal' }, tree: { blend: 'normal' } },
      params: { paper: 1, stroke: 0.025, spread: 1.12, height: 3.12, hold: 0.73, flakes: 38, drift: 0.46 },
    },
    autumn: {
      about: 'A broad copper crown breaks into a dense gust of large tumbling leaves.',
      colors: ['#ee612a', '#9c3344', '#ffcb4a'], params: { spread: 1.2, fringe: 1.6, flakes: 150, drift: 1.73, grain: 7 },
    },
    frostSapling: {
      about: 'A narrow ice-blue sapling loses its fine outline in a quick flurry of frost.',
      colors: ['#8bdeff', '#6174da', '#eaffff'], speed: 1.3,
      params: { height: 2.8, spread: 0.72, stroke: 0.026, hold: 0.12, grain: 28, flakes: 52 },
    },
  },
  build(fx) {
    const { height, spread, stroke, fringe, grain, hold, flakes, drift, paper } = fx.p as Record<
      'height' | 'spread' | 'stroke' | 'fringe' | 'grain' | 'hold' | 'flakes' | 'drift' | 'paper', number>;
    const h = height / 1.67;
    const w = h * spread * (1 - 0.38 * paper);
    const bend = fx.rand.range(-0.081, 0.081);
    const duration = 1.74;
    const motion = fx.reduced ? 0.28 : 1;
    const cut = keys([0, 1.42], [hold / duration, 1.18], [1, -1.31]);
    const weight = keys([0, 0.78], [0.08, 1], [0.89, 1], [1, 0]);
    if (paper > 0) {
      fx.shape(disc, {
        name: 'lantern', dur: duration, pos: [0, h*0.83], size: h*1.22*paper,
        color: 'primary', color2: 'secondary', glow: 0.04,
        p: { radius: keys([0, 0.79], [0.06, 0.93], [0.29 + hold*0.36, 0.93], [0.96, 0]), hole: -0.1, bloom: 0.28 },
      });
    }
    const copies = paper > 0 ? [-1, 1, 0] : [0];
    for (const side of copies) {
      const scale = side === 0 ? 1 : paper * (0.41 + side*0.055);
      fx.shape(oakTrace, {
        name: 'tree', dur: duration*(side === 0 ? 1 : 0.77), size: [w*scale, h*scale],
        pos: [side*h*0.68*paper, side === 0 ? h*0.8 : h*(0.65 + side*0.04)],
        color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.19*(1-paper),
        p: { width: u => stroke*weight(u)*(side === 0 ? 1 : 1.92), cut, grain, bend: bend + side*0.045, crown: fringe, paper },
      });
    }
    // The diagonal through each release site reaches it when cut = y + 0.48*x.
    for (let i = 0; i < sites.length; i++) {
      const [x, y] = sites[i]!;
      const px = x + bend*(y + 0.8)*0.55;
      const t = (1.18 - y - 0.48*px) / 2.49;
      const at = hold + (duration - hold) * t;
      const life = Math.min(0.61, 2.08 - at);
      const dust = i % 3 === 1;
      const count = flakes*fx.intensity / sites.length;
      fx.sprites({
        name: dust ? 'pollen' : 'leafBits', sprite: dust ? 'mote' : 'shard',
        from: { shape: 'disc', at: [w*px, h*(y+0.8)], r: h*0.047 },
        at: at-0.047, emit: 0.094, count: Math.round((i+1)*count) - Math.round(i*count),
        life: [life*0.51, life], speed: [0.24*drift*motion, drift*motion], dir: 0, spread: 2.35,
        gravity: (dust ? -2.85 : 2.24)*motion, drag: 1.25, spin: [-6*motion, 6*motion], rot: [0, TAU],
        size: dust ? [0.058, 0.095] : [0.055, 0.104], aspect: dust ? 1 : [1.12, 1.91],
        sizeOver: keys([0, 0.32], [0.15, 1], [0.54, 0.84], [1, 0]), alphaOver: fade(0.06, 0.27),
        color: dust ? ['core', 'accent', 'primary'] : ['accent', 'primary', 'secondary'], glow: dust ? 0.71 : 0.25,
      });
    }
    fx.sound('sweep', { at: hold, pitch: 1.33, volume: 0.22 });
    fx.sound('sparkle', { at: hold + 0.32, pitch: 0.86, volume: 0.17 });
  },
});
