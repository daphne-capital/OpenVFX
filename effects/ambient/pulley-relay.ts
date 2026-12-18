import { defineEffect } from '../../core/index.ts';
import { pulleyRelay } from '../../shapes/pulley-relay.ts';

const duration = 2.4;

function train(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
  const count = Math.round(fx.p.count!);
  const bend = fx.p.bend! * (calm ? 0.22 : 1);
  const reach = fx.p.pitch! * ((count - 1) / 2 + 0.72 + bend * 0.9) * Math.sqrt(fx.intensity);
  const size = (u: number) => reach * Math.min(1, Math.max(0, (0.956 - u) / 0.121)) ** 2;
  const motion = {
    count, bend, arms: Math.round(fx.p.spokes!), radius: fx.p.radius!,
    travel: fx.p.turns! * (calm ? 0.08 : 1), lag: fx.p.stagger!,
  };
  fx.shape(pulleyRelay, {
    name: 'belt', dur: duration, size, color: 'secondary', color2: 'core', glow: 0,
    p: { ...motion, part: 4 },
  });
  fx.shape(pulleyRelay, {
    name: 'spokes', dur: duration, size, color: 'accent', color2: 'primary', color3: 'core', glow: 0,
    p: { ...motion, part: 1 },
  });
  fx.shape(pulleyRelay, {
    name: 'rims', dur: duration, size, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    p: { ...motion, part: 0 },
  });
  fx.shape(pulleyRelay, {
    name: 'axles', dur: duration, size, color: 'core', color2: 'secondary', color3: 'accent', glow: 0,
    p: { ...motion, part: 2 },
  });
  fx.shape(pulleyRelay, {
    name: 'spinArc', dur: duration, size, color: 'accent', color2: 'core', glow: 0.45,
    p: { ...motion, part: 3 },
  });
  for (let i = 0; i < count; i++) {
    fx.sound('click' as Parameters<typeof fx.sound>[0], { at: duration * (0.085 + i * fx.p.stagger! / (count - 1)), pitch: 0.78 + 0.1 * i });
  }
}

export default defineEffect({
  id: 'ambient.pulley-relay',
  title: 'Pulley relay',
  category: 'ambient',
  use: 'Center on a machine or puzzle lock to show its belt driving one pulley after another from left to right.',
  find: {
    en: ['sequentially turning row of pulleys', 'belt drive starting up', 'spoked wheels turning in sequence', 'pulley train'],
    zh: ['滑轮依次转动', '传动带启动', '一排皮带轮', '机械连动'],
  },
  events: ['ui.confirm'],
  timing: 'once', duration,
  extent: 3.2, extentMax: 6.1,
  kind: 'orbit', objects: ['belt', 'rims', 'axles', 'spokes'],
  params: {
    count: { default: 5, min: 3, max: 7, about: 'Number of pulleys threaded onto the belt.' },
    pitch: { default: 1.24, min: 0.92, max: 1.45, about: 'Distance between adjacent axles in world units.' },
    radius: { default: 0.405, min: 0.29, max: 0.44, about: 'Wheel radius as a fraction of axle spacing.' },
    spokes: { default: 3, min: 3, max: 6, about: 'Number of radial spokes on each pulley.' },
    stagger: { default: 0.55, min: 0.28, max: 0.66, about: 'Share of the cue between the first and last wheel engaging.' },
    turns: { default: 0.85, min: 0.32, max: 1.45, about: 'Revolutions of each wheel before it locks.' },
    bend: { default: 0, min: 0, max: 0.62, about: 'Depth of the travelling bend in axle spacings, 0 for a straight run.' },
  },
  variants: {
    trailingRow: {
      about: 'A long line of rollers follows the leader around successive bends in a flexible track.',
      params: { bend: 0.62, count: 7, pitch: 1.08, radius: 0.35, stagger: 0.62 },
      colors: ['#47edcf', '#256495', '#ffe280'],
    },
    hoist: {
      about: 'Three broad brass pulleys turn slowly for a heavy lift.',
      params: { count: 3, pitch: 1.45, spokes: 6, radius: 0.44, turns: 0.42 },
      speed: 0.78, colors: ['#edaa41', '#87473c', '#ffeab7'],
    },
    quickLatch: {
      about: 'Four narrow wheels snap into place in a quick succession for a small lock.',
      params: { count: 4, spokes: 4, turns: 0.5, stagger: 0.64, radius: 0.33 },
      speed: 1.36, parts: { belt: { off: true } },
    },
  },
  build(fx) { train(fx, false); },
  reduced(fx) { train(fx, true); },
});
