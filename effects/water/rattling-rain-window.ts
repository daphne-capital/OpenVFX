import { defineEffect } from '../../core/index.ts';
import { rainSash, rainSheen, rainTracks, rainPearls } from '../../shapes/rattling-rain-window.ts';

function windowLayers(calm: boolean) {
  return (fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0]) => {
    const { span, trim, shake, tremors, count, radius, length, speed, glint } = fx.p as Record<'span' | 'trim' | 'shake' | 'tremors' | 'count' | 'radius' | 'length' | 'speed' | 'glint', number>;
    const seed = fx.rand.range(0, 31);
    const pulse = (u: number) => calm ? 0 : shake * (Math.exp(-4*u) + 0.49*Math.exp(-100*(u-0.43)**2));
    const x = (u: number) => pulse(u) * Math.sin(6.283185*tremors*u + seed);
    const y = (u: number) => pulse(u) * 0.44 * Math.cos(8.4*tremors*u + seed);
    const phase = (u: number) => speed * (calm ? 0.12*u : u + 0.033*Math.sin(6.283185*(u-0.2)));
    const size = (u: number) => span * Math.sqrt(fx.intensity) * Math.min(1, (1-u)*4.1)**2;
    const lanes = Math.round(count);
    fx.shape(rainSheen, { name: 'reflection', size, color: 'accent', color2: 'secondary', p: { x, y, glint } });
    fx.shape(rainPearls, { name: 'beads', size, color: 'primary', color2: 'secondary', color3: 'core', p: { x, y, seed, radius, phase } });
    fx.shape(rainTracks, { name: 'streaks', size, color: 'accent', color2: 'secondary', color3: 'core', p: { x, y, seed, radius, lanes, reach: length, phase } });
    fx.shape(rainSash, { name: 'frame', size, color: 'primary', color2: 'secondary', color3: 'accent', p: { x, y, trim } });
    fx.sound('hit', { volume: 0.34 });
    fx.sound('hit', { at: 0.86, volume: 0.14 });
  };
}

export default defineEffect({
  id: 'water.rattling-rain-window',
  title: 'Rain on a rattling window',
  category: 'water',
  use: 'Center this on a rain-soaked window when a thunderclap or heavy impact shakes the glass in its frame.',
  find: {
    en: ['shaking window glass rain streaks', 'rattling wet window', 'thunder rattles the pane', 'rain rivulets on trembling glass', 'storm window shudder'],
    zh: ['雨水流过震动的窗玻璃', '雷声震窗', '雨痕', '玻璃上的水珠', '风雨中颤动的窗户'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 2,
  extent: 2.1,
  extentMax: 2.55,
  kind: 'drops',
  objects: ['frame'],
  params: {
    span: { default: 2, min: 1.45, max: 2.5, about: 'Half-size of the window and its sheet of rain.' },
    trim: { default: 0.052, min: 0.035, max: 0.075, about: 'Thickness of the casing, sill and moving sash.' },
    shake: { default: 0.051, min: 0.012, max: 0.068, about: 'Sideways play of the loose glass inside the casing.' },
    tremors: { default: 9, min: 5, max: 13, about: 'Number of oscillations in the dying rattle.' },
    count: { default: 12, min: 6, max: 17, about: 'Number of winding rain channels across the pane.' },
    radius: { default: 0.024, min: 0.016, max: 0.032, about: 'Width of each water bead and the trail it leaves.' },
    length: { default: 0.68, min: 0.36, max: 0.98, about: 'Length of the wet track behind a sliding drop.' },
    speed: { default: 1.24, min: 0.65, max: 2.1, about: 'How many runs a droplet makes during the shudder.' },
    glint: { default: 0.096, min: 0.047, max: 0.135, about: 'Width of the diagonal sky reflections on the glass.' },
  },
  variants: {
    wobblingPane: {
      about: 'A thin, frameless glass panel wobbles after a knock, catching the light in diagonal streaks.',
      colors: ['#a6eeff', '#40839c', '#c6f5ff'],
      speed: 0.8,
      params: { tremors: 5, shake: 0.068, glint: 0.069, span: 2.16 },
      parts: { frame: { off: true }, beads: { off: true }, streaks: { off: true } },
    },
    drizzle: { about: 'A faint rattle disturbs a few fine tracks of slow evening drizzle.', colors: ['#87c5de', '#335d87', '#c1edff'], params: { count: 7, radius: 0.017, speed: 0.7, length: 0.41, shake: 0.016, trim: 0.04 } },
    squall: { about: 'An abrupt gust drives dense lines of rain down a violently shaking sash.', colors: ['#47e2cb', '#14546e', '#abf9e5'], params: { count: 16, radius: 0.028, length: 0.96, speed: 1.96, tremors: 12, shake: 0.067 } },
    lamplight: { about: 'Wide amber reflections cross heavy beads on a thick old casement.', colors: ['#ffaa52', '#7f4047', '#ffe798'], params: { glint: 0.132, trim: 0.073, tremors: 6, count: 8, radius: 0.032, length: 0.54 } },
  },
  build: windowLayers(false),
  reduced: windowLayers(true),
});
