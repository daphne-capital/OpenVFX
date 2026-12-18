import { defineEffect, fall, keys } from '../../core/index.ts';
import { haulingCord, scuffedBark } from '../../shapes/rope-bark-scuff.ts';

export default defineEffect({
  id: 'nature.rope-bark-scuff',
  title: 'Climbing rope scuffing bark',
  category: 'nature',
  use: 'Place at the edge of a tree where a weighted climbing rope slips twice and tears away bark.',
  find: {
    en: ['climber rope scuffing bark', 'climbing rope rubbing tree trunk', 'rope friction on wood', 'abseil bark scrape', 'bark chips falling'],
    zh: ['攀爬绳磨破树皮', '攀岩绳摩擦树干', '绳索擦过树皮', '树皮碎屑掉落'],
  },
  events: ['hit.light'],
  timing: 'once',
  duration: 1.18,
  extent: 1.72,
  extentMax: 2.3,
  kind: 'spray',
  objects: ['bark', 'rope'],
  params: {
    breadth: { default: 0.65, min: 0.43, max: 0.84, about: 'Width of the ridged patch of trunk behind the scrape.' },
    grain: { default: 6, min: 3, max: 9, about: 'Number of furrows running along the bark.' },
    gauge: { default: 0.069, min: 0.044, max: 0.1, about: 'Thickness of the braided climbing line.' },
    bend: { default: 0.72, min: 0.34, max: 0.89, about: 'How sharply the rope turns around the trunk.' },
    slip: { default: 0.81, min: 0.3, max: 1.25, about: 'Length of braid fed past the bark in two pulls.' },
    gouge: { default: 0.86, min: 0.48, max: 1.28, about: 'Length of the torn grooves exposed under the rope.' },
    count: { default: 13, min: 5, max: 24, about: 'Number of flakes thrown loose by the main pull.' },
    speed: { default: 3.1, min: 1.6, max: 4.6, about: 'Launch speed of loose bark chips before they tumble.' },
  },
  variants: {
    pine: { about: 'A thick orange line strips pale splinters from a deeply furrowed pine.',
      colors: ['#d99650', '#593124', '#ff531c', '#fff1be'], params: { gauge: 0.094, grain: 8, count: 22, gouge: 1.19 } },
    rappel: { about: 'A thin cord runs fast and nearly straight for a running descent.',
      speed: 1.32, params: { gauge: 0.049, bend: 0.37, slip: 1.22, speed: 4.4 }, parts: { rope: { colors: ['#31e5e1', '#233750', '#f2ffff'] } } },
    snag: { about: 'A slow tug on a sharply bent rope frees only a few heavy chips.',
      speed: 0.75, params: { slip: 0.33, bend: 0.88, breadth: 0.49, count: 6, speed: 2, grain: 3 }, parts: { dust: { off: true } } },
  },
  build(fx) {
    const { breadth, grain, gauge, bend, slip, gouge, count, speed } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const span = keys([0, 0], [0.12, 1], [0.71, 1], [0.8, 0.85], [0.93, 0.24], [0.99, 0]);
    const pull = keys([0, 0], [0.14, 0], [0.22, 0.42], [0.34, 0.59], [0.43, 0.56], [0.51, 0.93], [0.62, 1], [1, 1]);
    const grip = keys([0, 0.11], [0.14, 0], [0.24, -0.038], [0.39, 0.016], [0.48, -0.056], [0.68, 0.026], [1, 0.14]);
    const size = (u: number) => 1.72 * k * span(u);
    fx.shape(scuffedBark, {
      name: 'bark', dur: 1, size, color: 'secondary', color2: 'primary', color3: 'core', glow: 0,
      p: { breadth, grain },
    });
    // The exposed wood stays put when the rope springs away from the second bite.
    for (let i = 0; i < 4; i++) {
      const x = -0.072 - i * 0.074;
      const length = gouge * [0.93, 1.2, 1.07, 0.67][i]!;
      const nick = i * 2.4;
      fx.ribbon({
        name: 'scuff', dur: 1, color: i % 2 ? 'primary' : 'core', glow: 0,
        width: u => (0.126 - i * 0.02) * k * span(u) * Math.min(1, 4 * pull(u)),
        head: u => pull(u), taper: s => Math.sin(Math.PI * s) ** 0.6 * (0.8 + 0.2 * Math.sin(s * 32 + nick)),
        path: (s, u) => [k * span(u) * (x + 0.015 * Math.sin(19 * s + nick) - 0.11 * s * s),
          k * span(u) * length * (0.3 + i * 0.038 - s)],
      });
    }
    fx.shape(haulingCord, {
      name: 'rope', dur: 1, size, color: 'accent', color2: 'primary', color3: 'core', glow: 0,
      p: { gauge, bend, slip: u => slip * pull(u), grip },
    });
    for (const [at, weight] of [[0.16, 1], [0.46, 0.74]] as [number, number][]) {
      fx.sprites({
        name: 'chips', at, emit: 0.12, sprite: 'shard', count: count * weight * fx.intensity,
        life: [0.27, 0.51], dir: -0.18, spread: 1.65, speed: [speed * 0.45, speed], drag: 1.6,
        gravity: 6.6, size: [0.06, 0.112], aspect: [1.3, 2.6], spin: [-10, 10],
        sizeOver: fall(0.57), color: ['core', 'primary', 'secondary'], glow: 0,
      });
      fx.sprites({
        name: 'dust', at: at + 0.035, emit: 0.105, sprite: 'mote', count: count * 1.5 * weight * fx.intensity,
        life: [0.31, 0.54], dir: 0.42, spread: 2.35, speed: [0.38 * speed, 1.16 * speed], drag: 3.2,
        gravity: 1.8, size: [0.022, 0.051], sizeOver: fall(0.23), color: ['core', 'accent', 'primary'], glow: 0.12,
      });
      fx.sound('hit', { at });
    }
  },
});
