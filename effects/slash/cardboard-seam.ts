import { defineEffect, fall } from '../../core/index.ts';
import { cutCarton } from '../../shapes/cut-carton.ts';

function smooth(x: number) {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}

export default defineEffect({
  id: 'slash.cardboard-seam',
  title: 'Cardboard seam slice',
  category: 'slash',
  use: 'Play across the middle of a carton seam as a blade cuts the tape and pulls the paper fibers apart.',
  find: {
    en: ['cardboard seam slice fibers', 'cut open a cardboard box', 'box cutter', 'packing tape slit', 'corrugated cardboard tear', 'torn paper fibres'],
    zh: ['划开纸箱接缝', '裁纸刀开箱', '胶带割开', '瓦楞纸板撕裂', '纸纤维飞散'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 1, extent: 2.25, extentMax: 3.15,
  kind: 'trace', objects: ['carton', 'blade'],
  params: {
    length: { default: 3.5, min: 2.4, max: 4.6, about: 'Length of the slice in units.' },
    gap: { default: 0.25, min: 0.13, max: 0.33, about: 'Distance each lip pulls away from the blade in units.' },
    slice: { default: 0.39, min: 0.24, max: 0.49, about: 'Seconds the cutting edge takes to cross the seam.' },
    flutes: { default: 16, min: 8, max: 24, about: 'Number of corrugations visible along the open edge.' },
    fibers: { default: 17, min: 8, max: 26, about: 'Number of torn strands caught on the lips.' },
    curl: { default: 0.21, min: 0.08, max: 0.37, about: 'Reach of the curled ends along the cut in units.' },
    scraps: { default: 21, min: 8, max: 40, about: 'Number of paper shavings lifted by the blade.' },
    throwSpeed: { default: 3.4, min: 1.8, max: 5, about: 'Top speed of the loose shavings in units per second.' },
  },
  variants: {
    kraft: {
      about: 'Heavy brown packing board splits slowly, leaving coarse flutes and long paper curls.',
      colors: ['#d9a261', '#63381e', '#ffdc9a', '#fff6ce'], params: { gap: 0.31, slice: 0.48, flutes: 10, curl: 0.33, fibers: 23 },
    },
    razor: {
      about: 'A swift, fine cut across a thin mailer releases only a few shavings.',
      speed: 1.25, stretch: [1, 0.73], params: { gap: 0.14, slice: 0.25, fibers: 8, curl: 0.09, scraps: 9 },
    },
    snag: {
      about: 'A blunt blade catches on a short seam and scatters a thick spray of paper chips.',
      params: { length: 2.6, gap: 0.33, fibers: 25, curl: 0.32, scraps: 38, throwSpeed: 4.8 },
    },
  },
  build(fx) {
    const { length, gap, slice, flutes, fibers, curl, scraps, throwSpeed } = fx.p as Record<
      'length' | 'gap' | 'slice' | 'flutes' | 'fibers' | 'curl' | 'scraps' | 'throwSpeed', number>;
    const k = Math.sqrt(fx.intensity);
    const span = length * k;
    const phase = fx.rand.angle();
    const front = (u: number) => (u - 0.025) / slice;
    const retreat = (u: number) => (u - 0.665) / 0.27;
    const open = (s: number, u: number) => smooth((front(u) - s) / 0.115);
    const lip = (s: number, u: number) => open(s, u) * (gap + 0.019 * Math.sin(87 * s + phase));
    const x = (s: number) => (s - 0.5) * span;

    fx.shape(cutCarton, {
      name: 'carton', dur: 1, size: [span / 1.88, u => k * (1 - smooth((u - 0.88) / 0.09))],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { head: front, tail: retreat, gap, flutes: Math.round(flutes), grain: phase },
    });

    // The two ragged backing strips stay visible when the host supplies the box.
    for (const side of [-1, 1]) {
      fx.ribbon({
        name: 'cutEdges', dur: 1, segments: 56, color: ['secondary', 'primary', 'accent', 'secondary'],
        head: u => Math.min(1, Math.max(0, front(u))), tail: u => Math.max(0, Math.min(1, retreat(u) + 0.02)),
        width: u => 0.069 * k * (1 - smooth((u - 0.86) / 0.08)),
        taper: s => 0.88 + 0.24 * Math.sin(130 * s + side * phase),
        path: (s, u) => [x(s), side * k * lip(s, u)],
      });
    }

    // Each strand spans the opening briefly, kinks, then recoils towards its own lip.
    const n = Math.max(3, Math.round(fibers * k));
    for (let i = 0; i < n; i++) {
      const a = fx.rand.angle();
      const s = (i + 0.5 + 0.33 * Math.sin(a)) / n;
      const side = i % 2 ? -1 : 1;
      const at = 0.025 + s * slice;
      const dur = 0.655 + 0.27 * s - at;
      const bend = curl * (0.75 + 0.34 * Math.cos(a)) * (fx.reduced ? 0.58 : 1);
      const lean = Math.sin(fx.rand.angle());
      const snap = 0.092 + 0.034 * Math.sin(a);
      fx.ribbon({
        name: 'fibers', at, dur, segments: 8, color: i % 3 ? ['accent', 'core'] : ['secondary', 'primary', 'accent'],
        width: u => k * (0.067 + 0.019 * Math.cos(a)) * (1 - smooth((u - 0.72) / 0.28)),
        taper: v => 1.16 - 0.87 * v,
        path(v, u) {
          const time = at + dur * u;
          const depth = lip(s, time);
          const loose = smooth((dur * u - snap) / 0.065);
          const hook = Math.sin(v * 3.7) * bend * loose;
          const reach = depth * (1.95 - loose * (1.04 + 0.34 * Math.sin(a)));
          return [x(s) + k * (v * bend * lean + hook * Math.sin(a)), side * k * (depth - v * reach - 0.46 * hook)];
        },
      });
    }

    // The back of the blade rises above the flap; the fine bevel ends exactly at the split.
    const bladeSize = (u: number) => k * smooth(u / 0.12) * (1 - smooth((u - 0.86) / 0.14));
    for (const bevel of [false, true]) {
      fx.ribbon({
        name: 'blade', at: 0.025, dur: slice, segments: 8,
        color: bevel ? ['accent', 'core', 'core'] : ['secondary', 'primary', 'secondary'],
        width: u => (bevel ? 0.076 : 0.26) * bladeSize(u), taper: s => Math.min(1, 1.65 * (1 - s)),
        path(s, u) {
          const r = bladeSize(u);
          const inset = bevel ? 0.085 * Math.min(1, 1.65 * (1 - s)) : 0;
          return [x(u) - r * (0.49 * (1 - s) + inset), r * (0.82 * (1 - s) - 0.6 * inset)];
        },
      });
    }
    for (let i = 0; i < 8; i++) {
      const s = (i + 0.5) / 8;
      fx.sprites({
        name: 'shavings', at: 0.025 + slice * s, count: scraps * fx.intensity / 8, sprite: 'shard',
        from: { shape: 'point', at: [x(s), 0] }, dir: (i % 2 ? 1 : -1) * 1.77, spread: 1.12,
        speed: [throwSpeed * 0.52, throwSpeed], drag: 3, gravity: 5.2, life: [0.23, 0.43],
        size: [0.034, 0.063], aspect: [1.6, 3.2], spin: [-14, 14], sizeOver: fall(0.28),
        color: ['core', 'accent', 'primary', 'secondary'], glow: 0,
      });
    }
    fx.sound('hit', { at: 0.025, volume: 0.32, pitch: 1.55 });
    fx.feel({ shake: 0.035 });
  },
});
