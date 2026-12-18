import { defineEffect } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { spiceJars, turnSweep, turntable } from '../../shapes/clove-shelf-rotation.ts';

function build(fx: Fx) {
  const { radius, count, depth, height, width, rim, sweep, coast } = fx.p as Record<
    'radius' | 'count' | 'depth' | 'height' | 'width' | 'rim' | 'sweep' | 'coast', number>;
  const phase = fx.rand.next() * Math.PI * 2;
  const seed = fx.rand.next();
  const jars = Math.round(count);
  const size = radius * Math.sqrt(fx.intensity);
  const close = { size: (u: number) => Math.max(0, 1 - 1.65 * u * u) ** 2 };
  // A slight pause at each notch lets the label pass the viewer face on.
  const angle = (u: number) => {
    const a = u * 2 * Math.PI;
    return phase + (fx.reduced ? 0.075 * Math.sin(a) : a - coast * Math.sin((a + phase) * jars) / jars);
  };
  fx.shape(turnSweep, {
    name: 'turnMarks', size, close, color: 'accent', color2: 'primary',
    p: { angle, depth, sweep: fx.reduced ? sweep * 0.42 : sweep },
  });
  fx.shape(turntable, {
    name: 'shelf', size, close, color: 'primary', color2: 'secondary', color3: 'core',
    p: { angle, depth, rim, count: jars, jarRadius: width },
  });
  fx.shape(spiceJars, {
    name: 'jars', size, close, color: 'primary', color2: 'secondary', color3: 'accent',
    p: { angle, depth, count: jars, height, jarRadius: width, seed },
  });
  fx.sound('hit', { volume: 0.16, pitch: 1.45 });
}

export default defineEffect({
  id: 'ambient.clove-shelf-rotation',
  title: 'Rotating clove shelf',
  category: 'ambient',
  use: 'Place at the centre of a kitchen spice rack while the player turns the shelf to choose a jar of cloves.',
  find: {
    en: ['clove shelf rotates', 'spinning spice rack', 'turntable of clove jars', 'kitchen spice carousel', 'lazy susan'],
    zh: ['丁香架旋转', '旋转调料架', '香料罐转盘', '厨房调味架'],
  },
  events: ['ui.select'],
  timing: 'loop', duration: 5, release: 0.48, attack: 0.15,
  extent: 2, extentMax: 2.5,
  kind: 'orbit', objects: ['shelf', 'jars'],
  params: {
    radius: { default: 2, min: 1.4, max: 2.5, about: 'Overall radius including the turning marks.' },
    count: { default: 6, min: 3, max: 8, about: 'Number of jars spaced around the turntable.' },
    depth: { default: 0.38, min: 0.26, max: 0.49, about: 'Tilt of the tray towards the viewer.' },
    height: { default: 0.67, min: 0.49, max: 0.8, about: 'Height of the jars relative to the tray radius.' },
    width: { default: 0.16, min: 0.13, max: 0.19, about: 'Half width of a jar relative to the tray radius.' },
    rim: { default: 0.13, min: 0.08, max: 0.18, about: 'Thickness of the shelf edge above the foot.' },
    sweep: { default: 1.4, min: 0.65, max: 2.45, about: 'Length of each turning mark in radians.' },
    coast: { default: 0.52, min: 0.08, max: 0.94, about: 'How much the shelf slows as each jar reaches its notch.' },
  },
  variants: {
    pantry: { about: 'A crowded tray of short jars on a thick wooden rim.', colors: ['#cb8345', '#713921', '#ffcc69', '#ffedbc'], params: { count: 8, height: 0.51, rim: 0.17, depth: 0.46 } },
    counter: { about: 'Three tall jars turn slowly on a small countertop stand.', scale: 0.82, speed: 0.64, params: { count: 3, height: 0.8, width: 0.19, sweep: 0.72 } },
    quickPick: { about: 'A brisk turn with long strokes and a distinct stop at each jar.', speed: 1.45, params: { count: 5, coast: 0.93, sweep: 2.4, depth: 0.28 } },
  },
  build,
  reduced: build,
});
