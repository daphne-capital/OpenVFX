import { clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { pinnacle, valleyMist } from '../../shapes/spire-fog.ts';

type Params = 'height' | 'width' | 'sunSize' | 'depth' | 'curl' | 'linger' | 'banks';

function sunrise(fx: Fx<Params>, calm: boolean) {
  const p = fx.p;
  const envelope = keys([0, 0], [0.09, 1], [0.78, 1], [0.97, 0]);
  const scale = Math.sqrt(fx.intensity);
  const view = (u: number) => scale * Math.sqrt(ease.smooth(envelope(u)));
  const fade = (u: number) => ease.smooth(clamp01(1.65 * envelope(u)));
  fx.shape(disc, {
    name: 'sun', pos: u => [0.75 * view(u), (1.45 + (calm ? 0.3 : 0.66 * u)) * view(u)],
    size: u => p.sunSize * view(u), color: 'accent', color2: 'core', glow: 0.23, alpha: fade,
    p: { radius: 0.76, hole: -0.3 },
  });

  function tower(x: number, base: number, height: number, width: number, lean: number) {
    const h = height * p.height;
    const crown = fx.rand.range(0.20, 0.38);
    fx.shape(pinnacle, {
      name: 'spires', color: 'secondary', color2: 'primary', color3: 'accent', glow: 0, alpha: fade,
      pos: u => [x * view(u), (base + h * 0.87) * view(u)],
      size: [u => width * p.width * view(u), u => h * view(u)],
      p: { crown, lean, facing: x < 0.75 ? 1 : -1 },
    });
  }

  function bank(y: number, radius: number, thickness: number, delay: number, low: boolean) {
    const phase = fx.rand.range(-0.17, 0.17);
    const clear = (u: number) => ease.smooth(clamp01((u - p.linger - delay) / 0.47));
    const shift = low ? 0 : Math.sin(delay * 35 + 5) * 0.48;
    fx.shape(valleyMist, {
      name: low ? 'valley' : 'fog', glow: 0, alpha: fade,
      pos: u => [shift * view(u), y * view(u)],
      rot: low ? 0 : phase * 0.57,
      size: [u => radius * view(u), u => 1.32 * thickness * p.depth * view(u) * (1 - (low ? 0.28 : 0.58) * clear(u))],
      color: low ? 'secondary' : 'primary', color2: low ? 'primary' : 'core', color3: 'accent',
      p: {
        gap: u => -0.21 + (low ? 0.15 : 1.52) * clear(u),
        drift: u => phase + (calm ? 0 : u * 0.42), curl: p.curl,
      },
    });
  }

  tower(-2.36, -1.83, 1.79, 0.98, 0.24);
  tower(0.12, -1.83, 1.56, 0.91, -0.15);
  tower(2.61, -1.82, 1.32, 0.83, 0.18);
  bank(-0.67, 3.7, 0.96, 0.11, true);
  tower(-1.01, -2.22, 2.88, 1.17, -0.23);
  tower(1.89, -2.24, 2.36, 1.13, 0.22);
  tower(-1.79, -2.38, 1.49, 0.81, 0.19);
  tower(0.95, -2.59, 1.65, 0.83, -0.21);
  const count = Math.round(p.banks);
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    bank(1.42 - 3.1 * t, 2.49 + 1.13 * Math.sin(2.34 * t) + fx.rand.range(-0.14, 0.14),
      0.94 + 0.22 * t, t * 0.22, false);
  }
  bank(-2.19, 3.76, 0.92, 0.24, true);
  fx.sound('whoosh', { at: fx.duration * p.linger, volume: 0.38, pitch: 0.61 });
}

export default defineEffect({
  id: 'ambient.spire-fog',
  title: 'Morning fog clearing rock spires',
  category: 'ambient',
  kind: 'fog',
  objects: ['spires', 'sun'],
  use: 'Center this on a newly discovered mountain pass to reveal its stone towers through parting dawn mist.',
  find: {
    en: ['morning fog clearing rock spires', 'sunrise over karst peaks', 'mist lifting from stone pillars', 'mountain valley reveal'],
    zh: ['石峰晨雾散去', '山谷日出', '云海散开', '石林晨曦'],
  },
  events: ['level.start', 'achievement'],
  timing: 'once',
  duration: 4.4,
  extent: 4.2,
  extentMax: 4.9,
  params: {
    height: { default: 1, min: 0.76, max: 1.16, about: 'Height of the pinnacles above the valley floor.' },
    width: { default: 1, min: 0.74, max: 1.31, about: 'Breadth of each stone tower.' },
    sunSize: { default: 1.28, min: 0.78, max: 1.81, about: 'Radius of the morning sun and its halo.' },
    depth: { default: 1, min: 0.72, max: 1.32, about: 'Vertical thickness of each ribbon of mist.' },
    curl: { default: 0.84, min: 0.26, max: 1.21, about: 'Height of the billows rolling along each bank.' },
    linger: { default: 0.13, min: 0.04, max: 0.23, about: 'Fraction of the play before the highest bank starts to part.' },
    banks: { default: 4, min: 3, max: 6, about: 'Number of overlapping cloud banks in front of the peaks.' },
  },
  variants: {
    titleReveal: {
      about: 'Lay these parting banks over a title in your scene to reveal its lettering.',
      parts: { spires: { off: true }, sun: { off: true }, valley: { off: true } },
      params: { banks: 5, depth: 1.25, curl: 0.46, linger: 0.19 },
    },
    needles: {
      about: 'Tall thin pinnacles pierce sparse highland mist.',
      params: { height: 1.15, width: 0.75, depth: 0.76, banks: 3, linger: 0.06 },
    },
    canyon: {
      about: 'Broad sandstone buttes frame a large amber sun in thicker cloud.',
      params: { width: 1.27, height: 0.85, sunSize: 1.76, depth: 1.22, banks: 5 },
      colors: ['#ef975a', '#623954', '#ffd275', '#fff3ca'],
    },
  },
  build(fx) { sunrise(fx, false); },
  reduced(fx) { sunrise(fx, true); },
});
