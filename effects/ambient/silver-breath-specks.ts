import { defineEffect, fade, keys, type Fx, type Particle } from '../../core/index.ts';

const params = {
  count: { default: 38, min: 20, max: 64, about: 'Number of silver specks carried on the breath.' },
  size: { default: 0.068, min: 0.048, max: 0.094, about: 'Radius of the brightest grains in the plume.' },
  speed: { default: 1.65, min: 0.65, max: 2.3, about: 'Forward speed of the exhale before it curls up.' },
  spread: { default: 0.68, min: 0.16, max: 0.95, about: 'Angle in radians through which the breath fans out.' },
  buoyancy: { default: 2.5, min: 1.35, max: 3.3, about: 'Upward acceleration of the suspended specks.' },
  flutter: { default: 0.08, min: 0.015, max: 0.16, about: 'Sideways flutter of grains in the eddies.' },
  exhale: { default: 0.54, min: 0.22, max: 0.62, about: 'Seconds over which the grains leave the mouth.' },
};

function breath(fx: Fx<keyof typeof params>, calm: boolean) {
  const p = fx.p;
  const travel = calm ? 0.46 : 1;
  const grain = p.size * Math.sqrt(fx.intensity) * (fx.look.solid ? 0.6 : 1.12);
  const speed = p.speed * travel;
  const gravity = -p.buoyancy * travel;
  const count = p.count * fx.intensity;
  const plume = {
    from: { shape: 'disc' as const, r: 0.045 }, dir: 0, spread: p.spread,
    drag: 1.5, gravity, emit: p.exhale,
    wobble: { amp: p.flutter * travel, freq: calm ? 0.6 : 1.4 },
  };

  // Keep a hint of the theme in the silver; leave a game's palette untouched.
  function silver(part: string) {
    const tint = fx.recoloured(part);
    return (m: Particle) => {
      if (!tint) {
        const luma = m.rgb[0] * 0.27 + m.rgb[1] * 0.58 + m.rgb[2] * 0.15;
        const shade = fx.look.backdrop === 'light' ? 0.64 : 1;
        for (let j = 0; j < 3; j++) m.rgb[j] = shade * (0.1 * m.rgb[j]! + 0.9 * luma);
      }
      const gleam = Math.sin(Math.PI * (m.u * 1.6 + m.r[0]));
      m.size *= 1 - (calm ? 0.1 : 0.36) * gleam * gleam;
    };
  }

  fx.sprites({
    ...plume, name: 'haze', sprite: 'puff', count: count * 0.28,
    life: [0.42, 0.76], speed: [speed * 0.42, speed * 1.05],
    size: [grain * 1.7, grain * 3.2], sizeOver: keys([0, 0.3], [0.55, 1], [1, 0]),
    color: ['core', 'primary', 'secondary'], alpha: fx.look.solid ? 0.065 : 0.18,
    alphaOver: fade(0.14, 0.42), glow: 0.32, each: silver('haze'),
  });
  fx.sprites({
    ...plume, name: 'specks', sprite: 'mote', count,
    life: [0.76, 1.28], speed: [speed * 0.52, speed * 1.32],
    size: [grain * 0.72, grain * 1.38], sizeOver: keys([0, 0.5], [0.22, 1], [0.68, 0.94], [1, 0]),
    color: ['primary', 'secondary', 'accent', 'core'], alphaOver: fade(0.09, 0.7), glow: 0.68,
    each: silver('specks'),
  });
  fx.sprites({
    ...plume, at: 0.16, name: 'glints', sprite: 'flare', count: count * 0.22,
    life: [0.78, 1.2], speed: [speed * 0.76, speed * 1.48],
    size: [grain * 1.1, grain * 1.95], sizeOver: keys([0, 0], [0.4, 1], [0.62, 0.72], [1, 0]),
    color: ['accent', 'core', 'primary'], alphaOver: fade(0.26, 0.62), glow: 0.85,
    each: silver('glints'),
  });
  fx.sprites({
    ...plume, at: 0.18, name: 'dust', sprite: 'mote', count: count * 0.56,
    life: [0.65, 1.08], speed: [speed * 0.22, speed * 0.82],
    size: [grain * 0.52, grain], sizeOver: keys([0, 0.4], [0.32, 1], [0.72, 0.86], [1, 0]),
    color: ['secondary', 'accent', 'secondary'], alphaOver: fade(0.12, 0.66), glow: 0.4,
    each: silver('dust'),
  });
  fx.sound('whoosh', { volume: 0.16, pitch: 0.82 });
  fx.sound('sparkle', { at: p.exhale * 0.7, volume: 0.1, pitch: 1.25 });
}

export default defineEffect({
  id: 'ambient.silver-breath-specks',
  title: 'Silver breath specks',
  category: 'ambient',
  use: 'Play at the mouth facing right for a single cold exhale that lifts into silvery points of light.',
  find: {
    en: ['rising silver breath specks', 'glittering exhale', 'silver motes rising from breath', 'cold breath particles'],
    zh: ['呼气时升起的银色微粒', '银色吐息', '闪烁的寒气', '上升的银色光点'],
  },
  events: ['spell.cast'],
  timing: 'once', duration: 2,
  center: [0.5, 0.42], extent: 1.05, extentMax: 1.85,
  kind: 'motes', objects: [], params,
  variants: {
    fallingTrail: {
      about: 'A narrow train of silver grains falls behind a moving charm.',
      gravity: -1, params: { spread: 0.26, flutter: 0.06, exhale: 0.62, speed: 1.55, size: 0.078, buoyancy: 3.15 },
      parts: { haze: { off: true } },
    },
    firefly: {
      about: 'A handful of warm, slow lights drift out like a whispered spell.',
      colors: ['#ffce66', '#dd7324', '#fff493'], speed: 0.72,
      params: { count: 20, size: 0.092, speed: 0.82, flutter: 0.14 },
    },
    turquoiseDrift: {
      about: 'Silver sparkles drift upward and turn turquoise as they float away.',
      speed: 0.76,
      colors: [
        { at: 0, color: '#edf2ff' }, { at: 0.24, color: '#c3cfdf' },
        { at: 0.47, color: '#00d9b9' }, { at: 1, color: '#00ffe2' },
      ],
      params: { count: 32, speed: 1.78, spread: 0.92, flutter: 0.14, buoyancy: 2.12, exhale: 0.22, size: 0.079 },
      parts: { haze: { off: true }, dust: { off: true }, glints: { size: 1.35 } },
    },
    polarGust: {
      about: 'A quick, wide breath of blue ice dust for a sudden chill.',
      colors: ['#7ce2ff', '#568acf', '#c0fff8'], speed: 1.35,
      params: { count: 58, spread: 0.8, speed: 2.25, exhale: 0.24, size: 0.052 },
    },
  },
  build(fx) { breath(fx, false); },
  reduced(fx) { breath(fx, true); },
});
