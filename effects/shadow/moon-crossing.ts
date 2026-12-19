import { clamp01, defineEffect, ease, TAU } from '../../core/index.ts';
import { crossingMoon, moonAureole, moonRaven } from '../../shapes/moon-crossing.ts';

export default defineEffect({
  id: 'shadow.moon-crossing',
  title: 'Dark silhouette passing the moon',
  category: 'shadow',
  use: 'Place at the centre of a full moon for a lone raven crossing the light as a night-time omen.',
  find: {
    en: ['dark silhouette passing moon', 'raven flying across a full moon', 'bird shadow against moonlight', 'lunar flyby', 'crow crossing the moon'],
    zh: ['黑影掠过月亮', '乌鸦飞过满月', '月光下的飞鸟剪影', '黑鸟掠过圆月'],
  },
  events: ['dash'],
  timing: 'once', duration: 2.6,
  extent: 2.45, extentMax: 3.28,
  kind: 'sky', objects: ['moon'],
  params: {
    radius: { default: 1.45, min: 1.12, max: 1.8, about: 'Radius of the full moon in world units.' },
    halo: { default: 0.43, min: 0.21, max: 0.7, about: 'Reach of scattered light in moon radii.' },
    relief: { default: 0.73, min: 0.18, max: 1, about: 'Contrast of craters and dark lunar plains.' },
    size: { default: 0.64, min: 0.41, max: 0.83, about: 'Size of the passing bird relative to the moon.' },
    height: { default: -0.09, min: -0.42, max: 0.32, about: 'Flight altitude above the centre in moon radii.' },
    beats: { default: 2.4, min: 1, max: 4, about: 'Number of wingbeats during the passage.' },
    fan: { default: 1, min: 0.61, max: 1.26, about: 'Spread of the long wing and tail feathers.' },
    crossing: { default: 0.74, min: 0.5, max: 0.84, about: 'Fraction of the play spent crossing the moon.' },
  },
  variants: {
    harvest: { about: 'A large bird sails low over a warm harvest moon.', colors: ['#ffb949', '#c65931', '#ffe8a6', '#fff2cc'], params: { size: 0.8, beats: 1.3, height: -0.31, halo: 0.63 }, speed: 0.84 },
    distant: { about: 'A small high flyer darts across a broad frosty moon.', colors: ['#acdfff', '#526697', '#91bfff', '#ecfcff'], params: { size: 0.42, height: 0.27, radius: 1.7, crossing: 0.6, beats: 3.3 }, speed: 1.18 },
    omen: { about: 'A heavy shadow cuts across a blood moon with a narrow rim.', colors: ['#fc5848', '#792141', '#ff9761', '#ffbf84'], params: { radius: 1.18, size: 0.83, fan: 1.22, halo: 0.23, beats: 1.7 } },
  },
  build(fx) {
    const { radius, halo, relief, size, height, beats, fan, crossing } = fx.p as Record<
      'radius' | 'halo' | 'relief' | 'size' | 'height' | 'beats' | 'fan' | 'crossing', number>;
    const calm = fx.reduced;
    const r = radius * Math.sqrt(fx.intensity);
    const turn = fx.rand.range(-0.65, 0.65);
    const phase = fx.rand.range(-0.42, 0.42);
    const bank = fx.rand.range(-0.13, 0.14);
    const smooth = (x: number) => ease.smooth(clamp01(x));
    const light = (u: number) => smooth(u / 0.16) * smooth((0.97 - u) / 0.17);
    const disc = (u: number) => r * light(u);
    const dur = fx.duration;
    fx.shape(moonAureole, {
      name: 'halo', dur, size: u => disc(u) * (1.04 + halo), color: 'accent', color2: 'secondary', glow: 0.32,
      p: { reach: halo },
    });
    fx.shape(crossingMoon, {
      name: 'moon', dur, size: u => disc(u) / 0.91, color: 'core', color2: 'primary', color3: 'secondary', glow: 0,
      p: { relief, turn },
    });
    const flight = (u: number) => clamp01((u - 0.49) / crossing + 0.5);
    const beat = (u: number) => calm ? 0.76 : Math.cos(TAU * beats * (flight(u) - 0.5) + phase);
    const x = (u: number) => (flight(u) - 0.5) * (calm ? 0.68 : 2.64);
    fx.shape(moonRaven, {
      name: 'silhouette', dur, glow: 0, color: 'secondary', color2: 'primary',
      size: u => r * size * smooth((flight(u) - 0.04) / 0.16) * smooth((0.95 - flight(u)) / 0.16),
      pos: u => [r * x(u), r * (height + bank * x(u) - 0.06 * x(u) ** 2 - 0.046 * beat(u))],
      rot: u => bank - 0.12 * x(u),
      p: { beat, fan, shade: fx.recoloured('silhouette', true) ? 1 : 0.065 },
    });
    fx.sound('whoosh', { at: dur * 0.41, pitch: 0.62, volume: 0.23 });
  },
});
