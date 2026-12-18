import { defineEffect } from '../../core/index.ts';
import { wakingStaff } from '../../shapes/waking-staff.ts';

function step(a: number, b: number, u: number) {
  const t = Math.min(1, Math.max(0, (u - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export default defineEffect({
  id: 'arcane.staff-awakening',
  title: 'Dormant staff awakening',
  category: 'arcane',
  use: 'Play at the middle of a staff as it is picked up, so the grip warms first and the crystal catches light last.',
  find: {
    en: ['dormant staff warming when lifted', 'magic staff wakes up', 'raise enchanted staff', 'crystal staff pickup', 'light climbs the shaft'],
    zh: ['举起沉睡的法杖逐渐发热', '魔杖苏醒', '拾取水晶法杖', '光沿杖身向上蔓延'],
  },
  events: ['pickup.item'],
  timing: 'once',
  duration: 1.8,
  extent: 1.65,
  extentMax: 1.65,
  kind: 'glow',
  objects: ['staff'],
  elemental: true,
  params: {
    lift: { default: 0.44, min: 0.22, max: 0.56, about: 'How far the staff rises from its resting place.' },
    lean: { default: 0.72, min: 0.32, max: 1.16, about: 'Initial tilt in radians before the staff comes upright.' },
    shaft: { default: 0.068, min: 0.048, max: 0.095, about: 'Half width of the shaft and its leather binding.' },
    gem: { default: 0.23, min: 0.17, max: 0.31, about: 'Height of each half of the cut crystal in the fork.' },
    warmup: { default: 0.52, min: 0.4, max: 0.62, about: 'Fraction of the play before the rising light reaches the crown.' },
    radius: { default: 0.5, min: 0.32, max: 0.58, about: 'Reach of the shining cross and drifting flecks around the crown.' },
    count: { default: 6, min: 3, max: 8, about: 'Number of bright flecks released by the jewel.' },
  },
  variants: {
    hearth: { about: 'A heavy fire staff smoulders slowly before the amber stone lights up.', colors: ['#fc9137', '#713526', '#ffd664'], params: { shaft: 0.092, warmup: 0.61, gem: 0.29 }, speed: 0.82 },
    frost: { about: 'A slim ice wand snaps upright with a spray of blue crystals.', colors: ['#71eeff', '#3558b6', '#ccfaff'], params: { count: 8, lean: 1.1, shaft: 0.05, warmup: 0.41 }, speed: 1.3 },
    hush: { about: 'A quiet violet relic wakes close to the hand without scattering light.', colors: ['#c189ff', '#57368e', '#fdadeb'], params: { lift: 0.24, lean: 0.36, radius: 0.34 }, parts: { flecks: { off: true } } },
  },
  build(fx) {
    const { lift, lean, shaft, gem, warmup, radius, count } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const rise = (u: number) => step(0.09, 0.48, u);
    const ignite = (u: number) => step(warmup - 0.06, warmup + 0.11, u);
    const body = {
      lift: (u: number) => lift * (rise(u) - 0.5) + 0.035 * Math.sin(Math.PI * step(0.32, 0.72, u)),
      tilt: (u: number) => lean * (1 - rise(u)) - 0.1 * rise(u),
      shaft, gem, count: Math.round(count), scatter: radius,
      heat: (u: number) => step(0.14, warmup + 0.04, u),
    };
    const size = (u: number) => 1.65 * k * (0.84 + 0.16 * step(0, 0.1, u)) * (1 - step(0.79, 0.98, u));
    fx.shape(wakingStaff, {
      name: 'staff', dur: 1.8, size, color: 'primary', color2: 'secondary', color3: 'accent',
      p: { ...body, layer: 0 },
    });
    fx.shape(wakingStaff, {
      name: 'inlay', dur: 1.8, size, color: 'core', color2: 'primary', glow: 0.55,
      p: { ...body, layer: 1 },
    });
    fx.shape(wakingStaff, {
      name: 'radiance', dur: 1.8, size, color: 'accent', color2: 'primary', glow: 0.78,
      p: { ...body, layer: 3, bloom: (u: number) => ignite(u) * (1 - 0.58 * step(warmup + 0.12, 0.85, u)) },
    });
    fx.shape(wakingStaff, {
      name: 'crystalLight', dur: 1.8, size, color: 'accent', color2: 'primary', color3: 'core', glow: 0.35,
      p: { ...body, layer: 2, bloom: ignite },
    });
    fx.shape(wakingStaff, {
      name: 'flecks', dur: 1.8, size, color: 'accent', color2: 'core', glow: 0.55,
      p: { ...body, layer: 4, bloom: (u: number) => step(warmup - 0.02, 0.89, u) },
    });
    fx.sound('chime' as Parameters<typeof fx.sound>[0], { at: 1.8 * warmup });
  },
});
