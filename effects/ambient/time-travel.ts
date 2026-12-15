import { bump, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import { capsule } from '../../shapes/ambient-flash.ts';
import { burst, glow, ring, screenTint } from '../../shapes/basic.ts';

export default defineEffect({
  id: 'ambient.time-travel',
  title: 'Time travel flash exit',
  category: 'ambient',
  use: 'A character leaves the moment: a white camera-flash snaps over their body and dust hangs in the glare, then drifts down. Play it where the traveler stood, feet at the origin.',
  find: {
    en: ['time travel', 'camera flash', 'flash exit', 'teleport out', 'vanish', 'disappear', 'blink out', 'dust in light'],
    zh: ['时间旅行', '闪光', '瞬间消失', '传送离开', '相机闪光', '尘埃'],
  },
  events: ['teleport.out'],
  timing: 'once',
  duration: 2,
  extent: 3.2,
  center: [0, 1],
  extentMax: 5.5,
  elemental: true,
  source: 'time-travel/camera-flash-exit',
  params: {
    flashWidth: { default: 1, min: 0.5, max: 2, about: 'Width of the flash that snaps over the body, in units; 1 suits a character one unit wide.' },
    height: { default: 1, min: 0.6, max: 1.8, about: 'Height of the flash and of the column of dust, as a share of a character\'s height.' },
    fadeTime: { default: 1, min: 0.5, max: 1.2, about: 'How long the dust lingers in the glare before it is gone: 0.5 a short hang, 1.2 a long one.' },
    dustCount: { default: 24, min: 0, max: 48, about: 'How many dust motes hang in the light; 0 for none.' },
    dustSize: { default: 1, min: 0.6, max: 2, about: 'Size of the dust motes.' },
    drift: { default: 1, min: 0.2, max: 3, about: 'How fast the dust sinks once it lets go: 0.2 hangs almost still, 3 drops quickly.' },
    rays: { default: 8, min: 4, max: 16, about: 'Spikes of light in the flash star. Rounded to a whole number.' },
    reach: { default: 1, min: 0.6, max: 1.8, about: 'How far the flash star and the shock ring on the floor spread.' },
  },
  variants: {
    strobe: {
      about: 'A hard white strobe: a narrow, tall flash with a long star and sparse, slow dust.',
      params: { flashWidth: 0.6, height: 1.4, rays: 14, reach: 1.4, dustCount: 10, drift: 0.5 },
    },
    ember: {
      about: 'A warm amber exit that leaves a thick swirl of heavy dust.',
      colors: ['#ffb347', '#e0561f', '#ffe9a8', '#fff6dc'], params: { dustCount: 44, dustSize: 1.4, drift: 1.8, fadeTime: 1.2 },
    },
    glitch: {
      about: 'A cold digital blink: a wide teal flash, no shock ring, and fine quick dust.',
      colors: ['#3cf0ff', '#2b6bff', '#b6fbff', '#f0ffff'], params: { flashWidth: 1.6, dustSize: 0.7, fadeTime: 0.6, drift: 2.5 },
      parts: { ring: { off: true } },
    },
    ghost: {
      about: 'A slow pale departure: a broad faint flash and dust that hangs for ages.',
      colors: ['#cfd8ff', '#8f9bd8', '#ffffff', '#f4f6ff'], params: { fadeTime: 1.2, drift: 0.25, dustCount: 36 }, speed: 0.8,
    },
  },
  build(fx) {
    const k = Math.sqrt(fx.intensity);
    const n = fx.intensity;
    const H = fx.p.height;
    const W = fx.p.flashWidth;
    const reach = fx.p.reach;
    const soft = fx.look.edge > 0.2;
    const pix = fx.look.theme.pixel > 0;
    const spikes = Math.max(3, Math.round(fx.p.rays));

    // The body-sized flash: a capsule standing on the origin, snapping on and gone within a few frames.
    const Q = 1.6 * H;
    const r = Math.min(0.6, (0.5 * W) / Q);
    const len = Math.max(0, 0.95 / 1.6 - r);
    fx.shape(capsule, {
      name: 'flash', dur: 0.22, pos: [0, 0.95 * H * k], size: Q * k, color: 'secondary', color2: 'core', alpha: fall(0.25, ease.out), glow: 1,
      p: { r: ramp(r * 0.6, r, ease.outExpo), len: ramp(len, len, ease.out) },
    });
    // A hot white core of the same shape, over a shorter time.
    fx.shape(capsule, {
      name: 'flash', dur: 0.1, pos: [0, 0.95 * H * k], size: Q * k, color: 'accent', color2: 'core', alpha: fall(0.3), glow: 1,
      p: { r: r * 0.7, len, bloom: 0.5 },
    });
    // The whole frame whitens for a beat.
    fx.post(screenTint, { name: 'flash', color: 'primary', alpha: keys([0, 0.5], [1, 0]), dur: 0.1, flash: true, p: { radial: 0.5 } });

    // A star of light spiked round the body's middle.
    fx.shape(burst, {
      name: 'rays', dur: 0.3, pos: [0, 0.95 * H * k], size: ramp(0.9 * reach * k, 1.6 * reach * k, ease.outExpo), rot: fx.rand.angle(),
      color: 'primary', color2: 'core', alpha: fall(0.3, ease.out), glow: 0.9,
      p: { spikes, sharp: 1.8, inner: ramp(0.3, 0.1), jitter: 0.4 },
    });

    // Soft glare that hangs behind the dust a moment longer; flat themes cannot draw see-through paint, so only soft ones.
    if (soft) {
      fx.shape(glow, {
        name: 'glare', at: 0.04, dur: 0.9 * fx.p.fadeTime, pos: [0, 0.95 * H * k], size: [(0.7 * W + 0.5) * k, 1.4 * H * k],
        color: 'secondary', color2: 'accent', alpha: keys([0, 0], [0.1, 0.55], [1, 0]), glow: 1, p: { power: 1.5 },
      });
    }

    // The shock ring that runs out over the floor.
    fx.shape(ring, {
      name: 'ring', space: 'ground', at: 0.02, dur: 0.4, size: 1.6 * reach * k, color: 'primary', color2: 'core', alpha: fall(0.3, ease.out), glow: 0.8,
      p: { radius: ramp(0.3, 0.95, ease.outCubic), width: ramp(0.09, 0.02, ease.out) },
    });

    // Dust: it appears all through the body's column, hangs in the glare and then sinks. A little downward pull and
    // drag over a near-zero launch gives the hang; the game's gravity scales the fall.
    if (fx.p.dustCount >= 1) {
      fx.sprites({
        name: 'dust', sprite: 'mote', at: 0.03, count: fx.p.dustCount * n, emit: 0.1, life: [1.1, 1.5].map((v) => v * fx.p.fadeTime) as [number, number],
        from: { shape: 'box', w: 1.6 * W + 0.4, h: 1.9 * H, at: [0, 0.95 * H] }, spread: Math.PI * 2, dir: 0, speed: [0.05, 0.6], gravity: 2 * fx.p.drift, drag: 1.2,
        size: [0.1 * fx.p.dustSize, 0.19 * fx.p.dustSize], sizeOver: keys([0, 0.3], [0.12, 1], [0.75, 0.9], [1, 0]),
        alphaOver: pix ? undefined : fade(0.1, 0.35), wobble: { amp: 0.06, freq: 1.3 },
        color: ['core', 'accent', 'primary', 'secondary', 'secondary', 'accent'], glow: 1,
      });
    }

    // A few quick sparks thrown by the flash.
    fx.sprites({
      name: 'glints', sprite: 'spark', count: 10 * n, emit: 0.03, life: [0.2, 0.42], from: { shape: 'box', w: 0.8 * W, h: 1.6 * H, at: [0, 0.95 * H] },
      speed: [2.5, 6], drag: 5, size: [0.05, 0.09], aspect: [2.5, 4.5], sizeOver: fall(0.3), color: ['accent', 'secondary', 'accent'], glow: 1,
    });

    fx.light({ name: 'light', dur: 0.8 * fx.p.fadeTime, pos: [0, 0.95 * H], color: 'core', radius: 5 * H + 2, intensity: keys([0, 3], [0.12, 1.4], [1, 0]) });
    fx.feel({ shake: 0.08 });
    fx.sound('sweep');
    fx.sound('sparkle', { at: 0.12, volume: 0.5 });
  },
});
