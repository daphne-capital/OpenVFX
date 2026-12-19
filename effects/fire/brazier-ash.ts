import { clamp01, defineEffect, ease, keys, TAU } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'fire.brazier-ash',
  title: 'Brazier sparks cooling into ash',
  category: 'fire',
  use: 'Play at the rim of a disturbed brazier as sparks lift out of the coals and turn to drifting grey flakes.',
  find: {
    en: ['brazier sparks cooling into ash', 'glowing cinders turn grey', 'campfire ash flakes', 'dying embers drifting down', 'sparks turning to ash'],
    zh: ['火盆里的火星冷却成灰', '火花化为灰烬', '篝火余烬', '飘落的灰片'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 2.55, center: [0, 1.12], extent: 2.05, extentMax: 2.75,
  kind: 'spray', objects: [],
  params: {
    count: { default: 29, min: 12, max: 50, about: 'Number of sparks that unfold into ash.' },
    radius: { default: 0.55, min: 0.24, max: 0.84, about: 'Half-width of the glowing coal bed.' },
    height: { default: 1, min: 0.68, max: 1.28, about: 'Height of the updraft relative to the fire.' },
    spread: { default: 0.84, min: 0.32, max: 1.13, about: 'Opening angle of the rising fan in radians.' },
    size: { default: 1, min: 0.72, max: 1.42, about: 'Width of the sparks and the flakes they become.' },
    cooling: { default: 0.4, min: 0.22, max: 0.59, about: 'Fraction of flight before the last hot edge goes out.' },
    flutter: { default: 0.17, min: 0.04, max: 0.3, about: 'Width of the sideways weave as the flakes drift.' },
    emission: { default: 0.42, min: 0.14, max: 0.63, about: 'Seconds over which the coal bed spits sparks.' },
  },
  variants: {
    banked: { about: 'A low fire sheds a few large flakes almost immediately.', params: { count: 14, height: 0.72, size: 1.36, cooling: 0.23, spread: 1.08 }, speed: 0.83 },
    stoked: { about: 'A quick blast of air sends a narrow fountain of bright cinders high above the grate.', params: { count: 48, height: 1.26, spread: 0.39, cooling: 0.58, emission: 0.2 }, speed: 1.18 },
    crossDraft: { about: 'Fine ash blows sideways off a wide bed of coals.', params: { radius: 0.82, size: 0.78, flutter: 0.29, count: 42, emission: 0.6 }, wind: 1.25 },
  },
  build(fx) {
    const { count, radius, height, spread, size, cooling, flutter, emission } = fx.p as Record<
      'count' | 'radius' | 'height' | 'spread' | 'size' | 'cooling' | 'flutter' | 'emission', number>;
    const calm = fx.reduced;
    const rise = height * (calm ? 0.58 : 1);
    const up = Math.PI / 2 + fx.rand.range(-0.09, 0.09);
    const width = size * (fx.look.theme.pixel > 0 ? 0.74 : fx.look.solid > 0 ? 1.17 : 1.84);
    const source = { shape: 'box' as const, w: radius * 1.65, h: 0.09 };
    const heat = keys([0, 0.48], [0.16, 1], [0.55, 0.72], [1, 0]);
    const tint = fx.recoloured('coals');
    // A broken seam of light at the mouth of the fire, not a solid platform.
    for (let i = 0; i < 7; i++) {
      const x = radius * (i - 3) * 0.27;
      const w = radius * fx.rand.range(0.19, 0.35);
      fx.shape(disc, {
        name: 'coals', at: fx.rand.range(0, 0.06), dur: emission + fx.rand.range(0.19, 0.45),
        pos: [x, fx.rand.range(-0.05, 0.04)], rot: fx.rand.range(-0.35, 0.35),
        size: [1.6 * w, 0.78 * w], alpha: heat, glow: 0.58,
        color: tint ? 'secondary' : 'bad', color2: tint ? 'primary' : 'gold', p: { radius: 0.49, bloom: 0.35, hole: -0.1 },
      });
    }
    fx.sprites({
      name: 'spatter', sprite: 'spark', from: source, emit: emission * 0.76, count: count * 0.86 * fx.intensity,
      life: [0.21, 0.49], speed: [2.2 * rise, 5.2 * rise], dir: up, spread: spread * 1.65,
      gravity: 8 * rise, drag: 2, size: [0.032 * width, 0.071 * width], aspect: [1.7, 3.4],
      sizeOver: keys([0, 0.6], [0.18, 1], [1, 0]), color: fx.recoloured('spatter') ? ['core', 'accent', 'primary'] : ['core', 'gold', 'bad'], glow: 0.85,
    });
    const painted = fx.recoloured('flakes');
    const light = fx.look.backdrop === 'light';
    // One piece of char for the entire flight: the narrow hot edge rolls over
    // to expose the broad, unlit face. The turn follows the particle's own age.
    fx.sprites({
      name: 'flakes', sprite: 'shard', count: count * fx.intensity, from: source, emit: emission,
      life: [1.31, 1.85], dir: up, spread, speed: [5.1 * rise, 8.7 * rise], drag: 2.8, gravity: 3.25 * rise,
      wobble: { amp: flutter * (calm ? 0.3 : 1), freq: calm ? 0.52 : 1.06 },
      size: [0.052 * width, 0.095 * width], rot: 'velocity', glow: 0.82,
      sizeOver: keys([0, 0.46], [0.1, 1], [0.73, 1], [0.91, 0.67], [1, 0]),
      alphaOver: keys([0, 1], [0.76, 1], [1, 0]),
      color: painted ? ['primary', 'secondary', 'accent', 'secondary', 'primary'] : ['core', 'gold', 'bad', 'gold', 'core', 'core', 'core', 'core', 'core'],
      each(p) {
        const cold = ease.smooth(clamp01((p.u - cooling + 0.16 + 0.18 * (p.r[0] - 0.5)) / 0.21));
        const roll = p.r[1] * TAU + p.age * (calm ? 2 : 5 + p.r[2] * 4);
        p.glow *= 1 - cold;
        p.aspect = (2.9 - 1.65 * clamp01(p.u / cooling)) * (1 - cold) + cold * (0.87 + p.r[3] * 0.55);
        p.rot += cold * (0.95 * Math.sin(roll) + 0.45);
        p.size *= 1 + cold * (0.58 * Math.abs(Math.cos(roll)) - 0.13);
        if (!painted) {
          const [r, g, b] = p.rgb;
          const grey = (r + g + b) / 3 * (light ? 0.76 : 0.53 + 0.36 * p.r[3]);
          p.rgb[0] += (grey - r) * cold;
          p.rgb[1] += (grey - g) * cold;
          p.rgb[2] += (grey - b) * cold;
        }
      },
    });
    fx.sound('hit', { volume: 0.19, pitch: 1.65 });
  },
});
