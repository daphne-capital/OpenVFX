import { defineEffect, fall } from '../../core/index.ts';
import { duskAura, duskMushroom } from '../../shapes/dimming-mushrooms.ts';

function dim(u: number, start: number, end: number) {
  const t = Math.min(1, Math.max(0, (u - start) / (end - start)));
  return 1 - t * t * (3 - 2 * t);
}

export default defineEffect({
  id: 'ambient.dimming-mushrooms',
  title: 'Violet mushrooms dimming',
  category: 'ambient',
  use: 'Play at the foot of a mushroom patch or a cursed character as the fungal glow dies away.',
  find: {
    en: ['violet mushrooms dimming', 'purple toadstools fading', 'bioluminescent fungi going dark', 'mushroom lights out'],
    zh: ['紫色蘑菇变暗', '荧光菌群熄灭', '发光蘑菇渐暗'],
  },
  events: ['debuff.clear'],
  timing: 'once',
  duration: 2.4,
  extent: 2.18,
  center: [0, 1.05],
  extentMax: 3.48,
  kind: 'glow',
  objects: ['mushrooms'],
  params: {
    radius: { default: 0.8, min: 0.64, max: 0.94, about: 'Half-width of the tallest cap in units.' },
    height: { default: 1.44, min: 1.05, max: 2.55, about: 'Height of the central stem in units.' },
    spread: { default: 0.94, min: 0.76, max: 1.18, about: 'Distance from the middle stem to its neighbours.' },
    dome: { default: 0.79, min: 0.56, max: 0.98, about: 'Crown height as a share of cap radius.' },
    spots: { default: 1, min: 0.65, max: 1.35, about: 'Size of the luminous freckles on each cap.' },
    fade: { default: 0.58, min: 0.36, max: 0.72, about: 'Fraction of the play spent losing light in each mushroom.' },
    spores: { default: 7, min: 2, max: 13, about: 'Number of drifting spores shed by each cap.' },
    halo: { default: 1.82, min: 1.52, max: 2.12, about: 'Reach of the glow in cap radii.' },
  },
  variants: {
    towers: { about: 'Tall glowing mushroom towers dim slowly as a cavern loses power.', colors: ['#ac64ff', '#522294', '#ffadff'], params: { height: 2.33, radius: 0.71, spread: 0.83, fade: 0.71, halo: 2.04 }, speed: 0.78 },
    embers: { about: 'Low red caps with broad gold spots wink out quickly on a scorched forest floor.', colors: ['#fb492c', '#892340', '#ffdc79'], params: { dome: 0.59, height: 1.12, spots: 1.32, fade: 0.37 }, speed: 1.28 },
    frost: { about: 'Pale blue bells release a flurry of icy spores along a wintry path.', colors: ['#3ca4eb', '#344e9d', '#aeffff'], params: { spread: 1.13, radius: 0.66, dome: 0.97, spores: 13 } },
  },
  build(fx) {
    const p = fx.p;
    const k = Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const patch = ([[0, 1, 1, 0.21], [-1, 0.66, 0.51, 0], [1, 0.53, 0.36, 0.11]] as const).map(([side, scale, high, lag]) => {
      const r = p.radius * scale * k;
      const x = side * p.spread * k;
      const foot = (side === 0 ? 0.1 : side < 0 ? 0 : -0.06) * k;
      const lift = side === 0 ? 0 : Math.max(0, p.height - 1.44) * 0.35;
      const length = (p.height * high + lift) * k;
      const y = foot + length;
      const dome = p.dome * (0.93 + fx.rand.next() * 0.14);
      const tilt = side * 0.15 + (fx.rand.next() - 0.5) * 0.14;
      const bend = -side * 0.23 + (fx.rand.next() - 0.5) * 0.19;
      const lit = (u: number) => dim(u, lag, lag + p.fade);
      const end = (u: number) => dim(u, 0.53 + lag, 0.77 + lag);
      return { x, y, r, length, foot, dome, tilt, bend, lit, end, lag };
    });
    for (const { x, y, r, lit } of patch) {
      fx.shape(duskAura, {
        name: 'halo', dur: fx.duration, pos: [x, y + 0.17 * r],
        size: [u => r * p.halo * (0.67 + 0.33 * lit(u)), u => r * p.halo * (0.54 + 0.29 * lit(u))],
        color: 'accent', color2: 'secondary', alpha: u => (flat ? 1 : 0.86) * lit(u), glow: 0.82, p: { lit },
      });
    }
    for (const { x, y, r, length, foot, dome, tilt, bend, lit, end, lag } of patch) {
      const half = (length + r * (dome + 0.21)) / 2;
      const retain = (u: number) => flat ? end(u) : 1;
      fx.shape(duskMushroom, {
        name: 'mushrooms', dur: fx.duration,
        pos: u => [x, foot + (half - r * 0.08) * retain(u)],
        size: [u => 1.12 * r * retain(u), u => half * retain(u)],
        color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
        alpha: flat ? 1 : end, p: { stem: length / r, dome, tilt, bend, spots: p.spots, lit },
      });
      fx.sprites({
        name: 'spores', sprite: 'mote', at: lag * fx.duration, emit: p.fade * 0.92,
        count: p.spores * fx.intensity, life: [0.49, 0.94],
        from: { shape: 'line', from: [x - r * 0.88, y + r * 0.55], to: [x + r * 0.88, y + r * 0.55] },
        speed: [0.06, 0.29], gravity: -1.38, size: [0.042, 0.073], sizeOver: fall(0.26),
        color: ['core', 'accent', 'secondary'], glow: 0.78,
      });
    }
    fx.sound('sparkle', { volume: 0.26, pitch: 0.72 });
  },
});
