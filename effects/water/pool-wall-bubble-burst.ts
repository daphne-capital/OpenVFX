import { defineEffect, ease, keys } from '../../core/index.ts';
import type { Vec2 } from '../../core/types.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { poolAirLens } from '../../shapes/pool-wall-bubble-burst.ts';

export default defineEffect({
  id: 'water.pool-wall-bubble-burst', title: 'Pool wall bubble burst', category: 'water',
  use: 'Place on a submerged pool wall facing right when a return jet spits out a single pocket of air.',
  find: {
    en: ['bubble burst from pool wall', 'pool return jet bubbles', 'sideways underwater air pulse', 'spa nozzle spitting bubbles'],
    zh: ['泳池壁喷出一团气泡', '水下侧向喷气', '泳池回水口冒泡', '按摩浴池喷嘴气泡'],
  },
  events: ['water.splash'], timing: 'once', duration: 1.38,
  extent: 1.98, center: [1.35, 0.5], extentMax: 2.95,
  kind: 'bubbles', objects: ['outlet'], elemental: true,
  params: {
    count: { default: 14, min: 7, max: 21, about: 'Number of distinct air pockets released in the pulse.' },
    radius: { default: 0.255, min: 0.14, max: 0.31, about: 'Radius of the largest bubbles in the jet.' },
    reach: { default: 2.85, min: 1.7, max: 3.75, about: 'Forward travel before the water arrests the jet.' },
    spread: { default: 0.73, min: 0.28, max: 1.05, about: 'Vertical half-width of the fan before buoyancy takes over.' },
    rise: { default: 1.55, min: 0.65, max: 2.12, about: 'Buoyant climb of the leading bubbles in still water.' },
    pulse: { default: 0.19, min: 0.08, max: 0.3, about: 'Seconds from the leading rush to the last bubbles leaving the wall.' },
    film: { default: 0.16, min: 0.1, max: 0.23, about: 'Weight of the curved bubble rims.' },
    port: { default: 0.36, min: 0.23, max: 0.5, about: 'Radius of the return fitting and its compression ripples.' },
  },
  variants: {
    airCannon: { about: 'A forceful, narrow shot from a high pressure return.',
      params: { reach: 3.74, spread: 0.3, pulse: 0.09, rise: 0.71, count: 18 }, speed: 1.25 },
    spaFizz: { about: 'A broad mist of little bubbles from a spa jet.',
      params: { count: 21, radius: 0.14, spread: 1.03, pulse: 0.29, film: 0.22 }, parts: { fizz: { density: 1.6 } } },
    airPocket: { about: 'A few big, slow bubbles roll out close to the wall and float up.',
      params: { count: 7, radius: 0.31, reach: 1.78, rise: 2.05, port: 0.47 }, speed: 0.78 },
  },
  build(fx) {
    const { count, radius, reach, spread, rise, pulse, film, port } = fx.p as Record<
      'count' | 'radius' | 'reach' | 'spread' | 'rise' | 'pulse' | 'film' | 'port', number>;
    const calm = fx.reduced;
    const power = Math.sqrt(fx.intensity);
    const push = (calm ? 0.62 : 1) * power;
    const flat = fx.look.solid > 0;
    const opening = keys([0, 0.58], [0.12, 1], [0.6, 1], [1, 0]);
    const lip = (u: number) => port * opening(u) * power;
    const dur = pulse + 0.34;
    fx.shape(disc, { name: 'outlet', dur, pos: [-0.06, 0], size: [u => 0.51 * lip(u), lip],
      color: 'primary', color2: 'secondary', p: { hole: -0.1, radius: 0.93, bloom: 0 } });
    fx.shape(ring, { name: 'outlet', dur, size: [u => 0.47 * lip(u), lip],
      color: 'accent', color2: 'core', p: { width: 0.19, radius: 0.77, bloom: 0.22 } });

    // Pressure fronts travel perpendicular to the wall, seen nearly edge-on.
    for (let i = 0; i < 2; i++) {
      const swell = (u: number) => port * power * (0.48 + (1.32 - 0.29 * i) * ease.outCubic(u));
      fx.shape(ring, { name: 'ripples', at: i * pulse * 0.68, dur: 0.32,
        pos: u => [reach * push * (0.29 - 0.09 * i) * ease.outCubic(u), 0],
        size: [u => swell(u) * 0.35, swell], color: 'primary', color2: 'accent',
        p: { width: u => 0.2 * (1 - u), radius: 0.8, bloom: 0.36 }, alpha: u => 1 - u * u });
    }
    fx.sprites({ name: 'fizz', sprite: 'mote', count: 1.85 * count * fx.intensity,
      emit: pulse, life: [0.32, 0.77], from: { shape: 'disc', r: 0.3 * port },
      dir: 0, spread: 2.3 * spread / reach, speed: [1.15 * reach * push, 3.7 * reach * push],
      gravity: -3.1 * rise * push, drag: 4, size: [0.19 * radius, (flat ? 0.32 : 0.53) * radius],
      sizeOver: keys([0, 0.35], [0.24, 1], [0.58, 0.92], [1, 0]),
      color: ['core', 'accent', 'primary'], glow: 0.19 });

    // Later bubbles have less momentum. Alternate depth and fan lanes so the air
    // clears the mouth in a bunch, then opens up as it loses forward speed.
    // Batch the small air pockets into one spray. Only the broad front lenses
    // need individual refraction, squash and a moving window reflection.
    const lenses = Math.round(2 + count * 0.32);
    fx.sprites({ name: 'beads', sprite: 'ring', count: (count - lenses) * fx.intensity,
      emit: pulse, life: [0.62, 1.01], from: { shape: 'disc', r: 0.36 * port },
      dir: 0, spread: 2.05 * spread / reach, speed: [1.6 * reach * push, 3.9 * reach * push],
      gravity: -4.35 * rise * push, drag: 4, size: [0.35 * radius, 0.76 * radius],
      sizeOver: keys([0, 0.28], [0.21, 0.96], [0.68, 1], [0.85, 0.8], [1, 0]),
      color: ['primary', 'accent', 'secondary'], glow: 0.22 });
    const n = calm ? Math.max(3, Math.round(lenses * 0.65)) : lenses;
    const phase = fx.rand.next();
    for (let i = 0; i < n; i++) {
      const lag = i / (n - 1);
      const lane = 2 * ((phase + i * 0.382 + fx.rand.range(-0.075, 0.075) + 1) % 1) - 1;
      const small = i % 3 === 1;
      const size = radius * power * (small ? 0.88 : 1.2) * fx.rand.range(0.8, 1.12);
      const travel = reach * push * (1 - 0.72 * lag) * fx.rand.range(0.89, 1.03);
      const lift = rise * push * fx.rand.range(0.71, 1.02) * (small ? 0.7 : 1);
      const angle = fx.rand.angle();
      const life = fx.rand.range(0.76, 1.05) - lag * 0.06;
      const roll = (u: number) => Math.sin(angle + (calm ? 2 : 10) * u);
      const pos = (u: number): Vec2 => {
        const t = life * u;
        const drive = 1 - Math.exp(-5 * u);
        const drift = u * push * (calm ? 0.025 : 0.115) * roll(u);
        return [travel * drive + drift + 0.5 * fx.look.wind * t * t,
          lane * (0.33 * port + spread * drive * push * (1 - 0.38 * lag)) +
          lift * fx.look.gravity * u * u + 0.5 * fx.look.lift * t * t];
      };
      const inflate = keys([0, 0.19], [0.13, 0.88], [0.53, 1], [0.76, 1.06], [0.86, 0.92], [1, 0]);
      const r = (u: number) => size * inflate(u);
      const squash = (u: number) => 0.23 * (1 - u) ** 7 + (calm ? 0.02 : 0.078) * roll(u);
      fx.shape(poolAirLens, { name: small ? 'beads' : 'bubbles', at: lag * pulse, dur: life, pos,
        size: [u => r(u) * (1 + squash(u)), u => r(u) * (1 - squash(u))],
        color: small ? 'accent' : 'primary', color2: 'secondary', color3: small ? 'primary' : 'core',
        p: { roll: u => 0.12 * roll(u), film: flat ? 0.045 + 0.83 * film : film }, glow: 0.16 });
    }
    fx.sound('pop', { volume: 0.42, pitch: 0.75 });
    fx.sound('pop', { at: pulse * 0.71, volume: 0.26, pitch: 1.18 });
    fx.sound('pop', { at: pulse + 0.14, volume: 0.13, pitch: 1.52 });
  },
});
