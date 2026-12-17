import { defineEffect, fall, keys, ramp, type Fx } from '../../core/index.ts';
import { rimStar, sewnButton } from '../../shapes/shirt-button-glint.ts';

type Controls = 'radius' | 'rim' | 'reach' | 'breadth' | 'linger' | 'angle' | 'count' | 'speed';

function gleam(fx: Fx<Controls>, calm: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const radius = p.radius * k;
  const angle = p.angle + fx.rand.range(-0.11, 0.11);
  const point = (s: number) => [s * radius * Math.cos(angle), s * radius * Math.sin(angle)] as const;
  const open = keys([0, 0], [0.12, 0.92], [0.19, 1], [0.53, 1], [0.73, 0.5], [0.85, 0]);
  const span = p.reach * k * (calm ? 0.69 : 1);
  const flash = keys([0, 0], [0.14, 0.92], [0.22, 1], [0.41, 0.78], [0.71, 0.25], [1, 0]);

  fx.shape(sewnButton, {
    name: 'button', dur: 0.62, size: u => radius * open(u),
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    p: { lip: p.rim, sweep: calm ? 0.38 : ramp(-1.1, 2.1) },
  });
  fx.shape(rimStar, {
    name: 'glint', at: 0.117, dur: p.linger, pos: point(0.8),
    size: [u => span * flash(u), u => span * 0.76 * flash(u)],
    rot: calm ? 0.18 : ramp(-0.08, 0.46),
    color: 'accent', color2: 'primary', color3: 'core', glow: 0.64,
    p: { breadth: p.breadth },
  });
  fx.shape(rimStar, {
    name: 'reflection', at: 0.22, dur: 0.26, pos: point(-0.81),
    size: u => 0.41 * span * flash(u), rot: 0.48,
    color: 'primary', color2: 'accent', color3: 'core', glow: 0.38,
    p: { breadth: p.breadth * 1.24 },
  });
  const speed = p.speed * k * (calm ? 0.35 : 1);
  fx.sprites({
    name: 'sparks', at: 0.16, emit: 0.055, count: p.count * fx.intensity,
    sprite: 'spark', life: [0.19, 0.32], from: { shape: 'disc', at: point(0.8), r: 0.035 * k },
    dir: angle, spread: 2.1, speed: [speed * 0.57, speed], drag: 4,
    size: [0.043 * k, 0.072 * k], aspect: [1.4, 2.5], sizeOver: fall(0.3),
    color: ['core', 'accent', 'primary'], glow: 0.62,
  });
  fx.sound('sparkle', { at: 0.16, pitch: 1.44, volume: 0.34 });
}

export default defineEffect({
  id: 'light.shirt-button-glint',
  title: 'Metal shirt button glint',
  category: 'light',
  use: 'Place at a shirt fastening as a character turns and the raised metal rim catches the light.',
  find: {
    en: ['metal button glint on shirt', 'uniform button shine', 'polished cuff button', 'clothing sparkle'],
    zh: ['衬衫金属纽扣反光', '制服扣子闪光', '袖扣亮光'],
  },
  events: ['ui.ready', 'item.drop'],
  timing: 'once',
  duration: 0.62,
  extent: 1,
  extentMax: 1.42,
  kind: 'glints',
  objects: ['button'],
  params: {
    radius: { default: 0.45, min: 0.31, max: 0.61, about: 'Size of the fastener and spacing of its reflections.' },
    rim: { default: 0.19, min: 0.12, max: 0.28, about: 'Width of the rolled edge relative to the button radius.' },
    reach: { default: 0.68, min: 0.38, max: 0.92, about: 'Length of the strongest ray in units.' },
    breadth: { default: 0.28, min: 0.15, max: 0.44, about: 'Thickness at the roots of the four rays.' },
    linger: { default: 0.32, min: 0.21, max: 0.43, about: 'Seconds the main glint stays on the rim.' },
    angle: { default: 0.89, min: 0.25, max: 2.75, about: 'Position around the rim in radians from the right.' },
    count: { default: 4, min: 0, max: 16, about: 'Number of tiny sparks, 0 for none.' },
    speed: { default: 2.65, min: 1.6, max: 4.2, about: 'Initial spark speed in units per second.' },
  },
  variants: {
    tinySparks: {
      about: 'A silver glint scatters tiny sparks over an existing metal surface.',
      parts: { button: { off: true } }, colors: ['#91cdfc', '#405b87', '#ffdc91', '#ffffff'],
      params: { count: 15, speed: 3.9, reach: 0.87, breadth: 0.34 },
    },
    brass: {
      about: 'A broad brass rim holds a warm reflection on a dress uniform.',
      colors: ['#e29b42', '#754029', '#ffde77', '#fff6ce'], params: { rim: 0.27, linger: 0.42, angle: 2.3 },
    },
    cuff: {
      about: 'A small cool blink on a cuff as the wearer lifts a hand.',
      colors: ['#a5c4dc', '#304861', '#c8edff'], params: { count: 0, radius: 0.32, reach: 0.43, linger: 0.22 },
    },
  },
  build(fx) { gleam(fx, false); },
  reduced(fx) { gleam(fx, true); },
});
