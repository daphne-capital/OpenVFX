import { TAU, defineEffect, fade, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';

type Params = 'speed' | 'powder' | 'fan' | 'hardness' | 'grain' | 'veil' | 'glitter' | 'track';

/** The period, in seconds. 2 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon); every particle life divides it. */
const PERIOD = 2;
/** The direction the runner travels, along +x. Powder is thrown the other way, up and back. */
const BACK = Math.PI;

/**
 * The runner glide, shared by the full and the reduced-motion version. `calm` slows the powder to a gentle drift, with
 * no twinkle, for players who turned motion down: the idea (a fan of powder behind a sliding runner) stays.
 */
function glide(fx: Fx<Params>, calm: boolean): void {
  const n = fx.intensity;
  const go = fx.p.speed * (calm ? 0.45 : 1);
  // Hard crust throws a finer, flatter, faster, brighter spray; soft crust a heavier, higher, slower one.
  const hard = fx.p.hardness;
  const chunky = 1.25 - 0.5 * hard;
  const flat = 0.78 + 0.5 * hard;
  const flatter = 0.6 + 0.4 * (1 - hard);
  // Flat themes draw marks bigger and have no see-through paint: powder there is solid and shrinks away.
  const solid = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const bright = 1 + 0.5 * fx.look.edge;

  // The fan leaves the runner, up and back: its middle direction, and how wide the fan is.
  const mid = BACK - 0.38 * (0.7 + 0.5 * flatter);
  const wide = fx.p.fan;

  // The runner itself: an upturned blade of wood, a little way along the crust.
  fx.ribbon({
    name: 'runner',
    // A faint chatter over the crust: the blade hums as it runs.
    path: (s, u) => {
      const x = -0.55 + 1.5 * s;
      const lift = s > 0.78 ? ((s - 0.78) / 0.22) ** 2 * 0.2 : 0;
      return [x, 0.04 + lift + 0.012 * Math.sin(TAU * (6 * u + 2 * s))];
    },
    width: Math.max(0.1 * chunk, 0.13),
    taper: (s) => 0.45 + 0.55 * Math.min(1, s * 3),
    color: 'accent',
    alpha: 1,
    glow: 0.3,
    close: { size: ramp(1, 0), alpha: ramp(1, 0) },
  });

  // The groove it leaves behind: a thin line cut in the crust, which narrows to nothing far back.
  const reach = 1.3 + 3.2 * fx.p.track;
  fx.ribbon({
    name: 'groove',
    path: (s, u) => [-0.5 - reach * (1 - s), -0.02 - 0.02 * (1 - s) + 0.016 * (1 - s) * Math.sin(TAU * (4 * u - 2 * s))],
    width: Math.max(0.08 * chunk, 0.1),
    taper: (s) => Math.min(1, s * 1.6) ** 0.8,
    color: ['secondary', 'secondary', 'accent'],
    alpha: solid ? 1 : 0.8,
    glow: 0.2,
    close: { size: ramp(1, 0), alpha: ramp(1, 0) },
  });

  // The fan of powder: a thin spray thrown up and back that falls in a long, soft arc.
  const shrinkOut = { size: keys([0, 1], [0.3, 0]) };
  fx.sprites({
    name: 'spray', sprite: 'mote', rate: 60 * fx.p.powder * n, life: [0.7, 1],
    from: { shape: 'box', w: 0.5, h: 0.08, at: [-0.5, 0.12] },
    dir: mid, spread: wide, speed: [4 * go * flat, 7 * go * flat], gravity: 3.6 * chunky, drag: 0.35,
    size: [0.1 * bright * fx.p.grain * chunky, 0.19 * bright * fx.p.grain * chunky],
    sizeOver: pix || solid ? keys([0, 0.5], [0.15, 1], [0.7, 0.8], [1, 0]) : keys([0, 0.5], [0.15, 1], [1, 0.6]),
    alphaOver: pix || solid ? undefined : fade(0.08, 0.5), wobble: { amp: 0.06, freq: 1.3 },
    color: ['core', 'primary', 'primary', 'secondary'], glow: 1, close: shrinkOut,
  });

  // The fine haze: the lightest grains are carried much further, a hushed veil drifting low behind the runner.
  fx.sprites({
    name: 'veil', sprite: 'mote', rate: 28 * fx.p.veil * n, life: [1.2, PERIOD],
    from: { shape: 'box', w: 0.9, h: 0.1, at: [-0.7, 0.1] },
    dir: BACK - 0.25, spread: 0.45 + 0.6 * wide, speed: [1.0 * go, 2.4 * go], gravity: 0.35 * chunky, drag: 0.9,
    size: [0.09 * bright * fx.p.grain, 0.17 * bright * fx.p.grain],
    sizeOver: pix || solid ? keys([0, 0.4], [0.2, 1], [0.7, 0.8], [1, 0]) : keys([0, 0.4], [0.25, 1], [1, 0.8]),
    alphaOver: pix || solid ? undefined : fade(0.2, 0.55), alpha: 0.8, wobble: { amp: 0.12, freq: 0.7 },
    color: ['primary', 'secondary', 'accent'], glow: 1, close: shrinkOut,
  });

  // Low sunlight catching single grains: small bright flecks along the top of the fan. A hard crust throws more.
  if (!calm || fx.p.glitter > 0) {
    fx.sprites({
      name: 'glints', sprite: 'spark', rate: 9 * fx.p.glitter * (0.5 + hard) * n * (calm ? 0.4 : 1), life: [0.3, 0.5],
      from: { shape: 'box', w: 0.5, h: 0.1, at: [-0.5, 0.12] },
      dir: mid + 0.12, spread: wide * 0.8, speed: [4.5 * go, 8 * go], gravity: 3.6 * chunky, drag: 0.35,
      size: [0.05, 0.09], aspect: [1.4, 2.4], sizeOver: keys([0, 0.7], [0.3, 1], [1, 0]),
      alphaOver: pix || solid ? undefined : fade(0.05, 0.5),
      color: ['core', 'accent'], glow: 1, close: shrinkOut,
    });
  }

  // The low sun, warm on the powder.
  fx.light({ name: 'sun', pos: [-1.6, 0.7], color: 'accent', intensity: (u) => (calm ? 0.35 : 0.5) * (1 + 0.12 * Math.sin(TAU * 2 * u)), radius: 3.6 });
  fx.sound('sweep', { loop: true, volume: Math.min(1, 0.25 + 0.2 * go), pitch: 0.8 + 0.3 * hard });
}

export default defineEffect({
  id: 'ambient.siberian',
  title: 'Runner glide on crust',
  category: 'ambient',
  kind: 'spray',
  objects: ['runner'],
  use: 'A sledge, ski or skate runner slides over hard snow: play it at the runner\'s contact point, heading right, and stop it when the runner stops.',
  find: {
    en: ['runner glide', 'sledge', 'sled', 'ski', 'snow spray', 'powder spray', 'snow crust', 'sliding on snow', 'reindeer sledge', 'tundra', 'siberia'],
    zh: ['滑行', '雪橇', '粉雪', '雪面滑行', '雪粉', '西伯利亚', '冰壳'],
  },
  events: ['slide'],
  source: 'siberian/runner-glide-on-crust',
  timing: 'sustained',
  duration: PERIOD,
  release: 0.6,
  extent: 3.8,
  center: [-1.8, 0.8],
  // At the fastest speed with the most powder, the widest fan and the longest groove.
  extentMax: 8.2,
  params: {
    speed: { default: 1, min: 0.4, max: 1.6, about: 'Runner speed: how fast and how far the powder is thrown, 0.4 a slow crawl, 1.6 a fast run.' },
    powder: { default: 1, min: 0.3, max: 3, about: 'How much powder is thrown up in the fan.' },
    fan: { default: 0.32, min: 0.1, max: 0.9, about: 'Width of the fan of powder, in radians: 0.1 a thin jet, 0.9 a wide sheet.' },
    hardness: { default: 0.5, min: 0, max: 1, about: 'Crust hardness: 0 soft and heavy (bigger, higher, slower grains), 1 glassy (fine, flat, fast, more glints).' },
    grain: { default: 1, min: 0.6, max: 2, about: 'Size of each grain of powder.' },
    veil: { default: 1, min: 0.2, max: 3, about: 'How much fine haze the wind carries far behind the runner.' },
    glitter: { default: 1, min: 0, max: 3, about: 'How many grains flash in the low sun; 0 for none.' },
    track: { default: 0.5, min: 0.1, max: 1, about: 'Length of the groove the runner leaves behind it.' },
  },
  variants: {
    blizzard: {
      about: 'A hard run in the wind: a wide, heavy sheet of powder and a thick haze streaming behind.',
      params: { speed: 1.4, powder: 2.4, fan: 0.6, veil: 2.6, grain: 1.3, glitter: 0.4 },
    },
    glassIce: {
      about: 'Glassy blue ice: a fine, fast, thin jet that flashes in the sun, with a long groove.',
      colors: ['#2f95ff', '#1a4fb8', '#7fd6ff'], glow: 1.4, params: { hardness: 1, grain: 1.5, fan: 0.15, powder: 0.7, glitter: 2.6, track: 1, veil: 0.4 },
    },
    amber: {
      about: 'Dusk gold: a slow, warm drift of powder with every grain catching the setting sun.',
      colors: ['#ffd9a0', '#ff9a4a', '#fff2cf'], params: { speed: 0.6, glitter: 2, veil: 1.8, hardness: 0.3 }, glow: 1.4,
    },
    sledMist: {
      about: 'A thin blue-white mist streams low behind a speeding sled runner.',
      colors: ['#8baec1', '#658aa4', '#bdd8e6'], glow: 0.24, density: 1.6,
      params: { speed: 1.6, fan: 0.1, hardness: 0.35, grain: 0.94, veil: 3, glitter: 0 },
      parts: { spray: { off: true }, groove: { off: true }, sun: { off: true }, runner: { size: 0.7 } },
    },
    crawl: {
      about: 'A slow sledge on soft snow: a few big, low clumps and a short groove, with no haze.',
      params: { speed: 0.5, powder: 0.5, grain: 1.6, hardness: 0, track: 0.2, glitter: 0.3 }, parts: { veil: { off: true } },
    },
  },
  build(fx) {
    glide(fx, false);
  },
  reduced(fx) {
    glide(fx, true);
  },
});
