import { clamp01, defineEffect, ease, type Fx } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { bowingFigure } from '../../shapes/bowing-figure.ts';

type Param = 'depth' | 'tempo' | 'reach' | 'build' | 'fade' | 'pool';
const phase = (u: number, a: number, b: number) => ease.smooth(clamp01((u - a) / (b - a)));

function perform(fx: Fx<Param>, calm: boolean) {
  const { depth, tempo, reach, build, fade, pool } = fx.p;
  const dur = fx.duration;
  const soft = fx.look.solid === 0;
  const finish = fx.rand.range(0.4, 0.46) / tempo;
  const tilt = fx.rand.range(0.28, 0.36);
  const bow = (u: number) => phase(u, 0.065, finish);
  const angle = (u: number) => depth * (calm ? 0.6 + 0.34 * bow(u) : bow(u));
  const leave = (u: number) => phase(u, 0.71, 0.94);
  const lost = (u: number) => phase(u, fade, 0.88);
  const shine = (u: number) => phase(u, -0.09, 0.1) * (1 - phase(u, 0.72, 0.92));
  const radius = (u: number) => pool * Math.pow(shine(u), 0.55);

  fx.shape(disc, {
    name: 'pool', dur, space: 'ground', pos: [0.72, -0.34],
    size: [u => 2.26 * radius(u), u => 1.12 * radius(u)],
    color: 'accent', color2: 'primary', glow: 0.06, alpha: soft ? u => 0.85 * shine(u) : 1,
    p: { hole: -0.36, radius: 0.91, bloom: 0.25 },
  });
  fx.shape(ring, {
    name: 'pool', dur, space: 'ground', pos: [0.72, -0.34],
    size: [u => 2.26 * radius(u), u => 1.12 * radius(u)],
    color: 'secondary', color2: 'secondary', glow: 0.03,
    p: { radius: 0.87, width: 0.13, bloom: 0.1 },
  });
  fx.shape(bowingFigure, {
    name: 'shadow', dur, space: 'ground', pos: [1.24, -0.64], size: [1.92, 0.77],
    color: fx.recoloured('shadow') ? 'secondary' : 'dark', color2: 'secondary',
    alpha: u => lost(u) === 1 ? 0 : soft ? 1 - lost(u) : 1,
    p: { cast: 1, angle, build, tilt, reach: u => 0.62 + (reach - 0.62) * (calm ? 1 : bow(u)), vanish: lost },
  });
  fx.shape(bowingFigure, {
    name: 'figure', dur, pos: [0.49, 1.33], size: [1.19, 1.45],
    color: 'primary', color2: 'secondary', color3: 'accent',
    alpha: u => leave(u) === 1 ? 0 : soft ? 1 - leave(u) : 1,
    p: { angle, build, vanish: leave },
  });
  fx.sound('whoosh', { at: 0.18, pitch: 0.67, volume: 0.31 });
  fx.sound('sweep', { at: dur * fade, pitch: 0.75, volume: 0.18 });
}

export default defineEffect({
  id: 'shadow.bowing-figure',
  title: 'Bowing figure shadow',
  category: 'shadow',
  use: 'Place at the feet of a departing performer for a final bow as their shadow fades away.',
  find: {
    en: ['bowing figure shadow fades', 'curtain call', 'performer bows', 'vanishing cast shadow'],
    zh: ['鞠躬人影淡出', '演员谢幕', '影子消散'],
  },
  events: ['victory'],
  timing: 'once',
  duration: 2.4,
  extent: 2.35,
  extentMax: 2.8,
  center: [0.7, 0.7],
  kind: 'shadow',
  objects: ['figure'],
  params: {
    depth: { default: 1.18, min: 0.66, max: 1.49, about: 'Forward rotation of the upper body in radians.' },
    tempo: { default: 1, min: 0.8, max: 1.48, about: 'Speed of the bow before the held pose.' },
    reach: { default: 1.05, min: 0.68, max: 1.44, about: 'Horizontal length of the projected silhouette at full bow.' },
    build: { default: 1, min: 0.78, max: 1.29, about: 'Width of the coat, trousers and sleeves.' },
    fade: { default: 0.42, min: 0.28, max: 0.66, about: 'Fraction of the performance before the shadow begins fading.' },
    pool: { default: 1, min: 0.71, max: 1.19, about: 'Radius of the pool of stage light.' },
  },
  variants: {
    stretch: { about: 'A deep bow sends the shadow stretching across a wide stage.', params: { reach: 1.44, pool: 1.19, fade: 0.64, depth: 1.42 } },
    nod: { about: 'A quick shallow bow under a small amber spotlight.', params: { reach: 0.72, depth: 0.69, tempo: 1.42, pool: 0.76 }, colors: ['#ffe692', '#a94326', '#ffad36'] },
    farewell: { about: 'An icy blue figure bows into darkness without a spotlight.', parts: { pool: { off: true } }, colors: ['#9ad5ff', '#5678ca', '#ddfaff'], speed: 0.8 },
  },
  build(fx) { perform(fx, false); },
  reduced(fx) { perform(fx, true); },
});
