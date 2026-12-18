import { defineEffect } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { shelf, spill } from '../../shapes/waterfall-crust.ts';

const freeze = (calm: boolean) => (fx: Fx) => {
  const { span, drop, sealTime, thickness, teeth, length, spray } = fx.p as Record<
    'span' | 'drop' | 'sealTime' | 'thickness' | 'teeth' | 'length' | 'spray', number>;
  const k = Math.sqrt(fx.intensity);
  const width = span * k;
  const height = drop * k;
  const meet = 0.12 + sealTime * 0.77;
  const drainEnd = sealTime + 0.46;
  const meltEnd = 2.16;
  const progress = (seconds: number) => (u: number) => (u * seconds - 0.12) / sealTime;
  const retreat = (u: number) => Math.min(1, Math.max(0, (2.3 - u * meltEnd) / 0.62)) ** 2;

  fx.shape(spill, {
    name: 'waterfall', pos: [0, -0.75 * height], size: [width * 1.1, height],
    color: 'secondary', color2: 'primary', color3: 'core', glow: 0.04,
    dur: drainEnd, p: { progress: progress(drainEnd), lag: 0.34 / sealTime, flow: calm ? 0.12 : 1 },
  });
  fx.shape(shelf, {
    name: 'crust', pos: [0, -0.35 * k], size: [width * 1.1, 1.4 * k],
    color: 'accent', color2: 'secondary', color3: 'core', glow: 0.08,
    dur: meltEnd, p: { progress: progress(meltEnd), teeth: Math.round(teeth), depth: length, thickness, retreat },
  });

  // Spray follows the last patch of open water, rather than spawning under the ice.
  for (let i = 0; i < 4; i++) {
    const w = width * (0.84 - i * 0.23);
    fx.sprites({
      name: 'spray', sprite: 'mote', count: Math.ceil(spray * fx.intensity / 4),
      at: i * meet / 4, emit: meet / 4, life: [0.23, 0.43],
      from: { shape: 'line', from: [-w, 0], to: [w, 0] },
      dir: Math.PI / 2, spread: 1.12, speed: calm ? [0.2, 0.65] : [0.9, 2.4], gravity: 7,
      size: [0.04 * k, 0.088 * k], sizeOver: u => 1 - u * u,
      color: ['core', 'primary', 'accent'], glow: 0.32,
    });
  }
  fx.sprites({
    name: 'chips', at: meet, sprite: 'shard', count: Math.ceil(spray * 0.43 * fx.intensity),
    life: [0.25, 0.54], dir: Math.PI / 2, spread: 1.55, speed: calm ? [0.4, 1] : [1.7, 3.6],
    gravity: 9, size: [0.05 * k, 0.1 * k], aspect: [1.2, 2.6], sizeOver: u => 1 - u * u,
    color: ['core', 'accent', 'primary'], glow: 0.36,
  });
  fx.signal('sealed', meet);
  fx.sound('hit', { at: meet, pitch: 1.65, volume: 0.42 });
};

export default defineEffect({
  id: 'ice.waterfall-crust', title: 'Waterfall freezing shut', category: 'ice',
  use: 'Place at the centre of a waterfall lip when frost seals the flow from both banks.',
  find: {
    en: ['ice crust closing waterfall edge', 'freeze a waterfall shut', 'icicles growing over cascade', 'frozen spillway'],
    zh: ['冰壳封住瀑布边缘', '瀑布结冰断流', '冰柱从两边合拢', '冰封瀑布'],
  },
  kind: 'creep', objects: ['waterfall'], elemental: true, events: ['hit.blocked', 'spawn'],
  timing: 'once', duration: 2.4, center: [0, -0.82], extent: 2.35, extentMax: 3.1,
  params: {
    span: { default: 2.05, min: 1.35, max: 2.7, about: 'Distance from the last stream to either bank.' },
    drop: { default: 1.65, min: 1.05, max: 2, about: 'Vertical scale of the falling water below the lip.' },
    sealTime: { default: 1.22, min: 0.82, max: 1.58, about: 'Seconds for the freezing fronts to advance and lock.' },
    thickness: { default: 0.3, min: 0.17, max: 0.48, about: 'Thickness of the ridged ice cap above the falls.' },
    teeth: { default: 14, min: 7, max: 22, about: 'Number of distinct icicle facets along the rim.' },
    length: { default: 1.28, min: 0.55, max: 1.55, about: 'Depth of the hanging ice teeth below the crust.' },
    spray: { default: 32, min: 12, max: 64, about: 'Amount of crest spray and ice chips at the join.' },
  },
  variants: {
    weir: { about: 'A wide low spillway capped with a thick slab of ice.', params: { span: 2.67, drop: 1.08, length: 0.62, thickness: 0.47 } },
    needles: { about: 'A narrow cataract with a long fringe of thin crystal needles.', params: { teeth: 21, span: 1.5, thickness: 0.2, length: 1.54, drop: 1.94 } },
    snapFreeze: { about: 'A sudden closure that kicks a dense spray off the crest.', speed: 1.35, params: { sealTime: 0.83, spray: 62, teeth: 8 } },
  },
  build: freeze(false),
  reduced: freeze(true),
});
