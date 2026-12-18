import { defineEffect, fall } from '../../core/index.ts';
import { canyonSurge } from '../../shapes/canyon-surge.ts';

export default defineEffect({
  id: 'water.muddy-canyon-surge',
  title: 'Muddy canyon water surge',
  category: 'water',
  use: 'Place at the centre of a gorge when a flash flood races from the far bend toward the viewer.',
  find: {
    en: ['muddy canyon water surge', 'flash flood in a ravine', 'wall of brown water', 'silt laden torrent', 'desert wash flooding', 'muddy river bore'],
    zh: ['峡谷浑水奔涌', '山洪暴发', '峡谷洪水', '泥水激流', '浑浊洪峰', '沟谷洪流'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.9,
  extent: 3.1,
  extentMax: 3.6,
  kind: 'liquid',
  objects: ['cliffs'],
  params: {
    reach: { default: 3, min: 2.2, max: 3.5, about: 'Half size of the canyon and its flood in world units.' },
    width: { default: 0.51, min: 0.36, max: 0.58, about: 'How wide the channel opens in the foreground.' },
    bend: { default: 0.1, min: 0.03, max: 0.16, about: 'Sideways sweep of the S bend between the walls.' },
    ledges: { default: 0.28, min: 0.16, max: 0.31, about: 'Depth of the exposed strata on either side of the water.' },
    speed: { default: 1, min: 0.8, max: 1.3, about: 'Speed of the flood front and the eddies behind it.' },
    foam: { default: 0.105, min: 0.055, max: 0.17, about: 'Thickness of the tumbling lip at the head of the flood.' },
    count: { default: 12, min: 4, max: 24, about: 'Drops kicked out on each side as the bore strikes a bend.' },
  },
  variants: {
    redClay: { about: 'A thick red clay flood through a narrow slot with a high foamy head.', colors: ['#bd5028', '#53251d', '#ed9144', '#ffdfa7'], params: { width: 0.38, foam: 0.16, bend: 0.15 } },
    snowmelt: { about: 'Cold blue runoff races down a broad channel and throws up extra spray.', colors: ['#259bb3', '#244066', '#80e0d8', '#eefaff'], params: { width: 0.58, count: 22, speed: 1.27 } },
    lowWater: { about: 'A smaller ochre pulse trickles down a nearly straight, shallow wash.', colors: ['#b77a38', '#583922', '#e7b35b', '#fff3cd'], params: { reach: 2.3, ledges: 0.18, foam: 0.06, count: 5, speed: 0.82, bend: 0.04 } },
  },
  build(fx) {
    const { reach, width, bend, ledges, speed, foam, count } = fx.p as Record<'reach' | 'width' | 'bend' | 'ledges' | 'speed' | 'foam' | 'count', number>;
    const r = reach * Math.sqrt(fx.intensity);
    const pace = speed;
    const front = (u: number) => Math.min(1.015, 0.075 + 1.8 * pace * u);
    const tail = (u: number) => 1.2 * Math.max(0, (u - 0.44) / 0.55) ** 1.5;
    const size = (u: number) => r * Math.min(1, 0.52 + u * 4.8, Math.max(0, (0.935 - u) * 5.4));
    const p = { span: width, bend, depth: ledges, froth: foam, front, tail, rush: (u: number) => u * pace * 1.46 };
    fx.shape(canyonSurge, { name: 'cliffs', size, color: fx.recoloured('cliffs') ? 'secondary' : 'gold', color2: 'secondary', color3: 'accent', p: { ...p, layer: 0 } });
    fx.shape(canyonSurge, { name: 'silt', size, color: fx.recoloured('silt') ? 'primary' : 'gold', color2: 'secondary', color3: 'accent', p: { ...p, layer: 1 } });
    fx.shape(canyonSurge, { name: 'currents', size, color: 'primary', color2: fx.recoloured('currents') ? 'accent' : 'gold', p: { ...p, layer: 2 } });
    fx.shape(canyonSurge, { name: 'crest', size, color: fx.recoloured('crest') ? 'accent' : 'gold', color2: 'secondary', color3: fx.recoloured('crest') ? 'accent' : 'core', p: { ...p, layer: 3 } });

    // Time the splashes to the same depth as the passing bore.
    for (const side of [-1, 1]) {
      const z = side < 0 ? 0.46 : 0.78;
      const at = 1.9 * (z - 0.02) / (1.8 * pace);
      const x = bend * Math.sin(6.3 * z + 0.44) + side * width * (0.28 + 0.72 * z) * 0.88;
      fx.sprites({ name: 'spray', at, emit: 0.14, sprite: 'mote', count: count * fx.intensity,
        from: { shape: 'point', at: [x * r, (0.72 - 1.52 * z) * r] },
        dir: Math.PI / 2 - side * 0.4, spread: 1.25, speed: [0.55 * r, 1.56 * r],
        gravity: 5.2 * r, drag: 0.65, life: [0.18, 0.44], size: [0.016 * r, 0.038 * r],
        sizeOver: fall(0.35), color: fx.recoloured('spray') ? ['core', 'accent', 'primary'] : ['core', 'gold', 'gold'], aspect: [1, 1.6], glow: 0.15 });
    }
    fx.feel({ at: 0.5 / pace, shake: 0.14 });
    fx.sound('hit', { at: 0.5 / pace, pitch: 0.56, volume: 0.48 });
  },
  reduced(fx) {
    const { reach, width, bend, ledges, speed, foam } = fx.p as Record<'reach' | 'width' | 'bend' | 'ledges' | 'speed' | 'foam', number>;
    const r = reach * Math.sqrt(fx.intensity);
    const size = (u: number) => r * Math.min(1, u * 4, Math.max(0, (0.94 - u) * 4));
    // Keep a full channel in view, with just a slow push at the lip and no thrown spray.
    const p = { span: width, bend, depth: ledges, froth: foam, front: (u: number) => 0.72 + 0.25 * u, tail: 0, rush: (u: number) => u * speed * 0.18 };
    fx.shape(canyonSurge, { name: 'cliffs', size, color: fx.recoloured('cliffs') ? 'secondary' : 'gold', color2: 'secondary', color3: 'accent', p: { ...p, layer: 0 } });
    fx.shape(canyonSurge, { name: 'silt', size, color: fx.recoloured('silt') ? 'primary' : 'gold', color2: 'secondary', color3: 'accent', p: { ...p, layer: 1 } });
    fx.shape(canyonSurge, { name: 'crest', size, color: fx.recoloured('crest') ? 'accent' : 'gold', color2: 'secondary', color3: 'core', p: { ...p, layer: 3 } });
    fx.sound('hit', { at: 0.5 / speed, pitch: 0.56, volume: 0.48 });
  },
});
