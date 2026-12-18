import { defineEffect, fade, keys } from '../../core/index.ts';
import { shelfPlank } from '../../shapes/shelf-break.ts';

export default defineEffect({
  id: 'destruction.shelf-break',
  title: 'Wooden shelf breaking in a dust cloud',
  category: 'destruction',
  use: 'Play at the centre of a wooden shelf as it snaps between its brackets and throws out sawdust.',
  find: {
    en: ['wooden shelf breaking dust cloud', 'shelf collapse', 'snapped plank', 'splintering wood', 'sawdust burst', 'broken wall shelf'],
    zh: ['木架断裂扬尘', '木板折断', '搁板断裂', '木屑飞溅', '书架坍塌', '灰尘团'],
  },
  events: ['break.wood'],
  timing: 'once',
  duration: 1.65,
  extent: 2.5,
  extentMax: 3.35,
  kind: 'debris',
  objects: ['shelf'],
  params: {
    span: { default: 1.85, min: 1.15, max: 2.25, about: 'Length from the fracture to either end of the plank.' },
    bend: { default: 0.82, min: 0.32, max: 1.24, about: 'Angle in radians that the broken boards hinge through.' },
    count: { default: 21, min: 8, max: 40, about: 'Number of splinters thrown from the break.' },
    speed: { default: 4.4, min: 2.4, max: 5.6, about: 'Launch speed of the longest splinters.' },
    radius: { default: 0.55, min: 0.32, max: 0.73, about: 'Radius of the largest rolling dust lobes.' },
    spread: { default: 1.36, min: 0.72, max: 1.83, about: 'How far the cloud rolls out to each side.' },
    hang: { default: 1.2, min: 0.76, max: 1.38, about: 'Seconds the last dust wisps remain in the air.' },
  },
  variants: {
    oak: {
      about: 'Heavy brown oak splits slowly under a thick blanket of tan sawdust.',
      colors: ['#ad6233', '#542b1f', '#edba75', '#ffe2b0'],
      speed: 0.83, params: { span: 2.15, bend: 1.08, count: 32, radius: 0.69, hang: 1.35 },
    },
    kindling: {
      about: 'A narrow piece of dry pine bursts into fast yellow slivers with little dust.',
      colors: ['#f1ae4d', '#af4a21', '#ffe28a'],
      speed: 1.22, params: { span: 1.2, count: 40, speed: 5.4, bend: 1.2, radius: 0.33, hang: 0.82 },
    },
    plaster: {
      about: 'Pale dust and grey chips burst out over an existing wall or shelf sprite.',
      colors: ['#c8bbb0', '#736782', '#f6ead7'], parts: { shelf: { off: true } },
      params: { radius: 0.72, spread: 1.8, speed: 3.2, count: 13 },
    },
  },
  build(fx) {
    const { span, bend, count, speed, radius, spread, hang } = fx.p;
    const k = fx.intensity;
    const soft = fx.look.edge > 0.2;
    const puff = radius * (soft ? 1.22 : 0.85) / Math.sqrt(fx.look.chunk);
    const swell = keys([0, 0.12], [0.18, 0.88], [0.46, 1.1], [0.68, 1], [1, 0]);
    const snap = 0.085;

    for (const side of [-1, 1]) {
      fx.sprites({
        name: 'dust', sprite: 'puff', at: snap, emit: 0.11, count: 12 * k,
        from: { shape: 'line', from: [0, 0], to: [side * 0.28 * span, 0] },
        dir: side > 0 ? 0.28 : Math.PI - 0.28, spread: 1.42,
        speed: [1.1 * spread, 3.45 * spread], drag: 3.95, gravity: -0.85,
        life: [0.68 * hang, hang], size: [0.56 * puff, puff], sizeOver: swell,
        rot: [0, 6.28], spin: [-1.9, 1.9], color: ['secondary', 'primary', 'accent'],
        alpha: soft ? 0.55 : 0.93, alphaOver: fade(0.06, 0.52), glow: 0,
      });
    }

    // A slower pocket of flour-fine dust hangs in the gap between the two wakes.
    fx.sprites({
      name: 'dust', sprite: 'puff', at: snap + 0.055, emit: 0.12, count: 8 * k,
      from: { shape: 'line', from: [-0.2 * spread, 0], to: [0.2 * spread, 0] },
      dir: Math.PI / 2, spread: 1.9, speed: [0.3, 1.45], drag: 2.2, gravity: -0.62,
      life: [0.6 * hang, 0.96 * hang], size: [0.41 * puff, 0.89 * puff], sizeOver: swell,
      rot: [0, 6.28], spin: [-1.5, 1.5], color: ['accent', 'primary', 'secondary'],
      alpha: soft ? 0.44 : 0.85, alphaOver: fade(0.08, 0.54), glow: 0,
    });

    // Rotate each torn end about the pin on its own bracket, not the fracture.
    const length = span / 1.68;
    for (const side of [-1, 1]) {
      const tilt = side * bend * (side < 0 ? 1 : 0.78);
      const angle = keys([0, 0], [0.11, 0], [0.21, 0.15 * tilt], [0.51, tilt], [0.65, 0.9 * tilt], [1, tilt]);
      const shrink = keys([0, 1], [0.54, 1], [0.78, 0.63], [1, 0]);
      fx.shape(shelfPlank, {
        name: 'shelf', dur: side < 0 ? 0.79 : 0.88,
        size: [u => length * shrink(u), u => 0.57 * shrink(u)], rot: angle,
        pos: u => [side * length * (1.38 - 0.58 * Math.cos(angle(u)) * shrink(u)), -side * length * 0.58 * Math.sin(angle(u)) * shrink(u)],
        color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
        p: { side, split: keys([0, 0], [0.085, 0], [0.18, 1], [1, 1]) },
      });
    }
    fx.sprites({
      name: 'splinters', sprite: 'shard', at: snap, emit: 0.072, count: count * k,
      from: { shape: 'line', from: [-0.24, 0], to: [0.24, 0] },
      dir: Math.PI / 2, spread: 4.5, speed: [speed * 0.43, speed], drag: 1.6, gravity: 8.5,
      life: [0.39, 0.76], size: soft ? [0.075, 0.135] : [0.055, 0.095], aspect: [2.1, 4.3],
      rot: [-0.55, 0.55], spin: [-10, 10], sizeOver: keys([0, 0.68], [0.12, 1], [0.59, 0.86], [1, 0]),
      color: ['accent', 'primary', 'secondary'], glow: 0,
    });
    fx.sprites({
      name: 'sawdust', sprite: 'mote', at: snap + 0.04, count: 38 * k, emit: 0.14,
      from: { shape: 'line', from: [-span * 0.52, 0], to: [span * 0.52, 0] },
      speed: [0.85, 3.7], dir: 1.57, spread: 5.6, drag: 3.4, gravity: 2.6,
      life: [0.52, 1.13], size: [0.027, 0.062], sizeOver: keys([0, 0.45], [0.15, 1], [0.62, 0.75], [1, 0]),
      color: ['core', 'accent', 'secondary'], alphaOver: fade(0.04, 0.32), glow: 0.12,
    });
    fx.feel({ shake: 0.15 });
    fx.sound('hit', { at: snap });
  },
});
