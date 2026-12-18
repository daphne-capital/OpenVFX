import { defineEffect, ease, keys } from '../../core/index.ts';
import { cameraBed, cameraPleats, cameraLens, plateExposure } from '../../shapes/light-bellows-camera.ts';

const duration = 1.8;

export default defineEffect({
  id: 'light.bellows-camera',
  title: 'Bellows camera',
  category: 'light',
  use: 'Place the lens at the photograph target for a vintage camera that extends its accordion folds and releases a warm flash.',
  find: {
    en: ['vintage camera accordion warm light', 'antique folding camera', 'bellows camera flash', 'brass lens photograph', 'old tripod camera shutter', 'plate camera exposure'],
    zh: ['复古相机暖光', '折叠皮腔相机', '老式照相机闪光', '三脚架相机', '快门曝光'],
  },
  events: ['checkpoint', 'ui.confirm'],
  timing: 'once', duration,
  kind: 'glow', objects: ['tripod', 'bellows', 'lens'],
  extent: 2.05, extentMax: 2.65, center: [-0.69, -0.1],
  params: {
    cameraSize: { default: 1, min: 0.78, max: 1.17, about: 'Size of the camera and its fitted lens.' },
    folds: { default: 7, min: 4, max: 10, about: 'Number of concertina pleats between the plates.' },
    travel: { default: 0.68, min: 0.32, max: 0.89, about: 'Distance the lens slides out along the rack to focus.' },
    glass: { default: 0.395, min: 0.31, max: 0.47, about: 'Radius of the brass objective and iris.' },
    focusTime: { default: 0.68, min: 0.48, max: 0.86, about: 'Seconds to pull focus before the shutter opens.' },
    radius: { default: 1.09, min: 0.68, max: 1.46, about: 'Reach of the warm star of light at exposure.' },
    count: { default: 13, min: 5, max: 23, about: 'Number of dust glints caught in the light.' },
  },
  variants: {
    sepia: { about: 'A slow copper portrait with four deep folds and a soft pinprick of light.',
      colors: ['#efad59', '#622e25', '#ffda92', '#fff2cb'], params: { folds: 4, radius: 0.7, focusTime: 0.84, glass: 0.45 }, speed: 0.85 },
    moonlight: { about: 'A silver nocturnal exposure with a wide blue star and a cloud of ice-bright dust.',
      colors: ['#79baff', '#472790', '#b1faff', '#f1fcff'], params: { folds: 9, radius: 1.42, count: 22 } },
    pocket: { about: 'A small quick snapshot with a short focus throw and just a few glints.',
      scale: 0.72, speed: 1.35, params: { travel: 0.35, focusTime: 0.51, count: 6, glass: 0.32, folds: 5 } },
  },
  build(fx) {
    const { cameraSize, folds, travel, glass, focusTime, radius, count } = fx.p as Record<
      'cameraSize' | 'folds' | 'travel' | 'glass' | 'focusTime' | 'radius' | 'count', number>;
    const phase = fx.rand.next();
    const tilt = (phase - 0.5) * 0.42;
    const k = Math.sqrt(fx.intensity);
    const clamp = (x: number) => Math.min(1, Math.max(0, x));
    const size = (u: number) => cameraSize * k * ease.outCubic(clamp(u / 0.155)) * (1 - ease.smooth(clamp((u - 0.73) / 0.22)));
    const slide = (u: number) => -travel * (1 - ease.smooth(clamp((u * duration - 0.095) / (focusTime - 0.15))) + 0.84 * ease.smooth(clamp((u - 0.58) / 0.21)));
    const aperture = (u: number) => {
      const dt = u * duration - focusTime;
      return ease.smooth(clamp(1 + dt / 0.14)) * (1 - ease.outCubic(clamp(dt / 0.34)));
    };
    const position = (x: number) => (u: number): [number, number] => [x * size(u), 0];
    const brass = (part: string) => fx.recoloured(part) ? 'primary' : 'gold';
    fx.shape(cameraBed, {
      name: 'tripod', pos: position(-0.92), size: u => 1.65 * size(u),
      color: brass('tripod'), color2: 'secondary', color3: 'accent', glow: 0,
      p: { travel: slide },
    });
    fx.shape(cameraPleats, {
      name: 'bellows', pos: position(-0.98), size: u => 1.05 * size(u),
      color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
      p: { travel: slide, folds: Math.round(folds), shine: aperture },
    });
    fx.shape(cameraLens, {
      name: 'lens', pos: u => [slide(u) * size(u), 0], size: u => 1.08 * size(u),
      color: fx.recoloured('lens') ? 'accent' : 'gold', color2: 'secondary', color3: 'primary', glow: 0,
      p: { glass, aperture, sheen: u => phase + 0.56 * slide(u) },
    });
    const flash = keys([0, 0], [0.12, 1], [0.31, 0.91], [0.58, 0.51], [1, 0]);
    fx.shape(plateExposure, {
      name: 'exposure', at: focusTime - 0.052, dur: 0.45,
      size: u => radius * k * flash(u), rot: tilt,
      color: brass('exposure'), color2: 'core', color3: brass('exposure'), glow: 0.74,
      p: { flat: fx.look.solid > 0 ? 1 : 0, flare: u => 1.2 - 0.53 * u },
    });
    fx.sprites({
      name: 'dust', at: focusTime, emit: 0.115, count: Math.round(fx.intensity * count),
      from: { shape: 'disc', r: 0.16 * k }, sprite: 'flare', dir: tilt, spread: 1.84,
      life: [0.34, 0.65], speed: [1.3 * k, 4.1 * k], drag: 3.4, gravity: 0.68,
      size: [0.075, 0.145], sizeOver: keys([0, 0.1], [0.19, 1], [0.56, 0.72], [1, 0]),
      color: ['core', brass('dust'), 'accent'], glow: 0.68,
    });
    fx.sound('hit', { at: focusTime - 0.11, pitch: 1.6, volume: 0.2 });
    fx.sound('pop', { at: focusTime, pitch: 1.24, volume: 0.46 });
    fx.signal('exposure', focusTime);
  },
});
