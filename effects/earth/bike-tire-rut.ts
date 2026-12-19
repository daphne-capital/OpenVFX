import { defineEffect, materialPaint, materialShape } from '../../core/index.ts';
import { bikeTireRut } from '../../shapes/bike-tire-rut.ts';

export default defineEffect({
  id: 'earth.bike-tire-rut',
  title: 'Bike tire rut',
  category: 'earth', kind: 'trace', objects: [],
  use: 'Place at the middle of a dirt turn as a bike cuts a single knobby tire groove towards +x.',
  find: {
    en: ['bike tires carving dirt ruts', 'single mountain bike tyre track', 'motocross berm skid', 'knobby tread in dirt', 'bicycle wheel furrow'],
    zh: ['自行车轮胎压出土沟', '山地车单道车辙', '越野摩托车过弯甩土', '泥地轮胎花纹'],
  },
  events: ['dash'], timing: 'once', duration: 1.85, extent: 2.4, extentMax: 3.1,
  params: {
    length: { default: 4, min: 2.9, max: 5.1, about: 'Distance along the ground between the ends of the print.' },
    width: { default: 0.36, min: 0.24, max: 0.46, about: 'Width of the tire contact patch in ground units.' },
    bend: { default: 0.31, min: -0.39, max: 0.42, about: 'Bow the wheel path to either side of the line of travel.' },
    count: { default: 13, min: 8, max: 18, about: 'Number of knobby tread repeats stamped in the soil.' },
    bank: { default: 0.78, min: 0.34, max: 1.08, about: 'Amount of loose soil piled against the edges of the groove.' },
    travel: { default: 0.64, min: 0.4, max: 0.93, about: 'Seconds the tire spends cutting across the turn.' },
    spray: { default: 2.7, min: 1.2, max: 3.9, about: 'Launch speed of the clods flung back by the wheel.' },
  },
  variants: {
    hardpack: {
      about: 'A narrow tire leaves fine, closely spaced prints across firm clay.',
      colors: ['#da994f', '#582f20', '#ad6435'],
      params: { width: 0.245, bend: 0.03, bank: 0.34, count: 18, spray: 1.2 },
    },
    berm: {
      about: 'A fast outside turn throws a thick bank of red earth out of a deep rut.',
      colors: ['#edaa64', '#592414', '#b34d28'],
      params: { bend: -0.39, width: 0.45, travel: 0.42, bank: 1.06, spray: 3.8, count: 9 },
    },
    wetLoam: {
      about: 'Wide lugs bite slowly into a short stretch of dark, wet soil.',
      colors: ['#b79d79', '#372923', '#805538'],
      params: { length: 3, travel: 0.92, count: 8, width: 0.46, spray: 1.55, bend: 0.18 },
    },
  },
  build(fx) {
    const { length, width, bend, count, bank, travel, spray } = fx.p as Record<
      'length' | 'width' | 'bend' | 'count' | 'bank' | 'travel' | 'spray', number>;
    const k = Math.sqrt(fx.intensity);
    const size = length * k / 1.76;
    const pitch = Math.round(count);
    const lean = fx.rand.range(0.14, 0.25);
    const seed = fx.rand.range(0.1, 5);
    const calm = fx.reduced;
    const dur = 1.74;
    const p = {
      tire: 0.88 * width / length, pitch, bank, bend, lean, seed,
      head: (u: number) => calm ? 1 : Math.min(1, u * dur / travel),
      wear: (u: number) => Math.max(0, (u - 0.6) * 2.75),
    };
    const ground = { space: 'ground' as const, size, dur, glow: 0, ...materialShape('earth'),
      alpha: (u: number) => Math.min(1, u * (calm ? 6 : 24), (1 - u) * 9) };
    fx.shape(bikeTireRut, { ...ground, name: 'banks', p: { ...p, pass: 0 } });
    fx.shape(bikeTireRut, { ...ground, name: 'groove', p: { ...p, pass: 1 } });
    fx.shape(bikeTireRut, { ...ground, name: 'tread', p: { ...p, pass: 2 } });

    // Let each lug throw its own small fan from the instant it touches down.
    for (let i = 0; i < pitch; i++) {
      const s = (i + 0.5) / pitch;
      const x = 2 * s - 1;
      const side = i % 2 ? 1 : -1;
      const y = lean * x + bend * (0.55 - x * x);
      const speed = spray * k * (calm ? 0.22 : 1) * Math.min(1, 0.43 + s * 2.9);
      fx.sprites({ name: 'clods', space: 'ground', at: s * travel, count: 4 * fx.intensity,
        from: { shape: 'point', at: [x * size * 0.88, y * size + side * width * k * 0.39] },
        dir: Math.PI - side * fx.rand.range(0.65, 1.42), spread: 0.65, speed: [speed * 0.44, speed],
        drag: 2.6, gravity: 1.65 * speed, life: [0.28, 0.49], sprite: i % 3 ? 'shard' : 'puff',
        size: [width * k * 0.135, width * k * 0.29], aspect: [1, 1.6],
        sizeOver: u => Math.min(1, 0.38 + u * 6, (1 - u) * 1.9),
        color: materialPaint('earth'), glow: 0 });
    }
    fx.sound('whoosh', { pitch: 0.63, volume: 0.34 });
    fx.sound('hit', { at: travel * 0.46, pitch: 0.64, volume: 0.16 });
  },
});
