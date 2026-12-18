import { defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import { frostedSight, lensCrystal } from '../../shapes/snowblind-reticle.ts';

export default defineEffect({
  id: 'ui.snowblind-reticle',
  title: 'Snowblind reticle',
  category: 'ui',
  use: 'Place at the aim point when snow blocks a target lock: flakes stick to the sight, blur the crosshair and melt away.',
  find: {
    en: ['snowflakes blurring target reticle', 'snow on scope', 'frosted crosshair', 'blizzard obscures aim', 'frozen targeting HUD'],
    zh: ['雪花模糊瞄准准星', '瞄准镜积雪', '结霜准星', '暴雪遮挡视野', '冰冻瞄准镜'],
  },
  events: ['ui.error'],
  timing: 'once',
  duration: 2,
  extent: 1.85,
  extentMax: 2.45,
  kind: 'hud',
  objects: ['sight'],
  params: {
    radius: { default: 1, min: 0.75, max: 1.24, about: 'Radius of the graduated sight ring.' },
    weight: { default: 1, min: 0.72, max: 1.55, about: 'Thickness of the sight lines and centre dot.' },
    gap: { default: 0.16, min: 0.1, max: 0.36, about: 'Clearance between the centre dot and the four arms.' },
    blur: { default: 0.9, min: 0.28, max: 1, about: 'How far the sight spreads out of focus as ice builds up.' },
    crystals: { default: 8, min: 4, max: 13, about: 'Number of large flakes that stick to the lens.' },
    size: { default: 0.46, min: 0.26, max: 0.57, about: 'Half span of the largest snow crystals.' },
    thaw: { default: 0.98, min: 0.7, max: 1.18, about: 'Seconds before the first crystals start melting.' },
    powder: { default: 62, min: 24, max: 110, about: 'Number of loose snow grains passing across the sight.' },
  },
  variants: {
    whiteout: { about: 'A dense squall clings to the lens for a longer loss of focus.', params: { crystals: 13, size: 0.47, powder: 105, blur: 1, thaw: 1.17 }, colors: ['#7ad6ff', '#4272c9', '#d5faff'] },
    scout: { about: 'A fine compact sight recovers quickly after a light dusting.', params: { crystals: 4, powder: 28, size: 0.26, weight: 0.78, blur: 0.4, thaw: 0.7 }, scale: 0.8, speed: 1.25 },
    infrared: { about: 'A broad amber night sight keeps a wide gap around the aim point.', params: { radius: 1.19, weight: 1.46, gap: 0.34 }, colors: ['#ff963d', '#e84926', '#ffdf9b'], parts: { powder: { off: true } } },
  },
  build(fx) {
    const { radius, weight, gap, blur, crystals, size, thaw, powder } = fx.p as Record<
      'radius' | 'weight' | 'gap' | 'blur' | 'crystals' | 'size' | 'thaw' | 'powder', number>;
    const k = Math.sqrt(fx.intensity);
    const R = radius * k;
    const focus = keys([0, 0], [0.1, 0], [0.31, 1], [thaw / 2, 1], [thaw / 2 + 0.23, 0], [1, 0]);
    const iris = keys([0, 0], [0.07, 1], [0.82, 1], [0.95, 0], [1, 0]);
    fx.shape(frostedSight, {
      name: 'sight', dur: 2, size: u => R / 0.645 * ease.outCubic(iris(u)),
      color: 'primary', color2: 'accent', color3: 'secondary', glow: 0.38,
      p: { weight, gap, blur: u => blur * ease.out(focus(u)) },
    });

    // Windblown grains pass behind the crystals that have already caught on the glass.
    fx.sprites({
      name: 'powder', sprite: 'mote', at: 0.09, count: powder * fx.intensity, emit: thaw * 0.83,
      from: { shape: 'box', w: 2.35 * R, h: 1.65 * R, at: [-0.17 * R, 0.54 * R] },
      dir: 0, spread: 0.45, speed: [0.17 * R, 0.92 * R], gravity: 5.5 * R, life: [0.44, 0.74],
      size: [0.029 * k, 0.079 * k], sizeOver: fade(0.17, 0.33),
      color: ['core', 'primary', 'secondary'], glow: 0.55,
    });

    // Place each impact in a different sector, with one crystal near the centre of the optic.
    const phase = fx.rand.range(0, TAU);
    const count = Math.max(3, Math.round(crystals * k));
    for (let i = 0; i < count; i++) {
      const angle = phase + TAU * i / count + fx.rand.range(-0.08, 0.08);
      const distance = R * (i === 1 ? 0.32 : i % 2 === 0 ? fx.rand.range(1.01, 1.15) : fx.rand.range(0.64, 0.8));
      const span = 1.25 * size * k * (i % 3 === 0 ? 1 : fx.rand.range(0.63, 0.84));
      const at = 0.14 + i / count * 0.45 + fx.rand.range(0, 0.05);
      const dur = thaw + 0.36 + 0.13 * (i % 3) - at;
      const melt = 1 - Math.min(0.53, 0.36 / dur);
      const turn = fx.rand.range(0, TAU);
      fx.shape(lensCrystal, {
        name: 'crystals', at, dur, pos: [distance * Math.cos(angle), distance * Math.sin(angle)],
        size: u => span * ease.outCubic(Math.min(1, u * 5)) * (1 - Math.max(0, (u - melt) / (1 - melt))),
        alpha: fade(0.08, (1 - melt) * 0.65),
        rot: u => turn + 0.17 * ease.outCubic(u), color: 'primary', color2: 'core', color3: 'secondary', glow: 0.43,
        p: { fork: fx.rand.range(0.45, 0.6) },
      });
    }
    fx.sound('sweep', { at: 0.08, pitch: 0.86, volume: 0.28 });
    fx.sound('sparkle', { at: thaw + 0.32, pitch: 1.25, volume: 0.22 });
  },
});
