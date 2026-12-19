import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import { burst, disc } from '../../shapes/basic.ts';
import { oilLantern } from '../../shapes/falling-oil-lantern.ts';

export default defineEffect({
  id: 'impact.lantern-shatter',
  title: 'Falling lantern shattering into sparks',
  category: 'impact',
  use: 'Place at the landing spot when a hanging lamp drops and its glass breaks in a shower of sparks.',
  find: {
    en: ['falling lantern shattering into sparks', 'dropped oil lamp', 'lantern smash', 'glass lantern breaking', 'spark shower on impact'],
    zh: ['灯笼坠地碎裂火花四溅', '油灯摔碎', '提灯坠落', '玻璃灯破碎', '火星飞溅'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.28, extent: 2.25, extentMax: 3.25, center: [0, 1],
  elemental: true, kind: 'spray', objects: ['lantern'],
  params: {
    height: { default: 1.82, min: 0.8, max: 2.45, about: 'Distance from the release point to the floor.' },
    radius: { default: 0.78, min: 0.53, max: 0.98, about: 'Size of the lamp and its pool of light.' },
    swing: { default: 0.43, min: 0.08, max: 0.86, about: 'Tilt in radians as the handle swings free.' },
    count: { default: 28, min: 10, max: 46, about: 'Number of bright streaks thrown out by the wick.' },
    speed: { default: 9, min: 5, max: 12, about: 'Launch speed of the spark shower in units per second.' },
    spread: { default: 2.85, min: 1.4, max: 3.3, about: 'Opening angle of the shower in radians.' },
    shards: { default: 11, min: 4, max: 21, about: 'Number of spinning glass fragments.' },
    embers: { default: 16, min: 5, max: 30, about: 'Number of lingering pinpoints of light.' },
  },
  variants: {
    festival: { about: 'A broad golden spray bursts from a crimson festival lamp.', colors: ['#ff5825', '#9e173a', '#ffdc52', '#fff9de'], params: { count: 46, spread: 3.25, radius: 0.94, embers: 25 } },
    frost: { about: 'A pale blue lamp breaks slowly into a mass of icy splinters.', colors: ['#54ceff', '#3256ba', '#dcfbff'], speed: 0.78, params: { shards: 21, count: 12, swing: 0.16 } },
    bedside: { about: 'A small lamp drops from a low shelf with a short, quiet shower.', params: { height: 0.92, radius: 0.58, speed: 5.5, count: 13, spread: 2, embers: 7 }, shake: 0 },
  },
  build(fx) {
    const { height, radius, swing, count, speed, spread, shards, embers } = fx.p as Record<
      'height' | 'radius' | 'swing' | 'count' | 'speed' | 'spread' | 'shards' | 'embers', number>;
    const impact = 0.52;
    const phase = fx.rand.angle();
    const side = Math.sin(phase) < 0 ? -1 : 1;
    const motion = fx.reduced ? 0.36 : 1;
    const r = radius * Math.pow(fx.intensity, 0.2);
    const position = (u: number): readonly [number, number] => [
      side * swing * motion * (1 - u) * (0.7 + 0.1 * Math.cos(phase)),
      r * 0.69 + height * motion * (1 - u * u),
    ];
    // The flame and frame ride one timed path; only the loose glass and cinders drift.
    fx.shape(disc, {
      name: 'lamplight', dur: impact, pos: position, size: u => r * (1.15 + 0.08 * Math.sin(phase + 21 * u)),
      color: 'primary', color2: 'accent', alpha: fx.look.solid > 0 ? 0.15 : 0.32, glow: 0.85,
      p: { radius: 0.64, hole: -0.1, bloom: 1.3 },
    });
    fx.shape(oilLantern, {
      name: 'lantern', dur: impact, pos: position, size: r,
      rot: u => side * swing * motion * Math.cos(3.5 * u + 0.18 * Math.cos(phase)),
      color: 'primary', color2: 'secondary', color3: 'accent',
      p: { flicker: u => 0.08 * Math.sin(phase + u * 16), split: keys([0, -0.12], [0.89, -0.12], [1, 0.1]) },
    });
    fx.signal('shatter', impact);
    fx.shape(burst, {
      name: 'ignition', at: impact, dur: 0.19, pos: [0, r * 0.32],
      size: [ramp(r * 0.93, r * 1.95, ease.outExpo), ramp(r * 0.62, r * 0.8, ease.outCubic)],
      rot: 0.1 * Math.sin(phase), color: 'accent', color2: 'core', alpha: fall(0.26), glow: 0.8,
      p: { spikes: 10, jitter: 0.44, sharp: 1.6, inner: 0.22 },
    });
    fx.light({ name: 'ignition', at: impact, dur: 0.23, intensity: fall(0), radius: 3 * r, color: 'primary' });
    fx.sprites({
      name: 'glass', sprite: 'shard', at: impact, count: shards * fx.intensity, life: [0.32, 0.56],
      from: { shape: 'disc', at: [0, 0.4 * r], r: r * 0.29 }, dir: Math.PI / 2, spread: 2.85,
      speed: [2.8 * motion, 5.2 * motion], drag: 1.8, gravity: 10 * motion, spin: [-13, 13],
      size: [0.115 * r, 0.18 * r], aspect: [1.25, 2.25], sizeOver: keys([0, 0.75], [0.24, 1], [0.52, 0.7], [1, 0]),
      color: ['accent', 'primary', 'secondary'], glow: 0.24,
    });
    // Jets escape from opposite panes; the low side lands and vents first.
    for (const flank of [-1, 1]) {
      const late = flank !== side;
      const top = speed * motion * (late ? 0.87 : 1);
      fx.sprites({
        name: 'wickSparks', sprite: 'spark', at: impact + (late ? 0.055 : 0.012),
        count: count * fx.intensity * 0.5, emit: 0.045, life: [0.27, 0.51],
        from: { shape: 'point', at: [flank * 0.17 * r, 0.21 * r] },
        dir: Math.PI / 2 + flank * spread * 0.27, spread: spread * 0.48,
        speed: [top * 0.45, top], drag: 4.6, gravity: motion * 8.5,
        size: [0.049, 0.083], aspect: [1.6, 3.5], velocityStretch: { amount: 0.32, max: 4 },
        sizeOver: fall(0.23), color: ['core', 'accent', 'primary', 'secondary'], glow: 0.96,
      });
    }
    fx.sprites({
      name: 'cinders', sprite: 'mote', at: impact + 0.045, emit: 0.09, life: [0.35, 0.61],
      count: embers * fx.intensity, from: { shape: 'disc', at: [0, 0.12], r: r * 0.18 },
      dir: Math.PI / 2, spread, speed: [1.6 * motion, 4.4 * motion], gravity: 5 * motion, drag: 2,
      color: ['accent', 'primary', 'secondary'], size: [0.048, 0.083], sizeOver: fall(0.43), glow: 0.86,
    });
    fx.feel({ at: impact, shake: 0.14, hitstop: 28 });
    fx.sound('hit', { at: impact, pitch: 1.42, volume: 0.84 });
  },
});
