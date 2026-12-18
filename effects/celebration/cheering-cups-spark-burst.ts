import { defineEffect, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';
import { toastCup } from '../../shapes/toast-cup.ts';

function toast(fx: Fx, calm: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const motion = calm ? 0.28 : 1;
  const impact = 0.3;
  const open = keys([0, 0.85], [0.12, 1], [impact, 0], [0.45, 0.54], [0.6, 0.36], [0.77, 0.46], [1, 0.72]);
  const lift = keys([0, 0.32], [0.12, 0.38], [impact, 0], [0.45, 0.13], [0.62, 0.06], [0.77, 0.1], [1, 0.46]);
  const pop = keys([0, 0.15], [0.1, 0.94], [0.16, 1], [impact, 1], [0.37, 1.045], [0.54, 1], [0.75, 1], [0.84, 0.88], [0.97, 0]);
  const size = (u: number) => p.cupSize! * k * pop(u);
  const tilt = (u: number) => p.tilt! * (1 - motion * open(u));

  for (const side of [-1, 1]) {
    fx.shape(toastCup, {
      name: side < 0 ? 'leftCup' : 'rightCup', dur: 1, size,
      // Pivot each cup about its inner lip, so the rims always meet at the origin.
      pos(u) {
        const a = tilt(u), r = size(u);
        const reach = 0.415 * Math.cos(a) + 0.48 * Math.sin(a);
        const height = 0.48 * Math.cos(a) - 0.415 * Math.sin(a);
        return [side * (r * reach + k * p.travel! * motion * open(u)), -r * height - k * motion * lift(u)];
      },
      color: side < 0 ? 'primary' : 'accent', color2: 'secondary', color3: 'core', glow: 0.04,
      p: { side, tilt, foam: p.foam! },
    });
  }

  const speed = p.speed! * k * (calm ? 0.52 : 1);
  fx.sprites({
    name: 'sparks', at: impact, sprite: 'spark', count: p.count! * fx.intensity, emit: 0.078,
    dir: Math.PI / 2, spread: 2.52, speed: [speed * 0.48, speed], drag: 3.9, gravity: 4.4,
    life: [0.27, 0.51], size: [0.065 * k, 0.108 * k], aspect: [2.1, 3.7], sizeOver: fall(0.32),
    color: ['core', 'accent', 'secondary'], glow: 0.64,
  });
  fx.sprites({
    name: 'twinkles', at: impact + 0.045, sprite: 'flare', count: p.count! * fx.intensity * 0.46, emit: 0.12,
    dir: Math.PI / 2, spread: 1.53, speed: [speed * 0.35, speed * 0.76], drag: 3, gravity: 3.2,
    life: [0.33, 0.61], size: [0.098 * k, 0.174 * k], sizeOver: keys([0, 0], [0.38, 1], [0.6, 0.6], [0.72, 0.86], [1, 0]),
    color: ['primary', 'core', 'accent'], glow: 0.68,
  });
  const flash = keys([0, 0.45], [0.13, 1], [0.42, 0.78], [1, 0]);
  fx.shape(burst, {
    name: 'clink', at: impact, dur: 0.29, size: u => p.flashSize! * k * flash(u) * (calm ? 0.65 : 1),
    color: 'core', color2: 'accent', glow: 0.65, rot: 0.18,
    p: { radius: 0.96, spikes: 7, sharp: 1.65, inner: 0.32, jitter: 0.23 },
  });
  fx.signal('clink', impact);
  fx.sound('coin', { at: impact, pitch: 1.3, volume: 0.7 });
  fx.sound('sparkle', { at: impact + 0.055, volume: 0.45 });
}

export default defineEffect({
  id: 'celebration.cheering-cups-spark-burst',
  title: 'Cheering cups spark burst',
  category: 'celebration',
  use: 'Place the point where two foamy cups clink above a victory banner to shower it with sparks.',
  find: {
    en: ['cheering cups spark burst', 'clinking mugs', 'celebratory toast', 'cheers', 'tankards', 'party drinks'],
    zh: ['干杯火花', '碰杯庆祝', '啤酒杯', '胜利祝酒'],
  },
  events: ['victory', 'achievement'],
  timing: 'once', duration: 1.1, extent: 2.05, extentMax: 2.7,
  kind: 'spray', objects: ['leftCup', 'rightCup'],
  params: {
    cupSize: { default: 1.03, min: 0.78, max: 1.25, about: 'Size of both drinking cups around the contact point.' },
    travel: { default: 0.56, min: 0.22, max: 0.84, about: 'How far each cup swings in from the side.' },
    tilt: { default: 0.38, min: 0.16, max: 0.62, about: 'Inward angle of each cup in radians when the rims touch.' },
    foam: { default: 0.137, min: 0.085, max: 0.19, about: 'Height of the froth and length of its spill over the rim.' },
    flashSize: { default: 0.57, min: 0.32, max: 0.86, about: 'Reach of the star at the moment of contact.' },
    count: { default: 21, min: 8, max: 40, about: 'Number of sparks and the accompanying scatter of twinkles.' },
    speed: { default: 7.6, min: 5, max: 10, about: 'Launch speed of the sparks and twinkles.' },
  },
  variants: {
    tavern: { about: 'Heavy amber tankards with deep froth lean into a slow toast.', colors: ['#ffa837', '#a44918', '#ffcd48', '#fff3c8'], speed: 0.84, params: { cupSize: 1.19, foam: 0.19, tilt: 0.54, count: 13 } },
    midnight: { about: 'A big midnight toast showers the two cups in violet and blue stars.', colors: ['#7f88ff', '#5327a7', '#22e3ed', '#fffaff'], params: { count: 38, speed: 9.8, flashSize: 0.82, travel: 0.79 } },
    quickCheers: { about: 'Small pink cups give a quick tap with a few short sparks for a reward badge.', colors: ['#ff7084', '#b23360', '#ffad78'], speed: 1.35, params: { cupSize: 0.8, travel: 0.26, count: 9, speed: 5.3, tilt: 0.22, flashSize: 0.36 } },
  },
  build(fx) { toast(fx, false); },
  reduced(fx) { toast(fx, true); },
});
