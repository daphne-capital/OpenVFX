import { clamp01, defineEffect, ease, keys, TAU } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { mudFan, mudPearl } from '../../shapes/mud-splash-rewind.ts';

export default defineEffect({
  id: 'earth.mud-splash-rewind', title: 'Mud splash rewind', category: 'earth',
  use: 'Place at the original impact on the ground to pull airborne mud back into the puddle as time reverses.',
  find: {
    en: ['brown splash reversing to ground', 'rewind mud splash', 'splat sucked back into soil', 'mud droplets returning to puddle', 'reverse muddy splash'],
    zh: ['棕色泥浆倒流回地面', '泥水飞溅倒放', '泥点收回水坑', '泥浆回吸'],
  },
  events: ['hit.heavy'], timing: 'once', duration: 1.24, elemental: true,
  kind: 'spray', objects: [], center: [0, 0.82], extent: 1.88, extentMax: 2.58,
  params: {
    spread: { default: 1.4, min: 0.98, max: 1.84, about: 'Half span of the open splash in units.' },
    height: { default: 1.85, min: 1.25, max: 2.36, about: 'Height of the raised sheet before it folds down.' },
    girth: { default: 1, min: 0.7, max: 1.26, about: 'Thickness of the fingers and the round tips of the crown.' },
    count: { default: 9, min: 5, max: 12, about: 'Number of beads pulled back into the splash.' },
    bead: { default: 0.123, min: 0.082, max: 0.17, about: 'Radius of the largest airborne mud beads.' },
    pull: { default: 0.78, min: 0.55, max: 0.91, about: 'Seconds for the crest to fold into the puddle.' },
    pool: { default: 1.15, min: 0.8, max: 1.55, about: 'Radius of the mud left at the foot of the splash.' },
  },
  variants: {
    brown: { about: 'Wet brown soil rolls back into a wide pool in heavy drops.', colors: ['#a65b2e','#532715','#efb86e','#ffe0a1'], params: { pool: 1.42, girth: 1.12, bead: 0.155, pull: 0.89 } },
    clay: { about: 'A low brick-red splash snaps into a shallow rut.', colors: ['#c64d29','#7b281e','#ffa669'], params: { height: 1.26, spread: 1.78, count: 7, pull: 0.55 } },
    bog: { about: 'A narrow green spout gathers a cloud of tiny flecks from a bog.', colors: ['#668145','#283524','#d4d376'], params: { spread: 1, height: 2.34, bead: 0.086, count: 12, pool: 0.83 } },
  },
  build(fx) {
    const { spread, height, girth, count, bead, pull, pool } = fx.p as Record<'spread' | 'height' | 'girth' | 'count' | 'bead' | 'pull' | 'pool', number>;
    const k = Math.sqrt(fx.intensity);
    const w = spread * k * (fx.reduced ? 0.76 : 1);
    const h = height * k * (fx.reduced ? 0.52 : 1);
    const phase = fx.rand.next() * TAU;
    const sink = (u: number) => (1 - 0.2*u) * (1 - ease.smooth(clamp01((u - 0.19) / 0.81)));
    const poolRadius = keys([0,0.91*pool*k],[0.42,0.7*pool*k],[0.64,0.98*pool*k],[1,0]);
    fx.shape(disc, {
      name: 'puddle', space: 'ground', dur: pull + 0.27,
      size: [poolRadius, u => 0.25*poolRadius(u)], color: 'secondary', color2: 'primary',
      p: { radius: 0.94, hole: -0.1, bloom: 0 }, glow: 0,
    });
    const ripple = (u: number) => pool*k*(1.46 - 1.46*ease.in(u));
    fx.shape(ring, {
      name: 'ripple', space: 'ground', dur: pull + 0.09,
      size: [ripple, u => 0.28*ripple(u)], color: 'accent', color2: 'primary', glow: 0,
      p: { radius: 0.88, width: u => 0.067 + 0.12*u, bloom: 0 },
    });
    // The beads retrace a splash, rather than falling freely. Their paths meet
    // the collapsing sheet even when wind is blowing across the impact site.
    const n = Math.max(3, Math.round(count * k * (fx.reduced ? 0.45 : 1)));
    for (let i = 0; i < n; i++) {
      const f = 2*(i + 0.15 + 0.7*fx.rand.next())/n - 1;
      const x = f*w*1.19;
      const y = h*(1.09 - 0.65*f*f)*(0.68 + 0.45*fx.rand.next());
      const r = bead*k*(0.48 + 0.61*fx.rand.next());
      const rewind = (u: number) => 1 - 0.28*u - 0.72*u*u;
      const radius = (u: number) => r*(1-ease.smooth(clamp01((u-0.73)/0.27)));
      fx.shape(mudPearl, {
        name: 'beads', dur: pull*(0.62 + 0.32*fx.rand.next()),
        pos: u => [x*rewind(u), y*(1-u*u)], rot: -Math.atan2(x,y),
        size: [radius, u => radius(u)*(1.16 + 0.57*u)],
        color: i%3 === 1 ? 'accent' : 'primary', color2: 'secondary', color3: 'core', glow: 0,
      });
    }
    // Keep padding around the flattening sheet, even at sub-pixel heights.
    const rise = (u: number) => 0.714*h*sink(u);
    fx.shape(mudFan, {
      name: 'crown', dur: pull, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      pos: u => [0,0.59*rise(u)], size: [u => 1.16*w*(1-0.84*u*u), rise],
      p: { phase, girth, reach: u => 0.88 + 0.12*Math.sin(u*Math.PI*2) },
    });
    fx.ribbon({
      name: 'rim', dur: pull + 0.21, color: ['secondary','primary','accent','primary','secondary'], glow: 0,
      path: (s,u) => [(2*s-1)*poolRadius(u)*0.88, -poolRadius(u)*0.13*Math.sin(Math.PI*s)],
      width: u => 0.118*poolRadius(u), taper: s => Math.sin(Math.PI*s),
    });
    fx.sound('hit', { at: pull*0.9, pitch: 0.63, volume: 0.26 });
  },
});
