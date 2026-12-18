import { defineEffect, keys, type Fx } from '../../core/index.ts';
import { sparkWell } from '../../shapes/spark-well.ts';

type Param = 'radius' | 'rim' | 'count' | 'speed' | 'spread' | 'gravity' | 'grain' | 'twinkle';

function shower(fx: Fx<Param>, calm: boolean) {
  const p = fx.p;
  const open = keys([0, 0], [0.1, 1], [0.77, 1], [0.93, 0.7], [1, 0]);
  const heat = keys([0, 0.24], [0.12, 1], [0.4, 0.42], [0.54, 1], [0.9, 0.24], [1, 0]);
  const width = (u: number) => p.radius * open(u);
  fx.shape(sparkWell, {
    name: 'hole', dur: 1.62, size: [width, u => 0.4 * width(u)], glow: 0,
    color: fx.recoloured('hole') ? 'primary' : 'gold',
    color2: fx.recoloured('hole') ? 'secondary' : 'gold',
    color3: fx.recoloured('hole') ? 'accent' : 'core', p: { rim: p.rim, heat },
  });

  const lift = p.speed * (calm ? 0.55 : 1);
  const pull = p.gravity * (calm ? 0.55 : 1);
  const radius = p.grain * (fx.look.theme.pixel > 0 ? 0.72 : fx.look.solid > 0 ? 1.08 : 1.46);
  const mouth = (0.74 - p.rim) * p.radius;
  // A slow spill starts throughout a loose cloud rather than at the jet's narrow lip.
  const cloud = Math.max(0, 1 - p.speed / 2);
  const from = { shape: 'box' as const, w: mouth * 2, h: 0.06 + 0.74 * cloud };
  const sizeOver = keys([0, 0.12], [0.19, 1], [0.55, 0.86], [0.84, 0.54], [1, 0]);
  const dir = Math.PI / 2;
  const n = p.count * fx.intensity;
  // Two breaths of hot needles, with the second jet narrower and taller.
  for (const high of [false, true]) {
    const speed = high ? lift : lift * 0.86;
    fx.sprites({
      name: 'sparks', sprite: 'spark', from, at: high ? 0.67 : 0.13, emit: high ? 0.39 : 0.48,
      count: n * (high ? 0.42 : 0.58), life: [0.42, 0.65], gravity: pull,
      dir, spread: p.spread * (high ? 0.68 : 1), speed: [speed * 0.62, speed],
      size: [radius * 0.56, radius], aspect: [1.4, 2.9], sizeOver, glow: 0.72,
      color: fx.recoloured('sparks') ? ['secondary', 'accent', 'primary'] : ['core', 'gold', 'gold'],
      each(s) { s.aspect = 1 + (s.aspect - 1) * (1 - s.u) ** 2; },
    });
  }
  fx.sprites({
    name: 'dust', sprite: 'mote', from, at: 0.2, emit: 0.95, count: n * 0.76,
    life: [0.38, 0.66], dir, spread: p.spread * 1.16, speed: [lift * 0.38, lift * 0.83],
    gravity: pull * 0.71, size: [radius * 0.38, radius * 0.71], sizeOver, glow: 0.82,
    color: fx.recoloured('dust') ? 'secondary' : 'gold',
  });
  fx.sprites({
    name: 'glints', sprite: 'flare', from, at: 0.16, emit: 0.94, count: n * 0.26,
    life: [0.54, 0.76], dir, spread: p.spread, speed: [lift * 0.78, lift], gravity: pull * 0.9,
    size: [radius * 1.15, radius * 1.9], sizeOver: keys([0, 0], [0.34, 0.26], [0.55, 1], [0.7, 0.43], [1, 0]),
    color: fx.recoloured('glints') ? 'accent' : ['gold', 'core', 'gold'], glow: 0.68,
    rot: [-0.35, 0.35], each(s) { s.size *= 1 + p.twinkle * Math.cos(12 * s.u + s.r[0] * 6.28); },
  });
  fx.sound('sparkle', { at: 0.13, pitch: 1.16, volume: 0.34 });
  fx.sound('sparkle', { at: 0.67, pitch: 1.48, volume: 0.23 });
}

export default defineEffect({
  id: 'ambient.spark-hole',
  title: 'Small gold sparks from a hole',
  category: 'ambient',
  use: 'Place at a hidden cache or vent to send two sprays of gold sparks up from a small opening.',
  find: {
    en: ['small gold sparks from hole', 'tiny golden sparks rising', 'spark fountain', 'glittering pit', 'glinting vent'],
    zh: ['小洞冒金色火花', '金色火星喷出', '闪光洞口', '金光四溅'],
  },
  events: ['item.drop'],
  timing: 'once', duration: 1.94, center: [0, 0.72], extent: 1.95, extentMax: 3.6,
  kind: 'spray', objects: ['hole'],
  params: {
    radius: { default: 0.78, min: 0.44, max: 1.12, about: 'Half width of the opening and its source of sparks.' },
    rim: { default: 0.14, min: 0.07, max: 0.29, about: 'Thickness of the chipped lip relative to the opening.' },
    count: { default: 58, min: 22, max: 110, about: 'Total number of sparks in both jets before the smaller flecks.' },
    speed: { default: 5.6, min: 0.1, max: 6.8, about: 'Launch speed in units per second, from a trickle to a fountain.' },
    spread: { default: 1.18, min: 0.36, max: 1.6, about: 'Angle of the first spray in radians.' },
    gravity: { default: 7.8, min: 5.6, max: 9.2, about: 'Downward acceleration bending the spark paths.' },
    grain: { default: 0.069, min: 0.05, max: 0.094, about: 'Radius of the brightest sparks in units.' },
    twinkle: { default: 0.42, min: 0.08, max: 0.8, about: 'Strength of the individual glints near the crest.' },
  },
  variants: {
    driftDown: {
      about: 'Tiny gold sparks drift down in a loose curtain with no visible source.',
      speed: 0.68, colors: ['#ffcf36', '#ed9413', '#ffe163', '#fff7d5'],
      params: { speed: 0.1, gravity: 7.6, radius: 1.12, grain: 0.086, count: 106 },
      parts: { hole: { off: true }, sparks: { offset: [0, 1.36] }, dust: { offset: [0, 1.48] }, glints: { offset: [0, 1.26] } },
    },
    furnace: {
      about: 'A wide iron vent spits a dense fan of copper and orange cinders.',
      colors: ['#ff9725', '#b43712', '#ffda65', '#fff0ae'], params: { spread: 1.6, count: 104, radius: 1.04, rim: 0.25, grain: 0.081 },
    },
    frostJet: {
      about: 'A narrow ice fissure sends a tall column of blue pinpricks into the air.',
      colors: ['#73dfff', '#336fc9', '#bcfff9', '#ffffff'], params: { spread: 0.42, speed: 6.8, radius: 0.45, count: 36, twinkle: 0.76 },
    },
  },
  build(fx) { shower(fx, false); },
  reduced(fx) { shower(fx, true); },
});
