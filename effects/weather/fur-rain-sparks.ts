import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import { rainGlint, rainPelt } from '../../shapes/fur-rain-sparks.ts';

export default defineEffect({
  id: 'weather.fur-rain-sparks',
  title: 'Rain sparks on fur',
  category: 'weather',
  use: 'Place at the crest of a creature’s back for a shower of drops that flash on the fur and scatter as bright beads.',
  find: {
    en: ['rain sparks on fur', 'raindrops hitting a pelt', 'wet fur sparkles', 'spark shower on animal coat', 'static fur fizz'],
    zh: ['雨滴落在毛皮上', '湿毛闪光', '毛发上的雨点', '皮毛火花'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 1.45, elemental: true,
  extent: 1.55, extentMax: 2.05, center: [0, 0.34],
  kind: 'spray', objects: ['fur'],
  params: {
    count: { default: 8, min: 4, max: 13, about: 'Number of impacts across the coat.' },
    radius: { default: 1.45, min: 1.05, max: 1.85, about: 'Half width of the furry back and the shower.' },
    depth: { default: 0.84, min: 0.58, max: 1.02, about: 'Length of the hanging locks of fur.' },
    comb: { default: 0.18, min: 0.04, max: 0.31, about: 'How far the tips of the locks turn outwards.' },
    height: { default: 1.46, min: 0.87, max: 1.87, about: 'Distance the rain falls before it hits the coat.' },
    fallTime: { default: 0.23, min: 0.16, max: 0.34, about: 'Seconds each drop takes to reach the coat.' },
    flash: { default: 0.31, min: 0.19, max: 0.44, about: 'Reach of the star at each wet tip.' },
    spray: { default: 3.3, min: 1.8, max: 4.7, about: 'Speed of the beads that jump off each tuft.' },
    sweep: { default: 0, min: 0, max: 1, about: 'Order the hits from left to right, with 0 for scattered rain.' },
  },
  variants: {
    poppingTrail: {
      about: 'A line of gold sparks pops from tuft to tuft along a russet coat without falling rain.',
      colors: ['#de653a', '#632238', '#ffbe46', '#fff8bf'], parts: { rain: { off: true } },
      params: { sweep: 1, count: 12, flash: 0.39, spray: 2.6, depth: 0.68 },
    },
    sleet: {
      about: 'A dense icy shower skips high over a short blue coat.',
      colors: ['#439ad6', '#203562', '#75faff'], params: { count: 13, depth: 0.6, fallTime: 0.16, spray: 4.5, flash: 0.22 },
    },
    dewdrops: {
      about: 'A few large mint glints settle slowly on long soft locks.',
      colors: ['#45b99d', '#175358', '#d6ff83'], speed: 0.78,
      params: { count: 4, depth: 1, height: 0.9, fallTime: 0.33, spray: 1.9, flash: 0.43 },
    },
  },
  build(fx) {
    const p = fx.p;
    const n = Math.max(3, Math.round(p.count * Math.sqrt(fx.intensity)));
    const open = keys([0, 0.15], [0.1, 1], [0.75, 1], [0.95, 0]);
    fx.shape(rainPelt, {
      name: 'fur', dur: 1.38, size: [p.radius, 0.85], pos: [0, -0.31], alpha: open,
      color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
      p: { comb: p.comb, depth: p.depth },
    });
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1);
      const scattered = (s * (n - 1) * 0.618 + fx.rand.range(0.12, 0.23)) % 1;
      const x = ((1 - p.sweep) * (scattered * 2 - 1) + p.sweep * (2 * s - 1)) * 0.8 * p.radius;
      const y = 0.02 - 0.34 * (x / p.radius) ** 2;
      const at = p.fallTime + s * 0.69;
      const mass = fx.rand.range(0.74, 1.15);
      const height = p.height * mass;
      const life = p.fallTime;
      fx.sprites({
        name: 'rain', at: at - life, sprite: 'spark', count: 1, life,
        from: { shape: 'point', at: [x - 0.16 * height, y + height] }, dir: 0, spread: 0, speed: 0.16 * height / life,
        gravity: 2 * height / (life * life), rot: -1.41, size: 0.068 * mass, aspect: 4.6,
        sizeOver: keys([0, 0], [0.25, 0.75], [0.8, 1], [1, 0.55]), color: ['primary', 'accent', 'core'], glow: 0.66,
      });
      fx.shape(rainGlint, {
        name: 'pops', at: at - 0.018, dur: 0.24, pos: [x, y], size: mass * p.flash,
        color: 'core', color2: 'accent', glow: 0.78, rot: fx.rand.range(-0.3, 0.3),
        alpha: keys([0, 0.2], [0.14, 1], [0.44, 0.86], [1, 0]),
      });
      fx.sprites({
        name: 'spray', at, sprite: 'spark', from: { shape: 'point', at: [x, y] }, count: 5 * fx.intensity,
        dir: 1.57, spread: 1.28, speed: [p.spray * 0.58, p.spray], gravity: 12,
        life: [0.19, 0.34], size: [0.036, 0.065], aspect: [1.1, 2.4],
        sizeOver: fall(0.36, ease.out), color: ['core', 'accent', 'primary'], glow: 0.85,
      });
    }
    fx.sound('hit', { at: p.fallTime, volume: 0.22 });
  },
});
