import { defineEffect } from '../../core/index.ts';
import { faultBed } from '../../shapes/fault-bed.ts';

function smooth(x: number) {
  const z = Math.max(0, Math.min(1, x));
  return z * z * (3 - 2 * z);
}

export default defineEffect({
  id: 'earth.sliding-strata', category: 'earth', title: 'Colored rock layers sliding',
  use: 'Center on an exposed cliff or a cutaway of the ground when a fault slips and the beds slide past each other.',
  find: {
    en: ['colored rock layers sliding', 'sliding strata', 'sedimentary beds shifting', 'tectonic shear', 'fault slip', 'layered stone cross section'],
    zh: ['彩色岩层滑动', '地层错动', '断层滑移', '沉积岩剖面', '岩层错位'],
  },
  events: ['hit.heavy'], timing: 'once', duration: 1.65, extent: 2.45, extentMax: 3.15,
  kind: 'deform', objects: [], elemental: true,
  params: {
    beds: { default: 5, min: 3, max: 7, about: 'Number of interlocking rock beds.' },
    width: { default: 1.52, min: 1.15, max: 1.85, about: 'Half width of each slab before chipping.' },
    depth: { default: 1.04, min: 0.78, max: 1.3, about: 'Half height of the exposed section.' },
    slip: { default: 0.61, min: 0.25, max: 0.88, about: 'Sideways travel of opposing beds in units.' },
    dip: { default: 0.12, min: -0.24, max: 0.32, about: 'Slope of the bedding planes from left to right.' },
    slideTime: { default: 0.48, min: 0.23, max: 0.72, about: 'Seconds for a bed to slide and lock.' },
    chips: { default: 5, min: 2, max: 10, about: 'Fragments shed from each moving ledge.' },
    roughness: { default: 1, min: 0.35, max: 1.65, about: 'Irregularity of the chipped bedding edges.' },
  },
  variants: {
    canyon: { about: 'Broad rust and ochre sandstone shelves grind slowly past one another.',
      colors: ['#d86a39', '#87423d', '#efb859', '#ffe0ac'], params: { beds: 4, width: 1.84, slideTime: 0.7, dip: -0.16 } },
    slate: { about: 'Thin blue slate splits in a tight stair of steeply tilted plates.',
      colors: ['#568a98', '#31445a', '#91babc', '#bdd8dc'], params: { beds: 7, dip: 0.31, slip: 0.36, roughness: 0.42 } },
    rupture: { about: 'Three massive beds snap apart and scatter a shower of chips.',
      params: { beds: 3, depth: 1.22, slip: 0.86, chips: 10, slideTime: 0.24, roughness: 1.5 }, shake: 1.5 },
  },
  build(fx) {
    const { beds, width, depth, slip, dip, slideTime, chips, roughness } = fx.p as Record<
      'beds' | 'width' | 'depth' | 'slip' | 'dip' | 'slideTime' | 'chips' | 'roughness', number>;
    const count = Math.round(beds);
    const half = depth / count;
    const radius = Math.max(width + slip + 0.18, (depth + 0.16 + Math.abs(dip) * (width + slip)) * 1.05);
    const k = Math.sqrt(fx.intensity);
    const roles = ['secondary', 'primary', 'accent', 'secondary', 'primary', 'accent', 'primary'] as const;
    const calm = fx.reduced;
    const travel = slip * (calm ? 0.32 : 1);
    const size = (u: number) => radius * k * smooth(0.28 + u * 5.8) * smooth((0.975 - u) / 0.23);
    let base = -depth;
    for (let i = 0; i < count; i++) {
      const sign = i % 2 === 0 ? 1 : -1;
      const top = i === count - 1 ? depth : (2 * i + 2 - count + fx.rand.range(-0.38, 0.38)) * half;
      const level = (top + base) / 2;
      const thickness = (top - base) / 2;
      base = top;
      const start = 0.25 + i * 0.039;
      const salt = fx.rand.range(0, 1) * 30;
      const span = width * (0.91 + 0.09 * fx.rand.range(0, 1));
      const reach = sign * travel * (0.8 + 0.2 * fx.rand.range(0, 1));
      const slide = (u: number) => {
        const t = (u * 1.65 - start) / slideTime;
        return reach * (smooth(t) - 0.09 * smooth(5 * t + 1) + 0.09 * smooth(4 * t) +
          (calm ? 0 : 0.055 * (smooth(6 * t - 4) - smooth(5 * t - 5))));
      };
      fx.shape(faultBed, {
        name: i % 2 === 0 ? 'ledges' : 'insets', size, dur: 1.65, glow: 0,
        color: roles[i]!, color2: roles[(i + 1) % 3]!, color3: 'core',
        p: { span: span / radius, half: thickness / radius, level: level / radius,
          shift: u => slide(u) / radius, dip, salt, rough: roughness },
      });
      const x = sign * span + 0.73 * reach;
      const y = level - thickness * 0.63 + dip * x;
      fx.sprites({
        name: 'chips', at: start + slideTime * 0.6, emit: slideTime * 0.25,
        count: Math.round(chips * fx.intensity), sprite: 'shard', from: { shape: 'point', at: [x * k, y * k] },
        life: [0.19, Math.min(0.42, 1.4 - start - slideTime * 0.85)],
        dir: sign > 0 ? 0.34 : Math.PI - 0.34, spread: 1.3,
        speed: [0.55, calm ? 0.72 : 1.55], gravity: 6.2, drag: 1.6, size: [0.051, 0.103],
        sizeOver: u => 1 - u * u, rot: [-3, 3], spin: [-6, 6], color: [roles[i]!, 'secondary'], glow: 0,
      });
    }
    fx.feel({ at: 0.25, shake: 0.13 });
    fx.sound('hit', { at: 0.25, pitch: 0.64, volume: 0.56 });
    fx.sound('hit', { at: 0.25 + slideTime, pitch: 0.81, volume: 0.34 });
  },
});
