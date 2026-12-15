import { defineEffect, ease, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Role, Vec2 } from '../../core/index.ts';

/** Seconds the whole bank takes, from the lean to the last thread of wake thinning away. */
const DURATION = 1;
/** How much of the wake's bend comes from the tilt (radians of heading change per radian of tilt), and from curl. */
const BEND_TILT = 1.7;
const BEND_CURL = 1.3;

export default defineEffect({
  id: 'arcane.witchcraft',
  title: 'Broom bank wake',
  category: 'arcane',
  use: 'A rider leans a flying broom into a turn. Play it at the bristle end of the broom, pointing the way the broom flies; the wake streams behind and curls sideways.',
  find: {
    en: ['broom wake', 'witch broom turn', 'broom bank', 'bristle trail', 'flying broom', 'air wake', 'hedge magic', 'witchcraft', 'wind ribbon'],
    zh: ['扫帚转弯', '扫帚尾迹', '女巫飞行', '女巫扫帚', '气流尾迹', '魔法飞行'],
  },
  events: ['dash', 'jump'],
  timing: 'once',
  duration: DURATION,
  extent: 3,
  center: [-1.5, 0.9],
  extentMax: 3.7,
  source: 'witchcraft/bristle-tilt-turn',
  params: {
    tilt: { default: 0.7, min: 0.2, max: 1.2, about: 'How hard the broom banks, in radians: the more it leans, the more sharply the wake is thrown sideways.' },
    spread: { default: 1.3, min: 0.25, max: 1.5, about: 'How wide the bristles fan out behind the broom, in radians.' },
    strands: { default: 5, min: 3, max: 9, about: 'Bristle streams in the fan. Rounded to a whole number.' },
    length: { default: 3.2, min: 1.5, max: 4.6, about: 'How far behind the broom the wake reaches before it thins away, in units.' },
    wakeWidth: { default: 0.6, min: 0.3, max: 1.2, about: 'Thickness of the broad ribbon of disturbed air at its fullest, in units.' },
    curl: { default: 0.3, min: 0, max: 1, about: 'How far the end of the wake hooks over; 0 leaves only the bend the tilt gives.' },
    flutter: { default: 1, min: 0, max: 2.5, about: 'How much the thin bristle streams ripple; 0 holds them smooth.' },
    flecks: { default: 14, min: 4, max: 36, about: 'Dust flecks and loose straw thrown off the wake.' },
  },
  variants: {
    gale: {
      about: 'A hard turn in a gale: a wide fan of nine long streams in a thick, strongly curled wake.',
      params: { tilt: 1.1, spread: 1.3, strands: 9, length: 3.6, wakeWidth: 1.1, curl: 0.7 },
    },
    hex: {
      about: 'A hexed broom: a violet and sickly green wake that shimmers with many flecks and flutters hard.',
      colors: ['#a64dff', '#5dff9a', '#e6b8ff', '#ffffff'], params: { flecks: 30, flutter: 2.2, strands: 7 },
    },
    mini: {
      about: 'A little hop of a turn: a short, quick wake of four streams and a few flecks.',
      scale: 0.9, speed: 1.2, params: { strands: 4, length: 2, flecks: 8, wakeWidth: 0.9 },
    },
    ember: {
      about: 'A scorching turn: an orange wake and a thick spray of sparks over a narrow, tightly fanned set of streams.',
      colors: ['#ff8a1c', '#ff3b1a', '#ffd84a', '#fff1c2'], params: { flecks: 34, tilt: 0.9, spread: 0.55, flutter: 2 },
    },
    whisper: {
      about: 'A slow, quiet drift: a faint, wide wake barely shaken, with only a few flecks and no bank mark.',
      speed: 0.7, opacity: 0.8, params: { tilt: 0.35, flutter: 0.3, flecks: 4, wakeWidth: 1.1 },
      parts: { bank: { off: true } },
    },
  },
  build(fx) {
    const { tilt, spread, length, curl, flutter } = fx.p;
    const strands = Math.round(fx.p.strands);
    const n = fx.intensity;
    const soft = fx.look.edge > 0.2;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;

    // The wake bends sideways: the heading turns by `bend` radians along its length, and a little more as it ages, so it
    // keeps curling as it thins out.
    const bend = BEND_TILT * tilt + BEND_CURL * curl;
    const bendAt = (u: number): number => bend * (0.6 + 0.4 * ease.out(Math.min(1, u * 1.6)));

    /**
     * A point at place s (0 at the broom, 1 at the far end) on a stream that leaves along heading `theta0`, is `len`
     * long and turns by `bendAt(u)` over its length. The heading turns steadily, so the stream is an arc of a circle.
     */
    const stream = (theta0: number, len: number, start: Vec2, ripple: number, phase: number) => (s: number, u: number): Vec2 => {
      const k = bendAt(u);
      // The heading holds near the broom and turns more and more toward the far end (turn ~ s^1.8).
      const steps = Math.max(1, Math.ceil(s * 14));
      let x = 0;
      let y = 0;
      let th = theta0;
      for (let i = 0; i < steps; i++) {
        const t = ((i + 0.5) / steps) * s;
        th = theta0 - k * Math.pow(t, 1.8);
        x += (Math.cos(th) * len * s) / steps;
        y += (Math.sin(th) * len * s) / steps;
      }
      // A ripple across the stream's heading, growing along it.
      const wob = ripple * 0.12 * s * Math.sin(s * 9 + u * 7 + phase);
      return [start[0] + x - Math.sin(th) * wob, start[1] + y + Math.cos(th) * wob];
    };

    // Each part's paint. The wake is the grey of disturbed air unless the game recolours it: then it is the game's colours.
    const wakePaint: readonly Role[] = fx.recoloured('wake') ? ['secondary', 'primary', 'accent'] : ['dark', 'secondary', 'secondary'];
    const bristlePaint: readonly Role[] = ['primary', 'accent', 'secondary'];

    // How far each ribbon runs: the head runs out fast, then the tail follows it in and closes the band, so it thins
    // away from the broom outward.
    const head = ramp(0, 1, ease.outCubic);
    const tailOf = (late: number) => keys([0, 0], [0.4 + late, 0.03], [0.86, 1], [1, 1]);
    // The band is thickest a little way out and pinches at both ends.
    const belly = (s: number): number => 0.18 + 0.82 * Math.sin(Math.PI * Math.min(1, Math.pow(s, 0.65)));

    // ---- the wake: one broad ribbon of disturbed air, with a paler core ribbon inside it
    const mid = Math.PI;
    const wakeLen = length * 1.05;
    const wakePath = stream(mid, wakeLen, [0, 0], 0.4, 0.7);
    const wakeW = fx.p.wakeWidth;
    const wakeWidthOver = keys([0, 0.6], [0.35, 1], [0.8, 0.7], [1, 0]);
    fx.ribbon({
      name: 'wake', dur: DURATION, path: wakePath, head, tail: tailOf(0.12), width: (u) => wakeW * wakeWidthOver(u),
      taper: belly, color: wakePaint, alpha: fall(soft ? 0.42 : 0.5, ease.out), glow: soft ? 0.3 : 0, segments: 30,
    });
    if (soft) fx.ribbon({
      name: 'wake', dur: DURATION * 0.85, path: wakePath, head: ramp(0, 0.92, ease.outCubic), tail: tailOf(0.2),
      width: (u) => wakeW * 0.4 * wakeWidthOver(u), taper: belly,
      color: fx.recoloured('wake') ? ['primary', 'core', 'primary'] : ['secondary', 'primary', 'secondary'], alpha: fall(0.5, ease.out), glow: 0.6, segments: 30,
    });

    // ---- the bristles: a fan of thin streams, each its own length, all bent the same way
    const fan = Array.from({ length: strands }, (_, i) => {
      const f = strands === 1 ? 0 : (i / (strands - 1)) * 2 - 1;
      return { f, len: length * (0.72 + 0.28 * fx.rand.next()) * (1 - 0.12 * Math.abs(f)), phase: fx.rand.range(0, 6.28) };
    });
    const strandW = (soft ? 0.14 : 0.16) * chunk;
    const strandOver = keys([0, 0.7], [0.3, 1], [1, 0.3]);
    fan.forEach((st, i) => {
      const theta0 = mid + st.f * spread * 0.5;
      const start: Vec2 = [0, st.f * 0.22];
      fx.ribbon({
        name: 'bristles', at: 0.02 * i / Math.max(1, strands - 1), dur: DURATION * 0.8, path: stream(theta0, st.len, start, flutter, st.phase),
        head: ramp(0, 1, ease.outQuint), tail: tailOf(0.05 + 0.1 * Math.abs(st.f)), width: (u) => strandW * strandOver(u),
        taper: (s) => 0.25 + 0.75 * Math.sin(Math.PI * Math.min(1, Math.pow(s, 0.5))), color: bristlePaint, alpha: fall(0.65, ease.out), glow: 0.8, segments: 22,
      });
    });

    // ---- the bank mark: a short bright arc round the broom's tail showing the lean, in the contrast colour
    const r = 1.3;
    fx.ribbon({
      name: 'bank', dur: 0.4, path: (s) => { const a = lerp(0, tilt, s); return [Math.cos(a) * r - 0.2, Math.sin(a) * r]; },
      head: ramp(0, 1, ease.outCubic), tail: keys([0, 0], [0.4, 0], [1, 1]), width: keys([0, 0.1 * chunk], [0.5, 0.14 * chunk], [1, 0.05]),
      taper: (s) => 0.3 + 0.7 * s, color: ['accent', 'core'], alpha: fall(0.5, ease.out), glow: 1, segments: 12,
    });

    // ---- flecks of dust and loose straw thrown off the wake; they ride the wind and the rest fall toward the grass
    const place = wakePath(0.55, 0.5);
    const from = { shape: 'line' as const, from: [-0.2, 0] as Vec2, to: place };
    const out = Math.PI - 0.5 * tilt;
    fx.sprites({
      name: 'flecks', sprite: 'mote', count: Math.round(fx.p.flecks * 0.6 * n), emit: 0.5, at: 0.05, life: [0.45, 0.8],
      from, dir: out, spread: 1.1, speed: [0.5, 1.6], drag: 1.4, gravity: -0.3, wobble: { amp: 0.15, freq: 1.3 },
      size: [0.05, 0.1], sizeOver: pix ? keys([0, 0.6], [0.2, 1], [1, 0]) : fall(0.2), alphaOver: pix ? undefined : keys([0, 0], [0.15, 1], [0.7, 0.8], [1, 0]),
      color: ['accent', 'core'], glow: 1,
    });
    fx.sprites({
      name: 'straw', sprite: 'shard', count: Math.round(fx.p.flecks * 0.4 * n), emit: 0.4, at: 0.08, life: [0.5, 0.85],
      from, dir: out, spread: 1.4, speed: [0.8, 2.4], drag: 1.2, gravity: 2.6, rot: [-3, 3], spin: [-6, 6],
      size: [0.06, 0.11], aspect: [2, 3.5], sizeOver: keys([0, 0.8], [0.7, 1], [1, 0]), color: ['secondary', 'primary'], glow: 0.3,
    });

    fx.sound('whoosh', { volume: 0.7 });
  },
});
