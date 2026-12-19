import { defineEffect, ease, clamp01 } from '../../core/index.ts';
import { longBone, pileSkull } from '../../shapes/bone-pile.ts';

// Centre, rest angle and half length. The pairs lean on each other, with two
// short bones across the foot to break up the longer diagonals behind them.
const heap = [
  [-0.49, 0.48, 0.74, 0.80], [0.44, 0.47, -0.58, 0.89],
  [-0.18, 0.46, -0.31, 0.78], [0.29, 0.37, 0.30, 0.80],
  [-0.64, 0.23, 0.18, 0.68], [0.61, 0.22, -0.15, 0.69],
  [-0.15, 0.21, -0.25, 0.76], [0.30, 0.23, 0.42, 0.65],
  [-0.73, 0.40, 0.65, 0.51], [0.70, 0.38, -0.61, 0.52],
  [-0.47, 0.14, -0.24, 0.48], [0.35, 0.16, 0.31, 0.43],
] as const;

function settleOut(t: number): number {
  const u = clamp01((t - 1.16) / 0.49);
  return 1 - u*u*(3 - 2*u);
}

function scaleAt(t: number, at: number): number {
  return ease.outCubic(clamp01(t / 0.17)) * settleOut(t + at);
}

export default defineEffect({
  id: 'death.bone-pile', title: 'Bone pile', category: 'death',
  use: 'Play at the feet of a defeated skeleton as loose bones clatter into a heap under a cracked skull.',
  find: {
    en: ['bone pile', 'pile of bones', 'heap of loose bones', 'skeletal remains', 'skull and bones', 'skeleton collapse', 'clattering bones'],
    zh: ['骨堆', '白骨堆', '一堆骨头', '骷髅散架', '骸骨', '头骨和散骨'],
  },
  events: ['death.enemy'], kind: 'debris', objects: [], timing: 'once',
  duration: 1.8, center: [0, 0.56], extent: 1.52, extentMax: 1.97,
  params: {
    count: { default: 10, min: 6, max: 12, about: 'Number of long bones in the heap.' },
    spread: { default: 1, min: 0.75, max: 1.32, about: 'Horizontal spacing between the ends of the heap.' },
    length: { default: 1, min: 0.82, max: 1.19, about: 'Length of the individual shafts.' },
    thickness: { default: 1, min: 0.8, max: 1.35, about: 'Thickness of the shafts and joint ends.' },
    skull: { default: 0.55, min: 0.38, max: 0.72, about: 'Size of the skull resting above the bones.' },
    tumble: { default: 0.85, min: 0.25, max: 1.4, about: 'Angle in radians the bones turn through as they fan out.' },
    stagger: { default: 0.29, min: 0.16, max: 0.46, about: 'Seconds between the first and last bone landing.' },
    chips: { default: 14, min: 5, max: 28, about: 'Number of small bone splinters kicked out at contact.' },
  },
  variants: {
    ossuary: { about: 'A dense mound of aged ivory bones for a crypt.', colors: ['#e6c898', '#705343', '#fff3c8', '#fffce8'], params: { count: 12, thickness: 1.26, spread: 0.87, skull: 0.66 } },
    scattered: { about: 'A few thin bones spread wide with a shower of chips.', params: { count: 6, spread: 1.31, thickness: 0.84, tumble: 1.32, chips: 26, skull: 0.42 } },
    cursed: { about: 'A large green skull twists slowly into a tangle of violet bones.', colors: ['#96ffc6', '#533891', '#ac89fb', '#eaffbb'], speed: 0.8, params: { skull: 0.72, stagger: 0.45, length: 0.85 } },
  },
  build(fx) {
    const { count, spread, length, thickness, skull, tumble, stagger, chips } = fx.p as Record<
      'count' | 'spread' | 'length' | 'thickness' | 'skull' | 'tumble' | 'stagger' | 'chips', number>;
    const k = Math.sqrt(fx.intensity);
    const motion = fx.reduced ? 0.08 : 1;
    const n = Math.round(count);
    for (let i = 0; i < n; i++) {
      const [x, y, angle, half] = heap[i]!;
      const back = i < 4;
      const at = stagger * i / (n - 1);
      const dur = 1.78 - at;
      const close = (u: number) => settleOut(u*dur + at);
      const rest = angle + fx.rand.range(-0.10, 0.10);
      const reach = half * k * fx.rand.range(0.93, 1.07);
      const turn = Math.sign(x) * tumble * motion * fx.rand.range(0.65, 1.08);
      const slide = (u: number) => (1 - ease.outCubic(clamp01(u*dur/0.32)));
      const size = (u: number) => reach * scaleAt(u*dur, at);
      fx.shape(longBone, {
        name: back ? 'backBones' : 'looseBones', at, dur,
        pos: u => [x*k*spread*(1 - motion*0.82*slide(u))*close(u), y*k*close(u)],
        rot: u => rest + turn*(slide(u) - 0.09*Math.sin(23*u*dur)*Math.exp(-6*u*dur)),
        size: [u => 1.24*length*size(u), u => 0.32*1.56*thickness*size(u)],
        color: back ? 'accent' : i % 3 ? 'core' : 'primary', color2: 'secondary', color3: back ? 'primary' : 'core',
        p: { bow: fx.rand.range(-0.18, 0.18) }, glow: 0,
      });
    }
    const at = stagger * 0.81;
    const dur = 1.78 - at;
    const lean = fx.rand.range(-0.38, -0.14);
    const side = fx.rand.range(-0.18, 0.05);
    fx.shape(pileSkull, {
      name: 'skull', at, dur,
      pos: u => [side*k*settleOut(u*dur+at), (0.31 + 0.68*skull)*k*settleOut(u*dur+at)],
      size: u => skull*k*scaleAt(u*dur, at),
      rot: u => lean + motion*tumble*0.72*Math.cos(15*u*dur)*Math.exp(-5.6*u*dur),
      color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
    });
    fx.sprites({
      name: 'chips', at: 0.11, emit: stagger, count: chips*fx.intensity, sprite: 'shard',
      from: { shape: 'box', w: 1.05*spread*k, h: 0.14*k, at: [0, 0.19*k] },
      dir: Math.PI/2, spread: 2.7, life: [0.27, 0.52], speed: [1.1*k, 2.85*k], gravity: 7*k, drag: 1.2,
      spin: [-9, 9], size: [0.04, 0.075], sizeOver: u => 1-u*u, color: ['core', 'accent', 'secondary'], glow: 0,
    });
    fx.sound('hit', { at: 0.09, pitch: 1.42, volume: 0.37 });
    fx.sound('hit', { at: at + 0.13, pitch: 0.87, volume: 0.51 });
  },
});
