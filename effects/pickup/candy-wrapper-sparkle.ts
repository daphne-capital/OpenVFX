import { defineEffect, keys, type Fx } from '../../core/index.ts';
import { sugarStar, twistWrap } from '../../shapes/candy-wrapper-sparkle.ts';

function unwrap(fx: Fx, calm: boolean) {
  const { radius, count, starSize, stripes, flare, tilt, orbit, turns } = fx.p as Record<'radius' | 'count' | 'starSize' | 'stripes' | 'flare' | 'tilt' | 'orbit' | 'turns', number>;
  const scale = radius * Math.sqrt(fx.intensity);
  const show = calm ? keys([0, 0], [0.2, 1], [0.75, 1], [0.96, 0])
    : keys([0, 0], [0.12, 1.06], [0.2, 1], [0.76, 1], [0.82, 1.03], [0.95, 0]);
  const angle = (u: number) => tilt + (calm ? 0 : 0.12 * Math.sin(u * 6.28 - 0.55));
  const size = (u: number) => scale * show(u);
  fx.shape(twistWrap, {
    name: 'wrapper', dur: fx.duration, size, rot: angle, glow: 0,
    color: 'primary', color2: 'secondary', color3: 'accent',
    p: { stripes, flare, shine: u => calm ? -0.24 : 1.5 * u - 0.72 },
  });

  const n = Math.max(4, Math.round(count * Math.sqrt(fx.intensity)));
  const start = fx.rand.angle();
  for (let i = 0; i < n; i++) {
    const large = i % 2 === 0;
    const name = large ? 'glints' : 'twinkles';
    const phase = i / n;
    const a = start + 2 * Math.PI * phase;
    const offset = fx.rand.range(-0.05, 0.05);
    const r = starSize * (large ? 1 : 0.65) * fx.rand.range(0.91, 1.09);
    const floor = 0.32 + 0.19 * orbit;
    const spin = fx.rand.range(-0.35, 0.35);
    const travel = (u: number) => a + (calm ? 0 : 2 * Math.PI * turns * u);
    const pulse = (u: number) => 0.5 + 0.5 * Math.sin(2 * Math.PI * (u * (calm ? 1 : 2.5) + phase * 3 + offset));
    fx.shape(sugarStar, {
      name, dur: fx.duration,
      pos: u => {
        const t = travel(u);
        const x = (0.73 + orbit * 0.4) * Math.cos(t);
        const pinch = Math.exp(-(((Math.abs(x) - 0.49) / 0.14) ** 2));
        const y = (0.3 + orbit * 0.44 + offset - 0.18 * pinch * (1 - orbit)) * Math.sin(t);
        const c = Math.cos(angle(u)), s = Math.sin(angle(u));
        return [size(u) * (x * c - y * s), size(u) * (x * s + y * c)];
      },
      size: u => size(u) * r * (floor + (1 - floor) * pulse(u) ** 1.35),
      rot: u => spin + (calm ? 0 : 0.65 * (u - 0.5)),
      color: large ? 'primary' : 'secondary', color2: 'accent', color3: 'core', glow: 0.12,
      p: { prism: fx.recoloured(name) ? 0 : 1, phase: u => phase + (calm ? 0 : u * 0.55) },
    });
  }
  fx.sound('sparkle', { at: 0.12 });
}

export default defineEffect({
  id: 'pickup.candy-wrapper-sparkle',
  title: 'Rainbow candy wrapper sparkle',
  category: 'pickup',
  use: 'Play at the centre of a sweet reward to flash rainbow stars across the twisted foil as it pops into view.',
  find: {
    en: ['rainbow sparkle on candy wrapper', 'foil candy glints', 'twinkling wrapped sweet', 'shiny bonbon pickup'],
    zh: ['糖纸彩虹闪光', '糖果包装闪耀', '糖果拾取', '彩色星芒'],
  },
  events: ['pickup.item', 'pickup.powerup'],
  timing: 'once', duration: 1.6, extent: 1.65, extentMax: 2.65,
  kind: 'glints', objects: ['wrapper'],
  params: {
    radius: { default: 1.32, min: 0.94, max: 1.55, about: 'Half span of the candy including the folded ends.' },
    count: { default: 9, min: 5, max: 14, about: 'Number of alternating large and small foil glints.' },
    starSize: { default: 0.3, min: 0.15, max: 0.38, about: 'Reach of a bright star relative to the wrapper.' },
    stripes: { default: 2.7, min: 1.2, max: 4, about: 'Number of diagonal colour repeats across the sweet.' },
    flare: { default: 0.31, min: 0.2, max: 0.45, about: 'Width of the foil fans at the two pinches.' },
    tilt: { default: 0.29, min: -0.65, max: 0.72, about: 'Resting angle of the wrapped sweet in radians.' },
    orbit: { default: 0.08, min: 0, max: 1, about: 'Lift the stars off the foil into a wide orbit; 0 keeps them on the folds.' },
    turns: { default: 0.28, min: 0.1, max: 1.3, about: 'Revolutions the glints make over the life of the pickup.' },
  },
  variants: {
    orbiting: { about: 'Rainbow glints circle the candy in a wide orbit for a rare drop.', params: { orbit: 1, turns: 1.15, count: 8, starSize: 0.29, radius: 1.08 } },
    peppermint: { about: 'A red and white striped mint with sparse glints for a holiday reward.', colors: ['#e52450', '#ff879a', '#fff9e5'], params: { stripes: 4, tilt: -0.42, count: 5 } },
    taffy: { about: 'A squat violet chew with broad foil fans for a small bonus.', colors: ['#ad54ff', '#512699', '#59f7d8'], params: { radius: 1.04, flare: 0.44, stripes: 1.3, tilt: 0, count: 12 } },
  },
  build(fx) { unwrap(fx, false); },
  reduced(fx) { unwrap(fx, true); },
});
