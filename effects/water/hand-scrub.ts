import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { scrubHand, soapPearls } from '../../shapes/water-hand-scrub.ts';

type Controls = 'stroke' | 'tempo' | 'tilt' | 'lather' | 'pearls' | 'spray' | 'lift';

function scrub(calm: boolean) {
  return function build(fx: Fx<Controls>) {
    const { stroke, tempo, tilt, lather, pearls, spray, lift } = fx.p as Record<Controls, number>;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.next() * 0.55;
    const turn = (u: number) => u * TAU * (calm ? 0.8 : tempo) + phase;
    const press = (u: number) => Math.sin(turn(u)) * (calm ? 0.18 : 1);
    const open = keys([0, 0], [0.095, 1], [0.81, 1], [0.91, 0.7], [0.975, 0]);
    const foam = keys([0, 0], [0.055, 0], [0.19, 0.83], [0.42, 1], [0.79, 1], [0.94, 0]);
    // The wrists travel in opposition, with a small roll as the palms change direction.
    for (const side of [1, -1]) {
      const near = side < 0;
      fx.shape(scrubHand, {
        name: near ? 'upperHand' : 'lowerHand', dur: fx.duration,
        size: u => 1.43*k*open(u),
        pos: u => [side*(-0.48 + stroke*press(u))*k*open(u),
          (side*0.14 - 0.12 + 0.1*press(u))*k*open(u)],
        rot: u => side*(tilt + 0.074*Math.cos(turn(u))*(calm ? 0.2 : 1)),
        color: near ? 'accent' : 'primary', color2: 'secondary', color3: 'core', glow: 0,
        p: { side, reach: u => 0.98 + 0.036*press(u), curl: u => 0.048 + 0.044*press(u) },
      });
    }
    // Two banks of suds cling to the edges of the contact patch, leaving the fingers visible.
    for (const side of [1, -1]) {
      fx.shape(soapPearls, {
        name: 'suds', dur: fx.duration,
        size: u => (side > 0 ? 0.81 : 0.58)*lather*k*foam(u),
        pos: u => [(-side*0.29 + 0.62*stroke*press(u))*k*foam(u),
          (side*0.295 + 0.09*press(u))*k*foam(u)],
        rot: u => -0.14 + side*0.17*press(u),
        color: 'primary', color2: 'core', color3: fx.recoloured('suds') ? 'core' : 'light', glow: 0.04,
        p: { froth: pearls, swell: u => turn(u) + side },
      });
    }
    fx.sprites({
      name: 'bubbles', at: 0.22, emit: 1.12, count: spray*fx.intensity, sprite: 'mote',
      from: { shape: 'disc', r: 0.49*k }, life: [0.44, 0.78], speed: [0.48*k, 1.48*k],
      gravity: -lift*k, drag: 0.76, size: [0.048*k*pearls, 0.105*k*pearls],
      sizeOver: keys([0, 0], [0.18, 1], [0.72, 0.87], [1, 0]),
      color: ['core', 'primary', 'core'], glow: 0.32,
    });
    fx.sprites({
      name: 'drips', at: 0.47, emit: 0.92, count: 0.56*spray*fx.intensity, sprite: 'spark',
      from: { shape: 'disc', r: 0.42*k }, life: [0.35, 0.64], speed: [0.55*k, 1.76*k],
      gravity: 5.2*k, drag: 1.1, size: [0.042*k, 0.072*k], aspect: [1.3, 2.25],
      sizeOver: keys([0, 0], [0.16, 1], [0.58, 0.82], [1, 0]),
      color: ['core', 'primary', 'secondary'], glow: 0.18,
    });
    fx.sound('rain', { at: 0.08, volume: 0.29, pitch: 1.2 });
    fx.sound('pop', { at: 0.4, volume: 0.34, pitch: 1.46 });
    fx.sound('pop', { at: 1.43, volume: 0.24, pitch: 1.16 });
  };
}

export default defineEffect({
  id: 'water.hand-scrub', title: 'Washing hands with white suds', category: 'water',
  use: 'Place between the wrists for a handwashing prompt or a soap scrub in a hygiene game.',
  find: {
    en: ['hands washing with white suds', 'rub soapy palms together', 'washing hands', 'scrub fingers with soap', 'hand hygiene lather'],
    zh: ['双手搓洗出白色泡沫', '肥皂洗手', '搓手起泡', '清洁手掌', '洗手液泡泡'],
  },
  kind: 'bubbles', objects: ['upperHand', 'lowerHand'], events: ['water.splash'],
  timing: 'once', duration: 2.24, extent: 2.12, extentMax: 2.42,
  params: {
    stroke: { default: 0.23, min: 0.09, max: 0.36, about: 'How far the palms slide past each other.' },
    tempo: { default: 3.3, min: 1.6, max: 4.7, about: 'Number of full rubbing strokes during the wash.' },
    tilt: { default: 0.46, min: 0.24, max: 0.73, about: 'Angle of each wrist above horizontal in radians.' },
    lather: { default: 1, min: 0.65, max: 1.29, about: 'Width of the banks of foam between the hands.' },
    pearls: { default: 1, min: 0.67, max: 1.18, about: 'Size of individual soap bubbles in the froth and air.' },
    spray: { default: 26, min: 10, max: 48, about: 'Number of loose bubbles, with a matching spray of drips.' },
    lift: { default: 3.1, min: 1, max: 5.6, about: 'Buoyancy of loose bubbles as they leave the palms.' },
  },
  variants: {
    briskRinse: { about: 'A quick final rinse with long strokes and only a little lather.', speed: 1.32,
      params: { lather: 0.68, stroke: 0.35, tempo: 4.2, spray: 40 }, parts: { drips: { size: 1.35 } } },
    creamySoap: { about: 'Warm hands work a thick pile of creamy white soap into large bubbles.',
      colors: ['#e39c72', '#8e4a48', '#ffbf89', '#fffaf1'], params: { tilt: 0.62, lather: 1.25, pearls: 1.17, tempo: 2.5 },
      parts: { suds: { colors: ['#91cde5', '#ffffff'] }, drips: { off: true } } },
    gentleWash: { about: 'A slow, shallow scrub with sparse bubbles for a quiet handwashing cue.',
      speed: 0.8, params: { tempo: 1.7, tilt: 0.26, stroke: 0.12, spray: 11, lift: 1.5 },
      parts: { upperHand: { hue: 48 }, bubbles: { size: 1.42 } } },
  },
  build: scrub(false), reduced: scrub(true),
});
