import { clamp01, defineEffect, fall, keys } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { cracklingOil, searingChilli } from '../../shapes/pepper-sear.ts';

export default defineEffect({
  id: 'fire.pepper-sear',
  title: 'Frying peppers',
  category: 'fire',
  use: 'Play at the centre of a hot pan as two chillies blister, spit oil and blacken.',
  find: {
    en: ['frying peppers spark and blacken', 'chilli skin blisters', 'hot oil splatter', 'pan seared peppers', 'sizzling chili peppers', 'charred pepper skin'],
    zh: ['油煎辣椒', '虎皮青椒', '辣椒起泡焦黑', '热油飞溅', '辣椒爆出火花'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 2, extent: 2.15, extentMax: 3.1, center: [0, 0.36],
  kind: 'creep', objects: ['peppers'], elemental: true,
  params: {
    radius: { default: 1.5, min: 1.1, max: 1.85, about: 'Half the length of each pepper, in units.' },
    curl: { default: 0.31, min: 0.12, max: 0.48, about: 'How far the thin tips hook upwards.' },
    char: { default: 0.98, min: 0.58, max: 1.26, about: 'How much blistered skin turns to charcoal.' },
    fizz: { default: 1.4, min: 0.55, max: 2.5, about: 'Speed of bubbles forming and bursting in the oil.' },
    count: { default: 8, min: 4, max: 15, about: 'Sparks flung out by each hot spot.' },
    speed: { default: 6.5, min: 3.5, max: 9, about: 'Launch speed of the oil spray in units per second.' },
    spread: { default: 1.65, min: 0.7, max: 2.5, about: 'Opening angle of each shower in radians.' },
  },
  variants: {
    jalapeno: { about: 'Plump green peppers cooked gently with only a few scorch marks.',
      colors: ['#85cc32', '#20572d', '#ffda60', '#ffffde'], params: { curl: 0.14, char: 0.64, speed: 4.5, count: 5 }, speed: 0.83 },
    wok: { about: 'A fierce flash fry with red skins, thick char and high showers of gold.',
      colors: ['#ff4124', '#941226', '#ffbd32', '#fff4c7'], params: { char: 1.22, fizz: 2.4, count: 14, speed: 8.4 }, speed: 1.35 },
    birdsEye: { about: 'Tiny curled peppers spit narrow jets of oil in quick succession.',
      params: { radius: 1.12, curl: 0.46, spread: 0.74, fizz: 2.1 }, speed: 1.18, scale: 0.78 },
  },
  build(fx) {
    const { radius, curl, char, fizz, count, speed, spread } = fx.p as Record<'radius' | 'curl' | 'char' | 'fizz' | 'count' | 'speed' | 'spread', number>;
    const r = radius * Math.sqrt(fx.intensity);
    const open = keys([0, 0.12], [0.075, 1], [0.8, 1], [0.94, 0.12], [0.96, 0]);
    const motion = fx.reduced ? 0.32 : 1;
    fx.shape(cracklingOil, {
      name: 'oil', size: [u => 1.37*r*open(u), u => 0.86*r*open(u)],
      color: 'secondary', color2: 'primary', color3: 'accent', p: { fizz: fizz*motion },
    });
    for (const side of [1, -1]) {
      const salt = fx.rand.angle();
      const tilt = 0.085 + 0.04*Math.sin(salt);
      const offset = side === 1 ? 0 : 0.07;
      fx.shape(searingChilli, {
        name: 'peppers', size: [u => r*open(u), u => 0.52*r*open(u)],
        pos: u => [-side*0.065*r*open(u), (0.087 + side*0.248 + 0.014*motion*Math.sin(39*u+salt))*r*open(u)],
        rot: u => tilt + 0.023*motion*Math.sin(28*u+salt),
        color: 'primary', color2: 'secondary', color3: 'accent',
        p: { side, bend: curl, salt, heat: u => char*clamp01((u-0.07-offset)/0.61) },
      });
    }

    // Bursts alternate between the two shoulders as pockets of water boil off.
    for (let i = 0; i < 6; i++) {
      const a = fx.rand.angle();
      const side = i % 2 === 0 ? 1 : -1;
      const x = r*(0.39*Math.sin(a) - 0.2*side);
      const y = r*(side*0.23 + 0.09*Math.cos(a));
      const at = 0.16 + 0.246*i + 0.045*Math.sin(a);
      const dir = Math.PI/2 - 0.55*x/r;
      const launch = speed*(fx.reduced ? 0.55 : 1);
      fx.shape(ring, {
        name: 'oil', at, dur: 0.23, pos: [x, y], size: [0.24*r, 0.115*r],
        color: 'accent', color2: 'core', alpha: fall(0.25),
        p: { radius: u => 0.14 + 0.68*(1-(1-u)**3), width: u => 0.21*(1-u), bloom: 0.45 },
      });
      fx.sprites({
        name: 'sparks', at, emit: 0.055, from: { shape: 'disc', at: [x, y], r: 0.06*r },
        sprite: 'spark', count: count*fx.intensity, life: [0.28, 0.43],
        dir, spread, speed: [0.68*launch, launch], gravity: 10, drag: 1.55,
        size: [0.039, 0.07], velocityStretch: { amount: 0.52, max: 3.6 }, sizeOver: fall(0.42),
        color: ['core', 'core', 'accent', 'primary'], glow: 0.87,
      });
      fx.sprites({
        name: 'droplets', at, emit: 0.09, from: { shape: 'disc', at: [x,y], r: 0.14*r },
        sprite: 'mote', count: 0.65*count*fx.intensity, life: [0.22, 0.41],
        dir, spread: spread*1.3, speed: [0.32*launch, 0.82*launch], gravity: 14, drag: 2.2,
        size: [0.042, 0.087], sizeOver: fall(0.39), color: ['core', 'accent', 'primary'], glow: 0.45,
      });
      fx.sound('hit', { at, pitch: 1.55 + 0.23*Math.cos(a), volume: 0.09 + 0.035*Math.sin(a) });
    }
  },
});
