import { clamp01, defineEffect, ease, TAU } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { tidalHalo, tidalShadow } from '../../shapes/tidal-halo.ts';

const D = 2.6;
type Param = 'radius' | 'squeeze' | 'tilt' | 'width' | 'horizon' | 'turns' | 'streams' | 'bendTime';

export default defineEffect({
  id: 'cosmic.oval-halo',
  title: 'Black hole halo turns oval',
  category: 'cosmic',
  use: 'Center on a black hole as a tidal pull stretches its round halo into an oval around a stationary shadow.',
  find: {
    en: ['black hole halo turns oval', 'photon ring stretches', 'elliptical black hole halo', 'tidal distortion', 'gravity bends a circle into an ellipse'],
    zh: ['黑洞光环变成椭圆', '光子环拉伸', '黑洞引力扭曲', '潮汐形变'],
  },
  events: ['spell.cast'],
  timing: 'once', duration: D, extent: 2.7, extentMax: 3.85,
  kind: 'sky', objects: ['shadow'], elemental: true,
  params: {
    radius: { default: 1.35, min: 0.9, max: 1.8, about: 'Radius of the halo before it stretches, in world units.' },
    squeeze: { default: 0.4, min: 0.2, max: 0.48, about: 'Fraction lost from the short axis as the long axis grows.' },
    tilt: { default: 0.24, min: -1.5, max: 1.5, about: 'Angle of the long axis in radians.' },
    width: { default: 0.082, min: 0.045, max: 0.115, about: 'Thickness of the photon band relative to its drawing radius.' },
    horizon: { default: 0.48, min: 0.32, max: 0.62, about: 'Shadow radius as a share of the original halo radius.' },
    turns: { default: 0.9, min: 0.25, max: 1.6, about: 'Revolutions of the hot side during the distortion.' },
    streams: { default: 9, min: 3, max: 16, about: 'Number of tapered plasma streams skimming the halo.' },
    bendTime: { default: 0.41, min: 0.25, max: 0.6, about: 'Fraction of the play taken by the change from round to oval.' },
  },
  variants: {
    ember: { about: 'A heavy orange band flattens along the horizontal as a star is swallowed.',
      colors: ['#ff8127', '#932133', '#ffce58', '#fff0a0'], params: { squeeze: 0.48, tilt: 0, width: 0.11, streams: 15 } },
    polar: { about: 'A thin blue halo pulls almost upright over a cold singularity.',
      colors: ['#69e6ff', '#3944c9', '#b8a2ff'], params: { tilt: 1.45, width: 0.05, turns: 0.45, horizon: 0.36 }, speed: 0.8 },
    miniature: { about: 'A small, quick violet gravity pulse with a few short streaks for a spell hit.',
      scale: 0.65, speed: 1.6, colors: ['#c183ff', '#502bca', '#ff72a9'], params: { streams: 4, tilt: -0.65, bendTime: 0.27 } },
  },
  build(fx) {
    const { radius, squeeze, tilt, width, horizon, turns, streams, bendTime } = fx.p as Record<Param, number>;
    const calm = fx.reduced;
    const R = radius * Math.sqrt(fx.intensity);
    const seed = TAU * fx.rand.next();
    const spin = (u: number) => seed + turns * TAU * (calm ? 0.06 : 1) * (0.6 * u + 0.4 * u * u);
    const body = (u: number) => R * ease.outCubic(clamp01(u / 0.155)) * ease.smooth(clamp01((0.97 - u) / 0.18));
    const bend = (u: number) => squeeze * (calm ? 0.67 : 1) * ease.smooth(clamp01((u - 0.19) / bendTime));
    const major = (u: number) => body(u) * (1 + bend(u));
    const minor = (u: number) => body(u) * (1 - bend(u));
    // Reserve a dark channel between the two rims even at the widest band setting.
    const shadow = (u: number) => body(u) * Math.min(horizon, (0.91 - 1.6 * width) * (1 - bend(u)));
    const c = Math.cos(tilt), s = Math.sin(tilt);

    fx.shape(tidalShadow, {
      name: 'shadow', dur: D, size: u => shadow(u) / 0.84,
      color: 'secondary', color2: 'secondary', color3: 'primary', glow: 0,
      p: { phase: u => spin(u) + tilt },
    });
    fx.shape(ring, {
      name: 'horizon', dur: D, size: u => shadow(u) / 0.78,
      color: 'secondary', color2: 'accent', glow: 0.45, p: { radius: 0.78, width: 0.085, bloom: 0.8 },
    });
    // Keep a sampling margin for the soft edge when the oval shrinks below a pixel.
    const frame = (u: number) => Math.max(0.35 * R, body(u));
    fx.shape(tidalHalo, {
      name: 'halo', dur: D, size: [u => frame(u) * (1 + bend(u)) / 0.74, u => frame(u) * (1 - bend(u)) / 0.74], rot: tilt,
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.6,
      alpha: u => ease.smooth(clamp01(body(u) / (0.25 * R))),
      p: { width, phase: spin, scale: u => body(u) / frame(u), ratio: u => (1 - bend(u)) / (1 + bend(u)) },
    });

    // The streams use the same ellipse as the band. A leading tip travels faster on the inner lanes.
    const count = Math.max(2, Math.round(streams * Math.sqrt(fx.intensity) * (calm ? 0.55 : 1)));
    for (let i = 0; i < count; i++) {
      const start = TAU * (i + fx.rand.next() * 0.65) / count;
      const lane = 1.09 + 0.16 * fx.rand.next();
      const inward = i % 3 === 1;
      const arc = (inward ? 1.2 : 0.33) + fx.rand.next() * 1.12;
      const weight = (0.045 + 0.045 * fx.rand.next()) * Math.sqrt(fx.look.chunk);
      fx.ribbon({
        name: 'streams', dur: D, segments: 28, head: 1, tail: u => ease.smooth(clamp01((u - 0.77) / 0.13)),
        alpha: u => ease.smooth(clamp01((0.9 - u) / 0.11)),
        path: (t, u) => {
          const a = start + spin(u) * (inward ? 1.3 : 1 / (lane * lane)) - arc * (1 - t);
          const r = lane + 0.06 * (1 - t);
          const mix = inward ? 0.12 + 0.81 * t : 0;
          const outer = inward ? 1 : r;
          const x = (major(u) * outer * (1 - mix) + shadow(u) * mix) * Math.cos(a);
          const y = (minor(u) * outer * (1 - mix) + shadow(u) * mix) * Math.sin(a);
          return [c * x - s * y, s * x + c * y];
        },
        width: u => weight * body(u) * ease.smooth(clamp01((u - 0.04) / 0.18)) * ease.smooth(clamp01((0.9 - u) / 0.15)),
        taper: t => Math.sin(Math.PI * t) * (0.3 + 1.5 * t),
        color: i % 3 === 0 ? ['secondary', 'primary', 'core'] : ['secondary', 'accent', 'accent'], glow: 0.72,
      });
    }
    fx.sound('sweep', { volume: 0.42, pitch: 0.68 });
    fx.sound('whoosh', { at: D * (0.19 + bendTime * 0.3), pitch: 0.62, volume: 0.46 });
  },
});
