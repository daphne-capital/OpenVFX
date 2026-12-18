import { defineEffect, fade, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { frostGlint, frostVeil } from '../../shapes/cold-morning-air-shimmer.ts';

function dawn(fx: Fx, calm: boolean) {
  const { span, height, ripple, thickness, count, drift, glintSize, crystals } = fx.p as Record<
    'span' | 'height' | 'ripple' | 'thickness' | 'count' | 'drift' | 'glintSize' | 'crystals', number
  >;
  const k = Math.sqrt(fx.intensity);
  const w = span * k;
  const h = height * k;
  const phase = fx.rand.angle();
  const flat = fx.look.solid > 0;
  const thin = keys([0, 1], [0.38, 0.54], [0.78, 0], [1, 0]);
  const settle = keys([0, 1], [0.32, 0], [1, 0]);
  const breeze = drift * (calm ? 0.14 : 1);

  // Separated shelves of air slide past each other, with a narrow lip on top.
  for (let i = 0; i < 3; i++) {
    const offset = phase + 2.4 * i;
    const front = i === 1;
    fx.shape(frostVeil, {
      name: front ? 'mist' : 'wisps',
      pos: [w * (i - 1) * 0.13, h * (i - 1) * 0.43],
      size: [w * (front ? 1 : 0.78), h * (front ? 0.92 : 0.66)],
      color: front ? 'primary' : 'secondary', color2: 'accent', color3: 'core',
      alpha: flat ? 1 : 0.88, glow: 0.24,
      p: { depth: thickness, ripple, phase: u => offset + (calm ? 0 : TAU * u) },
      close: { p: { depth: thin }, alpha: thin },
    });
  }

  fx.sprites({
    name: 'crystals', sprite: 'mote', rate: crystals * fx.intensity, life: [1.1, 2],
    from: { shape: 'box', w: 1.64 * w, h: 1.55 * h, at: [-0.19 * breeze * k, 0.12 * h] },
    dir: 0, spread: 0.48, speed: [0.13 * breeze * k, 0.39 * breeze * k], drag: 0.55,
    gravity: 0.12 * breeze * k, size: [0.23 * glintSize * k, 0.46 * glintSize * k],
    alphaOver: fade(0.29, 0.4), color: ['secondary', 'accent', 'core', 'primary'], glow: 0.65,
    close: { size: settle },
  });

  // Only a few facets face the sun at once. Spread them across the span
  // before jittering their heights so the field never clumps to one side.
  const n = Math.round(count);
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.15 + 0.7 * fx.rand.next()) / n - 0.5) * w * 1.73;
    const y = (fx.rand.next() - 0.47) * h * 1.66;
    const angle = phase + TAU * i * 0.382;
    const radius = glintSize * k * (1.35 + fx.rand.next() * 0.74) * (flat ? 1.14 : 1);
    const gleam = (u: number) => calm ? 0.66 : 0.18 + 0.82 * (0.5 + 0.5 * Math.cos(angle + TAU * u * 2)) ** 4;
    fx.shape(frostGlint, {
      name: 'glints', pos: [x, y], size: u => radius * gleam(u),
      rot: (fx.rand.next() - 0.5) * 0.38,
      color: i % 2 ? 'accent' : 'primary', color2: 'core', glow: 0.86,
      p: { ray: u => 0.62 + 0.38 * gleam(u) }, close: { size: flat ? settle : thin },
    });
  }
  fx.sound('sweep', { loop: true, volume: 0.065, pitch: 0.72 });
}

export default defineEffect({
  id: 'ambient.cold-morning-air-shimmer',
  title: 'Cold morning air shimmer',
  category: 'ambient',
  use: 'Place in open air above frosty ground for wisps of dawn mist and ice crystals catching the first light.',
  find: {
    en: ['cold morning air shimmer', 'diamond dust at sunrise', 'winter dawn mist', 'suspended ice crystals', 'sparkling frost haze'],
    zh: ['寒冷清晨的空气微光', '晨曦冰晶闪烁', '冬日薄雾', '冰雾闪光', '钻石尘'],
  },
  events: ['weather.fog'],
  timing: 'loop', duration: 4, attack: 0.4, release: 0.9,
  extent: 3.2, extentMax: 4.4,
  kind: 'glints', objects: [],
  params: {
    span: { default: 3.1, min: 1.85, max: 4.2, about: 'Half the width of the patch of cold air.' },
    height: { default: 1.45, min: 0.79, max: 2.15, about: 'Vertical spread of the crystals and the mist shelves.' },
    ripple: { default: 0.54, min: 0.16, max: 1.15, about: 'How far each strand bends in the current.' },
    thickness: { default: 0.92, min: 0.6, max: 1.35, about: 'Depth of the backlit mist along each strand.' },
    count: { default: 8, min: 4, max: 11, about: 'Number of facets that turn into the light.' },
    drift: { default: 0.82, min: 0.2, max: 1.4, about: 'Travel speed of the loose ice grains.' },
    glintSize: { default: 0.21, min: 0.14, max: 0.31, about: 'Size of the sun glints and fine grains.' },
    crystals: { default: 27, min: 9, max: 48, about: 'Fine ice grains drifting into view each second.' },
  },
  variants: {
    blueHour: {
      about: 'A few bright facets hang in deep blue mist just before sunrise.',
      colors: ['#83d8ff', '#4363bb', '#afbaff', '#edfbff'], speed: 0.66,
      params: { thickness: 1.3, drift: 0.28, count: 7, height: 1.95 },
    },
    firstSun: {
      about: 'The first warm sunlight picks out large crystals through a thin veil.',
      colors: ['#ffdc92', '#80b6e5', '#ffab7b', '#fff9da'],
      params: { glintSize: 0.29, count: 11, thickness: 0.62, ripple: 0.38 },
    },
    groundFrost: {
      about: 'A shallow draught carries fine ice in a low sheet over frozen ground.',
      params: { height: 0.8, span: 4.15, drift: 1.38, crystals: 45, glintSize: 0.16 },
      parts: { wisps: { off: true } },
    },
  },
  build(fx) { dawn(fx, false); },
  reduced(fx) { dawn(fx, true); },
});
