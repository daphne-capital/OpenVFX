import { defineEffect } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/types.ts';
import { seamCloth, stitchBlade } from '../../shapes/thread-lift.ts';

const duration = 1.65;
function easeInOut(u: number, a: number, b: number) {
  const t = Math.max(0, Math.min(1, (u - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function liftSeam(fx: Fx, calm: boolean) {
  const { count, height, gauge, reach, weave, catchTime, span } = fx.p as Record<'count' | 'height' | 'gauge' | 'reach' | 'weave' | 'catchTime' | 'span', number>;
  const loops = Math.round(count);
  const k = Math.sqrt(fx.intensity);
  const lean = fx.rand.range(-0.14, 0.12);
  const opacity = (u: number) => fx.look.solid > 0 ? 1 - easeInOut(u, 0.91, 0.96) : 1 - easeInOut(u, 0.78, 0.94);
  const show = (u: number) => k * easeInOut(u, 0, 0.13) * (1 - easeInOut(u, 0.76, 0.97));
  const engage = (u: number) => easeInOut(u, 0.09, catchTime);
  const pull = (u: number) => easeInOut(u, catchTime, 0.59) * (1 - 0.23 * easeInOut(u, 0.66, 0.85));
  const peak = (u: number) => 0.13 + height * (calm ? 0.42 + 0.31 * pull(u) : pull(u));
  const shift = (u: number) => lean * pull(u);
  const bed = (u: number) => -0.41 + 0.065 * pull(u);

  fx.shape(seamCloth, {
    name: 'fabric', dur: duration, alpha: opacity, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
    pos: u => [0, -0.46 * show(u)], size: [u => 2.175 * show(u), u => 0.7375 * show(u)],
    p: { weave, gather: pull },
  });

  // Split each strand at the crown so the tool can slide between its two legs.
  const strands = Array.from({ length: loops }, (_, i) => ({
    x: (i - (loops - 1) / 2) * 2.06 / loops,
    radius: span * Math.min(1, 1.75 / loops),
    loft: i === Math.floor(loops / 2) ? 1 : fx.rand.range(0.66, 1.04),
    lag: i === Math.floor(loops / 2) ? 0 : fx.rand.range(0, 0.09),
  }));
  function leg(front: boolean) {
    for (const { x, radius, loft, lag } of strands) {
      const side = front ? 1 : -1;
      const point = (s: number, u: number): Vec2 => {
        const a = s * Math.PI / 2;
        const t = Math.max(0, u - lag);
        const rise = Math.sin(a);
        const bend = radius * Math.cos(a) * (1 - 0.36 * pull(t) * rise);
        return [show(u) * (x + side * bend + shift(t) * rise),
          show(u) * (bed(u) + peak(t) * loft * rise + side * 0.029 * Math.cos(a))];
      };
      fx.ribbon({
        name: 'thread', dur: duration, alpha: opacity, path: point, segments: 18, taper: () => 1,
        width: u => gauge * show(u), color: front ? 'accent' : ['accent', 'accent', 'secondary', 'accent'], glow: 0,
      });
      fx.ribbon({
        name: 'twist', dur: duration, alpha: opacity, segments: 28, taper: s => 0.69 + 0.31 * Math.cos(32 * s),
        path: (s, u) => {
          const [px, py] = point(s, u);
          return [px + side * gauge * show(u) * 0.18 * Math.sin(32 * s), py];
        },
        width: u => 0.36 * gauge * show(u), color: 'core', glow: 0.08,
      });
    }
  }
  leg(false);
  const knife = (u: number) => show(u) * reach * (calm ? 1 : 0.65 + 0.35 * engage(u));
  fx.shape(stitchBlade, {
    name: 'blade', dur: duration, alpha: opacity, color: 'primary', color2: 'core', color3: 'secondary', glow: 0,
    size: [knife, u => 0.26 * knife(u)], rot: u => 0.26 - 0.14 * pull(u),
    pos: u => [show(u) * (shift(u) + (calm ? 0 : 0.52 * (1 - engage(u)))) + 0.43 * knife(u),
      show(u) * (bed(u) + peak(u) - 0.035) - 0.06 * pull(u) * knife(u)],
    p: { shine: u => -1.2 + 1.6 * easeInOut(u, catchTime, 0.67) },
  });
  leg(true);
  fx.sound('sweep', { at: catchTime * duration, volume: 0.19, pitch: 1.4 });
}

export default defineEffect({
  id: 'ambient.thread-lift',
  title: 'Blade lifting thread off fabric',
  category: 'ambient',
  use: 'Place over a seam in a sewing or repair scene as a blade slips beneath a stitch and lifts the thread.',
  find: {
    en: ['blade lifting thread off fabric', 'unpick a stitch', 'seam ripper', 'sewing knife', 'lift loose yarn', 'pull thread from cloth'],
    zh: ['刀尖挑起布料上的线', '挑线', '拆线刀', '拆开缝线', '挑起线圈'],
  },
  events: ['attack.slash'], timing: 'once', duration, kind: 'cord', objects: ['fabric', 'blade'],
  extent: 1.83, extentMax: 2.14, center: [0, 0.13],
  params: {
    count: { default: 1, min: 1, max: 5, about: 'Number of loops pulled up from the seam.' },
    height: { default: 1.15, min: 0.52, max: 1.55, about: 'How far the thread lifts clear of the cloth.' },
    gauge: { default: 0.11, min: 0.074, max: 0.17, about: 'Thickness of each strand of yarn.' },
    reach: { default: 0.96, min: 0.69, max: 1.17, about: 'Length of the seam knife from its centre to its point.' },
    weave: { default: 14, min: 7, max: 22, about: 'Number of woven yarns across half the cloth.' },
    catchTime: { default: 0.29, min: 0.19, max: 0.41, about: 'Fraction of the action spent sliding under the thread before lifting.' },
    span: { default: 0.46, min: 0.32, max: 0.59, about: 'Distance from a loop centre to either stitch hole.' },
  },
  variants: {
    softLoops: { about: 'Several soft fabric loops rise together without a visible tool.', parts: { blade: { off: true } },
      params: { count: 5, gauge: 0.15, height: 0.8, span: 0.54, weave: 10 }, speed: 0.76, colors: ['#eda7ab', '#7a516c', '#ffd0a5'] },
    silk: { about: 'A fine gold filament stretches high above close-woven blue silk.',
      params: { height: 1.5, gauge: 0.075, span: 0.34, weave: 22, reach: 0.78 }, colors: ['#67bbcd', '#273a73', '#ffc64c'] },
    basting: { about: 'A long blade makes a quick shallow pull on wide temporary stitches.',
      params: { count: 2, height: 0.56, reach: 1.15, span: 0.55, catchTime: 0.21 }, speed: 1.35, colors: ['#afdcaf', '#255764', '#ff8151'] },
  },
  build(fx) { liftSeam(fx, false); },
  reduced(fx) { liftSeam(fx, true); },
});
