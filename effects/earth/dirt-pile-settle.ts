import { defineEffect, ease, fade, fall, keys } from '../../core/index.ts';
import { dirtHeap } from '../../shapes/dirt-heap.ts';

export default defineEffect({
  id: 'earth.dirt-pile-settle',
  title: 'Settling dirt pile',
  category: 'earth',
  kind: 'grains',
  objects: ['mound'],
  use: 'Place at the foot of a freshly dumped heap to let its crest sink and loose soil trickle down both slopes.',
  find: {
    en: ['dirt pile settles and trickles', 'soil mound slumping', 'loose earth rolling downhill', 'trickling dirt clods', 'crumbling spoil heap'],
    zh: ['土堆沉降', '泥土簌簌滑落', '土堆塌落', '碎土沿坡滚落', '松土沉实'],
  },
  events: ['land.heavy', 'break.stone'],
  timing: 'once', duration: 2.4, extent: 2.25, extentMax: 3, center: [0, 0.75],
  elemental: true,
  params: {
    radius: { default: 1.65, min: 1.15, max: 2.2, about: 'Half the width of the heap after it settles.' },
    height: { default: 1.75, min: 1.2, max: 2.3, about: 'Height of the loose crest before compression.' },
    slump: { default: 0.34, min: 0.16, max: 0.48, about: 'Fraction of the crest height lost as the foot spreads out.' },
    settleTime: { default: 1.15, min: 0.75, max: 1.5, about: 'Seconds for the two slips of soil to come to rest.' },
    roughness: { default: 0.115, min: 0.035, max: 0.19, about: 'How deeply the edges of the loose dirt are broken up.' },
    count: { default: 54, min: 24, max: 96, about: 'Number of loose grains sliding off the shoulders.' },
    grainSize: { default: 0.078, min: 0.05, max: 0.12, about: 'Radius of the larger clods in each trickle.' },
    dust: { default: 14, min: 0, max: 28, about: 'Dust puffs pushed out at the base, 0 for none.' },
  },
  variants: {
    gardenSoil: {
      about: 'A tall heap of dark garden soil crumbles in slow, heavy clumps.',
      colors: ['#956343', '#482c22', '#dba56b'],
      params: { height: 2.1, radius: 1.45, grainSize: 0.11, count: 32, settleTime: 1.45, dust: 5 },
    },
    drySand: {
      about: 'A broad dune of fine golden sand slips into a low bank with a dusty fringe.',
      colors: ['#db9b4d', '#99582e', '#ffe19c'],
      params: { radius: 2.1, height: 1.4, roughness: 0.04, grainSize: 0.056, count: 92, dust: 26 },
    },
    redClay: {
      about: 'Jagged clods of red clay slump in a quick slide without raising dust.',
      colors: ['#bd5035', '#692829', '#fb9560'], speed: 1.28,
      params: { roughness: 0.18, slump: 0.46, settleTime: 0.8, dust: 0, grainSize: 0.115, count: 27 },
    },
  },
  build(fx) {
    const { radius, height, slump, settleTime, roughness, count, grainSize, dust } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const lean = fx.rand.range(-0.105, 0.085);
    const settle = (t: number) => 0.7 * ease.out(Math.min(1, t / (settleTime * 0.58)))
      + 0.3 * ease.smooth(Math.min(1, Math.max(0, (t / settleTime - 0.44) / 0.56)));
    const span = (t: number) => radius * k * (1 - 0.58 * slump * (1 - settle(t)));
    const peak = (t: number) => height * k * (1 - slump * settle(t));
    const leave = fall(0.76, ease.smooth);
    const halfHeight = (u: number) => peak(u * fx.duration) * leave(u) / 1.53;

    // The two toes vent dust behind the mass, not over its textured front face.
    for (const side of [-1, 1]) {
      fx.sprites({
        name: 'dust', sprite: 'puff', count: dust * fx.intensity * 0.5,
        at: settleTime * 0.22, emit: settleTime * 0.54, life: [0.35, 0.65],
        from: { shape: 'box', w: span(settleTime) * 0.26, h: k * 0.08, at: [side * span(settleTime) * 0.81, 0.07 * k] },
        dir: side > 0 ? 0.24 : Math.PI - 0.24, spread: 0.42, speed: [0.28 * k, 0.85 * k], drag: 2, gravity: -0.62 * k,
        size: [0.09 * k, 0.21 * k], sizeOver: keys([0, 0.15], [0.38, 1], [1, 0]),
        color: ['secondary', 'primary'], alpha: 0.5, alphaOver: fade(0.15, 0.54), glow: 0,
      });
    }
    fx.shape(dirtHeap, {
      name: 'mound', pos: u => [0, 0.77 * halfHeight(u)],
      size: [u => span(u * fx.duration) * Math.sqrt(leave(u)) / 0.9, halfHeight],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { rough: roughness, lean, slump: u => settle(u * fx.duration) },
    });

    // Short packets leave successively lower ledges. Resolve gravity along each slope
    // so a grain accelerates to the foot rather than flying out in a parabolic spray.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const at = settleTime * (0.07 + i * 0.29 + (side < 0 ? 0.115 : 0));
        const life = 0.53 - 0.055 * i;
        const ledge = 0.15 + i * 0.135;
        const release = at + 0.14 * settleTime;
        const start = (side * ledge + lean * (1 - ledge)) * span(release);
        const rise = peak(release) * (1 - ledge) * (0.94 + 0.16 * ledge);
        const run = side * span(at + life) - start;
        const size = grainSize * k * (fx.look.solid > 0 ? 0.76 : 1.1);
        fx.sprites({
          name: 'trickle', sprite: i === 1 ? 'shard' : 'disc', at, emit: 0.2 * settleTime,
          count: count * fx.intensity * (3 - i) / 12, life: [life * 0.94, life],
          from: { shape: 'box', w: 0.12 * k, h: 0.09 * k, at: [start, rise] },
          gravity: [2 * run / (life * life), -2 * rise / (life * life)], speed: 0,
          size: [size * 0.55, size], aspect: [0.78, 1.25], rot: [0, Math.PI], spin: [-6, 6],
          sizeOver: keys([0, 0.2], [0.15, 1], [0.85, 1], [1, 0]),
          color: i === 1 ? ['primary', 'accent'] : ['secondary', 'primary', 'accent'], glow: 0,
        });
      }
      fx.sprites({
        name: 'crumbs', sprite: 'disc', at: 0.45 + 0.12 * settleTime, emit: settleTime * 0.65,
        count: count * fx.intensity * 0.17, life: [0.26, 0.38],
        from: { shape: 'box', w: 0.18 * k, h: 0.11 * k, at: [side * radius * k * 0.92, 0.12 * k] },
        dir: side > 0 ? 0.4 : Math.PI - 0.4, spread: 0.38, speed: [0.55 * k, 1.3 * k], gravity: 4 * k,
        size: [0.42 * grainSize * k, 0.82 * grainSize * k], aspect: [0.62, 1.14], sizeOver: fall(0.68), rot: [0, 3], spin: [-7, 7],
        color: ['accent', 'secondary'], glow: 0,
      });
    }
    fx.sound('heavy', { at: 0.1 * settleTime, pitch: 0.84, volume: 0.32 });
    fx.sound('sweep', { at: 0.48 * settleTime, pitch: 0.68, volume: 0.2 });
  },
});
