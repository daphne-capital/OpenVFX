import { clamp01, defineEffect, ease, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { mudBlister, mudFolds, mudThroat } from '../../shapes/earth-mud-sinkhole.ts';

type Param = 'radius' | 'mouth' | 'curl' | 'bank' | 'bubbles' | 'size' | 'swell' | 'spray' | 'throw';
const period = 3;

function sink(fx: Fx<Param>, calm: boolean): void {
  const p = fx.p;
  const width = p.radius * Math.sqrt(fx.intensity);
  const depth = width * 0.63;
  const start = fx.rand.next();
  const flow = (u: number) => start + (calm ? 0.035 * Math.sin(TAU*u) : 3*u);
  const gulp = (u: number) => 1 + (calm ? 0.02 : 0.14) * Math.sin(TAU*flow(u));
  const close = { size: keys([0, 1], [0.19, 1.04], [0.64, 0.38], [0.84, 0]) };
  const burstClose = { size: keys([0, 1], [0.28, 0]) };
  fx.shape(mudFolds, {
    name: 'pool', space: 'ground', size: [width, depth], close,
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    p: { phase: flow, mouth: u => p.mouth*gulp(u), twist: p.curl, roughness: p.bank },
  });
  fx.shape(mudThroat, {
    name: 'vent', space: 'ground', close, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
    size: [u => width*p.mouth*gulp(u)*1.21, u => depth*p.mouth*gulp(u)*1.21],
    p: { phase: flow },
  });

  // Space bursts around the lip in golden-angle order so consecutive pops don't collide.
  const count = Math.max(2, Math.min(16, Math.round(p.bubbles*fx.intensity)));
  for (let i = 0; i < count; i++) {
    const angle = TAU*start + 2.4*i + 0.34*fx.rand.next();
    const reach = p.mouth + (0.73-p.mouth)*(0.48 + 0.46*fx.rand.next());
    const pop = 0.08 + (i + 0.52*fx.rand.next()) * (period-0.47)/count;
    const radius = width * p.size * (0.73 + 0.42*fx.rand.next());
    const x = Math.cos(angle)*width*reach;
    const y = Math.sin(angle)*depth*reach;
    const age = (u: number) => (period*u + period - pop + p.swell) % period;
    const split = (u: number) => calm ? 0 : ease.out(clamp01((age(u)-p.swell)/0.22));
    const swell = (u: number) => {
      if (calm) return radius*(0.5+0.12*Math.cos(TAU*(u-pop/period)));
      const t = age(u);
      if (t > p.swell+0.22) return 0;
      return radius * (ease.out(clamp01(t/p.swell)) + 0.23*split(u));
    };
    fx.shape(mudBlister, {
      name: 'bubbles', space: 'ground', close: burstClose,
      pos: u => [x, y + 0.27*swell(u)*(1-split(u))],
      size: [swell, u => swell(u)*(0.86-0.36*split(u))],
      color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
      p: { split },
    });
    if (!calm) {
      fx.sprites({
        name: 'spray', space: 'ground', at: pop, count: p.spray*fx.intensity, sprite: 'mote', close: burstClose,
        from: { shape: 'disc', r: radius*0.54, at: [x, y + 0.55*radius] },
        dir: Math.PI/2, spread: 1.38, speed: [2.1*p.throw, 4.1*p.throw], gravity: 17*p.throw,
        size: [0.13*radius, 0.29*radius], aspect: [1, 1.28], life: [0.23, 0.36],
        color: ['accent', 'primary', 'secondary'], glow: 0,
        sizeOver: keys([0, 0.5], [0.16, 1], [0.63, 0.83], [1, 0]),
      });
    }
    fx.sound('pop', { at: pop, pitch: 0.62+0.33*fx.rand.next(), volume: 0.24 });
  }
  fx.sound('pop', { when: 'stop', pitch: 0.53, volume: 0.42 });
}

export default defineEffect({
  id: 'earth.mud-sinkhole', title: 'Bubbling mud sinkhole', category: 'earth',
  use: 'Place at the feet of a trapped character as thick mud bubbles and drains into a gulping hole.',
  find: {
    en: ['bubbling mud sucking down', 'mud sinkhole', 'sinking in quicksand', 'swamp suction', 'mud pit', 'gurgling bog', 'sludge vortex'],
    zh: ['冒泡泥潭', '泥浆下陷', '沼泽吞噬', '流沙漩涡', '泥坑冒泡', '泥沼吸入'],
  },
  events: ['debuff.slow'], kind: 'bubbles', objects: [], elemental: true,
  timing: 'loop', duration: period, attack: 0.2, release: 0.68, extent: 1.9, extentMax: 2.6,
  params: {
    radius: { default: 1.75, min: 1.15, max: 2.25, about: 'Half-width of the mud pool in world units.' },
    mouth: { default: 0.29, min: 0.16, max: 0.41, about: 'Fraction of the pool swallowed by the open throat.' },
    curl: { default: 0.7, min: -1.2, max: 1.4, about: 'How tightly the creases twist as they sink, with negative values reversing the bend.' },
    bank: { default: 1, min: 0.25, max: 1.5, about: 'Unevenness of the wet outer bank.' },
    bubbles: { default: 9, min: 4, max: 14, about: 'Number of blisters that burst during one cycle.' },
    size: { default: 0.17, min: 0.11, max: 0.23, about: 'Bubble radius relative to the pool width.' },
    swell: { default: 0.91, min: 0.52, max: 1.42, about: 'Seconds each bubble spends swelling before it ruptures.' },
    spray: { default: 5, min: 0, max: 14, about: 'Droplets thrown from each rupture, 0 for none.' },
    throw: { default: 1, min: 0.55, max: 1.55, about: 'Reach of the flying mud droplets.' },
  },
  variants: {
    dropletSpray: {
      about: 'A bubbling clay hole spits showers of wet droplets high above its banks.',
      colors: ['#ae6939', '#4f261d', '#ffcb80', '#fff0ca'],
      params: { spray: 14, throw: 1.55, bubbles: 13, size: 0.2, swell: 0.64, mouth: 0.21 },
    },
    tarPit: {
      about: 'Thick black tar forms a few ponderous blisters with no flying droplets.',
      colors: ['#534756', '#201420', '#a798aa'], speed: 0.65,
      params: { spray: 0, bubbles: 5, swell: 1.4, size: 0.23, curl: -0.8 },
    },
    quicksand: {
      about: 'A wide sandy funnel pulls loose grains into a large open throat.',
      colors: ['#dfaa56', '#83401f', '#ffe49b'],
      params: { mouth: 0.41, bank: 0.35, curl: 1.35, size: 0.11, bubbles: 6, spray: 2 },
    },
  },
  build(fx) { sink(fx, false); },
  reduced(fx) { sink(fx, true); },
});
