import { clamp01, defineEffect, ease, type Fx } from '../../core/index.ts';
import { landingFinch, landingPeg, seedHopper } from '../../shapes/feeder-landings.ts';

type Knob = 'count' | 'birdSize' | 'reach' | 'drop' | 'stagger' | 'wingbeats' | 'grain' | 'tail';
const smooth = (v: number) => ease.smooth(clamp01(v));

function arrivals(calm: boolean) {
  return function build(fx: Fx<Knob>) {
    const { count, birdSize, reach, drop, stagger, wingbeats, grain, tail } = fx.p as Record<Knob, number>;
    const n = Math.round(count);
    const k = Math.sqrt(fx.intensity);
    const exit = (u: number) => k*smooth((.972-u)/.166);
    const frame = (u: number) => exit(u)*smooth(u/.1);
    const first = fx.rand.sign();
    fx.shape(seedHopper, {
      name: 'feeder', size: [u => .9*frame(u), u => 2.05*frame(u)], glow: 0,
      color: 'primary', color2: 'secondary', color3: 'accent', p: { grain },
    });
    for (let i=0; i<n; i++) {
      const side = i%2 === 0 ? first : -first;
      const lower = i >= 2;
      const y = .042 - (i%2)*.31 - (lower ? 1.29 : 0);
      const start = .055 + i*stagger + fx.rand.range(0,.018);
      const land = start+.323;
      const phase = fx.rand.angle();
      const flight = (u: number) => clamp01((u-start)/.323);
      const scale = birdSize*fx.rand.range(.91,1.035);
      const approach = reach*fx.rand.range(.88,1.04)*(calm ? .23 : 1);
      const height = drop*fx.rand.range(.8,1)*(calm ? .18 : 1)*(lower ? .24 : 1);
      const touch = (u: number) => Math.sin(Math.PI*clamp01((u-land)/.068))*(calm ? .24 : 1);
      const perch = (u: number) => y-.04*touch(u);
      const peck = (u: number) => Math.sin(Math.PI*clamp01((u-land-.09)/.13))**2*(calm ? .35 : 1);
      const radius = (u: number) => scale*frame(u)*smooth((u-start)/.085);
      const tall = (u: number) => radius(u)*(1-.19*touch(u));
      const beat = (t: number) => Math.sin(phase+wingbeats*t*2*Math.PI);
      // The toes follow the rail through compression; only the breast moves down.
      const pos = (u: number): [number,number] => {
        const t = flight(u);
        const rest = .56+.56*scale;
        const x = rest+approach*(1-t)**1.45+(.345+.75*scale-rest)*peck(u);
        const lift = height*((1-t)**1.5+.096*Math.sin(Math.PI*t)*(calm ? 0 : beat(t)));
        return [side*x*exit(u), (perch(u)+.052+lift)*exit(u)+.46*tall(u)];
      };
      fx.shape(landingPeg, {
        name: 'perches', size: [u => .72*frame(u), u => .68*.72*frame(u)], glow: 0,
        pos: u => [side*.749*frame(u), (perch(u)+.38*.72)*frame(u)],
        color: 'primary', color2: 'secondary', color3: 'accent', p: { side },
      });
      fx.shape(landingFinch, {
        name: 'birds', size: [radius,tall], pos, glow: 0,
        color: i%2 ? 'accent' : 'primary', color2: 'secondary', color3: i%2 ? 'primary' : 'accent',
        p: { face: -side, tail, peck, fan: u => {
          const t = flight(u);
          const fan = calm ? .32 : .54+.41*beat(t)+(.4-.41*beat(t))*smooth((t-.76)/.24);
          return fan*smooth((land+.079-u)/.095);
        } },
      });
      fx.sound('whoosh', { at: (land-.105)*fx.duration, volume: .105, pitch: 1.62+.07*i });
      fx.sound('hit', { at: land*fx.duration, volume: .085, pitch: 1.82-.14*i });
    }
  };
}

export default defineEffect({
  id: 'nature.feeder-landings', category: 'nature', title: 'Birds landing on feeder perches',
  use: 'Center on a hanging seed feeder as finches flutter onto separate pegs and dip their bills to eat.',
  find: {
    en: ['birds landing on feeder perches', 'finches flying to a bird feeder', 'songbirds settling on seed ports', 'garden birds coming to feed'],
    zh: ['小鸟落在喂鸟器的栖杆上', '雀鸟飞来觅食', '鸟群停在投食器上', '小鸟啄食谷粒'],
  },
  kind: 'flock', objects: ['feeder','perches'], events: ['level.complete'],
  timing: 'once', duration: 2.8, extent: 2.75, extentMax: 3.65,
  params: {
    count: { default: 3, min: 2, max: 4, about: 'Number of occupied perches on the feeder.' },
    birdSize: { default: .85, min: .68, max: .98, about: 'Size of each visiting finch in units.' },
    reach: { default: 1.12, min: .55, max: 1.78, about: 'Horizontal approach distance in units.' },
    drop: { default: 1.13, min: .47, max: 1.66, about: 'Height above the peg where each glide starts.' },
    stagger: { default: .073, min: .04, max: .102, about: 'Fraction of the play between consecutive arrivals.' },
    wingbeats: { default: 2.65, min: 1.3, max: 3.9, about: 'Wing strokes on the approach before braking.' },
    grain: { default: .68, min: .25, max: .99, about: 'Share of the seed window filled with grain.' },
    tail: { default: .81, min: .61, max: .91, about: 'Length of the tail feathers relative to the bird.' },
  },
  variants: {
    bluebirds: { about: 'Two bluebirds glide in together for a quiet garden visit.', colors: ['#478fd4','#213757','#ffc473'], params: { count: 2, stagger: .04, birdSize: .96, wingbeats: 1.5 }, speed: .8 },
    breakfast: { about: 'Four little finches fill both tiers of a freshly stocked feeder.', colors: ['#e88b38','#513242','#ffe395'], params: { count: 4, grain: .98, birdSize: .74, stagger: .09, drop: .69 } },
    swift: { about: 'Long-tailed birds brake sharply at a nearly empty feeder.', params: { tail: .91, wingbeats: 3.8, reach: 1.74, grain: .26, drop: 1.56 }, speed: 1.28 },
  },
  build: arrivals(false), reduced: arrivals(true),
});
