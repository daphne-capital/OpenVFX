import { clamp01, defineEffect, ease, fall, keys, TAU } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { sinkingClod } from '../../shapes/sinking-clod.ts';

export default defineEffect({
  id: 'earth.sinking-clod', title: 'Floating earth clump sinking down', category: 'earth',
  use: 'Place at ground level where a levitating clod loses its lift and sinks back into the soil.',
  find: {
    en: ['floating earth clump sinking down', 'levitating dirt clod settling', 'sinking chunk of turf', 'floating island returning to ground', 'hovering soil block drops'],
    zh: ['悬浮土块下沉', '浮空泥块落回地面', '草皮土块沉入地下', '浮岛下落'],
  },
  events: ['hit.heavy'], timing: 'once', duration: 2.2, elemental: true,
  center: [0, 0.95], extent: 1.7, extentMax: 2.3,
  kind: 'debris', objects: ['clod'],
  params: {
    radius: { default: 0.95, min: 0.68, max: 1.18, about: 'Half size of the torn block of earth.' },
    clearance: { default: 0.8, min: 0.36, max: 1.16, about: 'Air gap under the levitating clod.' },
    hover: { default: 0.48, min: 0.18, max: 0.72, about: 'Seconds spent hovering before the descent.' },
    tuft: { default: 0.33, min: 0.13, max: 0.44, about: 'Height of grass tips above the turf in clod radii.' },
    grain: { default: 1, min: 0.62, max: 1.56, about: 'Density of small stones in the soil face.' },
    count: { default: 12, min: 5, max: 22, about: 'Number of loose crumbs that break free in midair.' },
    spread: { default: 1, min: 0.55, max: 1.38, about: 'Throw of displaced grit on either side of the clod.' },
  },
  variants: {
    meadow: { about: 'A broad grassy plug hangs in the air before easing back into the meadow.', colors: ['#b8743b', '#562e24', '#99d449'], params: { radius: 1.15, tuft: 0.43, hover: 0.72, spread: 0.65 } },
    rubble: { about: 'A small lump of dry clay drops quickly and scatters loose soil.', colors: ['#e49d5c', '#823d29', '#ffcf73'], params: { radius: 0.69, hover: 0.2, tuft: 0.14, count: 22, spread: 1.36 } },
    permafrost: { about: 'A frost crust rides a slow, high raft of dark gravel.', colors: ['#638ba0', '#293555', '#c9f8ff'], speed: 0.78, params: { clearance: 1.15, grain: 1.5, count: 5, tuft: 0.18 } },
  },
  build(fx) {
    const { radius, clearance, hover, tuft, grain, count, spread } = fx.p as Record<'radius' | 'clearance' | 'hover' | 'tuft' | 'grain' | 'count' | 'spread', number>;
    const calm = fx.reduced;
    const r = radius * Math.sqrt(fx.intensity);
    const gap = clearance * (calm ? 0.38 : 1);
    const phase = TAU * fx.rand.next();
    const contact = hover + 0.6;
    const end = contact + 0.63;
    const close = end + 0.21;
    const approach = (t: number) => clamp01((t - hover) / 0.6);
    const height = (t: number) => {
      const a = approach(t);
      const bob = calm ? 0 : 0.085 * Math.sin(7*t + phase) * (1-a);
      const buried = clamp01((t-contact)/0.63);
      const bury = buried * (1.17 - 0.17*buried);
      return r * (0.76 - 1.78*bury) + gap * (1-a*a) + bob;
    };
    const opening = (u: number) => (0.54 + 0.46*approach(u*close)) * (1-ease.smooth(clamp01((u*close-end+0.11)/0.32)));
    fx.shape(disc, {
      name: 'hollow', dur: close, size: [u => 1.29*r*opening(u), u => 0.22*r*opening(u)],
      color: 'secondary', color2: 'secondary', glow: 0, p: { radius: 0.86, hole: -0.1, bloom: 0 },
    });
    fx.sprites({
      name: 'crumbs', sprite: 'shard', at: 0.04, emit: hover + 0.13, count: count*fx.intensity,
      from: { shape: 'line', from: [-0.55*r, gap+0.19*r], to: [0.55*r, gap+0.19*r] },
      life: [0.34, 0.54], gravity: 7.5*gap, speed: [0.18, 0.62], drag: 0.65,
      size: [0.063*r, 0.13*r], sizeOver: fall(0.68), rot: [0, TAU],
      color: ['primary','accent','secondary'], glow: 0,
    });
    // Keep the quad above the soil once its centre crosses the surface.
    fx.shape(sinkingClod, {
      name: 'clod', dur: end, size: r, pos: u => [0, Math.max(0,height(u*end))],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { tuft, grain, level: u => -height(u*end)/r, shift: u => Math.max(0,-height(u*end)/r),
        lean: u => calm ? 0 : 0.09 * Math.sin(5*u+phase) * (1-approach(u*end)) },
    });
    fx.ribbon({
      name: 'rim', at: contact-0.04, dur: 0.8, glow: 0,
      path: (s,u) => [(2*s-1)*r*(0.74+0.32*Math.sin(Math.PI*u)), -r*Math.sin(s*Math.PI)*0.11],
      color: ['secondary','primary','accent','primary','secondary'],
      width: keys([0,0],[0.2,0.12*r],[0.69,0.18*r],[1,0]), taper: s => Math.sin(Math.PI*s),
    });
    for (const side of [-1,1]) {
      fx.sprites({
        name: 'grit', at: contact + 0.08, emit: 0.29, count: count*0.7*fx.intensity,
        from: { shape: 'point', at: [side*0.66*r,0] }, sprite: 'shard',
        dir: side > 0 ? 0.86 : Math.PI-0.86, spread: 0.91, life: [0.24,0.45],
        speed: [1.1, 2.8*spread*(calm ? 0.6 : 1)], drag: 2.3, gravity: 6.8,
        size: [0.05*r,0.104*r], sizeOver: fall(0.34), color: ['accent','primary','secondary'], glow: 0,
      });
    }
    fx.sound('hit', { at: contact, pitch: 0.68, volume: 0.34 });
    fx.feel({ at: contact, shake: 0.055 });
  },
});
