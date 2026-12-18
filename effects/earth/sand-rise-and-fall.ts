import { defineEffect, fade } from '../../core/index.ts';

export default defineEffect({
  id: 'earth.sand-rise-and-fall',
  title: 'Gentle sand rise and fall',
  category: 'earth',
  use: 'Place at ground level where a soft gust lifts a pocket of loose sand and lets the grains settle back down.',
  find: {
    en: ['gentle sand rise and fall', 'sand grains lifting and settling', 'soft drift of desert sand', 'sand welling up', 'little dune puff'],
    zh: ['沙粒轻轻升起落下', '细沙飘起又落下', '微风扬沙', '沙丘起伏', '沙尘回落'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 2.3, center: [0, 0.72], extent: 1.72, extentMax: 2.4,
  kind: 'spray', objects: [], elemental: true,
  params: {
    count: { default: 150, min: 75, max: 240, about: 'Number of grains carried up by the gust.' },
    height: { default: 1.1, min: 0.55, max: 1.55, about: 'Height of the loftiest grains above the bed.' },
    radius: { default: 1.14, min: 0.76, max: 1.68, about: 'Half width of the shifting sand bed.' },
    grain: { default: 0.043, min: 0.03, max: 0.062, about: 'Size of individual grains in the lifted veil.' },
    spread: { default: 0.82, min: 0.4, max: 1.2, about: 'Sideways drift of grains as they return to the ground.' },
    flight: { default: 1.08, min: 0.85, max: 1.3, about: 'Seconds the high grains spend in the air.' },
    ridge: { default: 0.2, min: 0.1, max: 0.32, about: 'Thickness of the sand folds at the foot of the gust.' },
  },
  variants: {
    dune: { about: 'A wide slow breath of ochre sand for a windswept dune.', colors: ['#e7ad57', '#99542b', '#ffe2a0'], params: { radius: 1.65, spread: 1.17, flight: 1.3, grain: 0.035, count: 220 } },
    cinder: { about: 'A tight spout of coarse volcanic grit over hot ground.', colors: ['#ae7563', '#653f43', '#ffb973'], params: { radius: 0.8, height: 1.5, grain: 0.06, spread: 0.43, count: 94 } },
    shoal: { about: 'A shallow ripple of pale wet sand for a receding wave.', colors: ['#eed4a9', '#968575', '#a8d8d4'], params: { height: 0.56, flight: 1.06, ridge: 0.12, spread: 1.1 }, speed: 0.85 },
  },
  build(fx) {
    const { count, height, radius, grain, spread, flight, ridge } = fx.p;
    const size = Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const settle = (u: number) => Math.min(1, u / 0.15, (1 - u) / 0.25);
    const crest = (u: number) => Math.sin(Math.PI * u) ** 2;
    // Two offset slip faces and a sliver of sunlit crest roll into the landing.
    for (let i = 0; i < 3; i++) {
      const side = i === 1 ? 1 : -1;
      const span = radius * size * [1, 0.81, 0.61][i]!;
      const thickness = ridge * size * [1, 0.72, 0.3][i]!;
      fx.ribbon({
        name: 'folds', at: 0.045 * i, dur: 2.1 - 0.06 * i,
        color: i === 0 ? 'secondary' : i === 1 ? 'primary' : 'accent',
        path: (s, u) => {
          const x = 2 * s - 1;
          const offset = x - side * (0.3 - 0.55 * u);
          const hump = Math.exp(-5 * offset * offset);
          const y = (0.9 + i * 0.24) * hump * (0.35 + crest(u)) - 0.17 * i;
          return [span * x, ridge * size * y];
        },
        width: u => thickness * fade(0.18, 0.72)(u), taper: s => Math.sin(Math.PI * s) ** 0.75,
      });
    }
    // Equal launch and return levels: v = 4h/t and g = 2v/t.
    for (let i = 0; i < 3; i++) {
      const time = flight * [0.72, 1, 0.85][i]!;
      const lift = height * size * [0.58, 1, 0.76][i]!;
      const speed = 4 * lift / time;
      const width = grain * size * (flat ? 0.69 : 1.28) * [0.85, 1, 0.76][i]!;
      const fan = Math.min(0.32, Math.atan(spread * size / (speed * time)));
      fx.sprites({
        name: i === 1 ? 'grains' : 'sift', at: 0.08 + i * 0.15, emit: 0.39,
        count: Math.round(count * fx.intensity * [0.32, 0.41, 0.27][i]!),
        sprite: 'mote', from: { shape: 'disc', r: 0.14 * radius * size },
        dir: Math.PI / 2 + (i - 1) * fan * 0.43, spread: fan,
        speed: [0.94 * speed, speed], gravity: 2 * speed / time, life: [0.88 * time, 0.97 * time],
        size: [0.69 * width, 1.42 * width], sizeOver: settle,
        color: i === 0 ? 'secondary' : i === 1 ? 'primary' : 'accent', glow: 0,
      });
    }
    fx.sound('whoosh', { volume: 0.16, pitch: 0.76 });
  },
});
