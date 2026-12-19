import { defineEffect, keys } from '../../core/index.ts';
import { thawRime, thawRoll, thawWeave } from '../../shapes/cloth-thaw.ts';

export default defineEffect({
  id: 'ice.cloth-thaw',
  title: 'Frozen cloth uncurling and dripping',
  category: 'ice',
  use: 'Place at the middle of a hanging towel as the ice melts and the rolled hem unfurls, shedding water.',
  find: {
    en: ['frozen cloth uncurling water drops', 'icy towel unrolling as it thaws', 'melting frost on fabric', 'wet scarf unfurling and dripping'],
    zh: ['冻布解冻卷边展开滴水', '结冰毛巾融化展开', '布料冰霜消融', '湿围巾舒展滴水'],
  },
  events: ['water.splash'],
  timing: 'once', duration: 2.5, extent: 2.45, extentMax: 2.92, center: [0, -0.28],
  kind: 'deform', objects: ['cloth', 'curl'], elemental: true,
  params: {
    span: { default: 1.16, min: 0.72, max: 1.45, about: 'Half width of the hanging fabric.' },
    length: { default: 2.42, min: 1.97, max: 2.75, about: 'Length of fabric after the last turn comes loose.' },
    radius: { default: 0.43, min: 0.29, max: 0.55, about: 'Radius of the frozen roll at the start.' },
    thaw: { default: 1.39, min: 0.89, max: 1.68, about: 'Seconds for the hem to unwind.' },
    folds: { default: 0.15, min: 0.05, max: 0.23, about: 'Depth of the loose ripples in the wet hem.' },
    frost: { default: 1, min: 0.5, max: 1.42, about: 'Thickness of the uneven ice fringe before melting.' },
    count: { default: 15, min: 7, max: 24, about: 'Number of drops released along the hem.' },
    bead: { default: 0.145, min: 0.085, max: 0.185, about: 'Radius of a typical water drop.' },
    gravity: { default: 9.8, min: 6, max: 12, about: 'Downward acceleration of the released beads.' },
  },
  variants: {
    scarf: { about: 'A long narrow scarf uncoils in a few heavy drips.',
      params: { span: 0.72, length: 2.73, count: 8, bead: 0.115, folds: 0.21 }, hue: 38 },
    bathTowel: { about: 'A broad towel quickly unloads a shower of fine drops.',
      params: { span: 1.45, length: 2.15, radius: 0.32, bead: 0.1, count: 24, thaw: 0.94 }, speed: 1.12 },
    deepFreeze: { about: 'A thick arctic roll thaws slowly under a long fringe of ice.',
      params: { radius: 0.54, frost: 1.4, folds: 0.07, thaw: 1.65, gravity: 7 },
      colors: ['#62bcfc', '#214181', '#8df3ee', '#edffff'], speed: 0.83 },
  },
  build(fx) {
    const { span, length, radius, thaw, folds, frost, count, bead, gravity } = fx.p as Record<
      'span' | 'length' | 'radius' | 'thaw' | 'folds' | 'frost' | 'count' | 'bead' | 'gravity', number>;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.range(0, 6.28);
    const calm = fx.reduced ? 0.48 : 1;
    const dur = 2.39;
    const turn = (u: number) => {
      const s = Math.min(1, Math.max(0, (u * dur - 0.16) / thaw));
      return s * s * (3 - 2 * s);
    };
    const len = (u: number) => length - (length - 0.86) * (1 - turn(u)) * (0.46 + 0.54 * calm);
    const bend = (u: number) => folds * calm * turn(u) * (1 + 0.32 * Math.sin(13 * u + phase));
    const roll = (u: number) => radius * Math.pow(1 - turn(u), 0.65);
    const shrink = keys([0, 0.82], [0.055, 1], [0.81, 1], [0.89, 0.67], [0.96, 0.09], [0.975, 0], [1, 0]);
    const size = (u: number) => 2 * k * shrink(u);
    const p = { span, len, roll, turn, bend, phase };
    fx.shape(thawWeave, { name: 'cloth', dur, size, p, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0 });
    fx.shape(thawRoll, { name: 'curl', dur, size, p, color: 'accent', color2: 'secondary', color3: 'core',
      alpha: u => roll(u) > 0.02 ? 1 : 0, glow: 0 });
    fx.shape(thawRime, { name: 'ice', dur, size, p: { ...p, frost }, color: 'core', color2: 'primary', color3: 'accent',
      alpha: u => Math.min(1, 5 * (1 - turn(u))), glow: 0.14 });

    // Sample the moving edge at detachment; from then on the engine owns each drop's flight.
    const n = Math.round(count * fx.intensity);
    const first = fx.rand.range(0, 1);
    for (let i = 0; i < n; i++) {
      const at = 0.2 + (1.66 + 0.22 * (thaw - 1.39)) * (i + fx.rand.range(0.08, 0.88)) / n;
      const u = at / dur;
      const x = 1.78 * ((first + i * 0.618 + fx.rand.range(-0.06, 0.06) + 1) % 1 - 0.5);
      const fold = Math.sin(8.4 * x + phase + 1.3) + 0.38 * Math.sin(15.3 * x - phase - 1);
      const y = 1.42 - 0.14 * x - 0.1 * (1 - x * x) - len(u) + bend(u) * (0.65 * fold + 0.35 * x) - roll(u);
      const r = k * bead * fx.rand.range(0.72, 1.18);
      const drift = Math.max(0, len(u + 0.01) - len(u - 0.01)) / (0.02 * dur);
      fx.sprites({ name: 'drops', at, from: { shape: 'point', at: [x * span * k, y * k - r * 0.33] },
        count: 1, sprite: 'drop', life: fx.rand.range(0.39, 0.48), size: r, aspect: 1.32,
        dir: -Math.PI / 2, spread: 0.42, speed: (0.16 + drift * 0.84) * k * calm, gravity: gravity * k * calm,
        rot: -Math.PI / 2, sizeOver: keys([0, 0.45], [0.16, 1], [0.73, 0.98], [1, 0]),
        color: ['core', 'accent', 'primary'], glow: 0.12 });
    }
    fx.sound('sweep', { at: 0.16 + 0.26 * thaw, volume: 0.22, pitch: 0.79 });
    fx.sound('pop', { at: 0.23, volume: 0.24, pitch: 1.34 });
    fx.sound('pop', { at: 0.24 + thaw, volume: 0.18, pitch: 1.12 });
  },
});
