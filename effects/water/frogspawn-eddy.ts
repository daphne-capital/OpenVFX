import { defineEffect, keys, TAU } from '../../core/index.ts';
import { spawnBead } from '../../shapes/frogspawn-eddy.ts';

export default defineEffect({
  id: 'water.frogspawn-eddy', title: 'Frogspawn in a shallow eddy', category: 'water',
  use: 'Mark a breeding site in a shallow pond by placing a turning raft of frog eggs at the centre of the current.',
  find: {
    en: ['frogspawn swirling in shallow water', 'frog eggs in a pond', 'floating jelly egg cluster', 'dark centred spawn raft', 'amphibian eggs drifting in an eddy'],
    zh: ['蛙卵在浅水中打转', '池塘里的青蛙卵', '漂浮的透明卵团', '随水流旋转的蛙卵'],
  },
  events: ['objective'], timing: 'loop', duration: 6, release: 0.72,
  extent: 2.15, extentMax: 3, elemental: true, kind: 'vortex', objects: ['eggs'],
  params: {
    radius: { default: 2, min: 1.3, max: 2.85, about: 'Radius of the shallow eddy in units.' },
    count: { default: 12, min: 7, max: 15, about: 'Number of eggs packed into the floating raft.' },
    jelly: { default: 1, min: 0.84, max: 1.1, about: 'Size of each jelly coat relative to the gap between embryos.' },
    embryo: { default: 0.37, min: 0.25, max: 0.49, about: 'Radius of the dark centre inside each egg.' },
    surge: { default: 0.36, min: 0.06, max: 0.78, about: 'Variation in turning speed as the raft crosses the current.' },
    drift: { default: 0.12, min: 0.04, max: 0.19, about: 'Off-centre travel of the raft in eddy radii.' },
    ripple: { default: 0.033, min: 0.018, max: 0.056, about: 'Width of the water crests in eddy radii.' },
  },
  variants: {
    backwater: { about: 'A few large eggs drift slowly in a sheltered green pool.', speed: 0.55,
      colors: ['#8ad8b4', '#236568', '#d3f2bb', '#f9ffde'], params: { count: 8, drift: 0.055, ripple: 0.019, surge: 0.14 } },
    hatchery: { about: 'A dense raft of mature spawn with large dark embryos fills a nursery pool.',
      params: { count: 15, embryo: 0.48, jelly: 1.09, radius: 2.55, drift: 0.07 } },
    riffle: { about: 'A fast blue current tugs a loose clutch across bright ripples.', speed: 1.45,
      colors: ['#6acfea', '#14497c', '#b9ffe9', '#ffffff'], params: { count: 12, surge: 0.72, drift: 0.18, ripple: 0.052, jelly: 0.88 } },
  },
  build(fx) {
    const { radius, count, jelly, embryo, surge, drift, ripple } = fx.p as Record<
      'radius' | 'count' | 'jelly' | 'embryo' | 'surge' | 'drift' | 'ripple', number>;
    const R = radius * Math.sqrt(fx.intensity);
    const start = fx.rand.angle();
    const calm = fx.reduced;
    const turn = (u: number) => start + (calm ? 0.07 * Math.sin(TAU * u) : TAU * u + surge * Math.sin(TAU * u));
    const release = { size: keys([0, 1], [0.18, 0.94], [0.76, 0]) };

    // Each low bank of water carries a shorter crest on its outer edge.
    for (let i = 0; i < 5; i++) {
      const offset = TAU * i / 5 + fx.rand.next() * 0.35;
      const reach = 0.72 + 0.16 * fx.rand.next();
      const span = 0.72 + 0.6 * fx.rand.next();
      for (const crest of [false, true]) {
        fx.ribbon({
          name: crest ? 'crests' : 'current', space: 'ground', segments: 20,
          color: crest ? ['primary', 'core', 'accent'] : ['secondary', 'accent', 'primary', 'secondary'],
          close: { size: keys([0, 1], [0.48, 0]), alpha: keys([0, 1], [0.4, 0]) },
          width: R * ripple * (crest ? 0.74 : 1.76), glow: 0,
          taper: s => Math.sin(Math.PI * s) ** 0.72,
          path(s, u) {
            const t = crest ? 0.24 + 0.52 * s : s;
            const flow = calm ? turn(u) : start + 2 * TAU * u + 0.2 * Math.sin(TAU * u + offset);
            const a = flow + offset + span * t;
            const r = R * (reach + (crest ? 0.062 : 0) - 0.14 * t + 0.025 * Math.sin(3 * a + offset));
            return [r * Math.cos(a), 0.82 * r * Math.sin(a)];
          },
        });
      }
    }

    // Golden-angle packing keeps the jelly touching as the clutch size changes.
    const n = Math.round(count);
    const unit = R * 0.61 / Math.sqrt(n);
    for (let i = n - 1; i >= 0; i--) {
      const angle = i * 2.399963 + 0.13 * (fx.rand.next() - 0.5);
      const distance = unit * Math.sqrt(i) * (0.92 + 0.09 * fx.rand.next());
      const x = distance * Math.cos(angle);
      const y = 0.86 * distance * Math.sin(angle);
      const phase = fx.rand.angle();
      const size = unit * jelly * (0.96 + 0.16 * fx.rand.next());
      fx.shape(spawnBead, {
        name: 'eggs', space: 'ground', close: release, glow: 0,
        color: 'primary', color2: i % 2 ? 'accent' : 'secondary', color3: 'core',
        size: [size, 0.93 * size],
        pos(u) {
          const a = turn(u);
          const flex = 1 + 0.055 * Math.sin(2 * a + phase);
          const dx = x * flex + R * drift;
          const dy = y / flex + R * drift * 0.48 * Math.sin(2 * a);
          return [dx * Math.cos(a) - dy * Math.sin(a), 0.82 * (dx * Math.sin(a) + dy * Math.cos(a))];
        },
        p: { embryo: embryo * (0.91 + 0.17 * fx.rand.next()), lean: 0.1 * Math.cos(phase),
          bob: u => 0.08 * Math.sin(turn(u) + phase), glint: u => 1 + 0.24 * Math.cos(3 * turn(u) + phase) },
      });
    }
    fx.sound('water', { loop: true, volume: 0.23, pitch: 1.12 });
  },
});
