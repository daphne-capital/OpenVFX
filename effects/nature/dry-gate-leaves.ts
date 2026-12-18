import { defineEffect } from '../../core/index.ts';
import { orchardGate, curledGateLeaves } from '../../shapes/dry-gate-leaves.ts';

export default defineEffect({
  id: 'nature.dry-gate-leaves',
  title: 'Dry leaves resting on a gate',
  category: 'nature',
  use: 'Place at the centre of a garden gate to let a light breeze ruffle fallen leaves caught on its top rail.',
  find: {
    en: ['dry leaves resting on gate', 'autumn leaves on a garden gate', 'fallen foliage caught on a fence rail', 'curled leaves on a latch'],
    zh: ['栅栏门上的枯叶', '木门上的落叶', '秋叶停在横栏上', '微风吹动干树叶'],
  },
  events: ['ambient.dust'],
  timing: 'loop',
  duration: 3,
  release: 0.65,
  extent: 2.6,
  extentMax: 3.05,
  kind: 'jolt',
  objects: ['gate'],
  params: {
    span: { default: 0.79, min: 0.6, max: 0.86, about: 'Distance between the gate posts as a fraction of the frame.' },
    height: { default: 0.71, min: 0.52, max: 0.88, about: 'How far the two panels extend below the leaves.' },
    rail: { default: 0.061, min: 0.04, max: 0.087, about: 'Thickness of the timber rails and diagonal braces.' },
    count: { default: 5, min: 3, max: 6, about: 'Number of leaves along the crown of the gate.' },
    blade: { default: 0.33, min: 0.24, max: 0.4, about: 'Length of a leaf from its stalk to its pointed tip.' },
    curl: { default: 0.16, min: 0.04, max: 0.32, about: 'How tightly each dry leaf arches along the midrib.' },
    fan: { default: 0.47, min: 0.18, max: 0.84, about: 'Angle at which the dry tips stand off the top rail.' },
    gust: { default: 0.13, min: 0.025, max: 0.31, about: 'How far the tips rock in the breeze without leaving the gate.' },
  },
  variants: {
    harvest: { about: 'A thick copper and gold drift for an orchard at harvest time.', colors: ['#dc6a22', '#713921', '#ffc752', '#ffedb2'], params: { count: 6, blade: 0.4, curl: 0.24 } },
    frost: { about: 'A few stiff, silvered leaves clinging to a tall gate after a frost.', colors: ['#a5d7e5', '#435074', '#eefbff', '#536d96'], params: { count: 3, height: 0.85, gust: 0.03, fan: 0.21 } },
    blustery: { about: 'High curled tips shivering quickly above a low paddock gate.', speed: 1.6, params: { height: 0.55, fan: 0.8, gust: 0.3, rail: 0.08 } },
  },
  build(fx) {
    const { span, height, rail, count, blade, curl, fan, gust } = fx.p;
    const size = 2.85;
    const close = { size: (u: number) => Math.pow(Math.max(0, 1 - u * 1.22), 2) };
    fx.shape(orchardGate, {
      name: 'gate', dur: 3, size, close, color: 'secondary', color2: 'primary', color3: 'accent',
      p: { span, depth: height, rail },
    });
    const leaves = Math.min(6, Math.max(2, Math.round(count * Math.sqrt(fx.intensity))));
    const drift = { span: span * 0.95, blade, curl, fan, gust };
    fx.shape(curledGateLeaves, {
      name: 'crown', dur: 3, size, close, color: 'accent', color2: 'primary', color3: 'core',
      p: { ...drift, count: leaves, front: 0 },
    });
    fx.shape(curledGateLeaves, {
      name: 'overhang', dur: 3, size, close, color: 'primary', color2: 'accent', color3: 'secondary',
      p: { ...drift, count: Math.max(1, leaves - 2), front: 1 },
    });
    fx.sound('wind' as Parameters<typeof fx.sound>[0], { loop: true, volume: 0.12 });
  },
});
