import { defineEffect, ease, fall, ramp } from '../../core/index.ts';

export default defineEffect({
  id: 'impact.spark-echo',
  title: 'Spark echo',
  category: 'impact',
  use: 'Play at the point of contact when a hit sparks twice and the second strike retraces the first.',
  find: {
    en: ['second spark burst echoing', 'double spark burst', 'delayed hit sparks', 'two quick showers of sparks', 'spark aftershock'],
    zh: ['火花回响', '二次火花爆发', '双重打击火花', '延迟迸溅的火星'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 0.9,
  extent: 1.85,
  extentMax: 2.45,
  kind: 'spray',
  objects: [],
  elemental: true,
  params: {
    count: { default: 17, min: 7, max: 32, about: 'How many loose sparks each strike throws.' },
    radius: { default: 1.45, min: 0.9, max: 1.95, about: 'Reach of the longest streaks in the first spray.' },
    delay: { default: 0.3, min: 0.19, max: 0.37, about: 'Seconds between the first strike and its echo.' },
    echoSize: { default: 0.77, min: 0.5, max: 1.08, about: 'Size of the second spray relative to the first.' },
    rays: { default: 8, min: 5, max: 12, about: 'Number of bright tracks repeated by both strikes.' },
    width: { default: 0.1, min: 0.06, max: 0.15, about: 'Thickness of the bright tracks and flying sparks.' },
    drag: { default: 5, min: 3.8, max: 8, about: 'How quickly the loose sparks slow and settle.' },
  },
  variants: {
    staccato: { about: 'Two tight snaps for a fast double tap.', speed: 1.3, params: { delay: 0.2, radius: 0.98, rays: 6, count: 9 } },
    backbeat: { about: 'A heavy second strike throws thick sparks beyond the first.', params: { delay: 0.36, echoSize: 1.08, width: 0.145, rays: 5 }, colors: ['#ff9030', '#db362d', '#ffe384'] },
    frost: { about: 'Fine blue needles hang in the air after an icy hit.', speed: 0.8, colors: ['#76dfff', '#4765e8', '#affff6'], params: { width: 0.068, rays: 12, count: 29, drag: 4.1 } },
  },
  build(fx) {
    const { count, radius, delay, echoSize, rays, width, drag } = fx.p as Record<'count' | 'radius' | 'delay' | 'echoSize' | 'rays' | 'width' | 'drag', number>;
    const k = Math.sqrt(fx.intensity);
    const n = Math.round(rays);
    const turn = fx.rand.range(0, Math.PI * 2);
    // Keep the uneven spacing and relative lengths: the afterstrike repeats this exact silhouette.
    const tracks = Array.from({ length: n }, (_, i) => {
      const angle = turn + (i + fx.rand.range(-0.24, 0.24)) * Math.PI * 2 / n;
      const reach = i === 0 ? 1 : fx.rand.range(0.52, 1);
      return { dx: Math.cos(angle) * reach, dy: Math.sin(angle) * reach, reach };
    });
    for (const echo of [false, true]) {
      const at = echo ? delay : 0;
      const weight = k * (echo ? echoSize : 1);
      const r = radius * weight;
      const w = width * weight;
      const fleck = w * (1 + 0.55 * fx.look.edge);
      const hot = echo ? 'accent' : 'primary';
      const cool = echo ? 'primary' : 'accent';
      for (const axis of [0, Math.PI / 2]) {
        const angle = turn * 0.08 + axis;
        const span = r * (axis === 0 ? 0.42 : 0.22);
        fx.ribbon({
          name: 'glint', at, dur: 0.145,
          path: (s, u) => {
            const t = (2 * s - 1) * span * (1 - u * u);
            return [t * Math.cos(angle), t * Math.sin(angle)];
          },
          width: u => w * 1.9 * (1 - u) ** 1.4,
          taper: s => (1 - Math.abs(2 * s - 1)) ** 2,
          color: [hot, 'core', hot], glow: 1,
        });
      }
      for (const { dx, dy, reach } of tracks) {
        fx.ribbon({
          name: 'streaks', at, dur: 0.2 + 0.09 * reach,
          path: s => [s * r * dx, s * r * dy],
          head: ramp(0.16, 1, ease.outCubic), tail: u => u ** 1.45,
          width: u => w * (1.58 - u) * (1 - u * u),
          taper: s => Math.sin(Math.PI * s) ** 0.55,
          color: [hot, 'secondary', cool], glow: 0.8,
        });
      }
      fx.sprites({
        name: 'sparks', at: at + 0.012, count: count * fx.intensity, emit: 0.028,
        sprite: 'spark', from: { shape: 'ring', r: 0.065 * r },
        speed: [3.4 * r, 6.1 * r], drag, gravity: 2.1, life: [0.18, 0.35],
        size: [0.36 * fleck, 0.66 * fleck], aspect: [1.8, 3.4], sizeOver: fall(0.32),
        color: ['core', cool, 'secondary'], glow: 0.86,
      });
      fx.sprites({
        name: 'cinders', at: at + 0.04, count: count * 0.75 * fx.intensity, emit: 0.035,
        sprite: 'mote', from: { shape: 'disc', r: r * 0.23 }, speed: [1.4 * r, 4.2 * r],
        life: [0.24, 0.425], gravity: 3.1, drag, size: [0.42 * fleck, 0.88 * fleck],
        sizeOver: fall(0.32), color: [hot, 'secondary'], glow: 0.54,
      });
      fx.sound('hit', { at, volume: echo ? 0.36 : 0.66, pitch: echo ? 1.35 : 1.08 });
    }
    fx.signal('echo', delay);
  },
});
