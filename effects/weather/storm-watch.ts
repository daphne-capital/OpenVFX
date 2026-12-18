import { defineEffect, keys } from '../../core/index.ts';
import { stormSky, stormFork, stormRidge, stormWatcher } from '../../shapes/storm-watch.ts';

export default defineEffect({
  id: 'weather.storm-watch',
  title: 'Silhouette watching a distant storm',
  category: 'weather',
  use: 'Centre this looping view over a lookout or a story beat where a lone traveller sees lightning across a valley.',
  find: {
    en: ['silhouette watching distant storm', 'lone figure on a ridge', 'traveller facing lightning', 'storm over a mountain pass', 'windblown scarf', 'distant thunderclouds'],
    zh: ['远望雷暴的人影', '山崖上的剪影', '独自眺望闪电', '远山雷雨', '风中飘动的围巾'],
  },
  events: ['weather.storm'],
  timing: 'loop', duration: 4, release: 0.7,
  extent: 3.2, extentMax: 3.2,
  kind: 'sky', objects: ['ridge', 'watcher'],
  params: {
    height: { default: 0.74, min: 0.53, max: 0.91, about: 'Height of the watcher above the ledge, in sky radii.' },
    scarf: { default: 0.39, min: 0.21, max: 0.55, about: 'Length of cloth streaming back from the collar.' },
    ceiling: { default: 0.32, min: 0.17, max: 0.49, about: 'Height of the cloud shelf where the fork begins.' },
    shafts: { default: 16, min: 6, max: 32, about: 'Number of bands of rain across a sky radius.' },
    peaks: { default: 0.2, min: 0.09, max: 0.33, about: 'Relief of the distant mountains framing the bolt.' },
    focus: { default: 0.32, min: 0.14, max: 0.49, about: 'Horizontal position of the storm centre to the right of the lookout.' },
    channel: { default: 0.016, min: 0.009, max: 0.031, about: 'Width of the lightning channel before it flares.' },
    linger: { default: 0.18, min: 0.08, max: 0.33, about: 'Fraction of the cycle for which the lit clouds cool after a strike.' },
  },
  variants: {
    sunset: { about: 'A small traveller overlooks warm sunset peaks under a high bank of cloud.', colors: ['#f07a65', '#583764', '#ffc678', '#fff1be'], params: { height: 0.55, ceiling: 0.47, peaks: 0.31 } },
    squall: { about: 'A low, fast squall pulls the scarf taut and lights a broad fork.', speed: 1.32, params: { scarf: 0.54, channel: 0.029, ceiling: 0.19, shafts: 29, linger: 0.1 } },
    midnight: { about: 'A close watcher stands against a slow blue storm on the far side of the valley.', colors: ['#537cca', '#332659', '#8ce6fa', '#e5ffff'], speed: 0.74, params: { height: 0.89, focus: 0.48, linger: 0.32, peaks: 0.11 } },
  },
  build(fx) {
    const { height, scarf, ceiling, shafts, peaks, focus, channel, linger } = fx.p as Record<
      'height' | 'scarf' | 'ceiling' | 'shafts' | 'peaks' | 'focus' | 'channel' | 'linger', number>;
    const seed = fx.rand.range(0.5, 19);
    const offset = fx.rand.angle();
    const phase = (u: number) => offset + u * Math.PI * 2;
    const surge = keys([0, 0], [0.13, 0.09], [0.19, 1], [0.19 + linger, 0],
      [0.59, 0.04], [0.65, 0.76], [0.65 + linger, 0], [1, 0]);
    const strike = (u: number) => focus + 0.087 * Math.cos(Math.PI * 2 * (u - 0.19));
    const shared = { size: 3.2 * Math.sqrt(fx.intensity), dur: fx.duration, glow: 0,
      close: { p: { aperture: keys([0, 1], [0.12, 0.98], [0.82, 0], [1, 0]) },
        size: keys([0, 1], [0.83, 1], [0.95, 0], [1, 0]) } };
    fx.shape(stormSky, { ...shared, name: 'storm', color: 'primary', color2: 'accent', color3: 'secondary',
      p: { aperture: 1, seed, ceiling, shafts, surge, focus: strike, phase } });
    fx.shape(stormFork, { ...shared, name: 'lightning', color: 'primary', color2: 'core',
      p: { aperture: 1, seed, focus: strike, ceiling, width: channel, surge } });
    fx.shape(stormRidge, { ...shared, name: 'ridge', color: 'secondary', color2: 'primary', color3: 'accent',
      p: { aperture: 1, seed, peaks, surge } });
    fx.shape(stormWatcher, { ...shared, name: 'watcher', color: 'secondary', color2: 'core', color3: 'accent',
      p: { aperture: 1, height, gust: scarf, phase, surge } });
    fx.sound('rain', { loop: true, volume: 0.14, pitch: 0.76 });
    fx.sound('thunder', { at: 1.35, volume: 0.32, pitch: 0.76 });
  },
});
