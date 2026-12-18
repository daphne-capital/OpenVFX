import { defineEffect, ease, fall } from '../../core/index.ts';

export default defineEffect({
  id: 'ice.icy-crust-shatter-spray',
  title: 'Icy crust shatter spray',
  category: 'ice',
  use: 'Play at the point where a boot or a heavy blow punches through a thin crust of frozen snow.',
  find: {
    en: ['icy crust shatter spray', 'frozen snow crust breaking', 'ice chips kicked up', 'crunch through thin ice', 'spray of ice splinters'],
    zh: ['冰壳碎裂飞溅', '踩碎冰面', '碎冰飞散', '冻雪破裂', '冰屑喷溅'],
  },
  events: ['hit.heavy'],
  elemental: true,
  timing: 'once',
  duration: 0.86,
  extent: 1.95,
  extentMax: 2.85,
  center: [0, 0.48],
  kind: 'spray',
  objects: [],
  params: {
    radius: { default: 0.92, min: 0.54, max: 1.3, about: 'Radius of the crust that splits under the impact.' },
    thickness: { default: 0.12, min: 0.05, max: 0.24, about: 'Depth of the exposed cut edges of the ice.' },
    count: { default: 15, min: 6, max: 26, about: 'Number of large tumbling ice plates.' },
    chipSize: { default: 0.18, min: 0.11, max: 0.26, about: 'Size of the plates and the smaller splinters.' },
    speed: { default: 5.6, min: 3.6, max: 7.6, about: 'Launch speed of the spray above the break.' },
    spread: { default: 2.05, min: 0.85, max: 2.85, about: 'Angle in radians across the fan of flying ice.' },
    powder: { default: 38, min: 12, max: 72, about: 'Number of fine frost grains trailing the splinters.' },
  },
  variants: {
    footstep: { about: 'A quick shallow crunch for a single running step.', scale: 0.65, speed: 1.35, params: { count: 7, powder: 17, thickness: 0.06, speed: 3.8 } },
    packIce: { about: 'Thick plates tumble wide when a heavy body breaks the surface.', speed: 0.82, params: { radius: 1.24, thickness: 0.23, chipSize: 0.25, spread: 2.8, count: 20 } },
    frostJet: { about: 'A tight, tall plume of powder erupts through a small puncture.', params: { radius: 0.58, spread: 0.92, speed: 7.5, powder: 70, chipSize: 0.12 } },
  },
  build(fx) {
    const { radius, thickness, count, chipSize, speed, spread, powder } = fx.p as Record<
      'radius' | 'thickness' | 'count' | 'chipSize' | 'speed' | 'spread' | 'powder', number>;
    const k = Math.sqrt(fx.intensity);
    const r = radius * k;
    const launch = speed * k;
    const chip = chipSize * k;

    // Neighbouring wedges split along the same radial seams. The dark cut stays
    // below each top plane as it slides away from the hole and chips down.
    for (let i = 0; i < 9; i++) {
      const a = (i + 0.34 + 0.12 * Math.sin(i * 2.3)) * Math.PI * 2 / 9;
      const x = Math.cos(a), y = Math.sin(a);
      const reach = r * (0.93 + 0.13 * Math.cos(i * 4.5));
      const foreshortening = 0.52 / Math.hypot(x, 0.52 * y);
      const shear = Math.sin(i * 3.8 + 0.6);
      const dur = 0.46 + 0.055 * (i % 4);
      const taper = (s: number) => Math.min(0.12 + 1.3 * s, 0.94 - 0.18 * shear, (1 - s) * (i % 2 ? 4 : 10));
      const path = (s: number, u: number, cut: number): [number, number] => {
        const split = ease.outCubic(Math.min(1, u * (2.6 + shear)));
        const d = reach * (0.03 + 0.94 * s + split * (0.44 + 0.14 * shear - 0.21 * s));
        const skew = reach * shear * (0.23 * s + 0.14 * split - 0.35 * Math.max(0, s - 0.65));
        return [x * d - y * skew, 0.52 * (y * d + x * skew) - cut * thickness * k * (1 - u * u)];
      };
      const width = (u: number) => reach * foreshortening * (0.72 - 0.09 * u) * (1 - u ** 3);
      const tail = (u: number) => u ** 2;
      fx.ribbon({ name: 'crust', dur, path: (s, u) => path(s, u, 1), width, taper, tail, color: 'secondary' });
      fx.ribbon({ name: 'crust', dur, path: (s, u) => path(s, u, 0), width, taper, tail,
        color: ['primary', i % 2 ? 'primary' : 'accent', i % 2 ? 'core' : 'accent'] });
    }

    fx.mesh({ name: 'plates', geometry: 'shards', at: 0.045, dur: 0.62, count: Math.round(count * fx.intensity),
      radius: r * 0.42, size: u => chip * (1 - u ** 3), speed: launch * spread * 0.21,
      lift: launch * 0.9, gravity: 14 * k, drag: 1.95, spin: 8, variation: 0.36,
      color: 'primary', color2: 'secondary', color3: 'core', rim: 0.85, emissive: 0.12, fallback: 'none' });
    fx.sprites({ name: 'splinters', sprite: 'shard', at: 0.04, emit: 0.08, count: Math.round(count * 1.55 * fx.intensity),
      from: { shape: 'disc', r: r * 0.23 }, dir: Math.PI / 2, spread, speed: [launch * 0.64, launch * 1.22],
      life: [0.37, 0.6], gravity: 14 * k, drag: 2.35, size: [chip * 0.26, chip * 0.54], aspect: [1.5, 2.7],
      sizeOver: fall(0.44), color: ['core', 'accent', 'primary', 'secondary'], glow: 0.26 });
    fx.sprites({ name: 'frost', sprite: 'mote', at: 0.105, emit: 0.145, count: Math.round(powder * fx.intensity),
      from: { shape: 'disc', r: r * 0.46 }, dir: Math.PI / 2, spread: spread * 1.14,
      speed: [launch * 0.47, launch * 1.32], drag: 3.5, gravity: 6 * k, life: [0.35, 0.59],
      size: [0.031 * k, 0.072 * k], sizeOver: fall(0.3), alphaOver: fall(0.55), color: ['core', 'primary', 'accent'], glow: 0.55 });
    fx.feel({ shake: 0.105 });
    fx.sound('hit', { at: 0.04 });
  },
});
