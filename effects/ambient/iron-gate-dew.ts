import { defineEffect } from '../../core/index.ts';
import { dewGate, pinnedDew } from '../../shapes/iron-gate-dew.ts';

export default defineEffect({
  id: 'ambient.iron-gate-dew',
  title: 'Dew drying on an iron gate',
  category: 'ambient',
  use: 'Centre on a garden gate as the morning warms up to shrink the beads of dew in place on its bars.',
  find: {
    en: ['dewdrops shrinking on iron gate', 'morning dew evaporating', 'water beads drying on metal bars', 'condensation disappearing on wrought iron'],
    zh: ['铁门上的露珠逐渐缩小', '晨露蒸发', '金属栏杆上的水珠干涸', '铁艺大门上的凝露消散'],
  },
  events: ['spawn'],
  timing: 'once', duration: 3.2, extent: 2.2,
  kind: 'drops', objects: ['gate'],
  params: {
    count: { default: 12, min: 6, max: 15, about: 'Number of individual beads across the five bars.' },
    radius: { default: 0.245, min: 0.15, max: 0.28, about: 'Half-size of the largest wet bead in units.' },
    spacing: { default: 0.74, min: 0.62, max: 0.85, about: 'Distance between neighbouring gate bars.' },
    gauge: { default: 0.145, min: 0.095, max: 0.18, about: 'Half-width of the forged iron bars.' },
    drying: { default: 0.82, min: 0.53, max: 0.86, about: 'Fraction of the play before the last large beads dry out.' },
    roundness: { default: 1.13, min: 0.91, max: 1.32, about: 'Height of a water bead relative to its width.' },
    gloss: { default: 1, min: 0.55, max: 1.45, about: 'Size of the sky reflection caught in each drop.' },
  },
  variants: {
    sunlit: { about: 'Warm sunlight dries a few broad drops in a hurry.', speed: 1.3, colors: ['#ffbe66', '#664260', '#f9da94'], params: { count: 7, drying: 0.58, gloss: 1.42 } },
    mist: { about: 'Dense, fine condensation on slender pickets after a misty night.', params: { count: 15, radius: 0.16, gauge: 0.11, spacing: 0.64, roundness: 0.96 }, colors: ['#73dada', '#284263', '#89adba'] },
    downpour: { about: 'Heavy drops linger on widely spaced, thick bars after a downpour.', speed: 0.73, params: { gauge: 0.18, spacing: 0.85, radius: 0.28, roundness: 1.31, drying: 0.86 }, colors: ['#439ff7', '#30285f', '#787ecb'] },
  },
  build(fx) {
    const { count, radius, spacing, gauge, drying, roundness, gloss } = fx.p as Record<
      'count' | 'radius' | 'spacing' | 'gauge' | 'drying' | 'roundness' | 'gloss', number>;
    const frame = 2.2;
    const duration = 3.2;
    const release = (u: number) => {
      const t = Math.max(0, Math.min(1, (u - drying) / (0.975 - drying)));
      return 1 - t * t * (3 - 2 * t);
    };
    fx.shape(dewGate, {
      name: 'gate', dur: duration, size: frame, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
      p: { pitch: spacing / frame, gauge: gauge / frame, taper: u => Math.sqrt(release(u)) }, alpha: u => release(u) ** 2,
    });

    // Each bar has four separate seats. Rotate their order so the biggest beads don't form a row.
    const seats = [0.55, -0.17, -0.85, -1.55];
    const offsets = Array.from({ length: 5 }, () => fx.rand.int(4));
    const total = Math.min(15, Math.max(2, Math.round(count * fx.intensity)));
    for (let i = 0; i < total; i++) {
      const bar = i % 5 - 2;
      const rank = Math.floor(i / 5);
      const seat = (offsets[bar + 2]! + rank) % 4;
      const x = bar * spacing + (fx.rand.next() - 0.5) * gauge * 1.55;
      const y = seats[seat]! + (fx.rand.next() - 0.5) * (seat === 3 ? 0.25 : 0.38);
      const fraction = i === 2 ? 1 : (1 - 0.18 * rank) * (0.8 + 0.2 * fx.rand.next());
      const start = radius * fraction;
      const life = duration * drying * (i === 2 ? 1 : 0.33 + 0.56 * fraction + 0.11 * fx.rand.next());
      const aspect = 1 + (roundness - 1) * fraction;
      // The contact line recedes toward a fixed centre, taking the sky reflection with it.
      const shrink = (u: number) => start * Math.pow(1 - u * u, 0.72);
      fx.shape(pinnedDew, {
        name: rank === 0 ? 'beads' : 'droplets', pos: [x, y], dur: life,
        size: [shrink, u => aspect * shrink(u)], glow: 0.04,
        color: 'primary', color2: 'secondary', color3: 'accent',
        p: { gloss: u => gloss * (1 - 0.42 * u) },
      });
    }
    fx.sound('pop', { at: duration * drying * 0.5, volume: 0.08 });
  },
});
