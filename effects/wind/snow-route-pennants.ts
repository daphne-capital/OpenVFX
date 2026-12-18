import { defineEffect, keys } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { routeDrift, routePennant, routeStake } from '../../shapes/wind-snow-route-pennants.ts';

type Param = 'markers' | 'height' | 'length' | 'breadth' | 'flutter' | 'beats' | 'powder' | 'glitter' | 'drift';

function ridge(fx: Fx<Param>, calm: boolean) {
  const p = fx.p;
  const count = Math.round(p.markers);
  const phase = fx.rand.next();
  const span = 2.76;
  const sink = keys([0, 1], [0.42, 0.38], [0.64, 0]);
  const settle = { size: keys([0, 1], [0.32, 0]) };
  const breeze = calm ? 0.32 : 1;
  const blocks = fx.look.theme.pixel > 0;
  const particles = fx.intensity * (blocks ? 0.44 : 1);
  const flake = Math.sqrt(fx.intensity) * (blocks ? 0.84 : 1.78) / Math.sqrt(fx.look.chunk);

  // Back to front: each successive stake catches the same gust a little later.
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const run = 3.14 + 0.37 * (count - 3);
    const x = -2.14 + run * (0.8 * t + 0.2 * t * t);
    const h = p.height * (0.83 + 0.17 * t + 0.11 * Math.sin(Math.PI * t));
    const gap = run / (count - 1) * (0.8 + 0.4 * t + 0.2 / (count - 1));
    const reach = p.length * Math.min(1.08, 1.16 * gap / h);
    const pos: Vec2 = [x + h * 0.42, -0.44 * x / span + h * 0.56];
    const size: Vec2 = [0.64 * h, 0.78 * h];
    const close = { p: { rise: sink }, size: keys([0, 1], [0.64, 1], [0.72, 0]) };
    fx.shape(routeStake, {
      name: 'stakes', pos, size, color: 'secondary', color2: 'core', color3: 'accent', close,
    });
    fx.shape(routePennant, {
      name: 'cloth', pos, size, color: i % 2 ? 'primary' : 'accent', color2: 'secondary', color3: 'core',
      p: {
        phase: phase + 0.37 * t, cycles: calm ? 1 : Math.round(p.beats),
        reach, breadth: p.breadth * Math.min(1, 0.39 + reach), billow: p.flutter * breeze,
      }, close,
    });
  }
  fx.shape(routeDrift, {
    name: 'snowbank', size: [span * 1.08, 1.08], color: 'primary', color2: 'secondary', color3: 'core',
    p: { depth: p.drift }, close: { size: keys([0, 1], [0.48, 1], [0.81, 0]), p: { depth: keys([0, 1], [0.47, 0.88], [0.8, 0]) } },
  });

  // Streaks aloft and slower twinkling crystals skimming the contour of the bank.
  fx.sprites({
    name: 'powder', sprite: 'spark', rate: p.powder * particles, life: [0.58, 1],
    from: { shape: 'box', at: [-1.17 * breeze, 1.2], w: 3.12, h: 1.9 }, dir: 0, spread: 0.22,
    speed: [1.9 * breeze, 2.65 * breeze], gravity: 0.96, size: [0.032 * flake, 0.061 * flake],
    aspect: [1.5, 3.3], color: ['secondary', 'core', 'primary'], sizeOver: keys([0, 0], [0.2, 1], [0.66, 0.84], [1, 0]),
    close: settle,
  });
  fx.sprites({
    name: 'crystals', sprite: 'flare', rate: p.glitter * particles, life: [0.52, 1],
    from: { shape: 'line', from: [-2.56, 0.66], to: [1.12, 0.1] }, dir: 0, spread: 0.48,
    speed: [1.18 * breeze, 1.82 * breeze], gravity: 0.43, rot: [-0.32, 0.32], spin: [-1, 1],
    size: [0.06 * flake, 0.15 * flake], sizeOver: keys([0, 0], [0.28, 0.46], [0.46, 1], [0.61, 0.42], [1, 0]),
    color: ['primary', 'core', 'accent'], glow: 0.46, close: settle,
  });
  fx.sound('whoosh', { loop: true, volume: 0.14, pitch: 0.74 });
}

export default defineEffect({
  id: 'wind.snow-route-pennants', title: 'Windblown cloth markers in snow', category: 'wind',
  use: 'Place at the centre of a snowy ridge to mark a route with a row of forked pennants snapping in the wind.',
  find: {
    en: ['windblown cloth markers in snow', 'snow route pennants', 'fluttering trail flags', 'alpine waymarkers', 'piste flags in spindrift'],
    zh: ['雪地迎风布标', '雪山路标旗', '风吹雪中飘动的三角旗', '雪道指引旗'],
  },
  events: ['weather.snow'], timing: 'loop', duration: 2, release: 0.52,
  extent: 3, extentMax: 3.6, center: [0, 0.9], kind: 'strips', objects: ['stakes', 'snowbank'],
  params: {
    markers: { default: 3, min: 2, max: 5, about: 'Number of cloth markers along the ridge, rounded to whole stakes.' },
    height: { default: 2.12, min: 1.56, max: 2.36, about: 'Height of the nearest marker in world units.' },
    length: { default: 0.71, min: 0.48, max: 0.79, about: 'Reach of the cloth relative to its stake at normal spacing.' },
    breadth: { default: 0.34, min: 0.21, max: 0.39, about: 'Width of the fabric at its binding relative to pole height.' },
    flutter: { default: 1, min: 0.28, max: 1.42, about: 'Depth of the waves travelling towards each forked tip.' },
    beats: { default: 4, min: 2, max: 6, about: 'Whole folds passing each stake per two-second loop.' },
    powder: { default: 35, min: 8, max: 72, about: 'Snow streaks blown through the flags per second.' },
    glitter: { default: 22, min: 6, max: 84, about: 'Ice crystals catching the light per second above the ridge.' },
    drift: { default: 1, min: 0.6, max: 1.28, about: 'Thickness of the layered snowbank around the stakes.' },
  },
  variants: {
    snowGlitter: {
      about: 'A low stream of sparkling crystals sweeps across untouched snow without any route markers.',
      parts: { cloth: { off: true }, stakes: { off: true }, crystals: { size: 1.5 } },
      colors: ['#84ceff', '#446bab', '#f4c45c', '#f7fdff'], params: { glitter: 82, powder: 12, drift: 1.22 },
    },
    rescue: {
      about: 'Two broad orange rescue flags whip above heavy blowing powder at a mountain landing zone.',
      parts: { cloth: { colors: ['#ff6228', '#bb2431', '#ffb32b', '#fff2ca'] } },
      params: { markers: 2, breadth: 0.39, flutter: 1.4, beats: 5, powder: 68 },
    },
    frostLine: {
      about: 'Five narrow blue pennants barely stir along a quiet frozen traverse.',
      colors: ['#399bda', '#335399', '#61eddc', '#e3fbff'], speed: 0.75,
      params: { markers: 5, height: 1.72, breadth: 0.23, flutter: 0.4, beats: 2, glitter: 9, powder: 10 },
    },
  },
  build(fx) { ridge(fx, false); },
  reduced(fx) { ridge(fx, true); },
});
