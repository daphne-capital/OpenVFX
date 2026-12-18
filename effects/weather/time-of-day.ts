import { defineEffect } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { air, nightStars, luminary, shoreline } from '../../shapes/time-of-day.ts';

type Param = 'hour' | 'horizon' | 'discSize' | 'haloRadius' | 'stars' | 'twilight' | 'relief' | 'opacity';

// One second per game hour. A clock supplied by the host replaces the free-running cycle.
function cycle(calm: boolean) {
  return function build(fx: Fx<Param>) {
    const { hour, horizon, discSize, haloRadius, stars, twilight, relief, opacity } = fx.p as Record<Param, number>;
    const seed = fx.rand.range(1, 29);
    // Reduced motion holds a still sky at the requested time rather than cycling its luminance.
    const angle = (u: number) => (fx.input('hour', calm ? hour : hour + 24 * u) - 6) * Math.PI / 12;
    const altitude = (u: number) => Math.sin(angle(u));
    const travel = (u: number) => calm ? 0 : -0.69 * Math.cos(angle(u));
    const intensity = Math.sqrt(fx.intensity);
    const sky = { horizon, altitude, travel, twilight };
    const palette = { color: 'primary', color2: 'secondary', color3: 'accent' } as const;
    fx.post(air, { name: 'sky', ...palette, alpha: opacity, p: sky });
    fx.post(nightStars, {
      name: 'stars', color: 'core', color2: 'primary', color3: 'accent',
      p: { horizon, altitude, seed, stars: stars * intensity, phase: u => calm ? 0 : u * 6.2831853 },
    });
    // The sky covers even a light scene, so the inverted core needs light from the halo.
    const backlit = fx.look.backdrop === 'light';
    for (const moon of [0, 1]) {
      fx.post(luminary, {
        name: moon ? 'moon' : 'sun', color: 'core', color2: moon ? 'primary' : 'accent', color3: 'secondary',
        p: { horizon, altitude, travel, moon, backlit: backlit ? 1 : 0, radius: discSize * (moon ? 0.83 : 1) * Math.pow(intensity, 0.36),
          halo: haloRadius, calm: calm ? 1 : 0 },
      });
    }
    fx.post(shoreline, { name: 'lake', ...palette,
      p: { ...sky, seed, relief, phase: u => calm ? 0 : u * 6.2831853 },
    });
    fx.sound('rise', { volume: 0.12, pitch: 0.7 });
  };
}

export default defineEffect({
  id: 'weather.time-of-day',
  title: 'Time of day',
  category: 'weather',
  use: 'Play behind a level for a looping sunrise, daylight, sunset and starry night, or set the live hour input to follow the game clock.',
  find: {
    en: ['time of day', 'day night cycle', 'sky lighting cycle', 'sunrise to sunset', 'dawn and dusk', 'moonrise', 'time lapse sky', 'changing daylight'],
    zh: ['一天中的时间', '昼夜循环', '日夜交替', '日出日落', '晨昏天色', '月升星空', '天空延时'],
  },
  events: ['level.start'],
  timing: 'loop', duration: 24, release: 0.9, extent: 5,
  kind: 'sky', objects: ['lake'],
  params: {
    hour: { default: 5, min: 0, max: 23.99, about: 'Starting hour on a 24-hour clock, with 0 at midnight and 12 at noon.' },
    horizon: { default: -0.39, min: -0.74, max: -0.12, about: 'Waterline in screen coordinates, from the lower edge toward the middle.' },
    discSize: { default: 0.137, min: 0.07, max: 0.205, about: 'Solar radius as a fraction of half the screen height.' },
    haloRadius: { default: 2.4, min: 1.2, max: 4, about: 'Reach of the halo in disc radii.' },
    stars: { default: 0.56, min: 0.12, max: 1, about: 'Share of the night sky cells that carry a star.' },
    twilight: { default: 0.39, min: 0.18, max: 0.68, about: 'How far above and below the horizon the warm twilight lasts.' },
    relief: { default: 0.28, min: 0.09, max: 0.47, about: 'Height of the headlands silhouetted against the sky.' },
    opacity: { default: 0.94, min: 0.35, max: 1, about: 'Strength of the sky wash over the scene behind it.' },
  },
  variants: {
    goldenHour: { about: 'Open on a large setting sun with a long amber afterglow over low banks.',
      colors: ['#67b0de', '#483d80', '#ff9038', '#fff3ba'], params: { hour: 17.3, twilight: 0.65, discSize: 0.19, relief: 0.13 } },
    midnight: { about: 'Start at midnight with a dense field of stars above a steep blue fjord.',
      colors: ['#83c9ff', '#45479b', '#f297ab', '#e4faff'], params: { hour: 0, stars: 0.94, relief: 0.45, horizon: -0.58 }, speed: 0.5 },
    openSky: { about: 'Use a high, clear morning sky over the game’s own landscape without the lake.',
      parts: { lake: { off: true } }, params: { hour: 10, horizon: -0.7, opacity: 0.65, haloRadius: 3.8, discSize: 0.09 } },
  },
  build: cycle(false), reduced: cycle(true),
});
