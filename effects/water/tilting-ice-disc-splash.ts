import { defineEffect, ease, fall, keys, ramp, TAU } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { tiltingIceDisc } from '../../shapes/tilting-ice-disc.ts';

export default defineEffect({
  id: 'water.tilting-ice-disc-splash',
  title: 'Tilting ice disc splash',
  category: 'water',
  kind: 'liquid',
  objects: ['disc'],
  use: 'Place at the water surface where a slab of ice drops in, tips over and sinks, throwing sheets of water up and down.',
  find: {
    en: ['tilting ice disc water splash', 'ice slab tipping into water', 'dark water curtain splashing down', 'frozen disc falls in pond', 'ice plate splash'],
    zh: ['冰盘倾斜溅水', '冰片落水', '水幕飞溅落下', '冰块入水'],
  },
  events: ['water.splash'],
  timing: 'once',
  duration: 1.6,
  extent: 2.6,
  extentMax: 3.4,
  elemental: true,
  params: {
    radius: { default: 1.0, min: .6, max: 1.5, about: 'Half the width of the ice disc.' },
    tilt: { default: .6, min: .2, max: 1.0, about: 'How far the disc tips over as it hits.' },
    sheets: { default: 9, min: 4, max: 13, about: 'Number of water sheets thrown up and falling back.' },
    height: { default: 1.9, min: 1.2, max: 2.6, about: 'How high the water sheets climb.' },
    width: { default: .34, min: .18, max: .55, about: 'Thickness of each water sheet.' },
    drops: { default: 46, min: 16, max: 80, about: 'Number of flying droplets.' },
    ripples: { default: 3, min: 1, max: 5, about: 'Number of rings spreading over the water.' },
  },
  variants: {
    darkCurtain: {
      about: 'A tall black-blue curtain of water heaves up and crashes back down, the ice already lost under it.',
      colors: ['#1c4a6e', '#08122c', '#3a7aa6', '#9ed0e4'],
      params: { height: 2.5, width: .5, sheets: 12, radius: .7, tilt: .35 },
      parts: { disc: { off: true } },
    },
    smallChip: {
      about: 'A little pale chip of ice plops in with a light spatter and a couple of rings.',
      params: { radius: .62, sheets: 4, height: 1.3, width: .2, drops: 20, ripples: 2 },
      speed: 1.15,
    },
    greenPond: {
      about: 'A broad algae-green slab drops flat into a pond and rolls hard, sending spray wide.',
      colors: ['#58c27a', '#1d6a52', '#c9f2c0'],
      params: { radius: 1.4, tilt: .95, sheets: 12, drops: 70, ripples: 5 },
    },
  },
  build(fx) {
    const { radius, tilt, sheets, height, width, drops, ripples } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const hit = .32;

    const discY = keys([0, 1.5], [hit / 1.15, .05], [.62, -.12], [1, -.7 * radius]);
    fx.shape(tiltingIceDisc, {
      name: 'disc', dur: 1.15, size: radius * 1.15,
      pos: u => [.2 * radius * ramp(0, 1, ease.outCubic)(u), discY(u)],
      rot: keys([0, -.35 * tilt], [hit / 1.15, .1], [.62, .9 * tilt], [1, 1.3 * tilt]),
      color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
      alpha: keys([0, 1], [.85, 1], [1, 0]),
      p: { open: keys([0, .75], [hit / 1.15, .62], [.62, .62 - .45 * tilt + .1], [1, .15]), thick: .1 },
    });

    for (let i = 0; i < Math.round(ripples); i++) {
      fx.shape(ring, {
        name: 'ripples', at: hit + i * .16, dur: .9, size: 2.4 * k, space: 'ground',
        color: 'primary', color2: 'core', alpha: fall(.1, ease.out), glow: .15,
        p: { radius: ramp(.1, .85, ease.outCubic), width: ramp(.1, .02, ease.out) },
      });
    }

    const n = Math.round(sheets);
    for (let i = 0; i < n; i++) {
      const side = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
      const x = side * 2 * k + fx.rand.range(-.12, .12);
      const crest = height * fx.rand.range(.75, 1.1) * k * (1 - .35 * Math.abs(side));
      const start = hit + fx.rand.range(0, .12);
      const dur = fx.rand.range(.8, 1.05);
      const w = width * k * fx.rand.range(.8, 1.25);
      for (const foam of [false, true]) {
        fx.ribbon({
          name: foam ? 'foam' : 'water', at: start, dur, segments: 12,
          path: (s, u) => [
            x * s * .8 + .05 * Math.sin(10 * s - 6 * u) * s,
            crest * Math.sin(Math.PI * s) * (1 - .55 * u) - 1.5 * u * u * s * crest * .5 + (foam ? .25 * w : 0),
          ],
          head: u => ease.outCubic(Math.min(1, u * 2.4)),
          tail: keys([0, 0], [.45, 0], [1, 1]),
          width: ramp(w * (foam ? .25 : 1.3), 0, u => Math.max(0, (u - .5) / .5)),
          taper: s => .6 + .9 * Math.sin(Math.PI * s),
          color: foam ? 'core' : ['secondary', 'primary', 'accent'], glow: foam ? .2 : 0,
        });
      }
    }

    fx.sprites({
      name: 'spray', at: hit, emit: .22, sprite: 'mote', count: drops * fx.intensity,
      life: [.5, 1.0], dir: Math.PI / 2, spread: 2.6, speed: [3 * k, 7 * k], drag: 1.6,
      gravity: 9, size: [.05, .11], aspect: [1.2, 2.2], rot: 'velocity',
      sizeOver: fall(.4), color: ['core', 'primary', 'accent'], glow: .22,
    });
    fx.sprites({
      name: 'chips', at: hit, sprite: 'shard', count: 10 * fx.intensity,
      life: [.35, .65], dir: Math.PI / 2, spread: 2.2, speed: [3 * k, 5.5 * k], drag: 2,
      gravity: 8, size: [.07, .13], aspect: [1.3, 2.2], spin: [-8, 8], sizeOver: fall(.3),
      color: ['core', 'accent', 'secondary'], glow: .1,
    });
    fx.feel({ at: hit, shake: .16, hitstop: 20 });
    fx.sound('hit', { at: hit, pitch: 1.3, volume: .5 });
    fx.sound('rain', { at: hit + .1, volume: .5 });
  },
});
