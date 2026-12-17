import { clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';
import { starPleat, valleyLights } from '../../shapes/folding-starburst.ts';

type Params = 'radius' | 'points' | 'root' | 'crease' | 'opening' | 'foldTime' | 'heart' | 'flecks';

function foldStar(fx: Fx<Params>, calm: boolean) {
  const { radius, points, root, crease, opening, foldTime, heart, flecks } = fx.p;
  const size = radius * Math.sqrt(fx.intensity);
  const count = Math.round(points);
  const angle = fx.rand.angle();
  const duration = 0.65;
  const fold = (u: number) => ease.smooth(clamp01(u / foldTime));
  const close = (u: number) => ease.smooth(clamp01((u - 0.38) / 0.62));
  const scale = (u: number) => size * (calm ? 0.75 : 1) * (1 - close(u));

  fx.shape(starPleat, {
    name: 'rays', dur: duration, size: scale,
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.24,
    p: {
      points: count, root, crease, phase: angle,
      fold: u => calm ? 0.23 : fold(u),
      hole: u => root * opening * (1 - 0.44 * fold(u) - 0.46 * close(u)),
    },
  });

  // Detached pinlights in the valleys arrive just before the last fold.
  fx.shape(valleyLights, {
    name: 'flecks', at: 0.025, dur: 0.47,
    size: u => size * (calm ? 0.83 : 1 - ease.in(u)),
    color: 'accent', color2: 'primary', glow: 0.55,
    p: { count, phase: angle, length: u => flecks * keysFleck(u) },
  });

  // The light stored in the folded points contracts to a single glint.
  fx.shape(burst, {
    name: 'heart', dur: 0.76, rot: angle + Math.PI / count,
    size: u => size * heart * pinch(u), color: 'accent', color2: 'core', glow: 0.6,
    p: { spikes: 4, inner: 0.45, sharp: 1.45, jitter: 0 },
  });
  fx.sound('sparkle', { at: 0.42, pitch: 1.35, volume: 0.32 });
}

const keysFleck = keys([0, 0], [0.18, 1], [0.62, 0.82], [1, 0]);
const pinch = keys([0, 0.76], [0.35, 0.6], [0.64, 0.98], [0.72, 0.8], [0.88, 0.22], [1, 0]);

export default defineEffect({
  id: 'light.folding-starburst',
  title: 'Inward folding starburst',
  category: 'light',
  use: 'Place a tiny starburst over a collected item as its points fold back into a last glint.',
  find: {
    en: ['tiny starburst folding inward', 'folding star', 'star implosion', 'collapsing sparkle', 'pinched glint'],
    zh: ['向内折叠的小星芒', '星光收拢', '星芒内爆', '闪光消失'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 0.8,
  extent: 0.52, extentMax: 1.04,
  elemental: true, kind: 'glow', objects: [],
  params: {
    radius: { default: 0.5, min: 0.32, max: 1, about: 'Open star radius in character widths.' },
    points: { default: 8, min: 4, max: 16, about: 'Number of hinged points around the star.' },
    root: { default: 0.32, min: 0.22, max: 0.86, about: 'Valley radius, from long rays to a nearly round pleated rim.' },
    crease: { default: 0.38, min: 0.18, max: 0.68, about: 'Position of each fold from the valley to the tip.' },
    opening: { default: 0.19, min: 0.08, max: 0.8, about: 'Fraction of the valley radius left open in the middle.' },
    foldTime: { default: 0.63, min: 0.34, max: 0.9, about: 'Share of the collapse spent turning over the points.' },
    heart: { default: 0.33, min: 0.2, max: 0.52, about: 'Size of the final four-point glint relative to the open star.' },
    flecks: { default: 0.099, min: 0.05, max: 0.16, about: 'Length of the pinlights that slip between the rays.' },
  },
  variants: {
    metalRim: {
      about: 'A steel rim folds slowly inward along a row of polished facets.',
      colors: ['#adbfcc', '#465568', '#f1fbff'], speed: 0.35, blend: 'normal',
      params: { radius: 0.94, points: 16, root: 0.86, opening: 0.8, crease: 0.24, foldTime: 0.89 },
      parts: { flecks: { off: true }, heart: { off: true } },
    },
    wish: {
      about: 'A golden four-point wish star with a bright lingering heart for a rare pickup.',
      colors: ['#ffca48', '#f47721', '#fff4b8'], params: { points: 4, root: 0.24, heart: 0.48, flecks: 0.16 },
    },
    frost: {
      about: 'A fast icy rosette snaps into a small bead as a cold charge runs out.',
      colors: ['#70defa', '#4452ce', '#c4ffff'], speed: 1.4,
      params: { points: 12, root: 0.45, crease: 0.21, foldTime: 0.4, opening: 0.68 },
    },
  },
  build(fx) { foldStar(fx, false); },
  reduced(fx) { foldStar(fx, true); },
});
