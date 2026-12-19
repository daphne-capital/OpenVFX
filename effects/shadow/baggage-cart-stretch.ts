import { clamp01, defineEffect, ease } from '../../core/index.ts';
import { apronLight, luggageTrolley } from '../../shapes/baggage-cart-stretch.ts';

type Control = 'count' | 'spacing' | 'size' | 'reach' | 'slant' | 'travel' | 'load' | 'depth' | 'marks';

export default defineEffect({
  id: 'shadow.baggage-cart-stretch',
  title: 'Baggage cart shadows stretch together',
  category: 'shadow', kind: 'shadow', objects: ['apron', 'carts'],
  use: 'Place at the middle of a row of parked luggage trolleys as a lowering light casts their shadows across the apron.',
  find: {
    en: ['baggage cart shadows stretch together', 'airport luggage trolley shadows lengthen in unison', 'long shadows of parked carts', 'suitcase silhouettes at sunset'],
    zh: ['行李车影子一起拉长', '机场行李推车投影', '成排手推车的长影', '夕阳下的行李箱剪影'],
  },
  events: ['checkpoint'], timing: 'once', duration: 2.8,
  center: [0, -1.05], extent: 3.8, extentMax: 5.1,
  params: {
    count: { default: 3, min: 2, max: 4, about: 'Number of luggage trolleys standing side by side.' },
    spacing: { default: 1.91, min: 1.76, max: 2.16, about: 'Distance between axles in cart units.' },
    size: { default: 1, min: 0.76, max: 1.14, about: 'Scale of both the baggage row and its pool of light.' },
    reach: { default: 2.15, min: 1.32, max: 2.55, about: 'Final length of each shadow relative to the height of its cart.' },
    slant: { default: 0.74, min: -0.92, max: 0.92, about: 'Sideways throw of the handle shadows, negative to cast left.' },
    travel: { default: 0.6, min: 0.34, max: 0.72, about: 'Share of the play spent lowering the light before it settles.' },
    load: { default: 1, min: 0.74, max: 1.13, about: 'Height of the upright suitcases above the cart beds.' },
    depth: { default: 0.87, min: 0.56, max: 1, about: 'How deeply the luggage shades the pavement.' },
    marks: { default: 8, min: 4, max: 13, about: 'Number of painted dashes across the near edge of the stand.' },
  },
  variants: {
    lastFlight: {
      about: 'Two tall cases throw long westward shadows in the last amber light.',
      colors: ['#f39b53', '#55365d', '#ffe2a1'], params: { count: 2, load: 1.12, slant: -0.86, reach: 2.49 }, speed: 0.77,
    },
    busyStand: {
      about: 'Four tightly parked carts cast short shadows in a quick sweep of cool light.',
      colors: ['#55c1bb', '#244263', '#ffe268'], params: { count: 4, spacing: 1.78, travel: 0.38, reach: 1.46, marks: 12 },
    },
    overhead: {
      about: 'A lamp directly behind the row stretches pale shadows straight toward the viewer.',
      params: { slant: 0, depth: 0.58, spacing: 2.12, load: 0.76, marks: 4 }, colors: ['#bda3ed', '#4f427e', '#8df1f4'],
    },
  },
  build(fx) {
    const { count, spacing, size, reach, slant, travel, load, depth, marks } = fx.p as Record<Control, number>;
    const n = Math.round(count);
    const scale = size * Math.sqrt(fx.intensity) * (n === 4 ? 0.82 : 1);
    const softCalm = fx.reduced && fx.look.solid === 0;
    const settle = (u: number) => ease.smooth(clamp01(u / 0.26)) * ease.smooth(clamp01((0.97-u) / 0.28));
    const open = (u: number) => {
      if (fx.reduced) return scale * (softCalm ? 1 : settle(u));
      return scale * ease.outCubic(clamp01(u / 0.15)) * ease.smooth(clamp01((0.965-u) / 0.19));
    };
    const alpha = softCalm ? settle : 1;
    const light = (u: number) => fx.reduced ? 0.76 : ease.smooth(clamp01((u-0.073) / travel));
    const length = (u: number) => 0.23 + (reach-0.23) * light(u);
    const shift = (u: number) => slant * (0.12 + 0.88 * light(u));
    const half = (n-1)*spacing/2;
    const width = (half+1.05+0.28*Math.abs(slant))/0.9;
    const height = 0.46+0.91*reach;
    fx.shape(apronLight, {
      name: 'apron', dur: fx.duration, alpha, glow: 0,
      pos: u => [0.38*slant*open(u), (0.61-height)*open(u)],
      size: [u => width*open(u), u => height*open(u)],
      color: 'primary', color2: 'secondary', color3: 'accent',
      p: { light, shift: 0.42*slant/width, marks: Math.round(marks), illumination: fx.reduced ? 0.58 : 1 },
    });
    for (let i = 0; i < n; i++) {
      const x = i*spacing-half;
      const luggage = { load: load*fx.rand.range(0.88,1.035), grip: fx.rand.range(0.14,0.26), light };
      // Shear about the line of wheel contacts, not the centre of the stretched quad.
      fx.shape(luggageTrolley, {
        name: 'shadows', dur: fx.duration, alpha, glow: 0,
        pos: u => [(x+shift(u)*0.5)*open(u), -0.86*length(u)*open(u)],
        size: [u => (0.91+Math.abs(shift(u))*0.5)*open(u), u => 0.94*length(u)*open(u)],
        color: 'primary', color2: 'secondary', color3: 'accent',
        p: { ...luggage, cast: 1, shift, depth, tint: fx.recoloured('shadows', true) ? 0.68 : 0 },
      });
      fx.shape(luggageTrolley, {
        name: 'carts', dur: fx.duration, alpha, glow: 0,
        pos: u => [x*open(u), 0.86*open(u)], size: [u => 0.91*open(u), u => 0.94*open(u)],
        color: i%2 ? 'accent' : 'primary', color2: 'secondary', color3: i%2 ? 'primary' : 'accent', p: luggage,
      });
    }
    fx.sound('hit', { at: fx.duration*0.09, pitch: 0.61, volume: 0.09 });
  },
});
