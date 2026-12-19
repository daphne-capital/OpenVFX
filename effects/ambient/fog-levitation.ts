import { defineEffect, keys, TAU, type Fx } from '../../core/index.ts';
import { rollingVeil, sleeper } from '../../shapes/fog-levitation.ts';

function build(fx: Fx) {
  const { span, height, bob, knee, width, thickness, rolls, speed } = fx.p as Record<
    'span' | 'height' | 'bob' | 'knee' | 'width' | 'thickness' | 'rolls' | 'speed', number>;
  const scale = Math.sqrt(fx.intensity);
  const phase = fx.rand.next() * TAU;
  const drift = fx.rand.next() * TAU;
  const motion = fx.reduced ? 0.15 : 1;
  const soft = fx.look.edge > 0.2;
  const wave = (u: number) => TAU * u + phase;
  const roll = (u: number) => fx.reduced ? 0.16 * Math.sin(TAU * u) : TAU * u * Math.round(speed);
  // Reserve room for the dropped hand even at the trough of a deep hover.
  const clearance = 0.46 * span + 0.58 * thickness + 0.12 + bob;
  const resting = height + 0.19 + 0.6 * Math.max(0, clearance - height);
  const lift = (u: number) => resting + motion * bob * Math.sin(wave(u));
  const clear = keys([0, 1], [0.22, 0.93], [0.87, 0]);
  const settle = keys([0, 1], [0.21, 0.96], [0.68, 0]);

  fx.shape(rollingVeil, {
    name: 'farFog', pos: [0, 0.09 * scale], size: [width * scale, 0.88 * thickness * scale],
    color: 'secondary', color2: 'primary', color3: 'core', alpha: soft ? 0.83 : 1,
    p: { phase: drift, turns: roll, lobes: rolls, depth: 1 },
    close: { size: clear },
  });
  fx.shape(sleeper, {
    name: 'body', pos: u => [0.075 * scale * motion * Math.cos(wave(u)), lift(u) * scale],
    size: [span * scale, 0.52 * span * scale], rot: u => 0.025 + motion * 0.056 * Math.sin(wave(u) - 0.8),
    color: 'secondary', color2: 'primary', color3: 'core',
    p: { knee, sway: u => motion * Math.sin(wave(u) - 1.2) },
    close: { size: settle },
  });
  fx.shape(rollingVeil, {
    name: 'nearFog', pos: [0, -0.16 * scale], size: [0.91 * width * scale, 0.65 * thickness * scale],
    color: 'primary', color2: 'accent', color3: 'core', alpha: soft ? 0.94 : 1,
    p: { phase, turns: u => roll(u) + motion * Math.sin(TAU * u + drift), lobes: 0.73 * rolls, depth: 0.94 },
    close: { size: clear },
  });
  fx.sound('shield', { volume: 0.15, pitch: 0.64 });
}

export default defineEffect({
  id: 'ambient.fog-levitation',
  title: 'Floating body over rolling fog',
  category: 'ambient',
  use: 'Place at the mist line beneath a levitating sleeper in a dream or resurrection scene.',
  find: {
    en: ['floating body over rolling fog', 'levitating person above mist', 'suspended sleeper', 'horizontal figure hovering over clouds'],
    zh: ['雾气翻滚上方漂浮的人体', '雾中悬浮的人', '平躺浮空', '云雾上的睡者'],
  },
  events: ['weather.fog'], kind: 'vapour', objects: ['body'], elemental: true,
  timing: 'loop', duration: 5, release: 0.85,
  extent: 2.48, extentMax: 3.1, center: [0, 0.65],
  params: {
    span: { default: 1.83, min: 1.32, max: 2.02, about: 'Half the length of the floating figure.' },
    height: { default: 1.53, min: 1.25, max: 2.06, about: 'Height of the shoulders above the mist line.' },
    bob: { default: 0.17, min: 0.04, max: 0.32, about: 'Vertical travel either side of the resting height.' },
    knee: { default: 0.175, min: 0.085, max: 0.31, about: 'Bend of the raised leg relative to the body span.' },
    width: { default: 2.45, min: 2.14, max: 3.05, about: 'Half width of the rolling fog bank.' },
    thickness: { default: 0.97, min: 0.61, max: 1.29, about: 'Depth of the two overlapping layers of mist.' },
    rolls: { default: 4.2, min: 2.2, max: 6.6, about: 'Number of broad curls across the rear bank.' },
    speed: { default: 1, min: 1, max: 3, about: 'Whole turns of the rolling fog per cycle.' },
  },
  variants: {
    trance: { about: 'A high, nearly motionless sleeper above a thin ribbon of violet mist.', hue: 68, speed: 0.7, params: { height: 2, bob: 0.05, thickness: 0.63, knee: 0.09 } },
    fever: { about: 'A restless figure rocks over fast billows of hot red vapour.', colors: ['#f67354', '#773448', '#ffb457'], params: { speed: 3, rolls: 6.2, bob: 0.3, knee: 0.3 } },
    seaMist: { about: 'A small distant figure drifts above a wide, deep sea of green fog.', colors: ['#47b7aa', '#34416a', '#a6e9d0'], params: { span: 1.39, width: 3, thickness: 1.28, rolls: 2.6 } },
  },
  build, reduced: build,
});
