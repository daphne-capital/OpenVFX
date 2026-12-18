import { defineEffect, keys, TAU } from '../../core/index.ts';
import { mintFoam } from '../../shapes/mint-foam-cloud.ts';

// Back ridge, front cushions and the smaller curls at the tips, in painting order.
const cells = [
  [-0.18, 0.23, 0.59], [0.46, 0.12, 0.47], [-0.71, 0.03, 0.39],
  [0.97, -0.12, 0.26], [-1.02, -0.17, 0.23], [0.67, -0.17, 0.37],
  [-0.53, -0.19, 0.38], [0.06, -0.13, 0.48], [-0.25, -0.33, 0.20],
  [0.39, -0.35, 0.17], [-0.83, 0.30, 0.13], [0.75, 0.24, 0.155],
] as const;

export default defineEffect({
  id: 'ambient.mint-foam-cloud',
  title: 'Floating mint foam cloud',
  category: 'ambient',
  use: 'Place at the centre of a hovering tuft of mint froth above a spring or a bubbling potion.',
  find: {
    en: ['floating mint foam cloud', 'hovering seafoam', 'bobbing soap suds', 'mint green froth', 'floating bubble cluster'],
    zh: ['漂浮的薄荷泡沫云', '悬浮泡泡团', '薄荷绿泡沫', '肥皂泡云', '飘浮的海沫'],
  },
  events: ['ambient.dust'],
  timing: 'loop', duration: 3, release: 0.62, attack: 0.24,
  extent: 1.62, extentMax: 2.16, center: [0, 0.15],
  kind: 'bubbles', objects: [],
  params: {
    spread: { default: 1, min: 0.74, max: 1.28, about: 'How far the foam spreads on either side.' },
    puff: { default: 1, min: 0.85, max: 1.26, about: 'Fullness of each overlapping cushion.' },
    bob: { default: 0.17, min: 0.04, max: 0.37, about: 'Vertical travel on each slow bob.' },
    froth: { default: 1, min: 0.52, max: 1.38, about: 'Size of the small trapped cells along each lip.' },
    shine: { default: 1, min: 0.52, max: 1.48, about: 'Breadth of the reflected crescents.' },
    rate: { default: 8, min: 3, max: 15, about: 'Loose bubbles peeling off per second.' },
    lift: { default: 1.05, min: 0.58, max: 1.48, about: 'Buoyancy of loose bubbles above the foam.' },
    bubbleSize: { default: 0.123, min: 0.078, max: 0.165, about: 'Radius of the largest escaping bubble.' },
  },
  variants: {
    whipped: { about: 'A tall, tightly whipped cap for a sweet drink.', colors: ['#ffb4cd', '#cb518d', '#fff3ce'], params: { spread: 0.76, puff: 1.25, froth: 1.32, rate: 4 }, speed: 0.8 },
    seaSpray: { about: 'A wide raft of blue foam shedding fine spray above a wave.', colors: ['#55dcf0', '#2362a3', '#e4fff9'], params: { spread: 1.23, rate: 15, lift: 1.4, bubbleSize: 0.081 }, stretch: [1, 0.78] },
    soda: { about: 'A fizzy lime puff with large bubbles for a freshly opened flask.', colors: ['#d1f963', '#329f70', '#fff59e'], params: { bubbleSize: 0.135, bob: 0.35, rate: 12, shine: 1.38 }, scale: 0.72, speed: 1.25 },
  },
  build(fx) {
    const { spread, puff, bob, froth, shine, rate, lift, bubbleSize } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.range(0, TAU);
    for (const [i, [x, y, radius]] of cells.entries()) {
      const name = i < 5 ? 'ridge' : i < 8 ? 'cushions' : 'pearls';
      const painted = fx.recoloured(name);
      const offset = fx.rand.range(0, TAU);
      const swell = fx.rand.range(0.95, 1.05) * radius * puff * k;
      const end = 0.81 - Math.abs(x) * 0.26 - (i >= 8 ? 0.21 : 0);
      fx.shape(mintFoam, {
        name,
        pos: (u) => [
          k * (x * spread + 0.085 * Math.sin(TAU * u + phase) + 0.031 * Math.sin(TAU * u + offset)),
          k * (y * puff + bob * Math.sin(TAU * u + phase + 0.38 * x) + 0.032 * Math.cos(2 * TAU * u + offset)),
        ],
        size: (u) => swell * (1 + 0.059 * Math.sin(2 * TAU * u + offset)) / 0.79,
        color: painted ? 'primary' : 'good', color2: painted ? 'secondary' : fx.look.solid > 0 ? 'good' : 'primary',
        color3: painted ? 'accent' : 'core', glow: 0,
        p: { froth, shine, side: x < 0 ? -1 : 1 },
        close: { size: keys([0, 1], [end * 0.3, 1.055], [end, 0]) },
      });
    }
    fx.sprites({
      name: 'fizz', sprite: fx.look.solid > 0 ? 'disc' : 'ring', from: { shape: 'box', w: 2.18 * spread * k, h: 0.38 * puff * k, at: [0, 0.47 * k] },
      rate: rate * fx.intensity, life: [0.86, 1.5], gravity: -lift * k, speed: [0.04, 0.18], drag: 0.45,
      size: [0.55 * bubbleSize * k, bubbleSize * k], sizeOver: keys([0, 0], [0.27, 1], [0.78, 0.88], [0.91, 1.08], [1, 0]),
      color: fx.recoloured('fizz') ? ['primary', 'accent', 'secondary'] : ['good', 'core', 'good'], glow: 0.18,
      close: { size: keys([0, 1], [0.36, 0]) },
    });
    fx.sound('rise', { volume: 0.09, pitch: 0.84, loop: true });
    fx.sound('pop', { when: 'stop', volume: 0.26, pitch: 1.25 });
  },
});
