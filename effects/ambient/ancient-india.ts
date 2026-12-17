import { bump, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { bathBricks, bathGlints, bathSeams, bathWater } from '../../shapes/ambient-ancient-india.ts';

type Params =
  | 'length' | 'breadth' | 'depth' | 'seamWidth' | 'shimmer' | 'fillTime' | 'brickSize'
  | 'glints' | 'drops' | 'steps' | 'stepWidth' | 'fullness';

// One period of the standing pool. A whole number of drawings at 12 and 15 a second, and longer than the longest
// fill plus the slosh that follows it (2 s + 0.75 s), so every period after the first is the settled pool.
const PERIOD = 3;
// Width of the stone coping round the pool, in units (it is also written in shapes/ambient-ancient-india.ts).
const COPING = 0.2;

/** Both versions share one builder; `calm` is the reduced-motion one: the water still rises, but nothing sprays and the light holds quieter. */
function make(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const chunk = Math.max(1, fx.look.chunk);
  const halfW = fx.p.length / 2 + COPING;
  const halfH = fx.p.breadth / 2 + COPING;
  // Flat styles draw bigger marks: bricks a little larger, and the shape is told so it can thicken its lines.
  const shape = {
    brick: fx.p.brickSize * (flat ? 1 + 0.3 * (chunk - 1) : 1),
    steps: fx.p.steps,
    stepw: fx.p.stepWidth,
    depth: fx.p.depth,
    full: fx.p.fullness,
    fillT: fx.p.fillTime,
    shimmer: calm ? fx.p.shimmer * 0.45 : fx.p.shimmer,
    seam: 0.03 * fx.p.seamWidth,
    glint: fx.p.glints,
    solid: flat ? chunk : 0,
  };
  // The pool stands for the whole period; at the stop the water drains back toward the steps while the whole
  // pool draws in and goes. Flat styles shrink cleanly to zero before the release ends with no alpha ghost.
  const close = flat
    ? { size: keys([0, 1], [0.65, 1], [0.92, 0]), p: { level: ramp(1, 0, ease.out) } }
    : {
      size: keys([0, 1], [0.7, 1], [0.95, 0]),
      alpha: keys([0, 1], [0.68, 1], [0.95, 0]),
      p: { level: ramp(1, 0, ease.out) },
    };
  const base = { space: 'ground' as const, size: [halfW, halfH] as const, close };

  fx.shape(bathBricks, { ...base, name: 'bricks', color: 'accent', color2: 'secondary', color3: 'core', p: shape });
  fx.shape(bathSeams, { ...base, name: 'seams', color: 'secondary', color2: 'core', p: shape });
  fx.shape(bathWater, { ...base, name: 'water', color: 'primary', color2: 'core', color3: 'secondary', p: shape });
  fx.shape(bathGlints, { ...base, name: 'glints', color: 'core', color2: 'primary', p: shape });

  // ---- Water spills in over the top step at each end: droplets thrown inward while the pool fills.
  if (!calm) {
    const reach = fx.p.length / 2 - 0.1;
    for (const side of [-1, 1]) {
      fx.sprites({
        name: 'droplets', loop: false, at: 0.04, emit: fx.p.fillTime * 0.85, sprite: 'mote',
        count: fx.p.drops * 0.5 * fx.intensity, life: [0.45, 0.85],
        from: { shape: 'box', w: 0.2, h: fx.p.breadth * 0.8, at: [side * reach, 0] },
        dir: Math.PI / 2 + side * 0.6, spread: 0.65, speed: [1.2, 2.4], gravity: 6, drag: 0.35,
        size: [0.055, 0.105], sizeOver: flat ? fall(0.35) : bump(0.3), alphaOver: flat ? undefined : fall(0.45),
        close: { size: fall(0.35) },
        color: ['core', 'primary'], glow: 1,
      });
    }
  }

  fx.sound('rise', { volume: 0.5 });
  fx.sound('sweep', { when: 'stop', volume: 0.45 });
}

export default defineEffect({
  id: 'ambient.ancient-india',
  title: 'Great bath filling',
  category: 'ambient',
  kind: 'liquid',
  objects: ['bricks', 'seams'],
  use: 'A sunken brick bath, pool or cistern is being filled and then holds its still, glinting water. Play it flat on the ground where the pool lies and stop it when the water is let out.',
  find: {
    en: ['great bath', 'brick pool', 'ancient bath', 'water filling pool', 'cistern', 'bathing pool', 'bitumen seams', 'stepped pool', 'water tank', 'indus valley'],
    zh: ['大浴池', '砖砌水池', '古印度', '注水', '蓄水池', '沥青缝', '台阶水池'],
  },
  events: ['objective'],
  source: 'ancient-india/great-bath-sealing',
  timing: 'sustained',
  duration: PERIOD,
  release: 1,
  attack: 0.35,
  extent: 2,
  // The longest pool, 5.5 units, is 2.95 units to its coping edge; the sprays rise a little above the widest one.
  extentMax: 3.1,
  params: {
    length: { default: 3.6, min: 2, max: 5.5, about: 'Length of the pool from one stepped end to the other, in units.' },
    breadth: { default: 2, min: 1.2, max: 3.2, about: 'Width of the pool, in units.' },
    depth: { default: 1, min: 0.3, max: 2, about: 'How deep the basin reads: the darker its floor and its water are toward the middle, the steeper it looks.' },
    seamWidth: { default: 1, min: 0.4, max: 2.5, about: 'Thickness of the dark bitumen joints between the bricks; 2.5 is bold black seams.' },
    shimmer: { default: 1, min: 0, max: 2, about: 'Strength of the light playing on the water and the sheen on the wet joints; 0 for still, dull water.' },
    fillTime: { default: 1.4, min: 0.6, max: 2, about: 'Seconds the water takes to rise from the steps to its settled level.' },
    brickSize: { default: 0.26, min: 0.16, max: 0.5, about: 'Height of one course of bricks, in units: smaller is a finer wall of bricks, bigger is chunky stone.' },
    glints: { default: 1, min: 0, max: 2, about: 'How many places along the joints glint; 0 for none, 2 for a joint spangled with light.' },
    drops: { default: 14, min: 0, max: 30, about: 'Droplets thrown up where the water pours in at the ends; 0 for none.' },
    steps: { default: 3, min: 1, max: 5, about: 'Steps down into the pool at each end. Rounded to a whole number.' },
    stepWidth: { default: 0.34, min: 0.2, max: 0.5, about: 'Share of the pool\'s length that the steps take up at each end.' },
    fullness: { default: 1, min: 0.5, max: 1, about: 'How far the water spreads from the ends when settled; 1 covers the whole floor, 0.5 leaves a dry strip down the middle.' },
  },
  variants: {
    monsoon: {
      about: 'A quick, noisy flood of deep blue water with plenty of spray and bold glints, for a pool filled by heavy rain.',
      colors: ['#2f8dff', '#0b3a8f', '#ff9a4a', '#e8f6ff'],
      params: { fillTime: 0.7, drops: 30, glints: 2, shimmer: 1.6, depth: 1.5 },
    },
    ancient: {
      about: 'A half-filled, murky green pool of big old bricks with heavy black seams and no spray, for ruins.',
      colors: ['#6f9a6a', '#3d5a3a', '#b7794a', '#e8dcb0'],
      params: { fullness: 0.6, brickSize: 0.4, seamWidth: 2, depth: 1.7, drops: 0, shimmer: 0.5, fillTime: 2 },
      parts: { droplets: { off: true } },
    },
    mini: {
      about: 'A small two-step plunge pool with fine bricks, for a courtyard or a single room.',
      params: { length: 2.2, breadth: 1.3, steps: 2, brickSize: 0.18, drops: 6, seamWidth: 0.7 },
      volume: 0.7,
    },
    moonlit: {
      about: 'Silver water that rises slowly and glitters along every joint, for a night scene.',
      colors: ['#9fc2ff', '#3a4f9a', '#6a5acd', '#ffffff'],
      params: { fillTime: 2, glints: 2, shimmer: 1.8, drops: 4, seamWidth: 1.4 },
    },
    temple: {
      about: 'A broad golden bath with five wide steps down at each end, for a sacred tank.',
      colors: ['#ffcf4a', '#b8651a', '#e0502a', '#fff3c4'],
      params: { length: 4.6, breadth: 2.6, steps: 5, stepWidth: 0.5, depth: 1.3, glints: 1.5 },
    },
    muddySteps: {
      about: 'Silty rainwater pooling and rising across chunky mud-brown steps with wet sheen and trickling splashes.',
      colors: ['#4d99b5', '#2b2720', '#8a5a36', '#bad6e0'],
      params: { length: 2.8, breadth: 2.1, steps: 4, stepWidth: 0.5, brickSize: 0.48, seamWidth: 1.3, depth: 0.75, shimmer: 1.05, glints: 0.9, drops: 24, fillTime: 1.9, fullness: 1 },
    },
    pitchSeam: {
      about: 'Dark glossy pitch oozing slowly along a narrow recessed seam until it fills and seals.',
      colors: ['#110e0d', '#050404', '#9c7d58', '#cbb393'],
      speed: 0.8,
      glow: 0.45,
      stretch: [1.05, 0.2],
      params: { length: 3.5, breadth: 1.2, steps: 1, stepWidth: 0.2, brickSize: 0.5, depth: 0.65, shimmer: 0.75, fillTime: 2, glints: 1.2, drops: 0, seamWidth: 0.4, fullness: 1 },
      parts: { seams: { off: true }, droplets: { off: true } },
      volume: 0.6,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
