import { clamp01, defineEffect, ease, fall } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { strawPlait } from '../../shapes/straw-plait.ts';

type Params = 'length' | 'width' | 'tucks' | 'spread' | 'finish' | 'fray' | 'chaff';

function weave(fx: Fx<Params>, calm: boolean): void {
  const p = fx.p;
  const size = p.length * 0.5 * Math.sqrt(fx.intensity);
  const beats = Math.round(p.tucks);
  const bow = (fx.rand.next() - 0.5) * 0.17;
  const scale = (u: number) => size * ease.outCubic(clamp01(u / 0.10)) * ease.inOut(clamp01((0.96 - u) / 0.14));
  const progress = (u: number) => {
    const f = clamp01((u - 0.055) / (p.finish - 0.055));
    if (calm) return 0.62 + 0.38 * f;
    const beat = f * beats;
    return (Math.floor(beat) + ease.inOut(clamp01((beat % 1) / 0.85))) / beats;
  };
  fx.shape(strawPlait, {
    name: 'straw', size: scale, color: fx.recoloured('straw') ? 'primary' : 'gold',
    color2: 'secondary', color3: 'accent', glow: 0,
    p: {
      beats, front: progress, spread: p.spread * (calm ? 0.45 : 1), natural: fx.recoloured('straw') ? 0 : 1,
      radius: p.width, thickness: p.width * 0.59, fray: p.fray, bow,
    },
  });

  // The last wrap is drawn across the newly gathered stems.
  for (const end of [1, -1]) {
    for (let turn = -1; turn <= 1; turn++) {
      fx.ribbon({
        name: 'bindings', segments: 8, color: ['secondary', 'primary', 'core', 'primary', 'secondary'],
        path: (s, u) => [
          (2 * s - 1) * scale(u) * p.width * 1.49,
          scale(u) * (0.70 * end + turn * 0.038 + (s - 0.5) * 0.04 - 0.024 * Math.sin(Math.PI * s)),
        ],
        head: u => ease.out(clamp01((u - (end > 0 ? 0 : p.finish) - (turn + 1) * 0.012) / 0.045)),
        tail: u => ease.in(clamp01((u - 0.87) / 0.08)),
        taper: s => 0.84 + 0.16 * Math.sin(s * Math.PI),
        width: u => scale(u) * 0.036, glow: 0,
      });
    }
  }
  for (let i = 0; i < beats; i++) {
    const at = (0.055 + (i + 0.76) / beats * (p.finish - 0.055)) * fx.duration;
    const side = i % 2 ? -1 : 1;
    const f = progress(at / fx.duration);
    fx.sprites({
      name: 'chaff', at, sprite: 'shard', count: p.chaff * fx.intensity, life: [0.19, 0.39],
      from: { shape: 'point', at: [size * (bow * Math.sin(Math.PI * f) + side * p.width), size * (0.70 - 1.4 * f)] },
      dir: side < 0 ? Math.PI : 0, spread: 1.65, speed: [0.53 * size, 1.38 * size],
      drag: 2.1, gravity: 1.4 * size, size: [0.021 * size, 0.038 * size], aspect: [1.6, 2.6],
      sizeOver: fall(0.35), color: ['gold', 'gold', 'accent'], glow: 0,
    });
    fx.sound('pop', { at, pitch: i % 2 ? 1.52 : 1.21, volume: 0.10 });
  }
  fx.signal('tied', (p.finish + 0.07) * fx.duration);
  fx.sound('sparkle', { at: (p.finish + 0.07) * fx.duration, volume: 0.14 });
}

export default defineEffect({
  id: 'ambient.straw-braiding',
  title: 'Straw braiding',
  category: 'ambient',
  use: 'Centre on a crafting slot as three fans of straw fold over one another in time and a binding secures the plait.',
  find: {
    en: ['braiding straw strands rhythmically', 'weaving wheat stems', 'three strand plait', 'braided straw rope', 'crafting with reeds'],
    zh: ['有节奏地编织稻草', '草绳编织', '三股辫', '麦秆编织'],
  },
  events: ['ui.confirm'],
  timing: 'once',
  duration: 3,
  extent: 2.1,
  extentMax: 2.65,
  kind: 'cord',
  objects: [],
  params: {
    length: { default: 4, min: 2.8, max: 5, about: 'Length of the straw including its split tips.' },
    width: { default: 0.16, min: 0.12, max: 0.21, about: 'Width of each bundle relative to the length of the braid.' },
    tucks: { default: 8, min: 5, max: 11, about: 'Number of alternating folds in the braid.' },
    spread: { default: 0.54, min: 0.28, max: 0.69, about: 'How far the free ends fan out before each fold.' },
    finish: { default: 0.71, min: 0.52, max: 0.78, about: 'Fraction of the play taken to reach the final fold.' },
    fray: { default: 0.052, min: 0.012, max: 0.081, about: 'Variation in the cut lengths of the straw fibres.' },
    chaff: { default: 5, min: 2, max: 10, about: 'Loose husks flicked out on each beat.' },
  },
  variants: {
    harvest: {
      about: 'A stout braid of sun-dried wheat with a generous scatter of chaff.',
      colors: ['#edb349', '#ae6424', '#ffe79a'], params: { width: 0.21, tucks: 6, chaff: 9 },
    },
    rushes: {
      about: 'Long green rushes cross slowly in a tight, fine weave.',
      colors: ['#afcb57', '#428860', '#f7de83'], params: { tucks: 11, width: 0.12, length: 4.9, spread: 0.34 }, speed: 0.78,
    },
    festival: {
      about: 'Three short lengths of dyed straw close quickly into a festive ornament.',
      colors: ['#fb6261', '#9285e8', '#ffdf69'], params: { length: 3, tucks: 5, finish: 0.54, spread: 0.67 }, speed: 1.27,
    },
  },
  build(fx) {
    weave(fx, false);
  },
  reduced(fx) {
    weave(fx, true);
  },
});
