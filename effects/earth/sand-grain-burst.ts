import { defineEffect, fall, keys } from '../../core/index.ts';

export default defineEffect({
  id: 'earth.sand-grain-burst',
  title: 'Sand grain burst',
  category: 'earth',
  use: 'Play at the point where a foot or small impact kicks a pinch of sand into the air.',
  find: {
    en: ['short sand grain burst', 'sand spurt', 'kick up sand', 'grit spray', 'sand scattering', 'sand impact'],
    zh: ['沙粒短促喷发', '沙粒飞溅', '扬沙', '砂砾迸散', '沙地冲击'],
  },
  events: ['hit.light'],
  timing: 'once',
  duration: 0.56,
  extent: 1.65,
  extentMax: 2.35,
  center: [0, 0.32],
  kind: 'spray',
  objects: [],
  elemental: true,
  params: {
    count: { default: 56, min: 28, max: 88, about: 'Number of sand grains in the main fan.' },
    grainSize: { default: 0.055, min: 0.036, max: 0.078, about: 'Half-width of the larger grains in the spray.' },
    speed: { default: 7.3, min: 5.4, max: 9, about: 'Launch speed of the leading grains.' },
    spread: { default: 2.35, min: 1.1, max: 3, about: 'Opening angle in radians of the rising fan.' },
    drag: { default: 3.6, min: 2.7, max: 6, about: 'Resistance slowing the grains after launch.' },
    scatter: { default: 1, min: 0.55, max: 1.25, about: 'Reach of the low grains skimming to either side.' },
    wake: { default: 0.32, min: 0.16, max: 1.15, about: 'Width of the two curved ridges pushed out at the surface.' },
  },
  variants: {
    broth: {
      about: 'Tiny pale grains break the surface of amber broth inside two widening ripples.',
      colors: ['#ffce65', '#a84c16', '#fff1ba', '#fff9dd'],
      params: { grainSize: 0.038, count: 78, drag: 5.6, speed: 6.1, spread: 2.95, scatter: 0.63, wake: 1.1 },
      gravity: 0.53, speed: 0.82, parts: { fines: { density: 0.38 }, ridges: { speed: 0.82 } },
    },
    dune: {
      about: 'A broad, low spray of sunlit ochre sand for a sliding heel.',
      colors: ['#f3bd65', '#b66b37', '#ffe89c'],
      params: { spread: 3, scatter: 1.25, speed: 6.3, count: 84, grainSize: 0.047 },
      stretch: [1.25, 0.72],
    },
    gravel: {
      about: 'A narrow kick of coarse slate grit with heavy chips and few fine grains.',
      colors: ['#a8b2c4', '#566379', '#eadabc'],
      params: { grainSize: 0.078, count: 31, spread: 1.22, speed: 8.6, scatter: 0.68 },
      parts: { fines: { off: true } },
    },
    moonDust: {
      about: 'Pale lunar dust kicks up in a wide fan and falls back in slow arcs.',
      colors: ['#c8cfdb', '#8791a4', '#e1e5ec', '#f7f8fb'],
      speed: 0.21, gravity: 1.55, stretch: [1.48, 1.38], glow: 0,
      params: { count: 82, grainSize: 0.047, speed: 5.7, spread: 2.48, drag: 2.75 },
      parts: { ridges: { off: true }, skippers: { off: true }, fines: { density: 0.42 } },
    },
  },
  build(fx) {
    const { count, grainSize, speed, spread, drag, scatter, wake } = fx.p;
    const n = fx.intensity;
    const k = Math.sqrt(n);
    const pixel = fx.look.theme.pixel > 0;
    const g = grainSize * k * (pixel ? 0.93 : 1.5) / Math.sqrt(fx.look.chunk);
    const up = Math.PI / 2;
    const tilt = fx.rand.range(-0.13, 0.13);

    // Two broken lips of the divot, seen edge on. They flatten as the grains clear it.
    for (const side of [-1, 1]) {
      fx.ribbon({
        name: 'ridges', dur: 0.19 + wake * 0.14, space: 'ground',
        path: (s, u) => {
          const a = (s - 0.5) * 2.78 + (side < 0 ? Math.PI : 0) + tilt;
          const r = k * wake * (1 - 0.86 * (1 - u) ** 3);
          return [Math.cos(a) * r, 0.29 * Math.sin(a) * r];
        },
        width: keys([0, 0.035 * k], [0.19, 0.085 * k], [1, 0]),
        taper: s => Math.sin(Math.PI * s), color: ['secondary', 'gold', 'accent'],
      });
      fx.sprites({
        name: 'skippers', sprite: 'shard', count: count * 0.26 * n,
        dir: up + side * 1.22, spread: 0.52, life: [0.16, 0.33],
        speed: [3.3 * scatter * k, 7.2 * scatter * k], drag: 4, gravity: 11 * k,
        size: [g * 0.72, g * 1.24], aspect: [1, 1.4], rot: [0, Math.PI],
        sizeOver: fall(0.48), glow: 0,
        color: fx.recoloured('skippers') ? 'secondary' : ['secondary', 'gold', 'accent'],
      });
    }

    // A few fast, separate tips above the denser fan, then a slower refill of fines.
    fx.sprites({
      name: 'grains', sprite: 'shard', count: count * n, emit: 0.045,
      dir: up + tilt, spread, speed: [speed * 0.45 * k, speed * k], drag,
      gravity: 14 * k, life: [0.27, 0.46], size: [g * 0.65, g * 1.22],
      aspect: [0.85, 1.25], rot: [0, Math.PI], sizeOver: fall(0.55),
      color: fx.recoloured('grains') ? ['primary', 'primary', 'secondary'] : ['core', 'gold', 'gold', 'primary'],
      glow: 0.06,
    });
    fx.sprites({
      name: 'fines', sprite: 'mote', at: 0.035, emit: 0.065, count: count * (pixel ? 0.58 : 1.12) * n,
      dir: up - tilt, spread: spread * 0.85, speed: [speed * 0.25 * k, speed * 0.77 * k],
      gravity: 8 * k, drag: drag + 1.8, life: [0.22, 0.42], size: [g * 0.48, g * 0.92],
      color: fx.recoloured('fines') ? 'accent' : ['core', 'gold', 'gold', 'accent'],
      sizeOver: fall(0.5), alphaOver: fall(0.58), glow: 0.08,
    });
    fx.sound('hit', { volume: 0.24, pitch: 1.4 });
  },
});
