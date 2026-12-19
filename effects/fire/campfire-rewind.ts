import { defineEffect, keys } from '../../core/index.ts';
import { rewindFlame, rewindWood } from '../../shapes/campfire-rewind.ts';

export default defineEffect({
  id: 'fire.campfire-rewind',
  title: 'Campfire rewind',
  category: 'fire',
  use: 'Play at the centre of a burned wood pile to draw sparks back in and restore the logs as the fire shrinks.',
  find: {
    en: ['reverse burning wood pile', 'campfire rewind', 'unburn logs', 'bonfire burning backwards', 'embers return to firewood'],
    zh: ['木柴堆燃烧倒放', '篝火倒流', '火焰缩回木堆', '木柴复原'],
  },
  events: ['spell.cast'],
  timing: 'once',
  duration: 2.1,
  extent: 1.9,
  extentMax: 2.32,
  center: [0, 0.22],
  elemental: true,
  kind: 'flame',
  objects: ['wood'],
  params: {
    height: { default: 1.56, min: 0.9, max: 1.93, about: 'Height of the central tongue before the fire draws in.' },
    spread: { default: 0.82, min: 0.49, max: 1.02, about: 'Width of the fire across the pile.' },
    flicker: { default: 1, min: 0.3, max: 1.35, about: 'Sideways curl of the flame tips.' },
    rewind: { default: 0.73, min: 0.49, max: 0.84, about: 'Fraction of the play spent drawing the fire back into the fuel.' },
    span: { default: 1, min: 0.76, max: 1.21, about: 'Length of each restored piece of wood.' },
    thickness: { default: 1, min: 0.78, max: 1.28, about: 'Thickness of the wood and of the cut ends.' },
    count: { default: 17, min: 7, max: 30, about: 'Number of glowing cinders retracing their paths.' },
    match: { default: 0, min: 0, max: 1, about: 'Use 0 for a stack of logs or 1 for a single tipped match.' },
  },
  variants: {
    sawCutRewind: {
      about: 'A fan of orange sparks streaks back to white heat at the saw cut.',
      speed: 1.75, intensity: 1.8, glow: 1.5, colors: ['#ff941e', '#cd3a0b', '#ffdf60', '#fffbe2'],
      params: { count: 30, spread: 1.02, height: 1.32, rewind: 0.84, flicker: 0.3 },
      parts: {
        wood: { off: true },
        flames: { stretch: [0.76, 0.14], speed: 0.9, offset: [0, -0.055], colors: ['#ee5711', '#752216', '#ffa127'] },
        heart: { stretch: [0.86, 0.12], speed: 0.9, offset: [0, 0.02] },
        cinders: { size: 1.1, offset: [0, -0.25] },
      },
    },
    match: { about: 'A single match draws a shrinking flame back into its head and regains its pale stem.', params: { match: 1, height: 1.15, spread: 0.5, count: 7, span: 1.1, thickness: 1.14 }, colors: ['#ff9825', '#a52d19', '#ffe28a', '#fff6d5'] },
    blueBonfire: { about: 'Tall blue tongues roll back slowly over thick logs for a magical time reversal.', speed: 0.73, params: { height: 1.92, thickness: 1.27, count: 26, rewind: 0.83 }, colors: ['#239cff', '#483596', '#63ffdf', '#e4ffff'] },
    kindling: { about: 'A low fire on short sticks snaps back quickly with only a few coals.', speed: 1.45, params: { height: 0.94, spread: 0.61, span: 0.79, thickness: 0.8, count: 8, rewind: 0.54 } },
  },
  build(fx) { draw(fx, false); },
  reduced(fx) { draw(fx, true); },
});

function draw(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
    const p = fx.p;
    const k = Math.sqrt(fx.intensity);
    const wick = p.match! >= 0.5;
    const dur = 2.1;
    const root = wick ? 0.125 : 0.16;
    const heat = (u: number) => {
      const v = Math.min(1, u / p.rewind!);
      return 1 - v*v*(3-2*v);
    };
    const close = keys([0, 1], [0.81, 1], [0.88, 0.84], [0.96, 0], [1, 0]);
    const wood = (index: number) => fx.shape(rewindWood, {
      name: 'wood', size: (u: number) => 1.5*k*close(u), dur, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { index, heat, span: p.span!, thickness: p.thickness!, match: wick ? 1 : 0 },
    });
    if (!wick) { wood(0); wood(1); }
    const box = Math.max(1.65, root + p.height!*1.26);
    const fire = (inside: boolean) => fx.shape(rewindFlame, {
      name: inside ? 'heart' : 'flames', size: box*k, dur: dur*p.rewind!,
      color: inside ? 'core' : 'primary', color2: inside ? 'accent' : 'secondary',
      color3: inside ? 'primary' : 'accent', glow: inside ? 0.36 : 0.12,
      p: {
        heat: u => heat(u*p.rewind!), root: root/box, wick: wick ? 1 : 0,
        height: p.height!*(inside ? 0.54 : 1)/box, width: p.spread!*(inside ? 0.65 : 1)/box,
        phase: u => 1.8-(calm ? 3 : 14)*u, sway: p.flicker!*(calm ? 0.24 : 1),
      },
    });
    fire(false);
    fire(true);
    if (wick) wood(0);
    else { wood(2); wood(3); }
    // Small arcs run from the drifting tips back into the seat of the flame.
    const n = Math.round(p.count!*fx.intensity*(calm ? 0.24 : 1));
    for (let i=0; i<n; i++) {
      const s = (i+0.5)/n;
      const side = i%2 ? 1 : -1;
      const reach = (1-s*0.58) * p.spread! * (wick ? 0.52 : 1);
      const x = side * reach * (0.48+0.78*fx.rand.range(0, 1));
      const y = (1-s*0.64) * p.height! * (0.58+0.55*fx.rand.range(0, 1));
      const curl = (fx.rand.range(0, 1)-0.5)*0.48;
      fx.ribbon({
        name: 'cinders', at: dur*p.rewind!*0.63*s, dur: dur*p.rewind!*0.35,
        color: ['secondary', 'primary', 'accent', 'core'], glow: 0.68,
        path: a => [k*(x*(1-a*0.88)+curl*Math.sin(a*3.14)), k*(root+y*(1-a))],
        head: u => u*u, tail: u => Math.max(0,u*u-0.12),
        width: u => 0.085*k*Math.sin(Math.PI*u), taper: a => 0.72+0.28*a,
      });
    }
    fx.sound('whoosh');
}
