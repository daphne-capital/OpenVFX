import { defineEffect, ease, fade, keys } from '../../core/index.ts';
import { billow } from '../../shapes/matter.ts';

export default defineEffect({
  id: 'jump.snow-powder-landing',
  title: 'Heavy powder snow landing',
  category: 'jump',
  use: 'Play at the feet as a heavy jump lands in deep snow, forcing powder up in two rolling banks behind a low skirt of spindrift.',
  find: {
    en: ['heavy snow powder cloud landing', 'deep snow touchdown', 'jump into a snowdrift', 'snowboard landing spray', 'powder kick up', 'snow plumes'],
    zh: ['重落地扬起雪雾', '深雪着陆', '跳进雪堆', '滑雪板落地溅雪', '粉雪飞扬', '落地雪浪'],
  },
  events: ['land'],
  timing: 'once',
  duration: 1.25,
  extent: 2.45,
  extentMax: 3.25,
  center: [0, 0.68],
  kind: 'vapour',
  objects: [],
  elemental: true,
  params: {
    spread: { default: 1, min: 0.65, max: 1.32, about: 'Horizontal throw of the two snow banks and flying powder.' },
    depth: { default: 1, min: 0.62, max: 1.35, about: 'Thickness of the loose snow that rolls up from the landing.' },
    hang: { default: 0.94, min: 0.56, max: 1.1, about: 'Seconds before the last suspended cloud disperses.' },
    count: { default: 42, min: 16, max: 75, about: 'Fine grains thrown into the air on each side.' },
    clumps: { default: 9, min: 3, max: 17, about: 'Number of compact snow clods in each fan.' },
    pitch: { default: 0.99, min: 0.72, max: 1.27, about: 'Elevation in radians of the spray above the rolling powder.' },
    grainSize: { default: 1, min: 0.65, max: 1.55, about: 'Scale of the loose flakes and packed pieces of snow.' },
  },
  variants: {
    waistDeep: { about: 'A deep drift rises in tall slow folds around a buried landing.', params: { depth: 1.35, hang: 1.1, pitch: 1.24, count: 70, spread: 0.79 }, speed: 0.84 },
    windCrust: { about: 'A hard crust breaks into big fast clods with little fine snow.', params: { clumps: 17, grainSize: 1.45, count: 18, depth: 0.63, hang: 0.57 }, speed: 1.18 },
    skid: { about: 'A low, wide sheet of snow kicks out from a sliding board.', params: { spread: 1.32, pitch: 0.73, depth: 0.73, clumps: 4 }, stretch: [1.12, 0.7] },
  },
  build(fx) {
    const { spread, depth, hang, count, clumps, pitch, grainSize } = fx.p as Record<
      'spread' | 'depth' | 'hang' | 'count' | 'clumps' | 'pitch' | 'grainSize', number>;
    const k = Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const grain = grainSize * k / Math.sqrt(fx.look.chunk);
    const swell = keys([0, 0.14], [0.13, 0.8], [0.34, 1], [0.62, 1.07], [1, 0]);
    const drift = k * spread;

    // The compressed layer squeezes out first, bridging the two slower rolls.
    fx.shape(billow, {
      name: 'skirt', dur: hang * 0.91, pos: [0, 0.13 * k],
      size: [u => drift * (0.4 + 1.56 * ease.outCubic(u)), u => 0.61 * k * depth * swell(u)],
      color: 'primary', color2: 'core', color3: 'secondary', glow: 0,
      p: { age: u => u * u, light: u => 0.8 * (1 - u) }, alpha: fade(0.03, 0.52),
    });
    fx.shape(billow, {
      name: 'banks', at: 0.08, dur: hang * 0.86,
      pos: u => [0, k * depth * (0.12 + 0.26 * ease.outCubic(u))],
      size: [u => 1.12 * drift * swell(u), u => 0.72 * depth * k * swell(u)],
      color: 'core', color2: 'primary', color3: 'secondary', glow: 0,
      p: { age: u => u, light: 0.46 }, alpha: fade(0.12, 0.5),
    });
    for (const side of [-1, 1]) {
      const reach = drift * (1.14 + 0.14 * fx.rand.next());
      const height = depth * k * (0.88 + 0.18 * fx.rand.next());
      const start = 0.018 + 0.024 * fx.rand.next();
      const fan = side > 0 ? pitch : Math.PI - pitch;
      fx.shape(billow, {
        name: 'banks', at: start, dur: hang * (0.85 + 0.14 * fx.rand.next()),
        pos: u => [side * (0.14 * k + reach * ease.outCubic(u)), height * (0.05 + 0.56 * ease.outCubic(u))],
        size: [u => 1.03 * k * swell(u), u => height * swell(u)],
        rot: u => -side * (0.16 + 0.46 * u),
        color: 'core', color2: 'primary', color3: 'secondary', glow: 0,
        p: { age: u => u * u, light: u => 0.75 * (1 - u) }, alpha: fade(0.035, 0.46),
      });
      fx.sprites({
        name: 'spindrift', sprite: 'puff', at: start, count: 15 * fx.intensity, emit: 0.11,
        from: { shape: 'disc', r: 0.1 * k, at: [side * 0.22 * k, 0.1 * k] },
        dir: side > 0 ? 0.25 : Math.PI - 0.25, spread: 0.24,
        speed: [2.8 * drift, 7.6 * drift], gravity: 1.65 * k, drag: 3.3, life: [0.39, 0.71],
        size: [0.09 * k * depth, 0.21 * k * depth / Math.sqrt(fx.look.chunk)], sizeOver: swell,
        color: ['core', 'primary', 'secondary'], rot: [0, 6.28], spin: -side * 2.5,
        alpha: flat ? 0.75 : 0.55, alphaOver: fade(0.04, 0.36), glow: 0,
      });
      fx.sprites({
        name: 'clods', sprite: 'puff', count: clumps * fx.intensity, emit: 0.055,
        from: { shape: 'disc', r: 0.105 * k, at: [side * 0.16 * k, 0.11 * k] },
        dir: fan, spread: 0.34, speed: [3.7 * k, 5.7 * k], gravity: 11 * k, drag: 0.95,
        life: [0.47, 0.76], size: [0.052 * grain, 0.115 * grain], rot: [0, 6.28], spin: [-7, 7],
        sizeOver: keys([0, 0.52], [0.11, 1], [0.67, 0.85], [1, 0]),
        color: ['core', 'core', 'primary'], alphaOver: fade(0.02, 0.72), glow: 0.04,
      });
      fx.sprites({
        name: 'flakes', sprite: 'mote', at: 0.035, count: count * fx.intensity, emit: 0.15,
        from: { shape: 'disc', r: 0.14 * k, at: [side * 0.21 * k, 0.16 * k] },
        dir: fan, spread: 0.53, speed: [4.1 * k, 9.1 * k], drag: 3.25, gravity: 5.2 * k,
        life: [0.55, 1.01], size: [0.035 * grain, 0.078 * grain],
        sizeOver: keys([0, 0.6], [0.18, 1], [0.62, 0.86], [1, 0]),
        color: ['primary', 'core', 'core', 'secondary'], alphaOver: fade(0.04, 0.55), glow: 0.12,
      });
    }
    fx.feel({ shake: 0.26, hitstop: 32 });
    fx.sound('hit', { volume: 0.65, pitch: 0.64 });
    fx.sound('whoosh', { at: 0.035, volume: 0.46, pitch: 0.78 });
  },
});
