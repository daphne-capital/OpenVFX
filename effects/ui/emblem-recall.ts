import { defineEffect, ease } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { recallPoint, recallSeal, recallThreads } from '../../shapes/emblem-recall.ts';

const duration = 1.3;
const unit = (v: number) => Math.max(0, Math.min(1, v));

export default defineEffect({
  id: 'ui.emblem-recall',
  title: 'Emblem burst and return',
  category: 'ui',
  use: 'Play over a newly earned rank as its star badge bursts apart and snaps back into one piece.',
  find: {
    en: ['emblem burst collapsing back', 'badge bursts apart and reforms', 'rank star recall', 'medal implosion', 'achievement crest reassembles'],
    zh: ['徽章爆开后收拢', '勋章碎片回归', '星形徽记重组', '成就解锁', '晋级徽章'],
  },
  events: ['achievement', 'levelup', 'reward.big'],
  kind: 'glyph', objects: ['medal'], elemental: true,
  timing: 'once', duration, extent: 2.38, extentMax: 3.2,
  params: {
    radius: { default: 0.66, min: 0.5, max: 0.82, about: 'Radius of the assembled star medallion before the burst.' },
    count: { default: 10, min: 6, max: 12, about: 'Number of points in the detachable sunburst.' },
    reach: { default: 1.04, min: 0.55, max: 1.44, about: 'Distance the points travel from their seats.' },
    length: { default: 0.68, min: 0.45, max: 0.85, about: 'Length of the pointed facets relative to the medal.' },
    twist: { default: 0.36, min: -0.68, max: 0.8, about: 'Turn in radians as the pieces fly free and unwind.' },
    recall: { default: 0.44, min: 0.34, max: 0.54, about: 'Fraction of the play at which the points start to return.' },
    star: { default: 0.66, min: 0.47, max: 0.73, about: 'Star tip radius as a fraction of the medal radius.' },
    streak: { default: 0.085, min: 0.04, max: 0.14, about: 'Width of the tapered threads behind the flying points.' },
  },
  variants: {
    compass: { about: 'Six long points fly straight out for a crisp navigation unlock.', params: { count: 6, length: 0.85, twist: 0, star: 0.72 }, speed: 1.2 },
    coronation: { about: 'A dense crown hangs open in a slow reverse turn for a major promotion.', params: { count: 12, twist: -0.63, recall: 0.54, reach: 1.38 }, speed: 0.82 },
    pin: { about: 'A compact eight-point pin closes quickly for a minor award.', params: { count: 8, reach: 0.56, recall: 0.34, length: 0.5 }, scale: 0.78, speed: 1.35 },
  },
  build(fx) {
    const { radius, count, reach, length, twist, recall, star, streak } = fx.p as Record<
      'radius' | 'count' | 'reach' | 'length' | 'twist' | 'recall' | 'star' | 'streak', number>;
    const calm = fx.reduced;
    const k = Math.sqrt(fx.intensity);
    const n = Math.round(count);
    const r = radius * k;
    const seat = r * 1.22;
    const lock = 0.71;
    const phase = fx.rand.angle();
    const scale = (u: number) => ease.outCubic(unit(u / 0.105)) * (1 - ease.smooth(unit((u - 0.81) / 0.17)));
    const flight = (u: number) => ease.outCubic(unit((u - 0.12) / (recall - 0.12))) *
      (1 - ease.smooth(unit((u - recall) / (lock - recall))));
    const recoil = (u: number) => 1 + (calm ? 0.03 : 0.13) * Math.max(0, 1 - Math.abs(u - lock - 0.032) / 0.055);

    const throwRadius = reach * (calm ? 0.23 : 1);
    const span = radius * 1.22 + throwRadius;
    const extension = (u: number) => flight(0.12 + u * (lock - 0.12));
    fx.shape(recallThreads, {
      name: 'threads', at: duration * 0.12, dur: duration * (lock - 0.12), size: span * k,
      color: 'primary', color2: 'accent', glow: 0.36,
      p: {
        count: n, seat: radius * 1.22 / span,
        travel: u => 0.9 * throwRadius * extension(u) / span,
        turn: u => calm ? 0 : twist * extension(u),
        thickness: u => streak * extension(u) / span,
      },
    });

    // Every point has its own excursion but the same exact socket on the way home.
    for (let i = 0; i < n; i++) {
      const base = Math.PI / 2 + i * Math.PI * 2 / n;
      const travel = throwRadius * k * (0.84 + 0.15 * fx.rand.next());
      const point = length * r * (i % 2 ? 0.77 : 1);
      const angle = (u: number) => base + (calm ? 0 : twist * flight(u));
      const distance = (u: number) => scale(u) * (seat * recoil(u) + travel * flight(u));
      fx.shape(recallPoint, {
        name: 'points', dur: duration, pos: u => [Math.cos(angle(u)) * distance(u), Math.sin(angle(u)) * distance(u)],
        rot: angle, size: u => point * scale(u) * recoil(u),
        color: i % 2 ? 'primary' : 'accent', color2: 'secondary', color3: 'core', glow: 0.23,
        p: { breadth: Math.min(0.72, 2.8 / (n * length)) },
      });
    }
    fx.shape(recallSeal, {
      name: 'medal', dur: duration, size: u => r * scale(u) * recoil(u) * (1 - (calm ? 0.04 : 0.19) * flight(u)),
      color: 'primary', color2: 'secondary', color3: 'core', p: { star }, glow: 0.12,
    });
    fx.shape(ring, {
      name: 'seal', at: duration * lock, dur: duration * 0.18,
      size: u => r * (1.18 + ease.outCubic(u) * (calm ? 0.32 : 1.14)),
      p: { radius: 0.9, width: u => 0.11 * (1 - u) ** 2 }, color: 'accent', color2: 'primary', glow: 0.52,
    });
    fx.sprites({
      name: 'glints', at: duration * lock, count: n * fx.intensity, sprite: 'spark',
      from: { shape: 'ring', r: r * 1.16 }, rot: phase, speed: [r, 3 * r], drag: 4,
      size: [0.045 * k, 0.082 * k], sizeOver: u => (1 - u) ** 1.35, life: [0.14, 0.29],
      color: ['core', 'accent', 'primary'], glow: 0.74,
    });
    fx.sound('pop', { at: duration * 0.12, volume: 0.58 });
    fx.sound('shield', { at: duration * lock, volume: 0.63 });
    fx.feel({ at: duration * lock, shake: 0.045 });
  },
});
