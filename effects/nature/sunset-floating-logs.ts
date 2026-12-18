import { defineEffect, keys } from '../../core/index.ts';
import { sunsetReflections, sunsetTimber } from '../../shapes/sunset-floating-logs.ts';

function floatingLogs(calm: number): Parameters<typeof defineEffect>[0]['build'] {
  return function build(fx) {
    const { count, length, thickness, spacing, bob, drift, tilt, rim, spread } = fx.p as Record<'count' | 'length' | 'thickness' | 'spacing' | 'bob' | 'drift' | 'tilt' | 'rim' | 'spread', number>;
    const size = 2.65 * Math.sqrt(fx.intensity);
    const close = { size: keys([0, 1], [0.19, 0.88], [0.56, 0.19], [0.68, 0], [1, 0]) };
    const base = { size, dur: 4, close };
    fx.shape(sunsetReflections, {
      ...base, name: 'reflections', color: 'accent', color2: 'gold', glow: 0.22, p: { spread, calm },
    });
    const n = Math.round(count);
    for (let j = 0; j < n; j++) {
      const row = n === 1 ? 1 : j;
      const p = { row, span: length, radius: thickness, spacing, bob, drift, tilt, rim, calm };
      fx.shape(sunsetTimber, {
        ...base, name: 'logs', color: 'secondary', color2: 'primary',
        color3: fx.recoloured('logs') ? 'accent' : 'gold', glow: 0, p,
      });
      fx.shape(sunsetTimber, {
        ...base, name: 'sunRim', color: 'gold', color2: 'core', glow: 0.55, p: { ...p, pass: 1 },
      });
      fx.shape(sunsetTimber, {
        ...base, name: 'ripples', color: 'primary', color2: 'accent', glow: 0.18, p: { ...p, pass: 2 },
      });
    }
    fx.sound('rain', { loop: true, volume: 0.13 });
  };
}

export default defineEffect({
  id: 'nature.sunset-floating-logs',
  title: 'Floating logs at sunset',
  category: 'nature',
  use: 'Place on a river or lake surface to show driftwood bobbing in the last slanting light of day.',
  find: {
    en: ['floating logs with sunset rim', 'backlit driftwood', 'timber bobbing on water', 'logs in golden river ripples'],
    zh: ['夕阳下的漂浮原木', '水面浮木', '落日轮廓光', '河面上的木头和波纹'],
  },
  events: ['water.splash'],
  timing: 'loop',
  duration: 4,
  release: 0.65,
  extent: 2.65,
  extentMax: 2.9,
  kind: 'glow',
  objects: ['logs'],
  params: {
    count: { default: 3, min: 1, max: 3, about: 'Number of floating trunks, starting with the largest.' },
    length: { default: 1, min: 0.65, max: 1.14, about: 'Length of the logs between cut ends.' },
    thickness: { default: 1, min: 0.78, max: 1.2, about: 'Diameter of the trunks and their sawn faces.' },
    spacing: { default: 1, min: 0.9, max: 1.38, about: 'Distance between successive rows of timber.' },
    bob: { default: 1, min: 0.2, max: 1.45, about: 'Vertical heave and rocking of each floating log.' },
    drift: { default: 1, min: 0.15, max: 1.6, about: 'Sideways travel with the current during each swell.' },
    tilt: { default: 1, min: 0.2, max: 1.35, about: 'Angle at which the logs recede from the viewer.' },
    rim: { default: 1, min: 0.6, max: 1.85, about: 'Thickness of the sunlit edge and waterline.' },
    spread: { default: 1, min: 0.42, max: 1.55, about: 'Width of the broken path of reflected sunlight.' },
  },
  variants: {
    lastEmber: {
      about: 'One heavy trunk with a copper edge drifts slowly through the last red light.',
      colors: ['#c66735', '#4d2431', '#ffac54', '#ffef9a'], speed: 0.65,
      params: { count: 1, thickness: 1.2, rim: 1.7, spread: 0.58 },
    },
    moonlitPair: {
      about: 'Two pale blue logs barely rock on a wide silver reflection at night.',
      colors: ['#648cc0', '#242e58', '#9adefa', '#ecfbff'],
      params: { count: 2, spacing: 1.31, tilt: 0.45, bob: 0.28, spread: 1.5 },
    },
    rapids: {
      about: 'Short scattered logs pitch in a fast current with little sky reflection.',
      speed: 1.6, params: { length: 0.71, spacing: 1.23, bob: 1.4, drift: 1.55, tilt: 1.32 },
      parts: { reflections: { off: true } },
    },
  },
  build: floatingLogs(1),
  reduced: floatingLogs(0.16),
});
