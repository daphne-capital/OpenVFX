import { defineEffect, fade, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';

type Controls = 'radius' | 'width' | 'twist' | 'spin' | 'scatter' | 'specks' | 'arms';

function swirl(fx: Fx<Controls>, calm: boolean) {
  const { radius, width, twist, spin, scatter, specks } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const start = TAU * fx.rand.next();
  const arms = Math.round(fx.p.arms);
  const pieces = 7;
  for (let i = 0; i < arms; i++) {
    const origin = start + i * TAU / arms;
    for (let j = 0; j < pieces; j++) {
      const mid = (j + 0.5) / pieces;
      const release = 0.37 + 0.12 * (1 - mid) + fx.rand.next() * 0.08;
      const drift = scatter * (0.55 + 0.45 * fx.rand.next());
      const skew = (fx.rand.next() - 0.5) * 1.6;
      const split = (u: number) => Math.max(0, (u - release) / (1 - release));
      fx.ribbon({
        name: 'coils', dur: fx.duration * 0.91, segments: 5,
        alpha: fade(0.08, 0.19),
        path(s, u) {
          const f = split(u);
          const t = mid + (s - 0.5) * (1.02 - f * 0.93) / pieces;
          const angle = origin - twist * t + (calm ? 0 : spin * (u - 0.4 * u * u) + skew * f);
          const r = k * (radius * (0.07 + 0.93 * t) * (calm ? 1 : 1 - 0.52 * (1 - u) ** 6)
            + drift * f * (calm ? 0.15 : 1));
          return [Math.cos(angle) * r, Math.sin(angle) * r];
        },
        width: u => width * k * Math.min(1, u * 8) * (1 - split(u) ** 2),
        taper: s => (0.28 + 0.85 * Math.sin(Math.PI * (j + s) / pieces)) * (j === pieces - 1 ? 1 - s : 1),
        color: i % 3 === 0 ? 'secondary' : i % 3 === 1 ? 'primary' : 'accent',
        glow: 0.26,
      });
    }
  }
  fx.sprites({
    name: 'specks', sprite: 'mote', count: specks * fx.intensity, emit: 0.36,
    life: [0.58, 0.91], from: { shape: 'ring', r: radius * k * 0.43 },
    speed: calm ? 0 : [0.18 * k, 1.34 * k], orbit: calm ? 0 : [spin * 0.72, spin * 1.14],
    color: ['accent', 'primary', 'secondary'], glow: 0.85, size: [0.058 * k, 0.12 * k],
    sizeOver: fade(0.18, 0.42),
  });
  fx.sound('whoosh', { pitch: 0.74, volume: 0.65 });
  fx.sound('hit', { at: 0.56, pitch: 1.5, volume: 0.38 });
}

export default defineEffect({
  id: 'shadow.swirl-fracture',
  title: 'Breaking swirl',
  category: 'shadow',
  use: 'Play at the centre of a dispersing spell as its spiral unwinds into scattered fragments.',
  find: {
    en: ['dark blue swirl breaking apart', 'fracturing spiral', 'dispersing vortex'],
    zh: ['深蓝旋涡碎裂', '螺旋散开', '漩涡消散'],
  },
  events: ['spell.cast'],
  timing: 'once',
  duration: 1.32,
  extent: 2.24,
  extentMax: 3.24,
  kind: 'vortex',
  objects: [],
  params: {
    radius: { default: 1.32, min: 0.8, max: 1.9, about: 'Outer radius of the intact swirl.' },
    width: { default: 0.27, min: 0.14, max: 0.34, about: 'Thickness of the spiral bands.' },
    arms: { default: 3, min: 2, max: 5, about: 'Number of bands winding around the eye.' },
    twist: { default: 4.7, min: 2.5, max: 6.5, about: 'Angle swept by each arm in radians.' },
    spin: { default: 5.8, min: 2, max: 10, about: 'Initial turning speed of the spiral and its motes.' },
    scatter: { default: 0.88, min: 0.3, max: 1.35, about: 'Distance the broken pieces travel outward.' },
    specks: { default: 45, min: 8, max: 160, about: 'Number of loose sparks around the coils.' },
  },
  variants: {
    midnight: {
      about: 'Deep blue coils break into glints of cobalt.',
      colors: ['#1349bc', '#092780', '#2d79ed'],
    },
    blueSpecks: {
      about: 'Glowing blue specks spiral away from a hollow centre.',
      colors: ['#248aff', '#1244bc', '#56dfff'],
      parts: { coils: { off: true } }, params: { specks: 155, spin: 8 },
    },
    ember: {
      about: 'Two wide copper bands shed a sparse trail of embers.',
      colors: ['#ffab33', '#e84821', '#ffe785'], params: { arms: 2, width: 0.31, specks: 22 },
    },
  },
  build(fx) { swirl(fx, false); },
  reduced(fx) { swirl(fx, true); },
});
