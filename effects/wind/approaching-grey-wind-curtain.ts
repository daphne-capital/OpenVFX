import { clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { greyWindBank } from '../../shapes/approaching-grey-wind-curtain.ts';

type Param = 'width' | 'height' | 'folds' | 'arrival' | 'lean' | 'gust' | 'grit';

function front(fx: Fx<Param>, calm: boolean) {
  const { width, height, folds, arrival, lean, gust, grit } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const speed = gust * (calm ? 0.24 : 1);
  const approach = (u: number) => ease.smooth(clamp01(u / arrival));
  const near = (u: number) => calm ? 0.84 + 0.16 * approach(u) : 0.37 + 0.63 * approach(u);
  const clear = (u: number) => ease.smooth(clamp01((u - arrival) / (0.92 - arrival)));

  fx.shape(greyWindBank, {
    name: 'curtain', dur: fx.duration, glow: 0,
    size: [u => width * near(u), u => height * near(u)],
    pos: u => [0, height * (1 - near(u)) * 0.53],
    color: 'primary', color2: 'secondary', color3: 'accent',
    alpha: fade(0.12, 0.12),
    p: {
      folds, lean, flow: u => u * speed * 2.9, erosion: clear,
      grey: fx.recoloured('curtain') ? 0 : 0.94,
    },
  });

  // Two ranks of streamers pass in front of the bank at different depths.
  for (let i = 0; i < 9; i++) {
    const row = (i * 5 % 9) / 9;
    const y = height * (row - 0.5);
    const at = 0.08 + (i / 9) * 0.46;
    const span = 0.37 + (i % 3) * 0.08;
    const drift = (0.36 + 0.15 * (i % 2)) * speed;
    fx.ribbon({
      name: 'streamers', at: at * fx.duration, dur: fx.duration * 0.41,
      path: (s, u) => {
        const hook = i % 3 === 1 ? Math.max(0, s - 0.64) * 14 : 0;
        const x = (row - 0.5) * 0.58 + (s - 0.5) * span + (u - 0.5) * drift;
        return [width * (x + 0.094 * Math.sin(hook)),
          y + 0.09 * height * Math.sin(4 * x + i) + 0.072 * height * (1 - Math.cos(hook))];
      },
      width: u => 0.136 * k * Math.sin(Math.PI * u),
      taper: s => Math.sin(Math.PI * Math.sqrt(s)) ** 0.65,
      color: fx.recoloured('streamers', true) ? 'primary' : 'core', glow: 0, segments: 38,
    });
  }
  const neutral = !fx.recoloured('grit');
  fx.sprites({
    name: 'grit', at: 0.19 * fx.duration, emit: 0.51 * fx.duration,
    from: { shape: 'box', w: width * 1.09, h: height * 0.68, at: [-0.18 * width, -0.47 * height] },
    sprite: 'spark', count: grit * fx.intensity, life: [0.26, 0.63],
    dir: 0, spread: 0.38, speed: [1.7 * speed, 3.5 * speed], gravity: 1.2, drag: 1.3,
    size: [0.052, 0.098], aspect: [1.2, 3.8], color: ['accent', 'primary', 'secondary'],
    sizeOver: keys([0, 0], [0.19, 1], [0.62, 0.85], [1, 0]), glow: 0,
    each(p) {
      if (neutral) {
        const v = (p.rgb[0] + p.rgb[1] + p.rgb[2]) / 3;
        p.rgb[0] = p.rgb[1] = p.rgb[2] = v;
      }
    },
  });
  fx.sound('whoosh', { at: 0.04, pitch: 0.62, volume: 0.52 });
  fx.sound('sweep', { at: arrival * fx.duration, pitch: 0.84, volume: 0.4 });
}

export default defineEffect({
  id: 'wind.approaching-grey-wind-curtain',
  title: 'Approaching grey wind curtain',
  category: 'wind',
  use: 'Centre this growing wall of grey dust on the path of an incoming squall before the wind sweeps it clear.',
  find: {
    en: ['approaching grey wind curtain', 'incoming gray gust front', 'advancing dust wall', 'rolling squall'],
    zh: ['灰色风幕逼近', '沙尘墙', '阵风锋', '风吹散尘幕'],
  },
  events: ['attack.warning'],
  kind: 'vapour',
  objects: [],
  timing: 'once',
  duration: 2.6,
  extent: 4.8,
  extentMax: 6.4,
  params: {
    width: { default: 4.6, min: 3.3, max: 6.1, about: 'Half the span of the approaching bank.' },
    height: { default: 3.2, min: 2, max: 4.2, about: 'Half the height at closest approach.' },
    folds: { default: 7, min: 3, max: 12, about: 'Number of ripples in the crest.' },
    arrival: { default: 0.58, min: 0.18, max: 0.68, about: 'Fraction of the play before the wind starts opening the curtain.' },
    lean: { default: 0.12, min: -0.2, max: 0.21, about: 'Sideways tilt of the falling dust sheets.' },
    gust: { default: 1, min: 0.45, max: 1.4, about: 'Speed of the rolling folds and the flying grit.' },
    grit: { default: 86, min: 32, max: 150, about: 'Number of grains swept ahead of the bank.' },
  },
  variants: {
    clearingDust: {
      about: 'The wind tears open a broad ochre dust curtain and leaves loose sand in its wake.',
      colors: ['#dfb87d', '#865338', '#ffe2a7'],
      params: { arrival: 0.18, gust: 1.4, grit: 145, height: 2.8, folds: 10 },
    },
    seaSquall: {
      about: 'A tall blue squall with broad folds leans into the wind over open water.',
      colors: ['#6798ac', '#234775', '#b9f7ec'],
      params: { height: 4, folds: 4, lean: -0.19, grit: 42 }, speed: 0.79,
    },
    ashBlast: {
      about: 'Low banks of hot ash skim the ground after an eruption.',
      colors: ['#97645a', '#443845', '#ff9154'],
      params: { height: 2.1, gust: 1.25, grit: 128, arrival: 0.4 }, speed: 1.45,
      parts: { streamers: { off: true } },
    },
  },
  build(fx) { front(fx, false); },
  reduced(fx) { front(fx, true); },
});
