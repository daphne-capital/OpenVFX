import { defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { foldedLinen } from '../../shapes/ambient-folded-sheets-rising.ts';

const params = {
  count: { default: 3, min: 3, max: 5, about: 'Number of neatly folded sheets in the pile.' },
  width: { default: 2.34, min: 1.7, max: 2.9, about: 'Width of each folded sheet in units.' },
  depth: { default: 0.65, min: 0.48, max: 0.82, about: 'Visible depth of a folded bundle including the upper face.' },
  rise: { default: 3.05, min: 2.25, max: 3.85, about: 'Distance the top sheet rises above its starting place.' },
  stagger: { default: 0.33, min: 0.21, max: 0.43, about: 'Fraction of the play between the first and last liftoff.' },
  sway: { default: 0.36, min: 0.09, max: 0.64, about: 'Sideways drift of alternating sheets in flight.' },
  bow: { default: 0.22, min: 0.06, max: 0.37, about: 'Flex in the folded edge as air catches the cloth.' },
  trim: { default: 0.055, min: 0.022, max: 0.12, about: 'Width of the woven stripe near one end of each sheet.' },
};

const smooth = (v: number) => ease.smooth(Math.max(0, Math.min(1, v)));

function build(fx: Fx<keyof typeof params>) {
  const { count, width, depth, rise, stagger, sway, bow, trim } = fx.p as Record<keyof typeof params, number>;
  const n = Math.round(count);
  const k = fx.intensity ** 0.23;
  const calm = fx.reduced;
  const dur = fx.duration;
  const direction = fx.rand.next() < 0.5 ? 1 : -1;
  // Draw from the bottom up. All hems are visible before the top sheet lifts.
  for (let i = 0; i < n; i++) {
    const rank = i / (n - 1);
    const side = i % 2 ? direction : -direction;
    const phase = fx.rand.range(-1.4, 1.4);
    const offset = fx.rand.range(-0.08, 0.08);
    const start = 0.055 + (1 - rank) * stagger;
    const flight = (u: number) => smooth((u - start) / (0.92 - stagger));
    const spread = (u: number) => Math.sin(Math.PI * flight(u));
    const size = (u: number) => {
      const leave = Math.max(0, Math.min(1, (u - start - (0.695 - stagger)) / 0.21));
      return k * smooth(u / 0.095) * (1 - leave * leave * (2 - leave));
    };
    const w = width * fx.rand.range(0.52, 0.565);
    const h = depth * 0.71;
    const name = i === 0 ? 'bottomSheet' : i === n - 1 ? 'topSheet' : 'innerSheets';
    fx.shape(foldedLinen, {
      name, dur, glow: 0,
      size: [u => w * size(u), u => h * size(u)],
      pos: u => {
        const t = flight(u);
        const drift = side * sway * (spread(u) + t * 0.24);
        const travel = calm ? 0.24 + 0.22 * t : t;
        return [k * (offset + drift * (calm ? 0.15 : 1)) + 0.5 * fx.look.wind * (t * dur) ** 2,
          depth * k * (0.42 + i * 0.34) + rise * fx.look.gravity * travel];
      },
      rot: u => 0.035 * phase + side * spread(u) * (calm ? 0.018 : 0.15),
      color: fx.recoloured(name, true) ? 'primary' : 'core', color2: 'secondary', color3: 'primary',
      p: { trim, linen: fx.recoloured(name) ? 0 : 1, phase: u => phase + flight(u) * (calm ? 0.2 : 3.6),
        bow: u => bow * (0.25 + (calm ? 0.12 : 0.75) * spread(u)) },
    });
  }
  fx.sprites({
    name: 'lint', at: 0.09 * dur, emit: 0.48 * dur, count: Math.round(n * 4 * fx.intensity),
    from: { shape: 'box', w: width * 0.92, h: depth * 0.34, at: [0, depth * 0.52] },
    sprite: 'mote', size: [0.026, 0.056], sizeOver: u => Math.sin(Math.PI * u),
    gravity: -rise * (calm ? 0.55 : 1.7), speed: [0.12, 0.46], drag: 1.2, life: [0.44, 0.82],
    color: ['secondary', 'primary', 'core'], glow: 0.12,
  });
  fx.sound('whoosh', { at: 0.09 * dur, volume: 0.25, pitch: 0.85 });
  fx.sound('whoosh', { at: (0.09 + stagger) * dur, volume: 0.18, pitch: 1.2 });
}

export default defineEffect({
  id: 'ambient.folded-sheets-rising', title: 'Folded white sheets rising', category: 'ambient',
  use: 'Place at the base of a linen pile when a spell lifts freshly folded sheets one by one.',
  find: {
    en: ['folded white sheets rising', 'levitating folded laundry', 'stack of folded bed linen floating up', 'sheets lifting one by one'],
    zh: ['叠好的白床单升起', '折叠床单飘起', '一摞床单逐张浮空', '洗好的床单悬浮'],
  },
  events: ['spell.cast', 'pickup.item'], timing: 'once', duration: 2.35,
  extent: 2.21, center: [0, 1.91], extentMax: 3.58,
  kind: 'peel', objects: ['bottomSheet', 'innerSheets', 'topSheet'], params,
  variants: {
    cupboard: { about: 'Five narrow folded linens slip out of a tall pile in quick succession.', params: { count: 5, width: 1.8, depth: 0.51, stagger: 0.43, rise: 3.65 }, speed: 1.2 },
    breeze: { about: 'A cross breeze rocks wide sheets out to either side on the way up.', params: { sway: 0.64, bow: 0.37, width: 2.8, depth: 0.8, rise: 3.75 }, speed: 0.84 },
    hotel: { about: 'Blue-bordered linens rise together in a neat column without any loose lint.', params: { stagger: 0.21, sway: 0.1, trim: 0.115, bow: 0.07, rise: 2.35 }, colors: ['#a9c8eb', '#34518c', '#ffffff'], parts: { lint: { off: true } } },
  },
  build, reduced: build,
});
