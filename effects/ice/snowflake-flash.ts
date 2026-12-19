import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';
import { exposure } from '../../shapes/lens.ts';
import { frostRosette } from '../../shapes/frost-rosette.ts';

export default defineEffect({
  id: 'ice.snowflake-flash', title: 'Snowflake flash', category: 'ice',
  use: 'Play at the point a freezing hit lands to flash cold white and scatter spinning snowflakes.',
  find: {
    en: ['cold white flash with snowflakes', 'snowflake flash', 'icy flash burst', 'frost glint', 'freeze hit with snow'],
    zh: ['雪花冷白闪光', '冰霜闪光', '雪花迸发', '冰冻命中'],
  },
  events: ['hit.light', 'hit.heavy'], timing: 'once', duration: 0.9,
  extent: 2.15, extentMax: 3, elemental: true, kind: 'spray', objects: [],
  params: {
    radius: { default: 1.72, min: 1.25, max: 2.4, about: 'Distance in units reached by the outer snow crystals.' },
    count: { default: 7, min: 4, max: 11, about: 'Number of branched flakes caught in the flash.' },
    size: { default: 0.4, min: 0.28, max: 0.53, about: 'Half-width of a large flying snowflake in units.' },
    branches: { default: 0.23, min: 0.12, max: 0.31, about: 'Length of each pair of side branches relative to an arm.' },
    spin: { default: 1.2, min: 0.25, max: 2.8, about: 'Turn in radians as each crystal coasts outward.' },
    flashRadius: { default: 1.36, min: 0.8, max: 1.94, about: 'Radius of the white pulse and its crystal imprint.' },
    flashTime: { default: 0.15, min: 0.1, max: 0.2, about: 'Seconds the initial flash takes to clear.' },
    powder: { default: 32, min: 10, max: 60, about: 'Number of fine grains of snow blown out between the flakes.' },
  },
  variants: {
    whiteout: { about: 'An ice-white flash washes over pale blue snowflakes for a sudden freeze.',
      colors: ['#b3edff', '#5182d0', '#e2faff', '#ffffff'], params: { flashTime: 0.19, flashRadius: 1.68, powder: 48, size: 0.46 } },
    flurry: { about: 'A broad flurry of small, fast-turning flakes for a freezing blast.',
      params: { count: 11, radius: 2.3, size: 0.31, spin: 2.5, powder: 58 } },
    diamondDust: { about: 'A sharp pinpoint flash with four large, slow crystals for a precise strike.',
      params: { count: 4, size: 0.52, radius: 1.42, spin: 0.35, flashRadius: 0.84, flashTime: 0.11, powder: 13 } },
    polarNight: { about: 'A lingering blue and violet shimmer for a nocturnal frost spell.',
      colors: ['#76e5ff', '#705ac9', '#bdadff', '#f4ffff'], speed: 0.78, params: { branches: 0.3, flashRadius: 1.8, spin: 0.65 } },
  },
  build(fx) {
    const { radius, count, size, branches, spin, flashRadius, flashTime, powder } = fx.p as Record<
      'radius' | 'count' | 'size' | 'branches' | 'spin' | 'flashRadius' | 'flashTime' | 'powder', number>;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.angle();
    const calm = fx.reduced;
    if (!calm) {
      fx.post(exposure, { name: 'gleam', flash: true, dur: flashTime,
        color: fx.recoloured('gleam') ? 'primary' : 'core', color2: 'secondary',
        p: { peak: 0.43, dip: 0, split: 0.75 } });
      fx.shape(burst, {
        name: 'flash', dur: flashTime, size: u => flashRadius * k * (0.55 + 0.45 * ease.outExpo(u)),
        rot: phase + Math.PI / 6, color: 'accent', color2: fx.recoloured('flash') ? 'primary' : 'core',
        glow: 0.9, alpha: fall(0.19, ease.out),
        p: { spikes: 6, sharp: 3, inner: u => 0.46 * (1 - u), jitter: 0.08 },
      });
    }
    // The imprint opens from the white point and folds away before the smaller crystals melt.
    const open = keys([0, 0.26], [0.22, 1], [0.48, 0.91], [1, 0]);
    fx.shape(frostRosette, {
      name: 'imprint', dur: calm ? 0.65 : flashTime + 0.26,
      size: u => flashRadius * k * open(u) * (calm ? 0.66 : 0.81), rot: phase,
      color: fx.recoloured('imprint') ? 'primary' : 'core', color2: 'accent', color3: 'core', glow: 0.52, alpha: fall(0.56),
      p: { width: 0.067, branch: branches },
    });
    const fallGrain = fall(0.21);
    fx.sprites({
      name: 'powder', sprite: 'mote', count: powder * fx.intensity, emit: 0.085, life: [0.29, 0.58],
      from: { shape: 'disc', r: radius * 0.18 * k }, speed: [radius * k, radius * k * (calm ? 1.6 : 4.3)],
      gravity: 2.3, drag: 4.8, size: [0.045, 0.08], sizeOver: u => fallGrain(u) / fx.look.chunk,
      color: ['core', 'accent', 'primary', 'secondary'], glow: 0.72,
    });
    // Stagger the tips around a common launch circle, alternating near and far crystals.
    const n = Math.max(3, Math.round(count * Math.min(1.35, k) * (calm ? 0.7 : 1)));
    for (let i = 0; i < n; i++) {
      const angle = phase + (i + fx.rand.range(-0.17, 0.17)) * 2 * Math.PI / n;
      const distance = radius * k * fx.rand.range(0.87, 1) * (i % 2 ? 0.75 : 1);
      const dx = Math.cos(angle) * distance, dy = Math.sin(angle) * distance;
      const turn = fx.rand.sign() * spin * fx.rand.range(0.6, 1.12) * (calm ? 0.12 : 1);
      const orient = fx.rand.angle();
      const half = size * k * fx.rand.range(0.73, 1.14);
      const melt = keys([0, 0.17], [0.17, 1], [0.53, 0.96], [0.84, 0.52], [1, 0]);
      fx.shape(frostRosette, {
        name: 'snowflakes', at: fx.rand.range(0.015, 0.095), dur: fx.rand.range(0.56, 0.76),
        pos: u => {
          const travel = calm ? 0.7 + 0.1 * u : 0.48 + 0.41 * ease.outCubic(u) + 0.11 * u;
          return [dx * travel, dy * travel];
        },
        size: u => half * melt(u), rot: u => orient + turn * ease.out(u),
        color: fx.recoloured('snowflakes') ? (i % 2 ? 'primary' : 'secondary') : (i % 3 ? 'core' : 'accent'),
        color2: i % 2 ? 'secondary' : 'primary', color3: 'core',
        glow: 0.35, alpha: fall(0.7), p: { branch: branches, width: 0.081 },
      });
    }
    fx.sound('hit', { pitch: 1.65, volume: 0.47 });
  },
});
