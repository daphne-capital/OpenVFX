import { clamp01, defineEffect, ease, type Fx } from '../../core/index.ts';
import { roostWings, wireBird } from '../../shapes/wing-row.ts';

type Control = 'count' | 'spacing' | 'reach' | 'rise' | 'stagger' | 'unfold' | 'tail' | 'sag';

function roost(calm: boolean) {
  return function build(fx: Fx<Control>) {
    const { count, spacing, reach, rise, stagger, unfold, tail, sag } = fx.p as Record<Control, number>;
    const n = Math.round(count);
    const k = Math.sqrt(fx.intensity);
    const end = ((n - 1) * spacing * .5 + .85) * k;
    const wireY = (x: number) => k * (sag * (x / end) ** 2 - .5);
    const smooth = (v: number) => ease.smooth(clamp01(v));
    fx.ribbon({
      name: 'wire', dur: 2.2, segments: 32, path: s => {
        const x = (2*s-1)*end;
        return [x,wireY(x)];
      },
      width: u => .091*k*smooth(u/.09)*smooth((1-u)/.185),
      taper: s => Math.min(1,12*s,12*(1-s)), color: ['secondary','primary','secondary'], glow: 0,
    });
    const direction = fx.rand.sign();
    for (let i=0; i<n; i++) {
      const x = (i-(n-1)/2)*spacing*k;
      const lane = direction === 1 ? i/(n-1) : 1-i/(n-1);
      const size = k * fx.rand.range(.87,1);
      const face = fx.rand.sign();
      const delay = .135 + lane*stagger + fx.rand.range(-.019,.019);
      const peak = rise * fx.rand.range(.88,1.02);
      const radius = (u: number) => size*smooth((u-.025*lane)/.12)*smooth((.935-.065*lane-u)/.165);
      const open = (u: number) => {
        const push = smooth((u-delay)/unfold);
        const relax = smooth((u-delay-unfold)/.125);
        const fold = smooth((u-.68-lane*.045)/.15);
        return calm ? .63+.26*push : push*(1-.12*relax)*(1-.85*fold);
      };
      const pos = (u: number): [number,number] => [x,wireY(x)+.53*radius(u)];
      fx.shape(roostWings, {
        name: 'wings', size: radius, pos, glow: 0,
        color: 'primary', color2: 'secondary', color3: 'accent',
        p: { spread: open, reach, rise: peak },
      });
      fx.shape(wireBird, {
        name: 'birds', size: radius, pos, glow: 0,
        color: 'primary', color2: 'secondary', color3: 'accent',
        p: { face, tail, lift: u => .086*open(u) },
      });
    }
    fx.sound('whoosh', { at: .33, volume: .28, pitch: 1.46 });
    fx.sound('sweep', { at: .33+stagger*fx.duration, volume: .2, pitch: 1.75 });
  };
}

export default defineEffect({
  id: 'nature.wing-row',
  title: 'Row of birds spreading wings',
  category: 'nature',
  kind: 'flock',
  objects: ['wire','birds'],
  use: 'Center on a roost when a line of perched birds opens its wings one bird after another.',
  find: {
    en: ['row of birds spreading wings', 'songbirds on a wire', 'birds opening wings in sequence', 'perched flock stretching wings'],
    zh: ['一排鸟展开翅膀', '电线上成排的小鸟', '鸟群依次展翅', '栖鸟舒展双翼'],
  },
  events: ['level.complete'],
  timing: 'once', duration: 2.4, extent: 3.12, extentMax: 5.6,
  params: {
    count: { default: 3, min: 2, max: 5, about: 'Number of songbirds on the wire.' },
    spacing: { default: 2, min: 1.82, max: 2.28, about: 'Distance between neighbouring birds in units.' },
    reach: { default: .99, min: .72, max: 1.05, about: 'Length of the outer flight feathers at full stretch.' },
    rise: { default: .75, min: .36, max: .9, about: 'Height of the wing tips above the shoulders.' },
    stagger: { default: .19, min: 0, max: .28, about: 'Fraction of the play from first to last stretch, 0 for unison.' },
    unfold: { default: .19, min: .1, max: .27, about: 'Fraction of the play each bird takes to open its wings.' },
    tail: { default: .8, min: .62, max: .96, about: 'Length of the split tail below the shoulders.' },
    sag: { default: .15, min: 0, max: .5, about: 'Depth of the bow in the wire, 0 for a straight line.' },
  },
  variants: {
    duet: { about: 'A pair of bluebirds stretch at the same moment.', colors: ['#378ada','#17315a','#ffab4b'], params: { count: 2, stagger: 0, rise: .89 } },
    chorus: { about: 'Five swallows fan their wings rapidly in a travelling wave.', params: { count: 5, spacing: 1.84, unfold: .11, stagger: .28, tail: .95 }, scale: .69 },
    snowDoves: { about: 'Pale doves spread low wings slowly without a visible wire.', colors: ['#fbf3e1','#5274ae','#a9d4ea'], speed: .78, params: { rise: .42, unfold: .26, sag: 0 }, parts: { wire: { off: true } } },
  },
  build: roost(false),
  reduced: roost(true),
});
