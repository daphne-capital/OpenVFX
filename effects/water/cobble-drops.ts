import { defineEffect, keys } from '../../core/index.ts';
import { cobbleBed, cobbleCrown, cobblePearl, cobbleStain } from '../../shapes/cobble-drops.ts';

export default defineEffect({
  id: 'water.cobble-drops', title: 'Raindrops on cobblestones', category: 'water',
  use: 'Play at street level when the first scattered drops of a shower darken the paving underfoot.',
  find: {
    en: ['water drops darkening stone cobbles', 'raindrops on cobblestones', 'rain spots spreading on pavement', 'wet paving stones', 'beads of water on stone'],
    zh: ['雨滴打湿石板路', '鹅卵石上的水珠', '石面水渍扩散', '雨点落在石砖上'],
  },
  events: ['water.splash'], kind: 'rings', objects: ['cobbles'],
  timing: 'once', duration: 2.5, extent: 1.85, extentMax: 2.4,
  params: {
    radius: { default: 1.8, min: 1.1, max: 2.35, about: 'Half width of the cobbled patch.' },
    gap: { default: 0.012, min: 0.002, max: 0.07, about: 'Mortar gap between worn stones.' },
    count: { default: 6, min: 3, max: 7, about: 'Number of stones caught in the shower.' },
    interval: { default: 0.135, min: 0.055, max: 0.21, about: 'Seconds between successive drops.' },
    spread: { default: 0.41, min: 0.24, max: 0.64, about: 'Width of the wet mark left behind.' },
    soak: { default: 0.78, min: 0.32, max: 1.6, about: 'Seconds for water to seep across the grain.' },
    ripple: { default: 0.34, min: 0.23, max: 0.47, about: 'Reach of the broken splash crown.' },
    bead: { default: 0.175, min: 0.11, max: 0.25, about: 'Radius of each water lens on impact.' },
    quiver: { default: 0.055, min: 0, max: 0.29, about: 'Strength of the shiver after impact, 0 for none.' },
    linger: { default: 1.26, min: 0.66, max: 2.3, about: 'Seconds before a bead sinks into the stone.' },
  },
  variants: {
    shivering: {
      about: 'Large beads tremble in place on cool stone when the ground shakes.',
      params: { quiver: 0.285, linger: 2.28, bead: 0.235, interval: 0.08, spread: 0.29, count: 5 },
      colors: ['#69caff', '#214878', '#ebfbff'],
    },
    downpour: {
      about: 'Fast crowning splashes soak the entire walk in a sudden downpour.',
      params: { count: 7, interval: 0.067, spread: 0.62, soak: 0.4, ripple: 0.46, linger: 0.8 }, speed: 1.3,
    },
    drizzle: {
      about: 'Three small drops leave separate pinches of damp on pale paving in a light drizzle.',
      params: { count: 3, interval: 0.21, spread: 0.26, bead: 0.12, ripple: 0.24, gap: 0.045 },
      speed: 0.83, colors: ['#8dc5c9', '#4a6273', '#f4f1df'],
    },
  },
  build(fx) { shower(fx, 1); },
  reduced(fx) { shower(fx, 0.08); },
});

function shower(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], motion: number) {
    const p = fx.p;
    const seed = fx.rand.range(0, 8);
    const count = Math.min(7, Math.max(1, Math.round(p.count! * fx.intensity)));
    const tile = { seed, gap: p.gap! };
    const hits = { ...tile, count, interval: p.interval! };
    const size = keys([0, 0], [0.07, p.radius!], [0.78, p.radius!], [0.88, p.radius! * 0.72], [0.95, 0], [1, 0]);
    const ground = { dur: 2.5, size, space: 'ground' as const, glow: 0 };
    fx.shape(cobbleBed, { ...ground, name: 'cobbles', color: 'primary', color2: 'secondary', color3: 'accent',
      p: { ...tile, tint: fx.recoloured('cobbles') ? 1 : 0.21 } });
    fx.shape(cobbleStain, { ...ground, name: 'wetSpots', color: 'secondary', color2: 'primary',
      p: { ...hits, spread: p.spread!, soak: p.soak!, tint: fx.recoloured('wetSpots') ? 1 : 0.2 } });
    fx.shape(cobbleCrown, { ...ground, name: 'splash', color: 'accent', color2: 'core', p: { ...hits, radius: p.ripple! } });
    fx.shape(cobblePearl, { ...ground, name: 'drops', color: fx.recoloured('drops') ? 'primary' : 'accent', color2: 'secondary', color3: 'core',
      p: { ...hits, bead: p.bead!, quiver: p.quiver! * motion, linger: p.linger!, motion } });
    for (let i = 0; i < count; i++) {
      fx.sound('splash' as Parameters<typeof fx.sound>[0], { at: 0.18 + i * p.interval!, volume: 0.14, pitch: 1.35 + 0.09 * ((i * 3) % 5) });
    }
}
