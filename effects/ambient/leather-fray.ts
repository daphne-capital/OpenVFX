import { defineEffect, ease, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/types.ts';
import { leatherWelt } from '../../shapes/leather-fray.ts';

const duration = 1.65;
const phase = (u: number, start: number, end: number) => ease.smooth(Math.min(1, Math.max(0, (u - start) / (end - start))));
type Controls = 'count' | 'height' | 'gauge' | 'curl' | 'turns' | 'release' | 'grain' | 'fan';

function makeBuild(calm: boolean) {
  return function build(fx: Fx<Controls>) {
    const { count, height, gauge, curl, turns, release, grain, fan } = fx.p as Record<Controls, number>;
    const n = Math.round(count);
    const pitch = 2.04 / n;
    const k = Math.sqrt(fx.intensity);
    const size = (u: number) => k * phase(u, 0, 0.12) * (1 - phase(u, 0.76, 0.965));
    const flat = fx.look.solid > 0;
    const opacity = (u: number) => 1 - phase(u, flat ? 0.9 : 0.75, 0.96);
    fx.shape(leatherWelt, {
      name: 'leather', dur: duration, size: [u => 1.8 * size(u), u => 0.54 * size(u)],
      pos: u => [0, -0.25 * size(u)], color: 'secondary', color2: 'primary', color3: 'accent',
      alpha: opacity, glow: 0, p: { pitch, holes: n, grain },
    });

    for (let i = 0; i < n; i++) {
      const root = (i - (n - 1) / 2) * pitch;
      const y = 0.055 * root - 0.038 * root * root;
      const side = root < 0 ? -1 : 1;
      const delay = 0.055 + 0.15 * (i / (n - 1)) + fx.rand.range(0, 0.045);
      const reach = height * (1 - 0.38 * Math.abs(root)) * fx.rand.range(0.86, 1.12);
      const bend = fx.rand.range(-0.21, 0.21);
      const kink = fx.rand.range(-0.095, 0.095);
      const relax = (u: number) => calm ? 0 : phase(u, delay + 0.72 * release, 0.79);
      const radius = curl * fx.rand.range(0.81, 1.12) * Math.min(1, 0.5 + pitch * (1 + fan) * 0.83);
      const angle = TAU * turns * fx.rand.range(0.83, 1.07);
      const width = gauge * fx.rand.range(0.81, 1.05) * (fx.look.theme.pixel ? 1.25 : 1);
      const lift = (u: number) => {
        const t = phase(u, delay, delay + release);
        return calm ? 0.68 + 0.23 * t : t + 0.1 * Math.sin(Math.PI * t);
      };
      // The first section bows away from the stitch; its vertical tangent continues into a tightening spiral.
      const line = (s: number, u: number): Vec2 => {
        const progress = lift(u);
        const stem = Math.min(1, s / 0.4);
        const tip = Math.max(0, (s - 0.4) / 0.6);
        const a = angle * tip * (0.48 + 0.6 * progress - 0.08 * relax(u));
        const r = radius * (0.55 + 0.45 * progress);
        const coil = r * (1 - 0.63 * tip);
        const lean = root * fan * progress + bend * (1.1 - progress) + kink * relax(u);
        const slack = (1 - progress) * side * pitch * 0.74;
        const x = root + (lean + slack) * ease.smooth(stem) + bend * Math.sin(Math.PI * stem) ** 2
          + side * (r - coil * Math.cos(a));
        const h = y + (0.075 + reach * progress) * stem + coil * Math.sin(a);
        return [size(u) * x, size(u) * h];
      };
      const head = (u: number) => 0.42 + 0.58 * phase(u, delay, delay + 0.9 * release);
      const taper = (s: number) => (1 - 0.08 * s) * (1 - 0.79 * phase(s, 0.89, 1));
      fx.ribbon({
        name: 'threads', dur: duration, path: line, head, segments: 28, taper,
        width: u => width * size(u), color: ['accent', 'primary', 'accent', 'primary'], glow: 0, alpha: opacity,
      });
      fx.ribbon({
        name: 'twist', dur: duration, head, segments: 28,
        path: (s, u) => {
          const [x, h] = line(s, u);
          return [x + size(u) * width * 0.15 * Math.sin(42 * s), h];
        },
        taper: s => taper(s) * (0.85 + 0.15 * Math.cos(42 * s)),
        width: u => width * 0.63 * size(u), color: fx.recoloured('twist', true) ? 'primary' : 'core', glow: 0, alpha: opacity,
      });
      // Split filaments catch the light as the free end unwinds.
      fx.ribbon({
        name: 'fibres', dur: duration, segments: 6, alpha: opacity, glow: 0, color: ['primary', 'core'],
        path: (s, u) => {
          const [x, h] = line(0.77 + 0.21 * s, u);
          return [x + side * s * radius * size(u) * 0.53, h + s * 0.14 * size(u)];
        },
        width: u => width * 0.37 * size(u) * phase(u, delay + 0.66 * release, delay + release), taper: s => 1 - s * s,
      });
    }
    fx.sound('sweep', { at: 0.17, volume: 0.16, pitch: 1.38 });
  };
}

export default defineEffect({
  id: 'ambient.leather-fray', title: 'Pale threads curling off leather', category: 'ambient',
  use: 'Place at a worn leather seam as the stitches come loose and coil up from their holes.',
  find: {
    en: ['pale threads curling off leather', 'loose saddle stitches', 'frayed leather seam', 'unravelling strap', 'curling linen thread', 'worn hide stitching'],
    zh: ['皮革上卷起的浅色线头', '皮革缝线松脱', '皮带脱线', '卷曲的线头', '皮革开线'],
  },
  timing: 'once', duration, events: ['attack.slash'], kind: 'cord', objects: ['leather'],
  center: [0, 0.52], extent: 1.85, extentMax: 2.38,
  params: {
    count: { default: 5, min: 2, max: 7, about: 'Number of adjacent stitches that unravel.' },
    height: { default: 1.42, min: 0.85, max: 1.95, about: 'Height of the longest free strand above the seam.' },
    gauge: { default: 0.106, min: 0.066, max: 0.134, about: 'Thickness of the twisted yarn.' },
    curl: { default: 0.235, min: 0.14, max: 0.32, about: 'Outer radius of each curled tip.' },
    turns: { default: 1.08, min: 0.6, max: 1.43, about: 'Turns in the spiral at the free end.' },
    release: { default: 0.39, min: 0.22, max: 0.5, about: 'Share of the play each thread takes to spring loose.' },
    grain: { default: 15, min: 6, max: 28, about: 'Density of the pebbled grain on the hide.' },
    fan: { default: 0.36, min: 0.1, max: 0.63, about: 'How far the outer stitches splay sideways.' },
  },
  variants: {
    saddle: { about: 'Thick ivory cord uncoils slowly from a chestnut saddle.', speed: 0.78,
      colors: { primary: '#ba7042', secondary: '#56291f', accent: '#e7ac68', core: '#fff3d2' }, params: { count: 3, gauge: 0.12, curl: 0.3 } },
    splitSeam: { about: 'A whole row of fine stitches springs apart at once on a torn cuff.', speed: 1.32,
      params: { count: 7, release: 0.23, gauge: 0.068, fan: 0.61, turns: 0.7 } },
    shortEnds: { about: 'Short tightly curled thread ends cling to a close-trimmed edge.',
      params: { height: 0.86, curl: 0.155, turns: 1.4, fan: 0.14 }, parts: { fibres: { off: true } } },
  },
  build: makeBuild(false), reduced: makeBuild(true),
});
