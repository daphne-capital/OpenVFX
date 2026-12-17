import { clamp01, defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { marketBooth, marketLane, marketWagon } from '../../shapes/market-cart.ts';

type Param = 'size' | 'reach' | 'slant' | 'load' | 'distance' | 'pace' | 'stripes' | 'stones' | 'count' | 'canal';

function crossing(fx: Fx<Param>, calm: boolean) {
  const { size, reach, slant, load, distance, pace, stripes, stones, count, canal } = fx.p;
  const n = Math.round(count);
  const water = Math.round(canal);
  const k = Math.sqrt(fx.intensity);
  const phase = fx.rand.angle();
  const reveal = (u: number) => k * ease.out(clamp01(u / 0.16)) * ease.out(clamp01((0.97-u) / 0.19));
  const sway = (u: number) => phase + u * (calm ? 0.8 : 5);
  fx.shape(marketLane, {
    name: 'lane', dur: fx.duration, pos: u => [0, -0.65 * reveal(u)],
    size: [u => 3.2 * reveal(u), u => 1.2 * reveal(u)],
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    p: { water, stones: Math.round(stones), drift: sway },
  });
  for (const side of [-1, 1]) {
    fx.shape(marketBooth, {
      name: 'stalls', dur: fx.duration, pos: u => [side * 1.68 * reveal(u), 1.43 * reveal(u)],
      size: [u => 1.42 * reveal(u), u => 1.23 * reveal(u)],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { stripes: Math.round(stripes), flip: (side + 1) / 2 },
    });
  }
  const scale = size * (n === 1 ? 1 : 0.74);
  const travel = (u: number) => {
    const t = clamp01(0.5 + (u - 0.49) / pace);
    return (t + ease.inOut(t) - 1) * distance * (calm ? 0.18 : 1) * (n === 1 ? 1 : 0.62);
  };
  for (let i = 0; i < n; i++) {
    const x = (u: number) => travel(u) + (i - (n - 1) / 2) * scale * 2.36;
    const base = (u: number) => (water ? 0.15 : -0.03) + 0.018 * Math.sin(12 * x(u) + phase);
    const turn = (u: number) => phase + x(u) / (scale * 0.27);
    for (const cast of [1, 0]) {
      const lean = cast ? slant * (1 - water) : 0;
      const height = cast ? -reach : 1;
      const name = cast ? 'shadow' : 'cart';
      fx.shape(marketWagon, {
        name, dur: fx.duration, rot: cast * Math.PI,
        pos: u => [(x(u) + 0.88 * lean * scale) * reveal(u), (base(u) + 0.88 * height * scale) * reveal(u)],
        size: [u => 1.42 * scale * reveal(u), u => 1.04 * scale * Math.abs(height) * reveal(u)],
        color: 'primary', color2: 'secondary', color3: 'accent', glow: water && !cast ? 0.72 : 0,
        p: { cast, lean, turn, load, sheen: water, shade: fx.recoloured(name) ? 0.65 : 0.18, ripple: sway },
      });
    }
  }
  for (const beat of [-0.22, 0, 0.22]) {
    fx.sound('hit', { at: (0.49 + pace * beat) * fx.duration, volume: 0.09, pitch: beat === 0 ? 0.68 : 0.54 });
  }
}

export default defineEffect({
  id: 'shadow.market-cart',
  title: 'Cart shadow crossing a market',
  category: 'shadow',
  kind: 'shadow',
  objects: ['lane', 'stalls', 'cart'],
  use: 'Place at the middle of a market lane for a loaded cart rolling past the stalls and casting a long wheeled shadow.',
  find: {
    en: ['cart shadow crossing market', 'handcart passing fruit stalls', 'wagon shadow on cobbles', 'moving market cart silhouette'],
    zh: ['穿过集市的推车影子', '手推车经过水果摊', '石板路上的车影', '货车投影'],
  },
  events: ['checkpoint'],
  timing: 'once',
  duration: 3.2,
  extent: 3.3,
  extentMax: 4.2,
  params: {
    size: { default: 1, min: 0.78, max: 1.16, about: 'Size of each handcart and its projected silhouette.' },
    reach: { default: 1.07, min: 0.56, max: 1.32, about: 'Length of the shadow relative to its caster.' },
    slant: { default: -0.32, min: -0.5, max: 0.46, about: 'Sideways projection per unit of height in sunlight.' },
    load: { default: 1, min: 0.52, max: 1.27, about: 'Height of the tied sacks above the rim.' },
    distance: { default: 1.8, min: 1.1, max: 2.1, about: 'Half the rolling distance across the lane.' },
    pace: { default: 0.86, min: 0.55, max: 1, about: 'Fraction of the play taken to cross the lane.' },
    stripes: { default: 7, min: 4, max: 10, about: 'Number of scallops across each awning.' },
    stones: { default: 8, min: 5, max: 13, about: 'Number of paving blocks across the street or bridge.' },
    count: { default: 1, min: 1, max: 2, about: 'Number of carts crossing in line.' },
    canal: { default: 0, min: 0, max: 1, about: 'Switch to a canal bridge and luminous reflections at one, or dry pavement at zero.' },
  },
  variants: {
    canalLights: {
      about: 'Two luminous carts roll over a canal bridge with rippling gold reflections below.',
      colors: ['#2794d1', '#21305e', '#79e9ea'], params: { canal: 1, count: 2, reach: 1.28 },
      parts: { stalls: { off: true }, cart: { colors: ['#ff9948', '#ae5021', '#fff9a3'] }, shadow: { colors: ['#ffc349', '#9c5519', '#ffed85'] } },
    },
    lowSun: {
      about: 'A slow, heavily loaded cart casts a long eastward shadow in the evening market.',
      colors: ['#e48a53', '#583d68', '#ffdc8a'], speed: 0.72, params: { slant: 0.44, reach: 1.29, load: 1.2, stripes: 5 },
    },
    express: {
      about: 'Two small delivery carts hurry past narrow green awnings at midday.',
      colors: ['#2db896', '#224865', '#ffda81'], speed: 1.35, params: { count: 2, reach: 0.63, pace: 0.68, stripes: 10 },
    },
  },
  build(fx) { crossing(fx, false); },
  reduced(fx) { crossing(fx, true); },
});
