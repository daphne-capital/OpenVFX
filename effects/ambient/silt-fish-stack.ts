import { defineEffect, fade, keys, type Fx } from '../../core/index.ts';
import { riverPerch, riverSilt } from '../../shapes/silt-fish-stack.ts';

type Knob = 'count' | 'length' | 'spacing' | 'drift' | 'depth' | 'haze' | 'grains' | 'current';
const tau = 2 * Math.PI;

function school(calm: boolean) {
  return function build(fx: Fx<Knob>) {
    const { count, length, spacing, drift, depth, haze, grains, current } = fx.p as Record<Knob, number>;
    const k = Math.sqrt(fx.intensity);
    const n = Math.max(2, Math.min(6, Math.round(count * k)));
    const step = spacing * Math.min(1, 4 / n);
    const reach = step * (n - 1) / 2;
    const phase = fx.rand.range(0, tau);
    const motion = calm ? 0.18 : 1;
    const tint = fx.recoloured('haze');
    const settle = { size: keys([0, 1], [0.42, 0.93], [0.83, 0], [1, 0]) };
    fx.shape(riverSilt, {
      name: 'haze', size: [k * haze, k * (reach + 1.03)], close: settle,
      color: tint ? 'primary' : 'gold', color2: tint ? 'secondary' : 'gold', color3: tint ? 'accent' : 'gold',
      glow: 0, p: {
        drift: u => motion * 0.64 * Math.sin(tau*u + phase),
        swell: u => motion * 0.44 * Math.cos(tau*u + phase), turbidity: 1,
      },
    });
    for (let i = 0; i < n; i++) {
      const lane = i - (n-1)/2;
      const offset = phase + i*1.49 + fx.rand.range(-0.4,0.4);
      const shift = (i%2 ? 1 : -1) * fx.rand.range(0.08,0.24);
      const span = k * Math.min(length, step * 1.35 / depth) * (1 - 0.14*Math.abs(lane)/n) * fx.rand.range(0.91,1.05);
      const beat = (u: number) => motion * Math.sin(tau*(calm ? 1 : 5)*u + offset);
      const roll = (u: number) => motion * Math.sin(tau*u + offset);
      fx.shape(riverPerch, {
        name: 'fish', size: [span, span*0.49], close: { size: keys([0,1], [0.54+0.16*i/n,0], [1,0]) },
        pos: u => [k*(shift + drift*roll(u)), k*step*(lane + 0.082*motion*Math.cos(tau*2*u+offset))],
        rot: u => 0.054 * roll(u) + 0.025 * beat(u),
        color: i%2 ? 'accent' : 'primary', color2: 'secondary', color3: 'core',
        glow: 0, p: { beat, roll, depth },
      });
    }
    const speed = current * motion;
    fx.sprites({
      name: 'silt', sprite: 'mote', rate: grains * fx.intensity, life: [1.2, 2],
      from: { shape: 'box', w: haze*1.34*k, h: (reach+0.45)*1.8*k, at: [speed*0.7,0] },
      dir: Math.PI, spread: 0.27, speed: [speed*0.45,speed], gravity: 0.09*motion,
      size: [0.027,0.065], color: ['secondary','primary','accent'], alphaOver: fade(0.19,0.32),
      glow: 0.08, close: { size: keys([0,1],[0.32,0],[1,0]) },
    });
    fx.sound('whoosh', { loop: true, pitch: 0.56, volume: 0.095 });
  };
}

export default defineEffect({
  id: 'ambient.silt-fish-stack',
  title: 'Stacked fish in brown haze',
  category: 'ambient',
  use: 'Place in a muddy river or aquarium to show a vertical stack of striped fish holding station in drifting silt.',
  find: {
    en: ['stacked fish in brown haze', 'vertical school of fish', 'fish hovering in murky water', 'perch in muddy river', 'layered fish in silt'],
    zh: ['棕色雾气中上下排列的鱼', '浑水中的鱼群', '纵向排列的鲈鱼', '泥沙中的游鱼'],
  },
  events: ['ambient.dust'], timing: 'loop', duration: 4, release: 0.84,
  extent: 2.85, extentMax: 3.6, kind: 'flock', objects: ['fish'],
  params: {
    count: { default: 4, min: 2, max: 6, about: 'Number of fish holding one above another.' },
    length: { default: 1.19, min: 0.8, max: 1.42, about: 'Half length of each fish where vertical clearance allows.' },
    spacing: { default: 0.92, min: 0.73, max: 1.16, about: 'Vertical separation of the rows in a four-fish school.' },
    drift: { default: 0.32, min: 0.09, max: 0.58, about: 'How far the fish ease forward and back in the current.' },
    depth: { default: 1, min: 0.73, max: 1.17, about: 'Depth of the belly and height of the fins.' },
    haze: { default: 2.64, min: 1.85, max: 3.16, about: 'Half width of the brown cloud and its suspended sediment.' },
    grains: { default: 20, min: 8, max: 38, about: 'Grains of sediment crossing the fish each second.' },
    current: { default: 0.36, min: 0.14, max: 0.6, about: 'Speed of the passing silt in units per second.' },
  },
  variants: {
    shallows: { about: 'A pair of broad sunlit fish shelter in a small cloud of sand.', colors: ['#e79236','#793b28','#ffcb64','#fff3ce'], params: { count: 2, depth: 1.15, spacing: 1.14, haze: 1.97, grains: 10 } },
    fry: { about: 'A dense stack of tiny silver fry swims against a quick green current.', colors: ['#69aa9f','#244656','#c4e8c4','#faffdf'], params: { length: 0.82, count: 6, current: 0.56, depth: 0.77, drift: 0.5 }, speed: 1.26 },
    deepPool: { about: 'Three slow blue fish hover far apart in a dark pool with fine suspended grit.', colors: ['#488db3','#242650','#8584d5','#cbf7fc'], params: { spacing: 1.16, count: 3, length: 1.39, drift: 0.13, grains: 33 }, speed: 0.72 },
  },
  build: school(false), reduced: school(true),
});
