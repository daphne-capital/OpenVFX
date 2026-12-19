import { defineEffect, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { tuftedCushion } from '../../shapes/tufted-cushion.ts';
import { disc } from '../../shapes/basic.ts';

type Control = 'pair' | 'width' | 'loft' | 'squash' | 'bounce' | 'puffs' | 'dustSize' | 'throw';

function play(fx: Fx<Control>, calm: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const pair = p.pair >= 0.5;
  const size = k * p.width * (pair ? 1 : 1.32);
  const motion = calm ? 0.18 : 1;
  const arc = (t: number) => t > 0 && t < 1 ? 4 * t * (1 - t) : 0;
  const end = keys([0, 1], [0.77, 1], [0.88, 0.78], [0.96, 0], [1, 0]);
  for (const side of pair ? [-1, 1] : [0]) {
    const right = side === 1;
    const delay = right ? 0.075 : 0;
    const foot = side * 0.91 * size;
    const w = size * (right ? 0.91 : 1);
    const h = w * p.loft;
    const tilt = (side || -1) * (0.22 + 0.16 * fx.rand.next());
    const flight = (u: number) => arc((u - 0.1) / 0.36) + 0.24 * arc((u - 0.54) / 0.17);
    const lift = (u: number) => motion * k * p.bounce * flight(u) * (right ? 0.73 : 1);
    const squeeze = keys([0, 0.76], [0.045, 1], [0.12, -0.31], [0.26, 0], [0.46, 0],
      [0.5, 0.72], [0.56, -0.19], [0.64, 0], [0.71, 0], [0.74, 0.26], [0.8, -0.08], [0.85, 0]);
    const pressure = (u: number) => squeeze(u) * p.squash * (calm ? 0.54 : 1);
    const height = (u: number) => h * end(u) * (1 - pressure(u));
    const dur = 1.32;
    fx.shape(disc, {
      name: 'shadow', at: delay, dur, pos: [foot, 0], color: 'secondary', color2: 'secondary',
      size: [u => 0.87 * w * end(u) * (1 - 0.42 * flight(u) * motion), u => 0.085 * w * end(u)],
      alpha: fx.look.solid ? 1 : 0.42, glow: 0, p: { radius: 0.83, hole: -0.1 },
    });
    fx.shape(tuftedCushion, {
      name: 'cushions', at: delay, dur,
      pos: u => [foot + tilt * lift(u) * 0.28, height(u) * 0.81 + lift(u)],
      size: [u => w * end(u) * (1 + 0.3 * pressure(u)), height],
      rot: u => tilt * motion * flight(u) * (1 - 2.7 * u),
      color: right ? 'accent' : 'primary', color2: 'secondary', color3: right ? 'primary' : 'accent',
      glow: 0, p: { fullness: u => 1 + 0.34 * pressure(u) },
    });
    for (const landing of [false, true]) {
      const at = delay + (landing ? 0.46 * dur : 0);
      const impact = landing ? 0.76 : 1;
      fx.sound('hit', { at, volume: 0.23 * impact, pitch: right ? 0.84 : 0.66 });
      for (const dir of [-1, 1]) {
        const inside = pair && dir !== side;
        const dust = p.dustSize * k * impact * (fx.look.solid ? 1 : 1.42) * (inside ? 0.72 : 1);
        const speed = p.throw * k * impact * (calm ? 0.42 : 1);
        fx.sprites({
          name: 'dust', at, sprite: 'puff', emit: 0.064, count: p.puffs * fx.intensity * impact,
          from: { shape: 'disc', r: w * 0.08, at: [foot + dir * 0.5 * w, 0.09 * w] },
          life: [0.29, 0.49], dir: dir > 0 ? 0.28 : Math.PI - 0.28, spread: 0.54,
          speed: [speed * 0.34, speed], drag: 4.6, gravity: -2.4 * k,
          size: [0.57 * dust, dust], rot: [0, 6.28], spin: [-2, 2],
          sizeOver: keys([0, 0.32], [0.26, 1], [0.66, 0.95], [1, 0]),
          color: ['accent', 'core', 'secondary'], glow: 0.06, alphaOver: fade(0.07, 0.55),
        });
      }
    }
  }
  fx.sound('pop', { at: 0.14, volume: 0.24, pitch: 0.79 });
}

export default defineEffect({
  id: 'impact.bouncing-cushions',
  title: 'Bouncing cushions',
  category: 'impact',
  use: 'Place at the seat or floor where a landing squashes the cushions and sends dust puffing out.',
  find: {
    en: ['bouncing cushions with dust puff', 'pillows spring up', 'sofa cushion bounce', 'squashed cushion bouncing back'],
    zh: ['坐垫弹起扬尘', '枕头弹跳', '沙发垫回弹'],
  },
  events: ['land', 'hit.light'],
  timing: 'once',
  duration: 1.5,
  center: [0, 0.87],
  extent: 2.38,
  extentMax: 3.04,
  kind: 'jolt',
  objects: ['cushions'],
  params: {
    pair: { default: 1, min: 0, max: 1, about: 'Use a pair at 0.5 and above or a single larger cushion below that.' },
    width: { default: 1, min: 0.76, max: 1.19, about: 'Half width of each cushion before compression.' },
    loft: { default: 0.62, min: 0.42, max: 0.81, about: 'Thickness of the filling relative to the width.' },
    squash: { default: 0.56, min: 0.24, max: 0.76, about: 'Fraction of the thickness lost on impact.' },
    bounce: { default: 1.14, min: 0.19, max: 1.7, about: 'Height of the first leap in units.' },
    puffs: { default: 5, min: 2, max: 10, about: 'Dust clouds escaping on each side of a cushion.' },
    dustSize: { default: 0.34, min: 0.14, max: 0.47, about: 'Radius of the largest dust puffs.' },
    throw: { default: 3.65, min: 1.8, max: 5.4, about: 'Outward speed of the escaping dust.' },
  },
  variants: {
    springBack: {
      about: 'One flattened seat cushion springs back into shape with a small wobble.',
      params: { pair: 0, squash: 0.75, bounce: 0.2, loft: 0.74 }, parts: { dust: { off: true } },
    },
    slowRecovery: {
      about: 'A broad, pressed seat cushion slowly fills back out and settles with a soft wobble.',
      speed: 0.25, params: { pair: 0, width: 1.14, loft: 0.56, squash: 0.38, bounce: 0.19 },
      colors: ['#cc8256', '#6b3841', '#f5bc7b'],
      parts: { dust: { off: true }, cushions: { size: 1.25 } },
    },
    neonPiping: {
      about: 'Bright cyan piping traces a dark seat pad as it flattens and springs back up.',
      colors: ['#102454', '#1065ae', '#9bffff'],
      params: { pair: 0, width: 1.15, loft: 0.62, squash: 0.7, bounce: 0.38 },
      parts: { cushions: { size: 1.15 }, dust: { off: true }, shadow: { off: true } },
    },
    attic: {
      about: 'Old flat pillows bounce low and scatter a heavy cloud of dust.',
      params: { puffs: 9, dustSize: 0.35, throw: 5, loft: 0.46, bounce: 0.57 },
      colors: ['#cd855b', '#73414e', '#efc498'],
    },
    feather: {
      about: 'Plump pillows float up high with just a hint of loose dust.',
      params: { loft: 0.8, bounce: 1.65, width: 0.84, dustSize: 0.14, puffs: 2 }, speed: 0.82,
    },
  },
  build(fx) { play(fx, false); },
  reduced(fx) { play(fx, true); },
});
