import { defineEffect, ease } from '../../core/index.ts';
import { burst, ring } from '../../shapes/basic.ts';
import { reedGlaze } from '../../shapes/reed-glaze.ts';

function smooth(v: number) {
  return ease.smooth(Math.min(1, Math.max(0, v)));
}

export default defineEffect({
  id: 'arcane.reed-shell', title: 'Dipped reed cooling into a shell', category: 'arcane',
  use: 'Place at the middle of a reed as it lifts from a bath and the wet coating sets into a hard, ridged shell.',
  find: {
    en: ['dipped reed cooling into shell', 'reed hardens after dipping', 'liquid glaze sets on a stalk', 'cooling wax coat', 'armoured cane tip'],
    zh: ['芦苇浸液后冷却成壳', '苇秆涂层凝固', '蘸蜡硬化', '芦苇结壳'],
  },
  events: ['spawn'], timing: 'once', duration: 2.2, extent: 1.75, extentMax: 2.16,
  kind: 'sweep', objects: ['reed'], elemental: true,
  params: {
    length: { default: 1, min: 0.78, max: 1.2, about: 'Length of reed and dipped section together.' },
    thickness: { default: 0.39, min: 0.26, max: 0.52, about: 'Half-width of the glaze around the reed.' },
    leaves: { default: 1, min: 0.58, max: 1.33, about: 'Reach of the two curling reed blades.' },
    ribs: { default: 5, min: 3, max: 8, about: 'Number of overlapping ridges in the hard shell.' },
    cooling: { default: 0.64, min: 0.46, max: 0.76, about: 'Fraction of the play when the tip finishes setting.' },
    drops: { default: 7, min: 3, max: 13, about: 'How many droplets leave the wet tip.' },
    spread: { default: 0.92, min: 0.57, max: 1.29, about: 'Radius of the disturbed bath surface.' },
  },
  variants: {
    amber: { about: 'A heavy honey glaze sets slowly in three broad scales.', colors: ['#eb9943', '#873816', '#ffcb56'], params: { ribs: 3, thickness: 0.51, cooling: 0.75, drops: 10 } },
    frost: { about: 'A fine ice sheath sets quickly around a long reed.', colors: ['#89ebe5', '#315baf', '#b2faff'], params: { length: 1.18, ribs: 8, cooling: 0.47, thickness: 0.29 }, speed: 1.18 },
    lacquer: { about: 'A compact red lacquer charm with a quiet surface and short leaves.', colors: ['#f69c7c', '#76163d', '#fd4938'], params: { length: 0.8, leaves: 0.62, drops: 3, spread: 0.61 }, parts: { glint: { off: true } } },
  },
  build(fx) {
    const { length, thickness, leaves, ribs, cooling, drops, spread } = fx.p as Record<'length' | 'thickness' | 'leaves' | 'ribs' | 'cooling' | 'drops' | 'spread', number>;
    const k = Math.sqrt(fx.intensity), tall = length * k, wide = thickness * k;
    const phase = fx.rand.angle(), sway = fx.rand.range(-0.13, 0.13);
    const dur = fx.duration, calm = fx.reduced;
    const size = (u: number) => smooth(0.35 + u / 0.105) * smooth((0.96 - u) / 0.18);
    const lift = (u: number) => (calm ? 0.08 : 0.38) * (smooth(u / 0.24) - 1);
    const y = (v: number, u: number) => (v + lift(u)) * tall * size(u);
    const front = (u: number) => -0.1 + 1.18 * smooth((u - 0.12) / (cooling - 0.12));

    // Two wakes linger at the water line after the stem has cleared it.
    for (let i = 0; i < 2; i++) {
      const radius = (u: number) => spread * k * (0.33 + 0.71 * ease.outCubic(u)) * (1 - i * 0.16);
      fx.shape(ring, {
        name: 'ripples', at: 0.06 + 0.19 * i, dur: 0.8, pos: [0, -1.27 * tall],
        size: [radius, u => radius(u) * 0.2], color: i ? 'accent' : 'primary', color2: 'core',
        p: { radius: 0.82, width: u => 0.16 * (1 - u), bloom: 0.3 }, alpha: u => 1 - u * u,
      });
    }
    fx.ribbon({ name: 'reed', dur, alpha: u => smooth((0.955 - u) / 0.12), segments: 14, color: ['secondary', 'primary', 'accent'],
      path: (s, u) => [sway * s * s * k * size(u), y(-0.86 + 2.24 * s, u)],
      width: u => 0.165 * k * size(u), taper: s => 1.18 - 0.49 * s,
    });
    for (const node of [0.45, 1.08]) {
      fx.ribbon({ name: 'reed', dur, alpha: u => smooth((0.955 - u) / 0.12), segments: 6, color: ['secondary', 'core', 'primary'],
        path: (s, u) => [(sway * ((node + 0.86) / 2.24) ** 2 + (s - 0.5) * 0.19) * k * size(u),
          y(node - 0.026 * Math.sin(Math.PI * s), u)],
        taper: () => 1, width: u => 0.071 * k * size(u) });
    }
    for (const side of [-1, 1]) {
      const reach = leaves * k * fx.rand.range(0.82, 1.03) * (side < 0 ? 1 : 0.77);
      const base = side < 0 ? 0.46 : 0.75;
      const arc = side < 0 ? 0.5 : 0.56;
      const blade = (s: number, u: number): [number, number] => [
        (sway * ((base + 0.86) / 2.24) ** 2 + side * reach / k * s ** 1.45) * k * size(u),
        y(base + arc * Math.sin((side < 0 ? 2.98 : 1.68) * s) + 0.13 * s, u),
      ];
      fx.ribbon({ name: 'reed', dur, alpha: u => smooth((0.955 - u) / 0.12), path: blade, segments: 18, width: u => 0.2 * size(u) * k,
        taper: s => (0.18 + Math.sin(Math.PI * s)) * (1 - s ** 3), color: ['secondary', 'primary', 'accent'] });
      fx.ribbon({ name: 'reed', dur, alpha: u => smooth((0.955 - u) / 0.12), path: blade, segments: 18, width: u => 0.032 * size(u) * k,
        taper: s => 1 - s, color: 'core' });
    }
    fx.shape(reedGlaze, {
      name: 'shell', dur, pos: u => [0, y(-0.46, u)],
      size: [u => wide * size(u), u => 0.87 * tall * size(u)],
      color: 'secondary', color2: 'accent', color3: 'core',
      p: { phase, ribs: Math.round(ribs), front, bevel: 0.15 },
    });
    // The front crescent crosses the submerged tip and pulls away as it lifts.
    fx.ribbon({ name: 'ripples', at: 0.08, dur: 0.74, segments: 28,
      path: (s, u) => [spread * k * (0.46 + 0.62 * ease.outCubic(u)) * (2 * s - 1),
        -1.27 * tall - 0.14 * k * Math.sin(Math.PI * s)],
      width: u => 0.11 * k * (1 - u * u), taper: s => Math.sin(Math.PI * s) ** 0.5,
      color: ['secondary', 'primary', 'core', 'primary', 'accent'], glow: 0.12 });
    // A ring follows the meniscus down to the last bead of liquid.
    fx.shape(ring, {
      name: 'meniscus', dur, pos: u => [0, y(0.41 - 1.74 * front(u), u)],
      size: [u => 1.55 * wide * size(u), u => 0.194 * tall * size(u)],
      color: 'primary', color2: 'core', glow: 0.35,
      p: { radius: 0.59, bloom: 0.22, width: u => 0.2 * smooth(front(u) * 8) * smooth((0.94 - front(u)) * 9) },
      alpha: u => smooth(front(u) * 8) * smooth((0.94 - front(u)) * 9),
    });
    for (const side of [-1, 1]) {
      fx.sprites({ name: 'droplets', sprite: 'mote', count: Math.ceil(drops * fx.intensity / 2), at: 0.21, emit: 0.17,
        from: { shape: 'point', at: [side * 0.64 * wide, -1.24 * tall] }, life: [0.26, 0.43],
        dir: Math.PI / 2 - side * 0.89, spread: 0.98, speed: [1.65 * k, 2.7 * k], gravity: 6.4 * k,
        size: [0.062 * k, 0.104 * k], sizeOver: u => 1 - u * u,
        color: ['core', 'primary', 'secondary'], glow: 0.24 });
    }
    fx.shape(burst, { name: 'glint', at: dur * cooling - 0.18, dur: 0.36,
      pos: [0.57 * wide, -1.05 * tall], size: u => k * 0.46 * Math.sin(Math.PI * u) ** 2,
      color: 'core', color2: 'primary', p: { spikes: 4, sharp: 1.65 }, glow: 0.55 });
    fx.sound('hit', { at: 0.27, volume: 0.22, pitch: 1.65 });
    fx.sound('sparkle', { at: dur * cooling, volume: 0.48, pitch: 1.18 });
  },
});
