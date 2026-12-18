import { defineEffect, ease, fade, fall, keys } from '../../core/index.ts';
import { burst, disc } from '../../shapes/basic.ts';
import { strobeFan } from '../../shapes/underwater-camera-strobe.ts';

export default defineEffect({
  id: 'light.underwater-camera-strobe',
  title: 'Underwater camera strobe',
  category: 'light',
  use: 'Place at a dive camera facing the subject to catch suspended silt and bubbles in a metering flash followed by the exposure.',
  find: {
    en: ['underwater camera strobe flashes', 'scuba photography flash', 'dive camera preflash', 'undersea photographic backscatter', 'flashlit bubbles'],
    zh: ['水下相机闪光灯', '潜水摄影频闪', '水下拍照预闪', '水中悬浮物反光', '闪光灯照亮气泡'],
  },
  events: ['ui.confirm', 'checkpoint'],
  timing: 'once',
  duration: 1.06,
  extent: 2.15,
  extentMax: 2.95,
  center: [0.72, 0],
  kind: 'glow',
  objects: [],
  elemental: true,
  params: {
    reach: { default: 2.5, min: 1.7, max: 3.2, about: 'How far the strobe lights up the water in front of the lens.' },
    spread: { default: 0.59, min: 0.32, max: 0.83, about: 'How widely the beam opens out in the water.' },
    radius: { default: 0.93, min: 0.55, max: 1.23, about: 'Radius of the star of light at the flash head.' },
    interval: { default: 0.37, min: 0.34, max: 0.48, about: 'Seconds between the metering flash and the exposure.' },
    decay: { default: 0.34, min: 0.23, max: 0.43, about: 'Seconds for the backlit water to go dark after the exposure.' },
    silt: { default: 48, min: 14, max: 88, about: 'Number of suspended grains picked out by the flash.' },
    bubbles: { default: 9, min: 3, max: 17, about: 'Number of bubble rims catching stray light around the camera.' },
    buoyancy: { default: 1.9, min: 0.6, max: 3.2, about: 'Upward acceleration of the bubbles.' },
  },
  variants: {
    macro: { about: 'A broad diffuser close to the lens gives a soft short flash for close-up photography.', colors: ['#26e5ec', '#2360a8', '#f49b66'], params: { reach: 1.85, spread: 0.8, radius: 1.17, silt: 27, bubbles: 7, decay: 0.39 } },
    murky: { about: 'A thick cloud of silt lights up in a wide, short pool of green water.', colors: ['#63ebc4', '#156888', '#b1f5a4'], params: { reach: 1.95, spread: 0.82, decay: 0.42, silt: 86, bubbles: 15 } },
    deepSea: { about: 'A long blue shaft with a crisp, delayed exposure for a distant subject.', colors: ['#4ccfff', '#3943ca', '#97efff'], params: { reach: 3.12, interval: 0.47, spread: 0.44, decay: 0.26, radius: 1.18, bubbles: 5 } },
  },
  build(fx) {
    const { reach, spread, radius, interval, decay, silt, bubbles, buoyancy } = fx.p as Record<'reach' | 'spread' | 'radius' | 'interval' | 'decay' | 'silt' | 'bubbles' | 'buoyancy', number>;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.next() * Math.PI * 2;
    const tilt = (fx.rand.next() - 0.5) * 0.17;
    const length = reach * k;
    const flat = fx.look.solid > 0;
    const bubbleFade = fade(0.06, 0.48);
    fx.sprites({
      name: 'bubbles', sprite: 'ring', count: bubbles * fx.intensity, life: [0.72, 0.91],
      from: { shape: 'box', w: 0.83 * length, h: 1.48 * k, at: [0.17 * length, -0.37 * k] },
      speed: [0.045, 0.16], gravity: -buoyancy, drag: 0.48, size: [0.074 * k, 0.17 * k],
      sizeOver: fall(0.68, ease.in), color: ['primary', 'core', 'accent', 'secondary'], glow: 0.7,
      alphaOver: bubbleFade,
    });
    for (const metering of [true, false]) {
      const at = metering ? 0 : interval;
      const power = metering ? 0.68 : 1;
      const dur = decay * (metering ? 0.72 : 1);
      const flash = keys([0, 0.36], [0.12, 1], [0.28, 0.87], [0.62, 0.27], [1, 0]);
      const lamp = radius * k * power;
      const beamLength = (u: number) => length * power * (0.79 + 0.21 * ease.outCubic(Math.min(1, u * 3))) * (flat ? Math.sqrt(flash(u)) : 1);
      fx.shape(strobeFan, {
        name: 'beam', at, dur, rot: tilt, color: 'primary', color2: 'secondary', color3: 'accent',
        pos: u => [0.5 * beamLength(u) * Math.cos(tilt), 0.5 * beamLength(u) * Math.sin(tilt)],
        size: [u => 0.5 * beamLength(u), u => 0.75 * beamLength(u)],
        p: { phase, spread, strength: power }, alpha: flat ? 1 : flash, glow: 0.78,
      });
      fx.shape(burst, {
        name: 'glare', at, dur: dur * 0.91, size: [lamp * 1.36, lamp * 0.91], rot: tilt,
        color: 'accent', color2: 'primary', p: { spikes: 8, inner: 0.21, sharp: 2.4, jitter: 0.27 }, alpha: flash, glow: 0.93,
      });
      fx.shape(disc, {
        name: 'bulb', at, dur, size: [lamp * 0.5, lamp * 0.41], color: 'primary', color2: 'core',
        p: { radius: 0.74, hole: -0.15, bloom: 1.45 }, alpha: flash, glow: 1,
      });
      fx.light({ name: 'bulb', at, dur, color: 'primary', radius: length * power, intensity: u => 1.65 * power * flash(u) });
    }

    // One field of grains, not two particle bursts: each speck is still there on the second shot.
    const end = interval + decay + 0.08;
    const scatter = keys([0, 0.32], [0.04, 0.82], [decay * 0.72, 0.18], [interval, 0.14],
      [interval + 0.04, 1], [interval + decay * 0.58, 0.57], [end, 0]);
    for (let i = 0; i < 3; i++) {
      const depth = 0.26 + i * 0.25;
      fx.sprites({
        name: 'backscatter', sprite: 'mote', count: silt * fx.intensity * (0.2 + i * 0.13), life: end,
        from: { shape: 'box', w: length * 0.32, h: length * depth * spread * 1.64, at: [length * depth, 0] },
        speed: [0.01, 0.09], gravity: -0.12, size: [0.024 * k, (0.084 - 0.011 * i) * k],
        color: i === 0 ? 'core' : i === 1 ? 'accent' : 'primary', alphaOver: u => scatter(u * end), glow: 0.84,
      });
    }
    fx.sound('pop', { at: 0, pitch: 1.35, volume: 0.22 });
    fx.sound('hit', { at: interval, pitch: 1.58, volume: 0.32 });
    fx.sound('pop', { at: interval + 0.045, pitch: 0.74, volume: 0.38 });
  },
  reduced(fx) {
    const { reach, spread, radius, interval, bubbles, buoyancy } = fx.p as Record<'reach' | 'spread' | 'radius' | 'interval' | 'bubbles' | 'buoyancy', number>;
    const k = Math.sqrt(fx.intensity);
    const soft = fade(0.32, 0.54);
    const reachAt = (u: number) => reach * k * 0.82 * (fx.look.solid > 0 ? soft(u) : 1);
    fx.shape(strobeFan, { name: 'beam', dur: 0.85, pos: u => [reachAt(u) * 0.5, 0], size: [u => reachAt(u) * 0.5, u => reachAt(u) * 0.75], color: 'primary', color2: 'secondary', color3: 'accent',
      p: { spread, phase: fx.rand.next() * 6.28, strength: 0.65 }, alpha: fx.look.solid > 0 ? 1 : u => 0.7 * soft(u), glow: 0.4 });
    fx.shape(disc, { name: 'bulb', dur: 0.83, size: radius * k * 0.42, color: 'primary', color2: 'core', p: { hole: -0.15 }, alpha: soft, glow: 0.42 });
    fx.sprites({ name: 'bubbles', count: bubbles * fx.intensity, sprite: 'ring', life: 0.9, from: { shape: 'disc', r: 0.66 * k },
      gravity: -buoyancy * 0.32, size: [0.06, 0.13], color: ['accent', 'primary'], alphaOver: soft });
    fx.sound('pop', { at: 0, pitch: 1.35, volume: 0.22 });
    fx.sound('hit', { at: interval, pitch: 1.58, volume: 0.32 });
    fx.sound('pop', { at: interval + 0.045, pitch: 0.74, volume: 0.38 });
  },
});
