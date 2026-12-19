import { defineEffect, keys } from '../../core/index.ts';
import { scuffBoard, soleRub } from '../../shapes/floorboard-scuffs.ts';

export default defineEffect({
  id: 'ambient.floorboard-scuffs',
  title: 'Fading dark scuffs on floorboards',
  category: 'ambient',
  use: 'Place at a sliding foot to leave dark rubber streaks that wear off the wooden floor.',
  find: {
    en: ['fading dark scuffs on floorboards', 'rubber heel marks', 'shoe skid streaks on wood', 'scuffed hardwood floor'],
    zh: ['木地板上渐隐的黑色擦痕', '鞋底划痕', '橡胶鞋跟拖痕', '地板摩擦印'],
  },
  events: ['footstep', 'land'],
  timing: 'once', duration: 1.8, extent: 2, extentMax: 2.65,
  kind: 'trace', objects: ['boards'],
  params: {
    radius: { default: 1.8, min: 1.25, max: 2.4, about: 'Half span of the marked floor patch.' },
    length: { default: 0.57, min: 0.36, max: 0.7, about: 'Length of the heel drag relative to the boards.' },
    width: { default: 0.19, min: 0.12, max: 0.26, about: 'Width of each worn sole relative to the floor patch.' },
    angle: { default: 0.43, min: -0.58, max: 0.65, about: 'Angle of the skid across the grain in radians.' },
    ridges: { default: 7, min: 3, max: 12, about: 'Number of ridges left by the sole tread.' },
    grain: { default: 1, min: 0.3, max: 1.65, about: 'Contrast of grain and knots in the wood.' },
    linger: { default: 0.26, min: 0.13, max: 0.46, about: 'Fraction of the play before the rubber starts wearing away.' },
  },
  variants: {
    hardStop: { about: 'A broad long skid lingers after a sudden stop.', params: { length: 0.7, width: 0.25, linger: 0.44, angle: 0.09 } },
    toeSlip: { about: 'Short narrow rubs slip across the grain and vanish quickly.', speed: 1.35, params: { angle: -0.51, width: 0.13, length: 0.38, ridges: 4 } },
    bareMarks: { about: 'Leave two slate grey heel marks on an existing floor.', colors: ['#85756c', '#544955', '#afa39b'], parts: { boards: { off: true } }, params: { angle: 0.59, width: 0.24 } },
  },
  build(fx) {
    const { radius, length, width, angle, ridges, grain, linger } = fx.p as Record<
      'radius' | 'length' | 'width' | 'angle' | 'ridges' | 'grain' | 'linger', number>;
    const r = radius * Math.sqrt(fx.intensity);
    const soft = fx.look.solid === 0;
    for (let i = -2; i <= 2; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const span = r * (1 - 0.052*i*i);
      const end = keys([0, 0.93], [0.09, 1], [0.62 - 0.045*Math.abs(i), 1], [0.91 - 0.032*Math.abs(i), 0]);
      fx.shape(scuffBoard, {
        name: 'boards', space: 'ground', dur: 1.8,
        pos: [0, i*r*0.263], size: [span*1.12, r*0.153],
        color: i % 2 === 0 ? 'primary' : 'secondary', color2: i % 2 === 0 ? 'secondary' : 'primary', color3: 'accent', glow: 0,
        alpha: soft ? keys([0, 0.56], [0.09, 0.91], [0.52, 0.91], [0.91, 0]) : keys([0, 1], [0.88, 1], [0.93, 0]),
        p: { end, grain, joint: side*fx.rand.range(0.32,0.72), knot: -side*fx.rand.range(0.12,0.66) },
      });
    }
    for (const side of [-1, 1]) {
      const name = side === 1 ? 'heel' : 'toe';
      const a = angle + fx.rand.range(-0.065, 0.065);
      const along = side*0.089;
      const across = side*(fx.rand.range(0.063, 0.093) + width*0.53);
      const at = side === 1 ? 0 : 0.08;
      const wear = keys([0, 0], [linger, 0], [0.68, 0.23], [0.95, 1]);
      fx.shape(soleRub, {
        name, space: 'ground', at, dur: 1.68-at,
        pos: [r*(along*Math.cos(a)-across*Math.sin(a)), r*(along*Math.sin(a)+across*Math.cos(a))],
        rot: a, size: [r*length*(side === 1 ? 1 : 0.78), r*width], glow: 0,
        color: 'secondary', color2: 'primary', color3: 'accent',
        alpha: soft ? u => 1-wear(u) : 1,
        p: { wear, ridges, head: keys([0, 0.12], [0.12, 1]), bend: fx.rand.range(0.23,0.49)*side,
          tone: fx.recoloured(name) ? 0.78 : 0.15 },
      });
    }
    fx.sound('hit', { volume: 0.14, pitch: 0.72 });
  },
});
