import { defineEffect, ease, keys, ramp } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { roundShot, solarFace } from '../../shapes/sunward-cannonball.ts';

export default defineEffect({
  id: 'cosmic.sunward-cannonball',
  title: 'Cannonball rising into a glowing sun',
  category: 'cosmic',
  use: 'Place at the muzzle when a round shot climbs into the sun and vanishes in a solar flare.',
  find: {
    en: ['cannonball rising into glowing sun', 'shoot a cannonball into the sun', 'iron ball ascending into sunlight', 'solar cannon shot'],
    zh: ['炮弹升入发光的太阳', '铁球飞向太阳', '向太阳开炮', '炮弹没入日光'],
  },
  events: ['bullet.impact'],
  timing: 'once', duration: 1.85, elemental: true,
  center: [0, 2.25], extent: 3.25, extentMax: 4.4,
  kind: 'trail', objects: ['cannonball', 'sun'],
  params: {
    height: { default: 3.35, min: 2.6, max: 3.9, about: 'Distance from the muzzle to the centre of the sun.' },
    radius: { default: 0.91, min: 0.68, max: 1.13, about: 'Radius of the solar disc.' },
    calibre: { default: 0.34, min: 0.23, max: 0.47, about: 'Radius of the iron shot at launch.' },
    flight: { default: 1.16, min: 0.98, max: 1.3, about: 'Seconds until the ball reaches the heart of the sun.' },
    bend: { default: 0.42, min: 0.05, max: 0.9, about: 'Sideways bow of the rising path at mid-flight.' },
    wake: { default: 0.4, min: 0.22, max: 0.64, about: 'Fraction of the flight traced by the luminous wake.' },
    rays: { default: 15, min: 8, max: 24, about: 'Number of pointed rays around the solar limb.' },
    count: { default: 18, min: 7, max: 32, about: 'Sparks ejected as the sun swallows the ball.' },
  },
  variants: {
    sunset: { about: 'A large copper sun swallows a slow, heavy shot.', colors: ['#ff8234', '#a32c26', '#ffcb45', '#fff6b0'], params: { radius: 1.11, calibre: 0.44, flight: 1.28, rays: 10 } },
    polar: { about: 'A small icy shot arcs into a many-rayed blue star.', colors: ['#58caff', '#3648ae', '#69ffda'], params: { bend: 0.87, calibre: 0.24, rays: 23, wake: 0.6 } },
    straightShot: { about: 'A fast vertical strike throws out a dense fan of sparks.', params: { bend: 0.05, flight: 0.98, count: 32, wake: 0.25, radius: 0.74 } },
  },
  build(fx) {
    const { height, radius, calibre, flight, bend, wake, rays, count } = fx.p as Record<
      'height' | 'radius' | 'calibre' | 'flight' | 'bend' | 'wake' | 'rays' | 'count', number>;
    const calm = fx.reduced;
    const pos = [0, height] as const;
    const size = radius * Math.pow(fx.intensity, 0.2);
    const phase = fx.rand.angle();
    const drift = calm ? 0 : 0.32 + fx.rand.next() * 0.28;
    const bow = bend * (calm ? 0.2 : 0.86 + fx.rand.next() * 0.28);
    const life = fx.duration - 0.08;
    const hit = flight / life;
    const swell = keys([0, 0.53], [0.11, 0.96], [hit - 0.1, 1], [hit, 1.12], [hit + 0.08, 1], [0.9, 0.62], [1, 0]);
    const flare = keys([0, 0], [hit - 0.09, 0], [hit, 1], [hit + 0.14, 0], [1, 0]);
    const path = (t: number) => [bow * Math.sin(Math.PI * t), height * (1 - (calm ? 0.5 : 1) * (1 - t) * (1 - 0.22*t))] as const;

    fx.shape(glow, { name: 'halo', dur: life, pos, size: u => size * 2.24 * swell(u),
      color: 'primary', glow: 0.85, alpha: u => 0.52 + 0.24 * flare(u) });
    fx.shape(burst, { name: 'rays', dur: life, pos, size: u => size * (1.89 + 0.2 * flare(u)) * swell(u),
      rot: u => phase + drift * u, color: 'secondary', color2: 'accent', glow: 0.44,
      p: { spikes: Math.round(rays), sharp: 1.72, inner: 0.46, radius: 0.93, jitter: 0.28 } });
    // The spray escapes from the solar limb, leaving the silhouette clear at contact.
    fx.sprites({ name: 'sparks', at: flight, count: count * fx.intensity, sprite: 'spark',
      from: { shape: 'ring', at: pos, r: size * 0.98 }, life: [0.26, 0.44],
      speed: calm ? [0.6, 1.4] : [2.6 * size, 5.3 * size], gravity: 2, drag: 4,
      size: [0.045, 0.085], aspect: [1.6, 3.2], sizeOver: u => 1 - u*u,
      color: ['core', 'accent', 'secondary'], glow: 0.68 });
    fx.shape(solarFace, { name: 'sun', dur: life, pos, size: u => size * 1.2 * swell(u),
      color: 'primary', color2: 'core', color3: 'accent', glow: 0.24, p: { drift: drift * 2, flare } });

    // Each strand samples the same flight clock as the shot, including the last bit drawn into the sun.
    for (const side of [-1, 0, 1]) {
      const end = flight + 0.12;
      fx.ribbon({ name: 'wake', dur: end,
        path: (s, u) => {
          const t = u * end / flight;
          const head = Math.min(t, 1);
          const tail = Math.max(0, head - wake * (calm ? 0.5 : 1) * Math.min(1, (end - u*end) / 0.12));
          const [x,y] = path(tail + s * (head - tail));
          return [x + side * calibre * (0.85 - 0.42 * s), y];
        },
        width: u => calibre * (side ? 0.31 : 0.86) * Math.min(1, u * 12, (1-u) * 7),
        taper: s => Math.pow(s, 0.75), color: side ? ['accent', 'core'] : ['secondary', 'primary', 'accent'], glow: 0.58 });
    }
    const shot = keys([0, 0.67], [0.08, 1], [0.72, 0.85], [0.91, 0.72], [1, 0]);
    fx.shape(roundShot, { name: 'cannonball', dur: flight, pos: path, size: u => 1.14 * calibre * shot(u),
      color: 'secondary', color2: 'primary', color3: 'core', glow: 0, p: { heat: u => u*u } });
    fx.shape(ring, { name: 'flare', at: flight - 0.04, dur: 0.42, pos, size: size * (calm ? 1.24 : 1.93),
      color: 'core', color2: 'accent', glow: 0.62, alpha: u => 1-u*u,
      p: { radius: ramp(0.09, 0.94, ease.outCubic), width: ramp(0.11, 0.005, ease.out) } });
    fx.signal('impact', flight);
    fx.feel({ at: flight, shake: 0.1 });
    fx.sound('hit', { at: flight });
  },
});
